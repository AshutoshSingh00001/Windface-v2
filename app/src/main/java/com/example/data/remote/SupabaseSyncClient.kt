package com.example.data.remote

import android.content.Context
import com.example.BuildConfig
import com.example.data.local.WindfaceJson
import com.example.domain.ChatMessageItem
import com.example.domain.ChatRole
import com.example.domain.ChatThreadItem
import com.example.domain.WebsiteLoginItem
import com.example.domain.WindfaceGuardrails
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.longOrNull
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.net.InetAddress
import java.security.MessageDigest
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.TimeUnit

data class RemoteChatMessage(
    val role: ChatRole,
    val text: String,
    val attachmentName: String? = null,
    val createdAt: String
)

data class RemoteChatThread(
    val thread: ChatThreadItem,
    val remoteKey: String,
    val embeddedMessages: List<RemoteChatMessage> = emptyList()
)

data class SupabaseChatsFetchResult(
    val ok: Boolean,
    val configured: Boolean,
    val threads: List<RemoteChatThread> = emptyList(),
    val sourceTable: String? = null,
    val statusMessage: String,
    val discoveredTables: List<String> = emptyList(),
    val diagnosticDetail: String? = null
)

data class SupabaseMessagesFetchResult(
    val ok: Boolean,
    val messages: List<RemoteChatMessage> = emptyList(),
    val sourceTable: String? = null,
    val statusMessage: String = ""
)

data class SupabasePushResult(
    val ok: Boolean,
    val table: String? = null,
    val httpCode: Int? = null,
    val errorDetail: String? = null
)

private data class OpenApiSchemaInfo(
    val tables: List<String>,
    val columnsByTable: Map<String, Set<String>>,
    val columnTypesByTable: Map<String, Map<String, String>>,
    val httpCode: Int? = null,
    val errorDetail: String? = null
)

/**
 * Schema-adaptive two-way Supabase PostgREST sync & fetch client for Windface.
 * Reads credentials strictly from runtime SharedPreferences overrides or AI Studio Secrets
 * (BuildConfig.SUPABASE_URL / BuildConfig.SUPABASE_KEY). Never hardcodes secrets.
 */
class SupabaseSyncClient(context: Context) {

    private val prefs = context.applicationContext.getSharedPreferences(
        "windface_runtime_secrets",
        Context.MODE_PRIVATE
    )

    private val client = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(20, TimeUnit.SECONDS)
        .build()

    private val jsonMedia = "application/json; charset=utf-8".toMediaType()

    private val remoteKeyByChatId = ConcurrentHashMap<Long, String>()

    @Volatile
    private var discoveredConversationsTable: String? = null

    @Volatile
    private var discoveredMessagesTable: String? = null

    @Volatile
    private var discoveredMessagesFkColumn: String? = null

    @Volatile
    private var cachedSchema: OpenApiSchemaInfo? = null

    fun getSupabaseUrl(): String {
        val runtime = prefs.getString(PREF_SUPABASE_URL, "")?.trim().orEmpty()
        val rawUrl = when {
            WindfaceGuardrails.isConfiguredSecret(runtime) -> runtime.trimEnd('/')
            WindfaceGuardrails.isConfiguredSecret(BuildConfig.SUPABASE_URL.trim()) -> BuildConfig.SUPABASE_URL.trim().trimEnd('/')
            else -> DEFAULT_PUBLIC_SUPABASE_URL
        }
        // If SUPABASE_KEY is a valid Supabase JWT for a specific project ref, keep the
        // .supabase.co host aligned with the key's project ref so a stale URL secret doesn't break sync.
        val keyRef = parseJwtRef(getSupabaseKey())
        if (!keyRef.isNullOrBlank()) {
            val host = rawUrl.toHttpUrlOrNull()?.host?.lowercase().orEmpty()
            if (host.endsWith(".supabase.co") && host != "$keyRef.supabase.co") {
                return "https://$keyRef.supabase.co"
            }
        }
        return rawUrl
    }

    fun getSupabaseKey(): String {
        val runtime = prefs.getString(PREF_SUPABASE_KEY, "")?.trim().orEmpty()
        if (WindfaceGuardrails.isConfiguredSecret(runtime)) return runtime
        val buildCfg = BuildConfig.SUPABASE_KEY.trim()
        return if (WindfaceGuardrails.isConfiguredSecret(buildCfg)) buildCfg else ""
    }

    fun saveRuntimeCredentials(url: String, key: String) {
        discoveredConversationsTable = null
        discoveredMessagesTable = null
        discoveredMessagesFkColumn = null
        cachedSchema = null
        prefs.edit()
            .putString(PREF_SUPABASE_URL, url.trim().trimEnd('/'))
            .putString(PREF_SUPABASE_KEY, key.trim())
            .apply()
    }

    fun isConfigured(): Boolean =
        isValidRemoteSupabaseUrl(getSupabaseUrl()) && getSupabaseKey().isNotBlank()

    fun getRemoteKeyForChat(chatId: Long): String =
        remoteKeyByChatId[chatId] ?: chatId.toString()

    fun getDiscoveredTableSummary(): String? {
        val conv = discoveredConversationsTable ?: return null
        val msg = discoveredMessagesTable
        return if (msg != null) "$conv · $msg" else conv
    }

    /**
     * Pure syntax/host validation safe to call on any thread (including main thread).
     */
    private fun isValidRemoteSupabaseUrl(rawUrl: String): Boolean {
        if (rawUrl.isBlank()) return false
        val parsed = rawUrl.toHttpUrlOrNull() ?: return false
        if (!parsed.scheme.equals("https", ignoreCase = true)) return false
        val host = parsed.host.lowercase()
        if (host.isBlank() ||
            host == "localhost" ||
            host == "127.0.0.1" ||
            host == "::1" ||
            host == "0.0.0.0" ||
            host == "169.254.169.254" ||
            host.startsWith("10.") ||
            host.startsWith("192.168.") ||
            host.startsWith("127.") ||
            host.startsWith("169.254.") ||
            Regex("^172\\.(1[6-9]|2\\d|3[0-1])\\.").containsMatchIn(host) ||
            host.endsWith(".local") ||
            host.endsWith(".internal")
        ) {
            return false
        }
        return true
    }

    /**
     * Must only be called on Dispatchers.IO. Resolves host DNS to block private/link-local targets.
     */
    private fun isResolvedHostSafeOnIo(host: String): Boolean {
        val addresses = runCatching { InetAddress.getAllByName(host) }.getOrNull() ?: return true
        return addresses.none { addr ->
            addr.isLoopbackAddress ||
                addr.isSiteLocalAddress ||
                addr.isLinkLocalAddress ||
                addr.isAnyLocalAddress
        }
    }

    private fun buildBaseRestRootUrl(): okhttp3.HttpUrl.Builder? {
        val baseUrl = getSupabaseUrl()
        if (!isValidRemoteSupabaseUrl(baseUrl)) return null
        val parsed = baseUrl.toHttpUrlOrNull() ?: return null
        if (!isResolvedHostSafeOnIo(parsed.host)) return null
        return parsed.newBuilder()
            .addPathSegment("rest")
            .addPathSegment("v1")
    }

