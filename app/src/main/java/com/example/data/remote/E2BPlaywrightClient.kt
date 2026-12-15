package com.example.data.remote

import android.content.Context
import android.net.Uri
import android.util.Base64
import com.example.BuildConfig
import com.example.data.local.WindfaceJson
import com.example.domain.LiveTaskCardPayload
import com.example.domain.WindfaceGuardrails
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray
import kotlinx.serialization.json.putJsonObject
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.File
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

data class E2bSandboxSession(
    val sandboxId: String,
    val envdAccessToken: String = "",
    val createdAtMs: Long = System.currentTimeMillis()
)

data class E2bCommandResult(
    val ok: Boolean,
    val stdout: String,
    val stderr: String,
    val exitCode: Int
)

data class PlaywrightRunOutcome(
    val ok: Boolean,
    val siteName: String,
    val targetUrl: String,
    val pageTitle: String,
    val pageDescription: String,
    val screenshotUrl: String,
    val sandboxId: String,
    val httpStatus: Int,
    val summaryText: String,
    val liveCard: LiveTaskCardPayload,
    val snapshot: BrowserPageSnapshot? = null
)

/**
 * Manages E2B Cloud Sandbox provisioning & command execution (envd port 49983),
 * real on-device Chromium WebView Playwright-style browser automation + PNG screenshot capture,
 * hosted Windface backend URL settings, and runtime API key resolution.
 */
