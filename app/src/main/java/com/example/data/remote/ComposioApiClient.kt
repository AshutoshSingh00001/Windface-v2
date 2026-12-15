package com.example.data.remote

import android.content.Context
import com.example.BuildConfig
import com.example.data.local.WindfaceJson
import com.example.domain.IntegrationActionParam
import com.example.domain.IntegrationActionSchema
import com.example.domain.IntegrationItem
import com.example.domain.WindfaceGuardrails
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.concurrent.TimeUnit

@Serializable
private data class CatalogCategoryRaw(
    val name: String,
    val apps: List<CatalogAppRaw>
)

@Serializable
private data class CatalogAppRaw(
    val name: String,
    val slug: String,
    val desc: String,
    val domain: String = ""
)

data class ComposioConnectResult(
    val ok: Boolean,
    val redirectUrl: String? = null,
    val connectedAccountId: String? = null,
    val status: String = "initiated",
    val message: String = ""
)

data class ComposioExecuteResult(
    val ok: Boolean,
    val actionSlug: String,
    val responseSummary: String,
    val rawJson: String = "",
    val error: String? = null
)

class ComposioApiClient(
    private val context: Context,
    private val runtimeKeyProvider: () -> String = { "" }
) {

    private val client = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(40, TimeUnit.SECONDS)
        .build()

    private val jsonMedia = "application/json; charset=utf-8".toMediaType()
    private val baseUrlV3 = "https://backend.composio.dev/api/v3"
    private val baseUrlV2 = "https://backend.composio.dev/api/v2"

    private fun effectiveApiKey(): String {
        val runtime = runtimeKeyProvider().trim()
        if (WindfaceGuardrails.isConfiguredSecret(runtime)) return runtime
        val cfg = BuildConfig.COMPOSIO_API_KEY.trim()
        return if (WindfaceGuardrails.isConfiguredSecret(cfg)) cfg else ""
    }

    fun hasApiKey(): Boolean = effectiveApiKey().isNotBlank()

    fun loadBundledCatalog(): List<IntegrationItem> {
        val rawText = runCatching {
            context.assets.open("integrations_catalog.json").bufferedReader().use { it.readText() }
        }.getOrNull() ?: return emptyList()

        val categories = runCatching {
            WindfaceJson.decodeFromString<List<CatalogCategoryRaw>>(rawText)
        }.getOrDefault(emptyList())

        val items = mutableListOf<IntegrationItem>()
        for (cat in categories) {
            for (app in cat.apps) {
                val actions = curatedActionsFor(app.slug, app.name)
                val iconUrl = if (app.domain.isNotBlank()) {
                    "https://www.google.com/s2/favicons?domain=${app.domain}&sz=64"
                } else ""
                items.add(
                    IntegrationItem(
                        id = app.slug.lowercase(),
                        provider = inferProvider(app.slug),
                        name = app.name,
                        category = cat.name,
                        authMode = if (app.slug in API_KEY_SLUGS) "API_KEY" else "OAUTH2",
                        domain = app.domain,
                        iconUrl = iconUrl,
                        description = app.desc,
                        scopes = inferScopes(app.slug),
                        authUrl = "https://app.composio.dev/sdk-connect/${app.slug}",
                        isConnected = false,
                        actionCount = maxOf(actions.size, 6),
                        actions = actions
                    )
                )
            }
        }
        return items
    }

    suspend fun syncConnectedAccounts(): Map<String, Pair<String?, String?>> = withContext(Dispatchers.IO) {
        val key = effectiveApiKey()
        if (key.isBlank()) return@withContext emptyMap()

        val req = Request.Builder()
            .url("$baseUrlV3/connected_accounts?limit=100")
            .header("x-api-key", key)
            .get()
            .build()

        runCatching {
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@use emptyMap()
                val body = resp.body?.string().orEmpty()
                val obj = WindfaceJson.parseToJsonElement(body).jsonObject
                val arr = obj["items"]?.jsonArray ?: return@use emptyMap()
                val result = mutableMapOf<String, Pair<String?, String?>>()
                for (el in arr) {
                    val item = el.jsonObject
                    val status = item["status"]?.jsonPrimitive?.contentOrNull?.uppercase().orEmpty()
                    if (status != "ACTIVE") continue
                    val toolkitSlug = item["toolkit"]?.jsonObject?.get("slug")?.jsonPrimitive?.contentOrNull
                        ?: item["appName"]?.jsonPrimitive?.contentOrNull
                        ?: continue
                    val id = item["id"]?.jsonPrimitive?.contentOrNull
                    val label = item["member"]?.jsonObject?.get("email")?.jsonPrimitive?.contentOrNull
                        ?: "Composio Connected ($toolkitSlug)"
                    result[toolkitSlug.lowercase()] = id to label
                }
                result
            }
        }.getOrDefault(emptyMap())
    }

    suspend fun initiateConnection(app: IntegrationItem): ComposioConnectResult = withContext(Dispatchers.IO) {
        val key = effectiveApiKey()
        if (key.isBlank()) {
            return@withContext ComposioConnectResult(
                ok = false,
                status = "missing_key",
                message = "Add COMPOSIO_API_KEY in E2B & API Keys (or AI Studio Secrets) to initiate live Composio OAuth."
            )
        }

        // First find auth_config for this toolkit via Composio v3 API
        val authConfigId = fetchAuthConfigId(key, app.id)
        if (authConfigId != null) {
            val payload = """
                {
                  "auth_config": { "id": "$authConfigId" },
                  "connection": { "user_id": "windface_android_user" }
                }
            """.trimIndent()
            val req = Request.Builder()
                .url("$baseUrlV3/connected_accounts")
                .header("x-api-key", key)
                .post(payload.toRequestBody(jsonMedia))
                .build()

            val live = runCatching {
                client.newCall(req).execute().use { resp ->
                    val body = resp.body?.string().orEmpty()
                    if (!resp.isSuccessful) return@use null
                    val obj = WindfaceJson.parseToJsonElement(body).jsonObject
                    val redirectUrl = obj["redirect_url"]?.jsonPrimitive?.contentOrNull
                        ?: obj["redirectUrl"]?.jsonPrimitive?.contentOrNull
                    val connId = obj["id"]?.jsonPrimitive?.contentOrNull
                    ComposioConnectResult(
                        ok = true,
                        redirectUrl = redirectUrl,
                        connectedAccountId = connId,
                        status = if (redirectUrl != null) "redirect_required" else "connected",
                        message = if (redirectUrl != null) {
                            "Complete ${app.name} authorization in the browser window."
                        } else {
                            "${app.name} connection initialized on Composio."
                        }
                    )
                }
            }.getOrNull()

            if (live != null) return@withContext live
        }

        // Fallback to Composio v2 connectedAccounts initiate endpoint
        val v2Body = """
            {
              "integrationId": "${app.id}",
              "entityId": "windface_android_user"
            }
        """.trimIndent()
        val v2Req = Request.Builder()
            .url("$baseUrlV2/connectedAccounts")
            .header("x-api-key", key)
            .post(v2Body.toRequestBody(jsonMedia))
            .build()

        runCatching {
            client.newCall(v2Req).execute().use { resp ->
                val text = resp.body?.string().orEmpty()
                if (resp.isSuccessful) {
                    val obj = WindfaceJson.parseToJsonElement(text).jsonObject
                    val redirect = obj["redirectUrl"]?.jsonPrimitive?.contentOrNull
                    val connId = obj["connectedAccountId"]?.jsonPrimitive?.contentOrNull
                    ComposioConnectResult(
                        ok = true,
                        redirectUrl = redirect,
                        connectedAccountId = connId,
                        status = if (redirect != null) "redirect_required" else "connected",
                        message = "Complete ${app.name} authorization via Composio."
                    )
                } else {
                    ComposioConnectResult(
                        ok = false,
                        status = "error",
                        message = "Composio returned HTTP ${resp.code}: ${text.take(180)}"
                    )
                }
            }
        }.getOrElse {
            ComposioConnectResult(
                ok = false,
                status = "network_error",
                message = it.message ?: "Network error contacting Composio."
            )
        }
    }

    suspend fun executeAction(
        actionSlug: String,
        argumentsJson: String,
        connectedAccountId: String? = null
    ): ComposioExecuteResult = withContext(Dispatchers.IO) {
        val key = effectiveApiKey()
        val cleanSlug = actionSlug.trim().uppercase()
        if (key.isBlank()) {
            return@withContext ComposioExecuteResult(
                ok = false,
                actionSlug = cleanSlug,
                responseSummary = "COMPOSIO_API_KEY is not configured.",
                error = "Missing COMPOSIO_API_KEY"
            )
        }

        val parsedArgs = runCatching {
            WindfaceJson.parseToJsonElement(argumentsJson.ifBlank { "{}" }).jsonObject
        }.getOrElse { JsonObject(emptyMap()) }

        val bodyMap = mutableMapOf<String, JsonElement>(
            "entity_id" to JsonPrimitive("windface_android_user"),
            "arguments" to parsedArgs
        )
        if (!connectedAccountId.isNullOrBlank()) {
            bodyMap["connected_account_id"] = JsonPrimitive(connectedAccountId)
        }

        val reqBody = WindfaceJson.encodeToString(JsonObject(bodyMap))
        val req = Request.Builder()
            .url("$baseUrlV3/tools/execute/$cleanSlug")
            .header("x-api-key", key)
            .post(reqBody.toRequestBody(jsonMedia))
            .build()

        runCatching {
            client.newCall(req).execute().use { resp ->
                val text = resp.body?.string().orEmpty()
                if (resp.isSuccessful) {
                    val pretty = summarizeJsonResponse(text)
                    ComposioExecuteResult(
                        ok = true,
                        actionSlug = cleanSlug,
                        responseSummary = pretty,
                        rawJson = text
                    )
                } else {
                    ComposioExecuteResult(
                        ok = false,
                        actionSlug = cleanSlug,
                        responseSummary = "Composio HTTP ${resp.code}",
                        rawJson = text,
                        error = text.take(260)
                    )
                }
            }
        }.getOrElse { err ->
            ComposioExecuteResult(
                ok = false,
                actionSlug = cleanSlug,
                responseSummary = err.message ?: "Execution failed",
                error = err.message
            )
        }
    }

    private fun fetchAuthConfigId(key: String, toolkitSlug: String): String? {
        val req = Request.Builder()
            .url("$baseUrlV3/auth_configs?toolkit_slug=$toolkitSlug")
            .header("x-api-key", key)
            .get()
            .build()
        return runCatching {
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@use null
                val body = resp.body?.string().orEmpty()
                val obj = WindfaceJson.parseToJsonElement(body).jsonObject
                val items = obj["items"]?.jsonArray ?: return@use null
                items.firstOrNull()?.jsonObject?.get("id")?.jsonPrimitive?.contentOrNull
            }
        }.getOrNull()
    }

    private fun summarizeJsonResponse(raw: String): String {
        return runCatching {
            val el = WindfaceJson.parseToJsonElement(raw)
            val obj = el.jsonObject
            val successful = obj["successful"]?.jsonPrimitive?.booleanOrNull
            val data = obj["data"] ?: el
            val prefix = if (successful == false) "Execution reported error: " else "Action succeeded: "
            prefix + data.toString().take(500)
        }.getOrElse { raw.take(500) }
    }

    private fun inferProvider(slug: String): String = when {
        slug.startsWith("google") || slug == "gmail" || slug == "youtube" -> "google"
        slug in setOf("github", "gitlab", "bitbucket", "vercel", "linear", "sentry") -> "developer"
        slug in setOf("slack", "discord", "telegram", "whatsapp", "zoom") -> "messaging"
        else -> "composio"
    }

    private fun inferScopes(slug: String): List<String> = when (slug) {
        "gmail" -> listOf("gmail.readonly", "gmail.send", "gmail.modify")
        "googlecalendar" -> listOf("calendar.events", "calendar.readonly")
        "googledrive" -> listOf("drive.file", "drive.readonly")
        "github" -> listOf("repo", "read:user", "workflow")
        "slack" -> listOf("channels:read", "chat:write", "users:read")
        "notion" -> listOf("read_content", "update_content", "insert_content")
        else -> listOf("read", "write", "execute_actions")
    }

    private fun curatedActionsFor(slug: String, appName: String): List<IntegrationActionSchema> {
        return when (slug.lowercase()) {
            "gmail" -> listOf(
                IntegrationActionSchema(
                    slug = "GMAIL_FETCH_EMAILS",
                    name = "Fetch & Search Emails",
                    description = "List or search Gmail threads (e.g. OTPs, invoices, unread mail).",
                    parameters = listOf(
                        IntegrationActionParam("query", "string", "Gmail search query", false, "is:unread"),
                        IntegrationActionParam("max_results", "number", "Max emails to return", false, "5")
                    ),
                    sampleArgsJson = """{"query": "is:unread", "max_results": 5}"""
                ),
                IntegrationActionSchema(
                    slug = "GMAIL_SEND_EMAIL",
                    name = "Send Email",
                    description = "Send an email to a recipient with subject and body.",
                    parameters = listOf(
                        IntegrationActionParam("recipient_email", "string", "Recipient email", true),
                        IntegrationActionParam("subject", "string", "Subject line", true),
                        IntegrationActionParam("body", "string", "Message body", true)
                    ),
                    sampleArgsJson = """{"recipient_email": "team@example.com", "subject": "Windface Summary", "body": "Sent via Windface Android."}"""
                )
            )
            "googlecalendar" -> listOf(
                IntegrationActionSchema(
                    slug = "GOOGLECALENDAR_FIND_EVENT",
                    name = "Find Upcoming Events",
                    description = "List upcoming meetings and events on Google Calendar.",
                    parameters = listOf(
                        IntegrationActionParam("q", "string", "Optional search filter", false),
                        IntegrationActionParam("max_results", "number", "Number of events", false, "10")
                    ),
                    sampleArgsJson = """{"max_results": 5}"""
                ),
                IntegrationActionSchema(
                    slug = "GOOGLECALENDAR_CREATE_EVENT",
                    name = "Create Event",
                    description = "Schedule a new Google Calendar event.",
                    parameters = listOf(
                        IntegrationActionParam("summary", "string", "Event title", true),
                        IntegrationActionParam("start_datetime", "string", "ISO-8601 start time", true),
                        IntegrationActionParam("end_datetime", "string", "ISO-8601 end time", true)
                    ),
                    sampleArgsJson = """{"summary": "Windface Sync", "start_datetime": "${WindfaceGuardrails.nowIso()}"}"""
                )
            )
            "github" -> listOf(
                IntegrationActionSchema(
                    slug = "GITHUB_LIST_REPOSITORIES_FOR_THE_AUTHENTICATED_USER",
                    name = "List Repositories",
                    description = "Fetch GitHub repositories for the authenticated account.",
                    parameters = listOf(
                        IntegrationActionParam("per_page", "number", "Items per page", false, "10")
                    ),
                    sampleArgsJson = """{"per_page": 10}"""
                ),
                IntegrationActionSchema(
                    slug = "GITHUB_CREATE_AN_ISSUE",
                    name = "Create GitHub Issue",
                    description = "Open a new issue in a GitHub repository.",
                    parameters = listOf(
                        IntegrationActionParam("owner", "string", "Repo owner", true),
                        IntegrationActionParam("repo", "string", "Repo name", true),
                        IntegrationActionParam("title", "string", "Issue title", true)
                    ),
                    sampleArgsJson = """{"owner": "octocat", "repo": "hello-world", "title": "Automated task"}"""
                )
            )
            "slack" -> listOf(
                IntegrationActionSchema(
                    slug = "SLACK_SENDS_A_MESSAGE_TO_A_SLACK_CHANNEL",
                    name = "Send Channel Message",
                    description = "Post a message to a Slack channel or DM.",
                    parameters = listOf(
                        IntegrationActionParam("channel", "string", "Channel ID or name", true),
                        IntegrationActionParam("text", "string", "Message text", true)
                    ),
                    sampleArgsJson = """{"channel": "#general", "text": "Update from Windface"}"""
                ),
                IntegrationActionSchema(
                    slug = "SLACK_LIST_ALL_CHANNELS",
                    name = "List Channels",
                    description = "Retrieve Slack workspace channels.",
                    sampleArgsJson = """{}"""
                )
            )
            "notion" -> listOf(
                IntegrationActionSchema(
                    slug = "NOTION_SEARCH_NOTION_PAGE",
                    name = "Search Notion Pages",
                    description = "Find Notion pages and databases matching a query.",
                    parameters = listOf(
                        IntegrationActionParam("query", "string", "Search keyword", true)
                    ),
                    sampleArgsJson = """{"query": "roadmap"}"""
                )
            )
            else -> {
                val upper = slug.uppercase()
                listOf(
                    IntegrationActionSchema(
                        slug = "${upper}_LIST_ITEMS",
                        name = "List $appName Items",
                        description = "Fetch recent records or items from your connected $appName account.",
                        sampleArgsJson = """{"limit": 10}"""
                    ),
                    IntegrationActionSchema(
                        slug = "${upper}_SEARCH",
                        name = "Search $appName",
                        description = "Search $appName resources using a keyword query.",
                        parameters = listOf(
                            IntegrationActionParam("query", "string", "Search query", true)
                        ),
                        sampleArgsJson = """{"query": "recent"}"""
                    )
                )
            }
        }
    }

    companion object {
        private val API_KEY_SLUGS = setOf(
            "openai", "anthropic", "perplexityai", "stripe", "razorpay", "twilio", "sentry",
            "posthog", "resend", "browserbase", "firecrawl", "exa", "tavily", "serpapi"
        )
    }
}