    private fun buildBaseRestUrl(table: String): okhttp3.HttpUrl.Builder? =
        buildBaseRestRootUrl()?.addPathSegment(table)

    private fun authorizedGet(url: okhttp3.HttpUrl, key: String, accept: String = "application/json"): Request =
        Request.Builder()
            .url(url)
            .header("apikey", key)
            .header("Authorization", "Bearer $key")
            .header("Accept", accept)
            .get()
            .build()

    fun detectConfiguredKeyRole(): String? {
        val key = getSupabaseKey()
        if (key.isBlank()) return null
        return parseJwtRole(key)
    }

    private fun parseJwtRole(token: String): String? = parseJwtClaim(token, "role")

    private fun parseJwtRef(token: String): String? = parseJwtClaim(token, "ref")

    private fun parseJwtClaim(token: String, claim: String): String? {
        val parts = token.split('.')
        if (parts.size != 3) return null
        return runCatching {
            val payloadBytes = android.util.Base64.decode(
                parts[1],
                android.util.Base64.URL_SAFE or android.util.Base64.NO_PADDING or android.util.Base64.NO_WRAP
            )
            val obj = WindfaceJson.parseToJsonElement(String(payloadBytes, Charsets.UTF_8)).jsonObject
            obj[claim]?.jsonPrimitive?.contentOrNull?.trim()?.takeIf { it.isNotBlank() }
        }.getOrNull()
    }

    private fun parsePostgrestError(code: Int, rawBody: String): String {
        val parsed = runCatching {
            val obj = WindfaceJson.parseToJsonElement(rawBody).jsonObject
            val errCode = obj["code"]?.jsonPrimitive?.contentOrNull.orEmpty()
            val message = obj["message"]?.jsonPrimitive?.contentOrNull.orEmpty()
            val hint = obj["hint"]?.jsonPrimitive?.contentOrNull.orEmpty()
            buildString {
                append("HTTP $code")
                if (errCode.isNotBlank()) append(" ($errCode)")
                if (message.isNotBlank()) append(": ${message.take(120)}")
                if (hint.isNotBlank() && !message.contains(hint, ignoreCase = true)) {
                    append(" — ${hint.take(80)}")
                }
            }
        }.getOrNull()
        if (!parsed.isNullOrBlank()) return parsed
        val snippet = rawBody.trim().replace("\n", " ").take(100)
        return if (snippet.isNotBlank()) "HTTP $code: $snippet" else "HTTP $code"
    }

    /**
     * Queries Supabase PostgREST's OpenAPI root (`GET /rest/v1/`) to auto-discover
     * exposed tables AND each table's exact column names & types so reads and writes
     * adapt automatically without PGRST204 unknown-column failures.
     */
    private fun discoverOpenApiSchema(key: String): OpenApiSchemaInfo {
        cachedSchema?.let { return it }
        val rootUrl = buildBaseRestRootUrl()?.addPathSegment("")?.build()
            ?: return OpenApiSchemaInfo(emptyList(), emptyMap(), emptyMap())

        val responsePair = runCatching {
            client.newCall(authorizedGet(rootUrl, key, accept = "application/openapi+json")).execute().use { resp ->
                resp.code to resp.body?.string().orEmpty()
            }
        }.getOrElse { err ->
            return OpenApiSchemaInfo(
                tables = emptyList(),
                columnsByTable = emptyMap(),
                columnTypesByTable = emptyMap(),
                errorDetail = err.message ?: "network error"
            )
        }

        val (httpCode, rawBody) = responsePair
        if (httpCode !in 200..299 || rawBody.isBlank()) {
            return OpenApiSchemaInfo(
                tables = emptyList(),
                columnsByTable = emptyMap(),
                columnTypesByTable = emptyMap(),
                httpCode = httpCode,
                errorDetail = if (httpCode !in 200..299) parsePostgrestError(httpCode, rawBody) else null
            )
        }

        val parsed = runCatching {
            val rootObj = WindfaceJson.parseToJsonElement(rawBody).jsonObject
            val paths = rootObj["paths"]?.jsonObject
            val tables = paths?.keys?.mapNotNull { rawPath ->
                val cleaned = rawPath.trim().removePrefix("/")
                if (cleaned.isBlank() || cleaned.startsWith("rpc/") || cleaned.contains("/")) {
                    null
                } else {
                    cleaned
                }
            }?.distinct().orEmpty()

            // Support both Swagger 2.0 (`definitions`) and OpenAPI 3.x (`components.schemas`)
            val definitions = rootObj["definitions"]?.jsonObject
                ?: rootObj["components"]?.jsonObject?.get("schemas")?.jsonObject
            val columnsByTable = mutableMapOf<String, Set<String>>()
            val typesByTable = mutableMapOf<String, Map<String, String>>()

            definitions?.forEach { (tableName, defEl) ->
                val props = runCatching { defEl.jsonObject["properties"]?.jsonObject }.getOrNull() ?: return@forEach
                columnsByTable[tableName] = props.keys.toSet()
                val typeMap = mutableMapOf<String, String>()
                props.forEach { (colName, propEl) ->
                    val propObj = runCatching { propEl.jsonObject }.getOrNull()
                    val fmt = propObj?.get("format")?.jsonPrimitive?.contentOrNull.orEmpty()
                    val typ = propObj?.get("type")?.jsonPrimitive?.contentOrNull.orEmpty()
                    typeMap[colName] = fmt.ifBlank { typ }
                }
                typesByTable[tableName] = typeMap
            }

            OpenApiSchemaInfo(
                tables = tables.ifEmpty { columnsByTable.keys.toList() },
                columnsByTable = columnsByTable,
                columnTypesByTable = typesByTable,
                httpCode = httpCode
            )
        }.getOrDefault(
            OpenApiSchemaInfo(emptyList(), emptyMap(), emptyMap(), httpCode = httpCode)
        )

        if (parsed.tables.isNotEmpty() || parsed.columnsByTable.isNotEmpty()) {
            cachedSchema = parsed
        }
        return parsed
    }