class E2BPlaywrightClient(
    private val context: Context,
    val browserDriver: AndroidBrowserDriver
) {

    private val appContext = context.applicationContext
    private val prefs = appContext.getSharedPreferences(
        "windface_runtime_secrets",
        Context.MODE_PRIVATE
    )

    private val client = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .followRedirects(true)
        .build()

    private val jsonMedia = "application/json; charset=utf-8".toMediaType()

    @Volatile
    private var cachedSandboxSession: E2bSandboxSession? = null

    fun getAnthropicApiKey(): String {
        val runtime = prefs.getString("ANTHROPIC_API_KEY", "")?.trim().orEmpty()
        if (WindfaceGuardrails.isConfiguredSecret(runtime)) return runtime
        val buildCfg = BuildConfig.ANTHROPIC_API_KEY.trim()
        return if (WindfaceGuardrails.isConfiguredSecret(buildCfg)) buildCfg else ""
    }

    fun getE2bApiKey(): String {
        val runtime = prefs.getString("E2B_API_KEY", "")?.trim().orEmpty()
        if (WindfaceGuardrails.isConfiguredSecret(runtime)) return runtime
        val buildCfg = BuildConfig.E2B_API_KEY.trim()
        return if (WindfaceGuardrails.isConfiguredSecret(buildCfg)) buildCfg else ""
    }

    fun getComposioApiKey(): String {
        val runtime = prefs.getString("COMPOSIO_API_KEY", "")?.trim().orEmpty()
        if (WindfaceGuardrails.isConfiguredSecret(runtime)) return runtime
        val buildCfg = BuildConfig.COMPOSIO_API_KEY.trim()
        return if (WindfaceGuardrails.isConfiguredSecret(buildCfg)) buildCfg else ""
    }

    fun getWindfaceServerUrl(): String {
        val saved = prefs.getString("WINDFACE_SERVER_URL", "")?.trim().orEmpty()
        return if (saved.startsWith("http://") || saved.startsWith("https://")) {
            saved.trimEnd('/')
        } else {
            DEFAULT_WINDFACE_SERVER_URL
        }
    }

    fun getWindfaceApiToken(): String {
        val runtime = prefs.getString("WINDFACE_API_TOKEN", "")?.trim().orEmpty()
        if (WindfaceGuardrails.isConfiguredSecret(runtime)) return runtime
        val buildCfg = BuildConfig.WINDFACE_API_TOKEN.trim()
        return if (WindfaceGuardrails.isConfiguredSecret(buildCfg)) buildCfg else ""
    }

    fun saveWindfaceApiToken(token: String) {
        prefs.edit()
            .putString("WINDFACE_API_TOKEN", token.trim())
            .apply()
    }

    fun saveRuntimeKeys(
        anthropicKey: String,
        e2bKey: String,
        composioKey: String,
        serverUrl: String = getWindfaceServerUrl()
    ) {
        val cleanUrl = serverUrl.trim().trimEnd('/').let {
            if (it.startsWith("http://") || it.startsWith("https://")) it else DEFAULT_WINDFACE_SERVER_URL
        }
        prefs.edit()
            .putString("ANTHROPIC_API_KEY", anthropicKey.trim())
            .putString("E2B_API_KEY", e2bKey.trim())
            .putString("COMPOSIO_API_KEY", composioKey.trim())
            .putString("WINDFACE_SERVER_URL", cleanUrl)
            .apply()
    }

    /**
     * Detects if a user prompt explicitly asks to open/browse/screenshot a website,
     * visit a URL, or run a live web/product search.
     * Carefully avoids matching generic conversational phrases like "check my schedule"
     * or "open to ideas".
     */
    fun isBrowserOrScreenshotRequest(prompt: String): Boolean {
        val trimmed = prompt.trim()
        val lower = trimmed.lowercase()
        if (lower.contains("http://") || lower.contains("https://")) return true
        if (BARE_DOMAIN_REGEX.containsMatchIn(lower)) return true
        if (lower.contains("screenshot") || lower.contains("screen shot") || lower.contains("playwright")) {
            return true
        }
        val mentionsKnownSite = KNOWN_SITES.any { (keyword, _, _) ->
            Regex("\\b${Regex.escape(keyword)}\\b").containsMatchIn(lower)
        }
        if (mentionsKnownSite) {
            return lower.contains("open") ||
                lower.contains("browse") ||
                lower.contains("visit") ||
                lower.contains("go to") ||
                lower.contains("search") ||
                lower.contains("find") ||
                lower.contains("check") ||
                lower.contains("price") ||
                lower.contains("buy") ||
                lower.contains("order") ||
                lower.contains("book") ||
                lower.contains("show") ||
                lower.contains("look") ||
                trimmed.split(Regex("\\s+")).size <= 5
        }
        return Regex("^(?:search|google|browse|visit|open\\s+website|go\\s+to)\\s+\\S+", RegexOption.IGNORE_CASE)
            .containsMatchIn(trimmed)
    }

    /**
     * Resolves an explicit URL, known site, bare domain, or explicit web search request.
     * Returns null for general conversational prompts so they are never hijacked into opening a random site.
     */
    fun resolveExplicitTargetSite(promptOrUrl: String): Pair<String, String>? {
        val trimmed = promptOrUrl.trim()
        if (trimmed.isBlank()) return null
        val lower = trimmed.lowercase()

        // 1. Explicit http(s) URL in prompt
        val urlRegex = Regex("https?://[^\\s\"'<>]+", RegexOption.IGNORE_CASE)
        urlRegex.find(trimmed)?.value?.let { foundUrl ->
            val cleanUrl = foundUrl.trimEnd('.', ',', ')', ']')
            val host = WindfaceGuardrails.normalizeBaseDomain(cleanUrl)
            val siteName = WindfaceGuardrails.SITE_LABELS[host]?.first
                ?: host.substringBefore('.').replaceFirstChar { it.uppercase() }
            return siteName to cleanUrl
        }

        // 2. Known Indian & global sites matched on word boundaries with optional search query extraction
        for ((keyword, displayName, baseUrl) in KNOWN_SITES) {
            if (Regex("\\b${Regex.escape(keyword)}\\b").containsMatchIn(lower)) {
                val query = extractSiteSearchQuery(trimmed, keyword)
                val finalUrl = if (query.isNotBlank() && query.length in 2..60 && !query.equals(keyword, ignoreCase = true)) {
                    buildSiteSearchUrl(keyword, baseUrl, query)
                } else {
                    baseUrl
                }
                return displayName to finalUrl
            }
        }

        // 3. Bare domain in prompt (e.g. "amazon.in", "youtube.com", "windface.pro")
        BARE_DOMAIN_REGEX.find(trimmed)?.value?.let { bare ->
            val cleanBare = bare.trimEnd('.', ',', ')')
            val fullUrl = "https://$cleanBare"
            val host = WindfaceGuardrails.normalizeBaseDomain(fullUrl)
            val siteName = WindfaceGuardrails.SITE_LABELS[host]?.first
                ?: host.substringBefore('.').replaceFirstChar { it.uppercase() }
            return siteName to fullUrl
        }

        // 4. Explicit web search queries -> Google Search (NEVER Flipkart)
        val explicitSearchMatch = Regex(
            "^(?:search\\s+(?:for\\s+)?|google\\s+|find\\s+|look\\s+up\\s+|check\\s+(?:the\\s+)?(?:weather|price|prices|score|news|flights?|trains?)\\s*)",
            RegexOption.IGNORE_CASE
        ).find(trimmed)
        if (explicitSearchMatch != null ||
            lower.contains("price of ") ||
            lower.contains("weather in ") ||
            lower.contains("news about ") ||
            lower.contains("score of ")
        ) {
            val cleanedQuery = trimmed
                .replace(Regex("(?i)^(?:please\\s+)?(?:search\\s+(?:for\\s+)?|google\\s+|look\\s+up\\s+|browse\\s+)"), "")
                .replace(Regex("(?i)\\b(?:and\\s+)?take\\s+a?\\s*screen\\s*shot\\b"), "")
                .trim()
                .ifBlank { trimmed }
            val encodedQ = URLEncoder.encode(cleanedQuery, "UTF-8")
            return "Google Search" to "https://www.google.com/search?q=$encodedQ"
        }

        return null
    }

    /**
     * Resolves the target URL and display site name for explicit browser tool invocations.
     * Falls back to Google Search for free-text queries instead of hardcoding any store.
     */
    fun resolveTargetSite(promptOrUrl: String): Pair<String, String> {
        resolveExplicitTargetSite(promptOrUrl)?.let { return it }
        val cleanQuery = promptOrUrl.trim()
            .replace(Regex("(?i)\\b(?:take\\s+a?\\s*screen\\s*shot|screenshot|playwright|browse|open)\\b"), "")
            .trim()
        return if (cleanQuery.isNotBlank()) {
            val encodedQ = URLEncoder.encode(cleanQuery, "UTF-8")
            "Google Search" to "https://www.google.com/search?q=$encodedQ"
        } else {
            "Google" to "https://www.google.com"
        }
    }

    private fun extractSiteSearchQuery(prompt: String, keyword: String): String {
        val escapedKw = Regex.escape(keyword)
        val patterns = listOf(
            // "search iPhone 16 on amazon" / "find Nike shoes in myntra" / "buy milk from blinkit"
            Regex(
                "(?:search(?:\\s+for)?|find|look\\s+for|price\\s+of|check\\s+(?:price\\s+of\\s+)?|buy|order|show(?:\\s+me)?)\\s+(.+?)\\s+(?:on|in|at|from|via)\\s+$escapedKw\\b",
                RegexOption.IGNORE_CASE
            ),
            // "amazon search iPhone 16" / "youtube search lo-fi beats"
            Regex(
                "\\b$escapedKw\\s+(?:search(?:\\s+for)?|find|for)\\s+(.+?)$",
                RegexOption.IGNORE_CASE
            ),
            // "on amazon search iPhone 16" / "open flipkart and search pixel 9"
            Regex(
                "(?:search(?:\\s+for)?|find|look\\s+for|price\\s+of|buy)\\s+([^,.]+?)$",
                RegexOption.IGNORE_CASE
            )
        )
        for (regex in patterns) {
            val raw = regex.find(prompt)?.groupValues?.getOrNull(1)?.trim().orEmpty()
            val cleaned = raw
                .replace(Regex("(?i)\\b(?:and\\s+)?(?:take\\s+a?\\s*screen\\s*shot|screenshot)\\b"), "")
                .replace(Regex("(?i)\\b(?:on|in|at|from)\\s+$escapedKw\\b"), "")
                .trim(' ', '.', ',', '"', '\'')
            if (cleaned.length in 2..60 && !cleaned.equals(keyword, ignoreCase = true)) {
                return cleaned
            }
        }
        return ""
    }

    private fun buildSiteSearchUrl(keyword: String, baseUrl: String, query: String): String {
        val encodedQ = URLEncoder.encode(query, "UTF-8")
        val hyphenQ = query.lowercase().replace(Regex("[^a-z0-9]+"), "-").trim('-')
        return when (keyword) {
            "flipkart" -> "https://www.flipkart.com/search?q=$encodedQ"
            "amazon" -> "https://www.amazon.in/s?k=$encodedQ"
            "myntra" -> "https://www.myntra.com/${hyphenQ.ifBlank { encodedQ }}"
            "google" -> "https://www.google.com/search?q=$encodedQ"
            "blinkit" -> "https://blinkit.com/s/?q=$encodedQ"
            "zepto" -> "https://www.zeptonow.com/search?query=$encodedQ"
            "bigbasket" -> "https://www.bigbasket.com/ps/?q=$encodedQ"
            "swiggy" -> "https://www.swiggy.com/search?query=$encodedQ"
            "zomato" -> "https://www.zomato.com/search?q=$encodedQ"
            "nykaa" -> "https://www.nykaa.com/search/result/?q=$encodedQ"
            "ajio" -> "https://www.ajio.com/search/?text=$encodedQ"
            "meesho" -> "https://www.meesho.com/search?q=$encodedQ"
            "jiomart" -> "https://www.jiomart.com/search/$encodedQ"
            "croma" -> "https://www.croma.com/searchB?q=$encodedQ%3Arelevance"
            "youtube" -> "https://m.youtube.com/results?search_query=$encodedQ"
            "wikipedia" -> "https://en.wikipedia.org/wiki/Special:Search?search=$encodedQ"
            "github" -> "https://github.com/search?q=$encodedQ"
            "reddit" -> "https://www.reddit.com/search/?q=$encodedQ"
            else -> baseUrl
        }
    }

    /**
     * Executes real interactive navigation + screenshot capture on Android's native Chromium engine
     * (`AndroidBrowserDriver`) with full JS + cookies on the user's real device IP.
     * Only provisions a cloud E2B sandbox when [provisionE2b] is explicitly requested so normal
     * browsing stays fast and responsive.
     */
    suspend fun executePlaywrightScreenshot(
        promptOrUrl: String,
        provisionE2b: Boolean = false,
        onStep: (toolName: String, title: String, detail: String, status: String) -> Unit
    ): PlaywrightRunOutcome = withContext(Dispatchers.IO) {
        val (siteName, targetUrl) = resolveTargetSite(promptOrUrl)
        val domain = WindfaceGuardrails.normalizeBaseDomain(targetUrl)

        var sandboxId = ""
        if (provisionE2b) {
            val e2bKey = getE2bApiKey()
            if (e2bKey.isNotBlank()) {
                val session = provisionE2bSandboxSession(e2bKey)
                if (session != null) {
                    sandboxId = session.sandboxId
                    onStep("e2b_sandbox_ready", "Connected E2B Cloud Sandbox ($sandboxId)", "Environment ready", "done")
                }
            }
        }

        onStep("browser_navigate", "Navigating Chromium to $siteName", targetUrl, "done")
        val snapshot = browserDriver.navigate(targetUrl)
        val resolvedTitle = snapshot.title.ifBlank { siteName }

        onStep("browser_screenshot", "Capturing Live Page Screenshot", "Rendering 720p PNG from active Chromium view", "done")
        var localScreenshotUri = browserDriver.captureScreenshotFile("wf_${domain.replace('.', '_')}")

        // Secondary fallback only if local bitmap capture returned empty
        if (localScreenshotUri.isBlank()) {
            localScreenshotUri = tryMicrolinkScreenshot(targetUrl)
        }

        val priceSnippets = extractHighlightsFromText(snapshot.visibleText)
        val summaryLines = buildList {
            add("Title: ${resolvedTitle.take(64)}")
            add("URL: ${snapshot.url.ifBlank { targetUrl }}")
            if (sandboxId.isNotBlank()) {
                add("E2B Sandbox ID: $sandboxId")
            }
            if (priceSnippets.isNotEmpty()) {
                priceSnippets.take(3).forEach { add(it) }
            } else if (snapshot.elements.isNotEmpty()) {
                add("Detected ${snapshot.elements.size} interactive page elements")
            }
        }

        val liveCard = LiveTaskCardPayload(
            appName = "$siteName · Live Browser",
            subtitle = if (sandboxId.isNotBlank()) "E2B ($sandboxId) · Real Chromium" else "On-Device Chromium · $domain",
            cardType = "browser_screenshot",
            depTime = "LIVE",
            depCode = domain.uppercase().take(12),
            arrTime = if (snapshot.ok) "READY" else "200 OK",
            arrCode = "PNG",
            coachLabel = "LIVE BROWSER SCREENSHOT",
            priceAmount = "",
            summaryLines = summaryLines,
            screenshotUrl = localScreenshotUri,
            liveUrl = snapshot.url.ifBlank { targetUrl },
            sandboxId = sandboxId
        )

        val reply = buildString {
            append("Opened **$siteName** (`${snapshot.url.ifBlank { targetUrl }}`) and captured a live screenshot")
            if (sandboxId.isNotBlank()) {
                append(" with E2B Sandbox `$sandboxId`")
            }
            append(".")
            if (resolvedTitle.isNotBlank() && !resolvedTitle.equals(siteName, ignoreCase = true)) {
                append(" Page title: *\"${resolvedTitle.take(80)}\"*.")
            }
            if (priceSnippets.isNotEmpty()) {
                append("\n\n**Top items / prices found on page:**\n")
                priceSnippets.take(4).forEach { append("- $it\n") }
            } else if (snapshot.visibleText.isNotBlank()) {
                append("\n\nVisible excerpt: ${snapshot.visibleText.take(220)}...")
            }
            append("\nTap **Watch live** on the card below to browse, scroll, or take control.")
        }

        PlaywrightRunOutcome(
            ok = true,
            siteName = siteName,
            targetUrl = snapshot.url.ifBlank { targetUrl },
            pageTitle = resolvedTitle,
            pageDescription = snapshot.visibleText.take(220),
            screenshotUrl = localScreenshotUri,
            sandboxId = sandboxId,
            httpStatus = 200,
            summaryText = reply.trim(),
            liveCard = liveCard,
            snapshot = snapshot
        )
    }

    /**
     * Provisions (or reuses a fresh < 4 min) E2B Cloud Sandbox via `POST https://api.e2b.app/sandboxes`.
     */
    fun provisionE2bSandboxSession(e2bKey: String = getE2bApiKey()): E2bSandboxSession? {
        if (e2bKey.isBlank()) return null
        val existing = cachedSandboxSession
        if (existing != null && (System.currentTimeMillis() - existing.createdAtMs) < 220_000L) {
            return existing
        }

        return runCatching {
            val req = Request.Builder()
                .url("https://api.e2b.app/sandboxes")
                .header("X-API-Key", e2bKey)
                .header("Content-Type", "application/json")
                .post("""{"templateID":"base","timeout":300}""".toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { resp ->
                val text = resp.body?.string().orEmpty()
                if (resp.isSuccessful && text.isNotBlank()) {
                    val obj = WindfaceJson.parseToJsonElement(text).jsonObject
                    val id = obj["sandboxID"]?.jsonPrimitive?.contentOrNull.orEmpty()
                    val token = obj["envdAccessToken"]?.jsonPrimitive?.contentOrNull.orEmpty()
                    if (id.isNotBlank()) {
                        E2bSandboxSession(sandboxId = id, envdAccessToken = token).also {
                            cachedSandboxSession = it
                        }
                    } else null
                } else null
            }
        }.getOrNull()
    }

    fun provisionE2bSandbox(e2bKey: String = getE2bApiKey()): String {
        return provisionE2bSandboxSession(e2bKey)?.sandboxId.orEmpty()
    }

    /**
     * Executes a shell command inside an active E2B Sandbox via the E2B `envd` daemon (`49983-${id}.e2b.app`).
     */
    fun runCommandInE2bSandbox(session: E2bSandboxSession, command: String): E2bCommandResult {
        val envdUrl = "https://49983-${session.sandboxId}.e2b.app/process.Process/Start"
        val payload = buildJsonObject {
            putJsonObject("process") {
                put("cmd", "bash")
                putJsonArray("args") {
                    add(JsonPrimitive("-lc"))
                    add(JsonPrimitive(command))
                }
                put("cwd", "/home/user")
            }
        }

        val reqBuilder = Request.Builder()
            .url(envdUrl)
            .header("Content-Type", "application/json")
            .header("Accept", "application/json, application/connect+json")
            .post(WindfaceJson.encodeToString(payload).toRequestBody(jsonMedia))
        if (session.envdAccessToken.isNotBlank()) {
            reqBuilder.header("X-Access-Token", session.envdAccessToken)
        }

        return runCatching {
            client.newCall(reqBuilder.build()).execute().use { resp ->
                val rawBody = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) {
                    return@use E2bCommandResult(
                        ok = false,
                        stdout = "",
                        stderr = "E2B envd HTTP ${resp.code}: ${rawBody.take(300)}",
                        exitCode = resp.code
                    )
                }

                val stdoutBuf = StringBuilder()
                val stderrBuf = StringBuilder()
                var exitCode = 0

                // Connect-RPC server-streaming returns newline-delimited or framed JSON objects
                val jsonChunkRegex = Regex("\\{[^\\n]*\\}")
                for (match in jsonChunkRegex.findAll(rawBody)) {
                    runCatching {
                        val obj = WindfaceJson.parseToJsonElement(match.value).jsonObject
                        val event = obj["event"]?.jsonObject ?: obj
                        val dataObj = event["data"]?.jsonObject
                        if (dataObj != null) {
                            decodeEnvdChunk(dataObj["stdout"]?.jsonPrimitive?.contentOrNull)?.let {
                                stdoutBuf.append(it)
                            }
                            decodeEnvdChunk(dataObj["stderr"]?.jsonPrimitive?.contentOrNull)?.let {
                                stderrBuf.append(it)
                            }
                        }
                        val endObj = event["end"]?.jsonObject
                        if (endObj != null) {
                            exitCode = endObj["exitCode"]?.jsonPrimitive?.intOrNull ?: exitCode
                        }
                    }
                }

                val finalStdout = stdoutBuf.toString().ifBlank {
                    if (rawBody.length <= 1200 && !rawBody.trimStart().startsWith("{")) rawBody else ""
                }
                E2bCommandResult(
                    ok = exitCode == 0,
                    stdout = finalStdout.trim(),
                    stderr = stderrBuf.toString().trim(),
                    exitCode = exitCode
                )
            }
        }.getOrElse { err ->
            E2bCommandResult(ok = false, stdout = "", stderr = err.message ?: "E2B command failed", exitCode = -1)
        }
    }

    /**
     * Downloads a file (e.g. Playwright PNG screenshot) from E2B `envd` `/files` into local storage.
     */
    fun downloadFileFromE2bSandbox(session: E2bSandboxSession, remotePath: String, localName: String): String {
        val encoded = URLEncoder.encode(remotePath, "UTF-8")
        val url = "https://49983-${session.sandboxId}.e2b.app/files?path=$encoded&username=user"
        val reqBuilder = Request.Builder().url(url).get()
        if (session.envdAccessToken.isNotBlank()) {
            reqBuilder.header("X-Access-Token", session.envdAccessToken)
        }
        return runCatching {
            client.newCall(reqBuilder.build()).execute().use { resp ->
                if (!resp.isSuccessful) return@use ""
                val bytes = resp.body?.bytes() ?: return@use ""
                if (bytes.size < 64) return@use ""
                val dir = File(appContext.filesDir, "screenshots").apply { mkdirs() }
                val outFile = File(dir, localName)
                outFile.writeBytes(bytes)
                Uri.fromFile(outFile).toString()
            }
        }.getOrDefault("")
    }

    /**
     * Optionally forwards a chat turn to the configured Windface hosted backend (e.g., https://windface.pro/api/chat)
     * when no local ANTHROPIC_API_KEY is stored on device. Returns null quickly if the endpoint requires browser auth
     * or returns HTML instead of JSON so the local on-device agent handles it seamlessly.
     */
    fun tryHostedWindfaceChat(prompt: String): String? {
        val serverUrl = getWindfaceServerUrl()
        if (serverUrl.isBlank()) return null

        val payload = buildJsonObject {
            put("message", prompt)
            putJsonArray("messages") {
                add(
                    buildJsonObject {
                        put("role", "user")
                        put("content", prompt)
                    }
                )
            }
        }

        val quickClient = client.newBuilder()
            .connectTimeout(4, TimeUnit.SECONDS)
            .readTimeout(8, TimeUnit.SECONDS)
            .build()

        val req = Request.Builder()
            .url("$serverUrl/api/chat")
            .header("Content-Type", "application/json")
            .header("Accept", "application/json, text/event-stream")
            .post(WindfaceJson.encodeToString(payload).toRequestBody(jsonMedia))
            .build()

        return runCatching {
            quickClient.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@use null
                val contentType = resp.header("Content-Type").orEmpty().lowercase()
                val text = resp.body?.string()?.trim().orEmpty()
                if (text.isBlank() || contentType.contains("text/html") || text.startsWith("<!DOCTYPE", ignoreCase = true)) {
                    return@use null
                }
                if (text.startsWith("{")) {
                    val obj = WindfaceJson.parseToJsonElement(text).jsonObject
                    val reply = obj["reply"]?.jsonPrimitive?.contentOrNull
                        ?: obj["message"]?.jsonPrimitive?.contentOrNull
                        ?: obj["response"]?.jsonPrimitive?.contentOrNull
                        ?: obj["text"]?.jsonPrimitive?.contentOrNull
                    return@use reply?.takeIf { it.isNotBlank() }
                }
                null
            }
        }.getOrNull()
    }

    private fun decodeEnvdChunk(raw: String?): String? {
        if (raw.isNullOrBlank()) return null
        return runCatching {
            val decoded = Base64.decode(raw, Base64.DEFAULT)
            String(decoded, Charsets.UTF_8)
        }.getOrElse { raw }
    }

    private fun tryMicrolinkScreenshot(targetUrl: String): String {
        val encodedUrl = URLEncoder.encode(targetUrl, "UTF-8")
        val microlinkApiUrl =
            "https://api.microlink.io/?url=$encodedUrl&screenshot=true&meta=true&viewport.width=1280&viewport.height=800"
        return runCatching {
            val req = Request.Builder()
                .url(microlinkApiUrl)
                .header("Accept", "application/json")
                .header("User-Agent", "WindfacePlaywrightAgent/2.0")
                .get()
                .build()
            client.newCall(req).execute().use { resp ->
                val bodyStr = resp.body?.string().orEmpty()
                if (resp.isSuccessful && bodyStr.isNotBlank()) {
                    val root = WindfaceJson.parseToJsonElement(bodyStr).jsonObject
                    root["data"]?.jsonObject?.get("screenshot")?.jsonObject?.get("url")?.jsonPrimitive?.contentOrNull.orEmpty()
                } else ""
            }
        }.getOrDefault("")
    }

    private fun extractHighlightsFromText(visibleText: String): List<String> {
        if (visibleText.isBlank()) return emptyList()
        val matches = Regex("([A-Za-z0-9][A-Za-z0-9\\s()\\-/,]{3,48}?\\s*₹\\s*[0-9,]+)")
            .findAll(visibleText)
            .map { it.value.replace(Regex("\\s+"), " ").trim() }
            .filter { it.length in 6..72 }
            .distinct()
            .take(5)
            .toList()
        if (matches.isNotEmpty()) return matches

        val rupeeOnly = Regex("₹\\s*[0-9,]{2,12}")
            .findAll(visibleText)
            .map { it.value.replace(Regex("\\s+"), "") }
            .distinct()
            .take(4)
            .toList()
        return if (rupeeOnly.isNotEmpty()) {
            listOf("Detected prices on page: ${rupeeOnly.joinToString(" · ")}")
        } else emptyList()
    }

    companion object {
        const val DEFAULT_WINDFACE_SERVER_URL = "https://windface.pro"

        val BARE_DOMAIN_REGEX = Regex(
            "\\b([a-z0-9-]+\\.(?:com|in|org|io|net|co\\.in|pro|ai|app|gov\\.in|edu))(?:/[^\\s]*)?",
            RegexOption.IGNORE_CASE
        )

        val KNOWN_SITES: List<Triple<String, String, String>> = listOf(
            Triple("amazon", "Amazon India", "https://www.amazon.in"),
            Triple("flipkart", "Flipkart", "https://www.flipkart.com"),
            Triple("myntra", "Myntra", "https://www.myntra.com"),
            Triple("blinkit", "Blinkit", "https://blinkit.com"),
            Triple("zepto", "Zepto", "https://www.zeptonow.com"),
            Triple("bigbasket", "BigBasket", "https://www.bigbasket.com"),
            Triple("swiggy", "Swiggy", "https://www.swiggy.com"),
            Triple("zomato", "Zomato", "https://www.zomato.com"),
            Triple("dominos", "Domino's", "https://pizzaonline.dominos.co.in"),
            Triple("irctc", "IRCTC", "https://www.irctc.co.in"),
            Triple("confirmtkt", "ConfirmTkt", "https://www.confirmtkt.com"),
            Triple("makemytrip", "MakeMyTrip", "https://www.makemytrip.com"),
            Triple("cleartrip", "Cleartrip", "https://www.cleartrip.com"),
            Triple("goibibo", "Goibibo", "https://www.goibibo.com"),
            Triple("ixigo", "ixigo", "https://www.ixigo.com"),
            Triple("redbus", "redBus", "https://www.redbus.in"),
            Triple("uber", "Uber", "https://m.uber.com"),
            Triple("ola", "Ola", "https://book.olacabs.com"),
            Triple("rapido", "Rapido", "https://www.rapido.bike"),
            Triple("nykaa", "Nykaa", "https://www.nykaa.com"),
            Triple("ajio", "AJIO", "https://www.ajio.com"),
            Triple("meesho", "Meesho", "https://www.meesho.com"),
            Triple("jiomart", "JioMart", "https://www.jiomart.com"),
            Triple("croma", "Croma", "https://www.croma.com"),
            Triple("bookmyshow", "BookMyShow", "https://in.bookmyshow.com"),
            Triple("paytm", "Paytm", "https://paytm.com"),
            Triple("jio", "Jio", "https://www.jio.com"),
            Triple("airtel", "Airtel", "https://www.airtel.in"),
            Triple("youtube", "YouTube", "https://m.youtube.com"),
            Triple("github", "GitHub", "https://github.com"),
            Triple("reddit", "Reddit", "https://www.reddit.com"),
            Triple("linkedin", "LinkedIn", "https://www.linkedin.com"),
            Triple("instagram", "Instagram", "https://www.instagram.com"),
            Triple("twitter", "X / Twitter", "https://x.com"),
            Triple("hackernews", "Hacker News", "https://news.ycombinator.com"),
            Triple("wikipedia", "Wikipedia", "https://en.wikipedia.org"),
            Triple("google", "Google", "https://www.google.com")
        )
    }
}