    /**
     * Fetches conversations from Supabase. Auto-detects common Windface/chat table names,
     * inspects PostgREST OpenAPI schema & columns if custom names are used, and falls back
     * to grouping message-only tables when no dedicated conversations table has rows.
     */
    suspend fun fetchConversations(limit: Int = 100): SupabaseChatsFetchResult = withContext(Dispatchers.IO) {
        val key = getSupabaseKey()
        if (!isConfigured()) {
            return@withContext SupabaseChatsFetchResult(
                ok = false,
                configured = false,
                statusMessage = "Supabase key not set. Add SUPABASE_KEY in AI Studio Secrets or Workspace → Agent preferences.",
                diagnosticDetail = "Project URL is ${getSupabaseUrl()}, but SUPABASE_KEY is empty."
            )
        }

        val keyRole = parseJwtRole(key)
        val schema = discoverOpenApiSchema(key)
        val isOpenApiRestrictedToServiceRole = schema.httpCode == 401 &&
            (schema.errorDetail?.contains("service_role", ignoreCase = true) == true || keyRole == "anon")
        if ((schema.httpCode == 401 || schema.httpCode == 403) && !isOpenApiRestrictedToServiceRole) {
            return@withContext SupabaseChatsFetchResult(
                ok = false,
                configured = true,
                statusMessage = "Supabase rejected SUPABASE_KEY (${schema.errorDetail ?: "HTTP ${schema.httpCode}"}).",
                diagnosticDetail = schema.errorDetail
            )
        }

        val standardCandidates = buildList {
            discoveredConversationsTable?.let { add(it) }
            add("windface_conversations")
            add("conversations")
            add("chats")
            add("chat_sessions")
            add("threads")
            add("tasks")
            add("sessions")
        }

        val discoveredFromSchema = schema.tables.filter { table ->
            val lower = table.lowercase()
            val cols = schema.columnsByTable[table].orEmpty()
            val looksExcluded = lower.contains("message") ||
                lower.contains("login") ||
                lower.contains("vault") ||
                lower.contains("nudge") ||
                lower.contains("memory") ||
                lower.contains("credential")
            val nameMatches = lower.contains("conv") ||
                lower.contains("chat") ||
                lower.contains("thread") ||
                lower.contains("task") ||
                lower.contains("session") ||
                lower.contains("history")
            val columnsMatch = cols.contains("messages") ||
                cols.contains("chat_history") ||
                (cols.contains("title") && (cols.contains("chat_id") || cols.contains("updated_at") || cols.contains("preview") || cols.contains("created_at")))
            !looksExcluded && (nameMatches || columnsMatch)
        }

        val candidateTables = (standardCandidates + discoveredFromSchema).distinct()

        var lastHttpError = ""
        var firstEmptySuccess: SupabaseChatsFetchResult? = null

        for (table in candidateTables) {
            val cols = schema.columnsByTable[table].orEmpty()
            val orderCandidates = buildList<String?> {
                if (cols.isEmpty() || cols.contains("updated_at")) add("updated_at.desc")
                if (cols.isEmpty() || cols.contains("last_message_at")) add("last_message_at.desc")
                if (cols.isEmpty() || cols.contains("created_at")) add("created_at.desc")
                add(null)
            }.distinct()

            var tableMissing = false

            for (orderClause in orderCandidates) {
                val urlBuilder = buildBaseRestUrl(table) ?: continue
                urlBuilder.addQueryParameter("select", "*")
                urlBuilder.addQueryParameter("limit", limit.coerceIn(1, 200).toString())
                if (orderClause != null) {
                    urlBuilder.addQueryParameter("order", orderClause)
                }

                val responsePair = runCatching {
                    client.newCall(authorizedGet(urlBuilder.build(), key)).execute().use { resp ->
                        resp.code to resp.body?.string().orEmpty()
                    }
                }.getOrElse { err ->
                    return@withContext SupabaseChatsFetchResult(
                        ok = false,
                        configured = true,
                        discoveredTables = schema.tables,
                        statusMessage = "Could not reach Supabase: ${err.message ?: "network error"}",
                        diagnosticDetail = err.message
                    )
                }

                val (code, body) = responsePair
                if (code in 200..299) {
                    val parsedThreads = parseConversationsPayload(body)
                    if (parsedThreads.isNotEmpty()) {
                        discoveredConversationsTable = table
                        parsedThreads.forEach { remoteKeyByChatId[it.thread.chatId] = it.remoteKey }
                        return@withContext SupabaseChatsFetchResult(
                            ok = true,
                            configured = true,
                            threads = parsedThreads,
                            sourceTable = table,
                            discoveredTables = schema.tables,
                            statusMessage = "Synced ${parsedThreads.size} chat${if (parsedThreads.size == 1) "" else "s"} from Supabase ($table)."
                        )
                    } else {
                        if (firstEmptySuccess == null) {
                            discoveredConversationsTable = table
                            val rlsHint = if (keyRole == "anon") {
                                "0 rows returned from \"$table\" with anon key. If chats exist in Supabase, enable a SELECT RLS policy for anon or disable RLS on this table."
                            } else {
                                "Table \"$table\" is currently empty."
                            }
                            firstEmptySuccess = SupabaseChatsFetchResult(
                                ok = true,
                                configured = true,
                                threads = emptyList(),
                                sourceTable = table,
                                discoveredTables = schema.tables,
                                statusMessage = "Connected to Supabase ($table), 0 chats returned.",
                                diagnosticDetail = rlsHint
                            )
                        }
                        break
                    }
                } else if (code == 404 || body.contains("PGRST205") || body.contains("does not exist", ignoreCase = true)) {
                    tableMissing = true
                    lastHttpError = "HTTP $code ($table)"
                    break
                } else if (code == 400 && orderClause != null) {
                    lastHttpError = parsePostgrestError(code, body)
                    continue
                } else if (code == 401 || code == 403) {
                    val errDetail = parsePostgrestError(code, body)
                    return@withContext SupabaseChatsFetchResult(
                        ok = false,
                        configured = true,
                        discoveredTables = schema.tables,
                        statusMessage = "Supabase denied access to \"$table\" ($errDetail). Check RLS policies or SUPABASE_KEY.",
                        diagnosticDetail = errDetail
                    )
                } else {
                    lastHttpError = parsePostgrestError(code, body)
                    break
                }
            }

            if (!tableMissing && lastHttpError.isNotBlank() && firstEmptySuccess == null) {
                continue
            }
        }

        // Fallback: if no dedicated conversation table had rows, synthesize threads from message-only tables
        val fromMessages = fetchConversationsFromMessageTables(key, schema, limit)
        if (fromMessages != null && fromMessages.threads.isNotEmpty()) {
            return@withContext fromMessages
        }

        firstEmptySuccess?.let { return@withContext it }
        fromMessages?.let { return@withContext it }

        val tablesSummary = if (schema.tables.isNotEmpty()) {
            "Exposed public tables: ${schema.tables.take(10).joinToString(", ")}"
        } else {
            schema.errorDetail ?: "No public tables exposed via PostgREST OpenAPI."
        }

        SupabaseChatsFetchResult(
            ok = false,
            configured = true,
            discoveredTables = schema.tables,
            statusMessage = if (lastHttpError.isNotBlank()) {
                "No chat table found in Supabase ($lastHttpError)."
            } else {
                "No conversations table found in Supabase."
            },
            diagnosticDetail = tablesSummary
        )
    }

    private fun fetchConversationsFromMessageTables(
        key: String,
        schema: OpenApiSchemaInfo,
        limit: Int
    ): SupabaseChatsFetchResult? {
        val candidates = buildList {
            discoveredMessagesTable?.let { add(it) }
            add("windface_messages")
            add("windface_chat_messages")
            add("conversation_messages")
            add("chat_messages")
            add("messages")
            schema.tables.forEach { table ->
                val lower = table.lowercase()
                val cols = schema.columnsByTable[table].orEmpty()
                if (lower.contains("message") || lower.contains("msg") ||
                    (cols.contains("role") && (cols.contains("content") || cols.contains("text") || cols.contains("message")))
                ) {
                    add(table)
                }
            }
        }.distinct()

        val keyRole = parseJwtRole(key)
        var emptyFound: SupabaseChatsFetchResult? = null

        for (table in candidates) {
            val cols = schema.columnsByTable[table].orEmpty()
            val urlBuilder = buildBaseRestUrl(table) ?: continue
            urlBuilder.addQueryParameter("select", "*")
            urlBuilder.addQueryParameter("limit", (limit * 4).coerceIn(50, 400).toString())
            if (cols.isEmpty() || cols.contains("created_at")) {
                urlBuilder.addQueryParameter("order", "created_at.asc")
            }

            val respPair = runCatching {
                client.newCall(authorizedGet(urlBuilder.build(), key)).execute().use { resp ->
                    resp.code to resp.body?.string().orEmpty()
                }
            }.getOrNull() ?: continue

            val (code, body) = respPair
            if (code !in 200..299) continue

            val grouped = parseThreadsFromRawMessages(body)
            if (grouped.isNotEmpty()) {
                discoveredMessagesTable = table
                grouped.forEach { remoteKeyByChatId[it.thread.chatId] = it.remoteKey }
                return SupabaseChatsFetchResult(
                    ok = true,
                    configured = true,
                    threads = grouped,
                    sourceTable = table,
                    discoveredTables = schema.tables,
                    statusMessage = "Synced ${grouped.size} chat${if (grouped.size == 1) "" else "s"} from Supabase ($table)."
                )
            } else if (emptyFound == null) {
                discoveredMessagesTable = table
                val rlsHint = if (keyRole == "anon") {
                    "0 rows returned from \"$table\" with anon key. If messages exist, check Supabase RLS SELECT policy for anon."
                } else {
                    "Table \"$table\" is currently empty."
                }
                emptyFound = SupabaseChatsFetchResult(
                    ok = true,
                    configured = true,
                    threads = emptyList(),
                    sourceTable = table,
                    discoveredTables = schema.tables,
                    statusMessage = "Connected to Supabase ($table), 0 messages returned.",
                    diagnosticDetail = rlsHint
                )
            }
        }
        return emptyFound
    }

    private fun parseThreadsFromRawMessages(rawJson: String): List<RemoteChatThread> {
        val arr = runCatching { WindfaceJson.parseToJsonElement(rawJson).jsonArray }.getOrNull()
            ?: return emptyList()
        if (arr.isEmpty()) return emptyList()

        val nowIso = WindfaceGuardrails.nowIso()
        val grouped = LinkedHashMap<String, MutableList<RemoteChatMessage>>()
        for (elem in arr) {
            val obj = runCatching { elem.jsonObject }.getOrNull() ?: continue
            val text = extractMessageText(obj).trim()
            if (text.isBlank()) continue
            val groupKey = firstNonBlank(
                obj,
                "chat_id",
                "conversation_id",
                "thread_id",
                "session_id",
                "task_id",
                "user_id"
            ) ?: "default_chat"
            val roleRaw = firstNonBlank(obj, "role", "sender", "author", "type").orEmpty().lowercase()
            val role = if (roleRaw == "user" || roleRaw == "human") ChatRole.USER else ChatRole.ASSISTANT
            val createdAt = firstNonBlank(obj, "created_at", "timestamp", "sent_at") ?: nowIso
            val attachmentName = firstNonBlank(obj, "attachment_name", "file_name")
            grouped.getOrPut(groupKey) { mutableListOf() }.add(
                RemoteChatMessage(
                    role = role,
                    text = text,
                    attachmentName = attachmentName,
                    createdAt = createdAt
                )
            )
        }

        return grouped.entries.map { (remoteKey, msgs) ->
            val chatId = remoteKey.toLongOrNull() ?: stablePositiveLongId(remoteKey)
            val firstUser = msgs.firstOrNull { it.role == ChatRole.USER }?.text
            val title = WindfaceGuardrails.formatShortTaskTitle(
                raw = firstUser ?: msgs.first().text,
                fallback = "Chat"
            )
            val lastMsg = msgs.last()
            RemoteChatThread(
                thread = ChatThreadItem(
                    chatId = chatId,
                    title = title,
                    preview = lastMsg.text.take(90),
                    tag = "General",
                    pinned = false,
                    customTitle = false,
                    messageCount = msgs.size,
                    createdAt = msgs.first().createdAt,
                    updatedAt = lastMsg.createdAt
                ),
                remoteKey = remoteKey,
                embeddedMessages = msgs
            )
        }.sortedByDescending { it.thread.updatedAt }
    }

    /**
     * Fetches messages for a specific conversation from Supabase.
     * Auto-detects common message tables + OpenAPI-discovered message tables,
     * and probes valid foreign-key columns.
     */
    suspend fun fetchMessagesForConversation(
        chatId: Long,
        remoteKeyOverride: String? = null,
        limit: Int = 200
    ): SupabaseMessagesFetchResult = withContext(Dispatchers.IO) {
        val key = getSupabaseKey()
        if (!isConfigured()) {
            return@withContext SupabaseMessagesFetchResult(ok = false, statusMessage = "Supabase not configured")
        }

        val schema = discoverOpenApiSchema(key)
        val remoteKey = (remoteKeyOverride ?: getRemoteKeyForChat(chatId)).trim()

        val standardMessageTables = buildList {
            discoveredMessagesTable?.let { add(it) }
            add("windface_messages")
            add("windface_chat_messages")
            add("conversation_messages")
            add("chat_messages")
            add("messages")
        }

        val discoveredMessageTables = schema.tables.filter { table ->
            val lower = table.lowercase()
            val cols = schema.columnsByTable[table].orEmpty()
            lower.contains("message") ||
                lower.contains("msg") ||
                (cols.contains("role") && (cols.contains("content") || cols.contains("text") || cols.contains("message")))
        }

        val candidateTables = (standardMessageTables + discoveredMessageTables).distinct()

        for (table in candidateTables) {
            val cols = schema.columnsByTable[table].orEmpty()
            val candidateFkCols = buildList {
                discoveredMessagesFkColumn?.let { if (cols.isEmpty() || cols.contains(it)) add(it) }
                listOf("chat_id", "conversation_id", "thread_id", "session_id", "task_id").forEach { fk ->
                    if (cols.isEmpty() || cols.contains(fk)) add(fk)
                }
            }.distinct()

            var tableMissing = false
            for (fkCol in candidateFkCols) {
                val urlBuilder = buildBaseRestUrl(table) ?: continue
                urlBuilder.addQueryParameter("select", "*")
                urlBuilder.addQueryParameter(fkCol, "eq.$remoteKey")
                if (cols.isEmpty() || cols.contains("created_at")) {
                    urlBuilder.addQueryParameter("order", "created_at.asc")
                }
                urlBuilder.addQueryParameter("limit", limit.coerceIn(1, 300).toString())

                val result = runCatching {
                    client.newCall(authorizedGet(urlBuilder.build(), key)).execute().use { resp ->
                        resp.code to resp.body?.string().orEmpty()
                    }
                }.getOrNull() ?: continue

                val (code, body) = result
                if (code in 200..299) {
                    discoveredMessagesTable = table
                    discoveredMessagesFkColumn = fkCol
                    val parsed = parseMessagesArray(body)
                    return@withContext SupabaseMessagesFetchResult(
                        ok = true,
                        messages = parsed,
                        sourceTable = table,
                        statusMessage = "Loaded ${parsed.size} messages"
                    )
                } else if (code == 404 || body.contains("PGRST205") || body.contains("does not exist", ignoreCase = true)) {
                    tableMissing = true
                    break
                } else if (code == 400) {
                    val retryUrl = buildBaseRestUrl(table)
                        ?.addQueryParameter("select", "*")
                        ?.addQueryParameter(fkCol, "eq.$remoteKey")
                        ?.addQueryParameter("limit", limit.coerceIn(1, 300).toString())
                        ?.build()
                    if (retryUrl != null) {
                        val retryResp = runCatching {
                            client.newCall(authorizedGet(retryUrl, key)).execute().use { r ->
                                r.code to r.body?.string().orEmpty()
                            }
                        }.getOrNull()
                        if (retryResp != null && retryResp.first in 200..299) {
                            discoveredMessagesTable = table
                            discoveredMessagesFkColumn = fkCol
                            val parsed = parseMessagesArray(retryResp.second)
                            return@withContext SupabaseMessagesFetchResult(
                                ok = true,
                                messages = parsed,
                                sourceTable = table,
                                statusMessage = "Loaded ${parsed.size} messages"
                            )
                        }
                    }
                    continue
                } else if (code == 401 || code == 403) {
                    return@withContext SupabaseMessagesFetchResult(
                        ok = false,
                        statusMessage = "Supabase HTTP $code"
                    )
                }
            }
            if (tableMissing) continue
        }

        SupabaseMessagesFetchResult(
            ok = false,
            statusMessage = "No separate messages table found"
        )
    }

    /**
     * Schema-aware upsert of a conversation row. Inspects the remote table's real columns
     * from PostgREST OpenAPI metadata so it never sends unknown columns, and embeds messages
     * if the conversation table has a JSONB `messages`/`history`/`chat_history` column.
     */
    suspend fun upsertConversation(
        thread: ChatThreadItem,
        messages: List<ChatMessageItem> = emptyList()
    ): Boolean = upsertConversationDetailed(thread, messages).ok

    suspend fun upsertConversationDetailed(
        thread: ChatThreadItem,
        messages: List<ChatMessageItem> = emptyList()
    ): SupabasePushResult = withContext(Dispatchers.IO) {
        val key = getSupabaseKey()
        if (!isConfigured()) {
            return@withContext SupabasePushResult(ok = false, errorDetail = "SUPABASE_KEY not configured")
        }

        val schema = discoverOpenApiSchema(key)
        val table = resolveConversationsTableForWrite(schema)
        val cols = schema.columnsByTable[table].orEmpty()
        val colTypes = schema.columnTypesByTable[table].orEmpty()

        val existingRemoteKey = remoteKeyByChatId[thread.chatId]
        val pkCol = pickFirstColumn(cols, "chat_id", "conversation_id", "id", "thread_id", "session_id") ?: "chat_id"
        val pkType = colTypes[pkCol].orEmpty().lowercase()
        val isUuidPk = pkType.contains("uuid")
        val isTextPk = pkType.contains("text") || pkType.contains("char") || pkType.contains("string")

        val pkValue: JsonElement? = when {
            existingRemoteKey != null -> {
                if (isTextPk || isUuidPk) JsonPrimitive(existingRemoteKey)
                else existingRemoteKey.toLongOrNull()?.let(::JsonPrimitive) ?: JsonPrimitive(existingRemoteKey)
            }
            isUuidPk -> null // Let PostgreSQL default gen_random_uuid() generate a valid UUID on insert
            isTextPk -> JsonPrimitive(thread.chatId.toString())
            else -> JsonPrimitive(thread.chatId)
        }

        fun buildPayload(includePk: Boolean): String {
            val payloadMap = buildMap<String, JsonElement> {
                fun putIfAllowed(col: String, value: JsonElement) {
                    if (cols.isEmpty() || cols.contains(col)) {
                        put(col, value)
                    }
                }

                if (includePk && pkValue != null) {
                    put(pkCol, pkValue)
                }
                if (pkCol != "chat_id" && cols.contains("chat_id")) {
                    put("chat_id", JsonPrimitive(thread.chatId))
                }

                when {
                    cols.isEmpty() || cols.contains("title") -> put("title", JsonPrimitive(thread.title))
                    cols.contains("name") -> put("name", JsonPrimitive(thread.title))
                    cols.contains("subject") -> put("subject", JsonPrimitive(thread.title))
                }

                putIfAllowed("custom_title", JsonPrimitive(thread.customTitle))

                when {
                    cols.isEmpty() || cols.contains("preview") -> put("preview", JsonPrimitive(thread.preview))
                    cols.contains("last_message") -> put("last_message", JsonPrimitive(thread.preview))
                    cols.contains("summary") -> put("summary", JsonPrimitive(thread.preview))
                }

                putIfAllowed("tag", JsonPrimitive(thread.tag))
                if (cols.contains("category") && !cols.contains("tag")) {
                    put("category", JsonPrimitive(thread.tag))
                }

                when {
                    cols.isEmpty() || cols.contains("pinned") -> put("pinned", JsonPrimitive(thread.pinned))
                    cols.contains("is_pinned") -> put("is_pinned", JsonPrimitive(thread.pinned))
                }

                when {
                    cols.isEmpty() || cols.contains("message_count") -> put("message_count", JsonPrimitive(maxOf(thread.messageCount, messages.size)))
                    cols.contains("messages_count") -> put("messages_count", JsonPrimitive(maxOf(thread.messageCount, messages.size)))
                }

                putIfAllowed("created_at", JsonPrimitive(thread.createdAt))
                when {
                    cols.isEmpty() || cols.contains("updated_at") -> put("updated_at", JsonPrimitive(thread.updatedAt))
                    cols.contains("last_message_at") -> put("last_message_at", JsonPrimitive(thread.updatedAt))
                }

                val embeddedCol = pickFirstColumn(cols, "messages", "chat_history", "history")
                if (embeddedCol != null && messages.isNotEmpty()) {
                    val msgArr = JsonArray(
                        messages.map { m ->
                            JsonObject(
                                buildMap {
                                    put("role", JsonPrimitive(if (m.role == ChatRole.USER) "user" else "assistant"))
                                    put("content", JsonPrimitive(m.text))
                                    put("created_at", JsonPrimitive(m.createdAt))
                                    if (!m.attachmentName.isNullOrBlank()) {
                                        put("attachment_name", JsonPrimitive(m.attachmentName))
                                    }
                                }
                            )
                        }
                    )
                    put(embeddedCol, msgArr)
                }
            }
            return WindfaceJson.encodeToString(JsonObject(payloadMap))
        }

        val body = buildPayload(includePk = true)

        // Attempt 1: merge-duplicates upsert when we have an explicit primary key value
        val urlBuilder = buildBaseRestUrl(table)
            ?: return@withContext SupabasePushResult(ok = false, table = table, errorDetail = "Invalid Supabase URL")
        if (pkValue != null) {
            urlBuilder.addQueryParameter("on_conflict", pkCol)
        }

        val req = Request.Builder()
            .url(urlBuilder.build())
            .header("apikey", key)
            .header("Authorization", "Bearer $key")
            .header("Prefer", if (pkValue != null) "resolution=merge-duplicates,return=representation" else "return=representation")
            .post(body.toRequestBody(jsonMedia))
            .build()

        val firstResp = runCatching {
            client.newCall(req).execute().use { resp ->
                resp.code to resp.body?.string().orEmpty()
            }
        }.getOrElse { err ->
            return@withContext SupabasePushResult(ok = false, table = table, errorDetail = err.message ?: "network error")
        }

        if (firstResp.first in 200..299) {
            discoveredConversationsTable = table
            captureReturnedRemoteKey(thread.chatId, firstResp.second, pkCol)
            return@withContext SupabasePushResult(ok = true, table = table, httpCode = firstResp.first)
        }

        // If 401/403 (RLS / auth error), fail fast with exact PostgREST error
        if (firstResp.first == 401 || firstResp.first == 403) {
            return@withContext SupabasePushResult(
                ok = false,
                table = table,
                httpCode = firstResp.first,
                errorDetail = parsePostgrestError(firstResp.first, firstResp.second)
            )
        }

        // Attempt 2: plain POST without on_conflict (and without PK if PostgreSQL rejected PK syntax/identity)
        val dropPkOnRetry = firstResp.first == 400 && (
            firstResp.second.contains("428C9") ||
                firstResp.second.contains("22P02") ||
                firstResp.second.contains("uuid", ignoreCase = true) ||
                firstResp.second.contains("identity", ignoreCase = true)
            )
        val retryBody = if (dropPkOnRetry) buildPayload(includePk = false) else body

        val fallbackUrl = buildBaseRestUrl(table)?.build()
            ?: return@withContext SupabasePushResult(ok = false, table = table, errorDetail = "Invalid Supabase URL")
        val fallbackReq = Request.Builder()
            .url(fallbackUrl)
            .header("apikey", key)
            .header("Authorization", "Bearer $key")
            .header("Prefer", "return=representation")
            .post(retryBody.toRequestBody(jsonMedia))
            .build()

        val fallbackResp = runCatching {
            client.newCall(fallbackReq).execute().use { resp ->
                resp.code to resp.body?.string().orEmpty()
            }
        }.getOrNull()

        if (fallbackResp != null && fallbackResp.first in 200..299) {
            discoveredConversationsTable = table
            captureReturnedRemoteKey(thread.chatId, fallbackResp.second, pkCol)
            return@withContext SupabasePushResult(ok = true, table = table, httpCode = fallbackResp.first)
        }

        val errPair = fallbackResp ?: firstResp
        SupabasePushResult(
            ok = false,
            table = table,
            httpCode = errPair.first,
            errorDetail = parsePostgrestError(errPair.first, errPair.second)
        )
    }

    /**
     * Schema-aware single message insert. Inspects the remote messages table's actual columns
     * so it sends only the exact valid text column (`content` OR `text` OR `message`) and FK column.
     */
    suspend fun insertMessage(message: ChatMessageItem): Boolean = withContext(Dispatchers.IO) {
        val key = getSupabaseKey()
        if (!isConfigured()) return@withContext false

        val schema = discoverOpenApiSchema(key)
        val table = resolveMessagesTableForWrite(schema) ?: return@withContext false
        val cols = schema.columnsByTable[table].orEmpty()
        val colTypes = schema.columnTypesByTable[table].orEmpty()

        val fkCol = discoveredMessagesFkColumn?.takeIf { cols.isEmpty() || cols.contains(it) }
            ?: pickFirstColumn(cols, "chat_id", "conversation_id", "thread_id", "session_id", "task_id")
            ?: "chat_id"
        val fkType = colTypes[fkCol].orEmpty().lowercase()

        val rawRemoteKey = remoteKeyByChatId[message.chatId] ?: message.chatId.toString()
        val remoteChatVal: JsonElement = if (fkType.contains("uuid") || fkType.contains("text") || fkType.contains("char") || fkType.contains("string")) {
            JsonPrimitive(rawRemoteKey)
        } else {
            rawRemoteKey.toLongOrNull()?.let(::JsonPrimitive) ?: JsonPrimitive(rawRemoteKey)
        }

        val textCol = pickFirstColumn(cols, "content", "text", "message", "body") ?: "content"
        val roleCol = pickFirstColumn(cols, "role", "sender", "author") ?: "role"

        val payloadMap = buildMap<String, JsonElement> {
            put(fkCol, remoteChatVal)
            put(roleCol, JsonPrimitive(if (message.role == ChatRole.USER) "user" else "assistant"))
            put(textCol, JsonPrimitive(message.text))
            if (cols.isEmpty() || cols.contains("created_at")) {
                put("created_at", JsonPrimitive(message.createdAt))
            }
            if (!message.attachmentName.isNullOrBlank()) {
                val attCol = pickFirstColumn(cols, "attachment_name", "file_name")
                if (attCol != null) {
                    put(attCol, JsonPrimitive(message.attachmentName))
                }
            }
        }

        val url = buildBaseRestUrl(table)?.build() ?: return@withContext false
        val body = WindfaceJson.encodeToString(JsonObject(payloadMap))

        val req = Request.Builder()
            .url(url)
            .header("apikey", key)
            .header("Authorization", "Bearer $key")
            .header("Prefer", "return=minimal")
            .post(body.toRequestBody(jsonMedia))
            .build()

        val ok = runCatching {
            client.newCall(req).execute().use { resp -> resp.code in 200..299 }
        }.getOrDefault(false)

        if (ok) {
            discoveredMessagesTable = table
            discoveredMessagesFkColumn = fkCol
        }
        ok
    }

    /**
     * Pushes a complete local conversation and its messages to Supabase without duplicating
     * messages that are already stored remotely.
     */
    suspend fun pushConversationWithMessages(
        thread: ChatThreadItem,
        messages: List<ChatMessageItem>
    ): Boolean = pushConversationWithMessagesDetailed(thread, messages).ok

    suspend fun pushConversationWithMessagesDetailed(
        thread: ChatThreadItem,
        messages: List<ChatMessageItem>
    ): SupabasePushResult = withContext(Dispatchers.IO) {
        if (!isConfigured()) {
            return@withContext SupabasePushResult(ok = false, errorDetail = "SUPABASE_KEY not configured")
        }
        val schema = discoverOpenApiSchema(getSupabaseKey())
        val hasDedicatedConvTable = discoveredConversationsTable != null ||
            schema.tables.any { t ->
                val lower = t.lowercase()
                !lower.contains("message") && !lower.contains("login") && !lower.contains("vault") &&
                    (lower.contains("conv") || lower.contains("chat") || lower.contains("thread") || lower.contains("task"))
            }

        var convResult: SupabasePushResult? = null
        if (hasDedicatedConvTable || discoveredMessagesTable == null) {
            val res = upsertConversationDetailed(thread, messages)
            convResult = res
            if (!res.ok && discoveredMessagesTable == null) {
                return@withContext res
            }
        }

        if (messages.isEmpty()) {
            return@withContext convResult ?: SupabasePushResult(ok = true)
        }

        val msgTable = resolveMessagesTableForWrite(schema)
        if (msgTable == null) {
            return@withContext convResult ?: SupabasePushResult(ok = false, errorDetail = "No messages table found")
        }

        val existingRemote = fetchMessagesForConversation(thread.chatId)
        val existingKeys = existingRemote.messages
            .map { "${it.role.name}|${it.text.trim()}" }
            .toMutableSet()

        var anyMessageOk = existingRemote.messages.isNotEmpty()
        for (msg in messages) {
            val k = "${msg.role.name}|${msg.text.trim()}"
            if (existingKeys.add(k)) {
                if (insertMessage(msg)) {
                    anyMessageOk = true
                }
            } else {
                anyMessageOk = true
            }
        }

        if ((convResult?.ok == true) || anyMessageOk) {
            SupabasePushResult(ok = true, table = convResult?.table ?: msgTable)
        } else {
            convResult ?: SupabasePushResult(ok = false, table = msgTable, errorDetail = "Insert rejected by $msgTable (check RLS policies)")
        }
    }

    suspend fun deleteConversation(chatId: Long) = withContext(Dispatchers.IO) {
        val key = getSupabaseKey()
        if (!isConfigured()) return@withContext
        val schema = discoverOpenApiSchema(key)
        val table = resolveConversationsTableForWrite(schema)
        val cols = schema.columnsByTable[table].orEmpty()
        val pkCol = pickFirstColumn(cols, "chat_id", "conversation_id", "id", "thread_id", "session_id") ?: "chat_id"
        val remoteKey = getRemoteKeyForChat(chatId)
        val url = buildBaseRestUrl(table)
            ?.addQueryParameter(pkCol, "eq.$remoteKey")
            ?.build()
            ?: return@withContext

        val req = Request.Builder()
            .url(url)
            .header("apikey", key)
            .header("Authorization", "Bearer $key")
            .delete()
            .build()

        runCatching { client.newCall(req).execute().close() }
    }

    suspend fun upsertWebsiteLogin(login: WebsiteLoginItem) = withContext(Dispatchers.IO) {
        val key = getSupabaseKey()
        if (!isConfigured()) return@withContext

        val url = buildBaseRestUrl("windface_website_logins")
            ?.addQueryParameter("on_conflict", "domain")
            ?.build()
            ?: return@withContext

        val body = WindfaceJson.encodeToString(
            JsonObject(
                mapOf(
                    "domain" to JsonPrimitive(login.domain),
                    "site_name" to JsonPrimitive(login.siteName),
                    "category" to JsonPrimitive(login.category),
                    "auth_method" to JsonPrimitive(login.authMethod.wireName),
                    "login_url" to login.loginUrl.let(::JsonPrimitive),
                    "username" to login.username.let(::JsonPrimitive),
                    "email" to login.email.let(::JsonPrimitive),
                    "phone" to login.phone.let(::JsonPrimitive),
                    "password" to if (login.authMethod.wireName == "otp_only") JsonNull else JsonPrimitive(login.password),
                    "account_name" to login.accountName.let(::JsonPrimitive),
                    "user_id" to login.userId.let(::JsonPrimitive),
                    "notes" to login.notes.let(::JsonPrimitive),
                    "auto_relogin" to JsonPrimitive(login.autoRelogin),
                    "login_status" to JsonPrimitive(login.loginStatus.wireName),
                    "updated_at" to JsonPrimitive(login.lastActiveAt)
                )
            )
        )

        val req = Request.Builder()
            .url(url)
            .header("apikey", key)
            .header("Authorization", "Bearer $key")
            .header("Prefer", "resolution=merge-duplicates")
            .post(body.toRequestBody(jsonMedia))
            .build()

        runCatching { client.newCall(req).execute().close() }
    }

    suspend fun testConnection(): Result<String> = withContext(Dispatchers.IO) {
        if (!isConfigured()) {
            return@withContext Result.failure(IllegalStateException("SUPABASE_URL or SUPABASE_KEY is not configured"))
        }
        val res = fetchConversations(limit = 5)
        if (res.ok) {
            Result.success(res.statusMessage)
        } else {
            Result.failure(IllegalStateException(res.statusMessage))
        }
    }

    private fun resolveConversationsTableForWrite(schema: OpenApiSchemaInfo): String {
        discoveredConversationsTable?.let { return it }
        val preferred = listOf("windface_conversations", "conversations", "chats", "chat_sessions", "threads", "tasks", "sessions")
        for (p in preferred) {
            if (schema.tables.contains(p)) return p
        }
        schema.tables.firstOrNull { t ->
            val lower = t.lowercase()
            !lower.contains("message") && !lower.contains("login") && !lower.contains("vault") &&
                (lower.contains("conv") || lower.contains("chat") || lower.contains("thread") || lower.contains("task"))
        }?.let { return it }
        return "windface_conversations"
    }

    private fun resolveMessagesTableForWrite(schema: OpenApiSchemaInfo): String? {
        discoveredMessagesTable?.let { return it }
        val preferred = listOf("windface_messages", "windface_chat_messages", "conversation_messages", "chat_messages", "messages")
        for (p in preferred) {
            if (schema.tables.contains(p)) return p
        }
        schema.tables.firstOrNull { t ->
            val lower = t.lowercase()
            lower.contains("message") || lower.contains("msg")
        }?.let { return it }
        return if (schema.tables.isEmpty()) "windface_messages" else null
    }

    private fun pickFirstColumn(cols: Set<String>, vararg candidates: String): String? {
        if (cols.isEmpty()) return null
        return candidates.firstOrNull { cols.contains(it) }
    }

    private fun captureReturnedRemoteKey(chatId: Long, rawResponse: String, pkCol: String) {
        if (rawResponse.isBlank()) return
        val arr = runCatching { WindfaceJson.parseToJsonElement(rawResponse).jsonArray }.getOrNull() ?: return
        val obj = runCatching { arr.firstOrNull()?.jsonObject }.getOrNull() ?: return
        val returned = firstNonBlank(obj, pkCol, "chat_id", "id", "conversation_id", "thread_id") ?: return
        remoteKeyByChatId[chatId] = returned
    }

    // ---- Defensive JSON Parsing ----

    private fun parseConversationsPayload(rawJson: String): List<RemoteChatThread> {
        val arr = runCatching { WindfaceJson.parseToJsonElement(rawJson).jsonArray }.getOrNull()
            ?: return emptyList()

        val nowIso = WindfaceGuardrails.nowIso()
        return arr.mapNotNull { elem ->
            val obj = runCatching { elem.jsonObject }.getOrNull() ?: return@mapNotNull null

            val rawKey = firstNonBlank(obj, "chat_id", "id", "conversation_id", "thread_id", "task_id", "session_id", "uuid", "room_id", "session_key")
                ?: return@mapNotNull null
            val chatId = rawKey.toLongOrNull() ?: stablePositiveLongId(rawKey)

            val embedded = extractEmbeddedMessages(obj)
            val updatedAt = firstNonBlank(obj, "updated_at", "last_message_at", "created_at") ?: nowIso
            val createdAt = firstNonBlank(obj, "created_at", "updated_at") ?: updatedAt

            val rawTitle = firstNonBlank(obj, "title", "name", "subject", "topic")
            val fallbackTitle = embedded.firstOrNull { it.role == ChatRole.USER }?.text ?: "Chat"
            val title = WindfaceGuardrails.formatShortTaskTitle(
                raw = rawTitle ?: fallbackTitle,
                fallback = "Chat"
            )

            val rawPreview = firstNonBlank(obj, "preview", "last_message", "summary", "snippet")
            val preview = (rawPreview ?: embedded.lastOrNull()?.text?.take(90) ?: "").trim()

            val tag = firstNonBlank(obj, "tag", "category") ?: "General"
            val pinned = firstBoolean(obj, "pinned", "is_pinned") ?: false
            val customTitle = firstBoolean(obj, "custom_title") ?: (rawTitle != null)
            val msgCount = firstInt(obj, "message_count", "messages_count") ?: embedded.size

            RemoteChatThread(
                thread = ChatThreadItem(
                    chatId = chatId,
                    title = title,
                    preview = preview,
                    tag = tag,
                    pinned = pinned,
                    customTitle = customTitle,
                    messageCount = msgCount,
                    createdAt = createdAt,
                    updatedAt = updatedAt
                ),
                remoteKey = rawKey,
                embeddedMessages = embedded
            )
        }
    }

    private fun extractEmbeddedMessages(obj: JsonObject): List<RemoteChatMessage> {
        val candidate = obj["messages"] ?: obj["history"] ?: obj["chat_history"] ?: return emptyList()
        return when (candidate) {
            is JsonArray -> parseMessageElements(candidate)
            is JsonPrimitive -> {
                val str = candidate.contentOrNull?.trim().orEmpty()
                if (str.startsWith("[")) parseMessagesArray(str) else emptyList()
            }
            else -> emptyList()
        }
    }

    private fun parseMessagesArray(rawJson: String): List<RemoteChatMessage> {
        val arr = runCatching { WindfaceJson.parseToJsonElement(rawJson).jsonArray }.getOrNull()
            ?: return emptyList()
        return parseMessageElements(arr)
    }

    private fun parseMessageElements(arr: JsonArray): List<RemoteChatMessage> {
        val nowIso = WindfaceGuardrails.nowIso()
        return arr.mapNotNull { elem ->
            val obj = runCatching { elem.jsonObject }.getOrNull() ?: return@mapNotNull null
            val roleRaw = firstNonBlank(obj, "role", "sender", "author", "type").orEmpty().lowercase()
            val role = if (roleRaw == "user" || roleRaw == "human") ChatRole.USER else ChatRole.ASSISTANT
            val text = extractMessageText(obj).trim()
            if (text.isBlank()) return@mapNotNull null
            val createdAt = firstNonBlank(obj, "created_at", "timestamp", "sent_at") ?: nowIso
            val attachmentName = firstNonBlank(obj, "attachment_name", "file_name")
            RemoteChatMessage(
                role = role,
                text = text,
                attachmentName = attachmentName,
                createdAt = createdAt
            )
        }
    }

    private fun extractMessageText(obj: JsonObject): String {
        for (field in listOf("text", "content", "message", "body")) {
            val el = obj[field] ?: continue
            when (el) {
                is JsonPrimitive -> {
                    val str = el.contentOrNull?.trim().orEmpty()
                    if (str.isNotBlank()) return str
                }
                is JsonArray -> {
                    val joined = el.mapNotNull { block ->
                        val blockObj = runCatching { block.jsonObject }.getOrNull()
                        blockObj?.get("text")?.jsonPrimitive?.contentOrNull
                            ?: runCatching { block.jsonPrimitive.contentOrNull }.getOrNull()
                    }.joinToString("\n").trim()
                    if (joined.isNotBlank()) return joined
                }
                else -> Unit
            }
        }
        return ""
    }

    private fun firstNonBlank(obj: JsonObject, vararg keys: String): String? {
        for (k in keys) {
            val el = obj[k] ?: continue
            if (el is JsonNull) continue
            val prim = el as? JsonPrimitive ?: continue
            val value = prim.contentOrNull?.trim()
            if (!value.isNullOrBlank()) return value
        }
        return null
    }

    private fun firstBoolean(obj: JsonObject, vararg keys: String): Boolean? {
        for (k in keys) {
            val prim = obj[k] as? JsonPrimitive ?: continue
            prim.booleanOrNull?.let { return it }
            val lower = prim.contentOrNull?.lowercase()
            if (lower == "true" || lower == "1") return true
            if (lower == "false" || lower == "0") return false
        }
        return null
    }

    private fun firstInt(obj: JsonObject, vararg keys: String): Int? {
        for (k in keys) {
            val prim = obj[k] as? JsonPrimitive ?: continue
            prim.intOrNull?.let { return it }
            prim.longOrNull?.let { return it.toInt() }
        }
        return null
    }

    private fun stablePositiveLongId(rawKey: String): Long {
        val bytes = MessageDigest.getInstance("SHA-256").digest(rawKey.toByteArray(Charsets.UTF_8))
        var acc = 0L
        for (i in 0 until 8) {
            acc = (acc shl 8) or (bytes[i].toLong() and 0xFFL)
        }
        val positive = acc and Long.MAX_VALUE
        // Keep away from legacy showcase seed IDs 1001..1006
        return if (positive < 10_000L) positive + 10_000L else positive
    }

    companion object {
        private const val PREF_SUPABASE_URL = "SUPABASE_URL"
        private const val PREF_SUPABASE_KEY = "SUPABASE_KEY"
        private const val DEFAULT_PUBLIC_SUPABASE_URL = "https://cdhegveheydnzrxwoewi.supabase.co"
    }
}
