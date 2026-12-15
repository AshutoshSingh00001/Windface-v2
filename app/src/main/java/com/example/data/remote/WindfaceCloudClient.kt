package com.example.data.remote

import android.content.Context
import com.example.data.local.WindfaceJson
import com.example.domain.AgentMemoryState
import com.example.domain.AgentNudgeItem
import com.example.domain.AgentStepItem
import com.example.domain.AskUserPrompt
import com.example.domain.AuthMethod
import com.example.domain.ChatMessageItem
import com.example.domain.ChatRole
import com.example.domain.ChatThreadItem
import com.example.domain.CheckoutBreakdownLine
import com.example.domain.CheckoutBreakdownPayload
import com.example.domain.IntegrationItem
import com.example.domain.LiveTaskCardPayload
import com.example.domain.LoginStatus
import com.example.domain.NudgeFrequency
import com.example.domain.NudgeStatus
import com.example.domain.NudgeType
import com.example.domain.ProactiveCheckInLog
import com.example.domain.ProactiveConfig
import com.example.domain.UpiPayload
import com.example.domain.WebsiteLoginItem
import com.example.domain.WindfaceGuardrails
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.isActive
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.longOrNull
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray
import okhttp3.Call
import okhttp3.Interceptor
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.BufferedReader
import java.io.InputStreamReader
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference

data class CloudChatSnapshot(
    val ok: Boolean,
    val chatId: Long,
    val primaryChatId: Long,
    val sandboxId: String,
    val isRunning: Boolean,
    val activeTask: String,
    val latestStatus: String,
    val pendingQuestion: String,
    val pendingAskUser: AskUserPrompt?,
    val liveUrl: String,
    val liveSteps: List<AgentStepItem>,
    val messages: List<ChatMessageItem>,
    val threads: List<ChatThreadItem>,
    val errorMessage: String? = null
)

data class CloudSendResult(
    val ok: Boolean,
    val chatId: Long,
    val message: String,
    val errorDetail: String? = null
)

data class CloudThreadCreateResult(
    val ok: Boolean,
    val thread: ChatThreadItem?,
    val threads: List<ChatThreadItem> = emptyList()
)

data class CloudNudgesSync(
    val nudges: List<AgentNudgeItem>,
    val proactiveConfig: ProactiveConfig?
)

sealed interface CloudSseEvent {
    data class Step(val step: AgentStepItem) : CloudSseEvent
    data class Status(val status: String, val isRunning: Boolean) : CloudSseEvent
    data class LiveUrl(val liveUrl: String, val sandboxId: String) : CloudSseEvent
    data class AskUser(val prompt: AskUserPrompt) : CloudSseEvent
    data class UpiQr(val payload: UpiPayload, val caption: String) : CloudSseEvent
    data class CheckoutBreakdown(val payload: CheckoutBreakdownPayload) : CloudSseEvent
    data class Photo(val imageDataUrl: String, val caption: String, val siteName: String) : CloudSseEvent
    data class Message(val role: String, val text: String, val createdAt: String) : CloudSseEvent
    data class Done(val isRunning: Boolean = false) : CloudSseEvent
}

/**
 * Direct 100% E2B Cloud client for the live Windface-v2 backend (default: https://windface.pro).
 * Talks exclusively to /api/dashboard/ endpoints so chat execution, E2B Cloud browser + Oxylabs
 * residential proxy, live VNC streaming, SSE updates, mobile viewport sizing, threads, logins,
 * memory, integrations, and nudges stay cleanly in sync with Windface Web.
 */
class WindfaceCloudClient(
    private val context: Context,
    private val serverUrlProvider: () -> String,
    private val apiTokenProvider: () -> String = { "" }
) {
    private val authInterceptor = Interceptor { chain ->
        val reqBuilder = chain.request().newBuilder()
        val token = apiTokenProvider().trim()
        if (token.isNotBlank()) {
            reqBuilder.header("Authorization", "Bearer $token")
        }
        val response = chain.proceed(reqBuilder.build())
        if (response.code == 401) {
            lastAuthRejected = true
        } else if (response.isSuccessful) {
            lastAuthRejected = false
        }
        response
    }

    private val client = OkHttpClient.Builder()
        .addInterceptor(authInterceptor)
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(45, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .followRedirects(true)
        .build()

    // Dedicated long-lived SSE client: server sends 20s heartbeats, so 60s read timeout
    // cleanly keeps idle streams alive while detecting genuinely stalled sockets.
    private val streamClient = OkHttpClient.Builder()
        .addInterceptor(authInterceptor)
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .followRedirects(true)
        .build()

    @Volatile
    var lastAuthRejected: Boolean = false
        private set

    private val jsonMedia = "application/json; charset=utf-8".toMediaType()

    fun baseUrl(): String {
        val raw = serverUrlProvider().trim().trimEnd('/')
        return if (raw.startsWith("http://") || raw.startsWith("https://")) raw else DEFAULT_BASE_URL
    }

    suspend fun fetchDashboardChat(chatId: Long? = null): CloudChatSnapshot? = withContext(Dispatchers.IO) {
        val query = if (chatId != null && chatId > 0L) "?chatId=$chatId" else ""
        val root = getJson("${baseUrl()}/api/dashboard/chat$query") ?: return@withContext null

        val resolvedChatId = root.longVal("chatId") ?: chatId ?: 0L
        val primaryChatId = root.longVal("primaryChatId") ?: resolvedChatId
        val sandboxId = root.strVal("sandboxId")
        val isRunning = root.boolVal("isRunning") ?: false
        val activeTask = root.strVal("activeTask")
        val latestStatus = root.strVal("latestStatus")
        val pendingQuestion = root.strVal("pendingQuestion")
        val rawLiveUrl = root.strVal("liveUrl")
        val normalizedLiveUrl = WindfaceGuardrails.normalizeE2bVncUrl(rawLiveUrl, sandboxId)

        val liveStepLogs = root["liveStepLogs"]?.asArrayOrNull().orEmpty().mapIndexedNotNull { idx, el ->
            val raw = el.asPrimitiveString().trim()
            if (raw.isBlank()) null
            else AgentStepItem(
                id = "cloud_step_$idx",
                toolName = "cloud_e2b",
                title = sanitizeCloudStepText(raw),
                detail = "",
                status = if (isRunning && idx == (root["liveStepLogs"]?.asArrayOrNull()?.lastIndex ?: -1)) "running" else "done"
            )
        }

        val pendingAskUser = root["pendingAskUser"]?.asObjectOrNull()?.let { obj ->
            parseAskUserObject(obj)
        }

        val threads = root["threads"]?.asArrayOrNull().orEmpty().mapNotNull { el ->
            parseThreadObject(el.asObjectOrNull())
        }

        val richEvents = root["richEvents"]?.asArrayOrNull().orEmpty().mapNotNull { it.asObjectOrNull() }
        val rawMessages = root["messages"]?.asArrayOrNull().orEmpty().mapNotNull { it.asObjectOrNull() }

        val enrichedMessages = buildEnrichedMessages(
            chatId = resolvedChatId,
            rawMessages = rawMessages,
            richEvents = richEvents,
            pendingAskUser = pendingAskUser,
            sandboxId = sandboxId,
            liveUrl = normalizedLiveUrl,
            activeTask = activeTask
        )

        CloudChatSnapshot(
            ok = true,
            chatId = resolvedChatId,
            primaryChatId = primaryChatId,
            sandboxId = sandboxId,
            isRunning = isRunning,
            activeTask = activeTask,
            latestStatus = sanitizeCloudStepText(latestStatus),
            pendingQuestion = pendingQuestion,
            pendingAskUser = pendingAskUser,
            liveUrl = normalizedLiveUrl,
            liveSteps = liveStepLogs,
            messages = enrichedMessages,
            threads = threads
        )
    }

    suspend fun sendMessage(
        chatId: Long,
        text: String,
        stealthMode: Boolean = false,
        viewport: String = "mobile",
        imageDataUrl: String? = null,
        imageMimeType: String? = null,
        imageName: String? = null
    ): CloudSendResult = withContext(Dispatchers.IO) {
        val payload = buildJsonObject {
            if (chatId > 0L) put("chatId", chatId)
            put("text", text)
            put("stealthMode", stealthMode)
            if (viewport.isNotBlank()) put("viewport", viewport)
            if (!imageDataUrl.isNullOrBlank()) {
                put("imageDataUrl", imageDataUrl)
                put("fileDataUrl", imageDataUrl)
            }
            if (!imageMimeType.isNullOrBlank()) {
                put("imageMimeType", imageMimeType)
                put("fileMimeType", imageMimeType)
            }
            if (!imageName.isNullOrBlank()) {
                put("imageName", imageName)
                put("fileName", imageName)
            }
        }
        val res = postJson("${baseUrl()}/api/dashboard/chat/send", payload)
            ?: return@withContext CloudSendResult(
                ok = false,
                chatId = chatId,
                message = if (lastAuthRejected) {
                    "Unauthorized (401). Set your Cloud Access Token in Workspace Preferences."
                } else {
                    "Could not reach Windface Cloud (${baseUrl()})."
                },
                errorDetail = if (lastAuthRejected) "Missing or invalid Bearer token" else "Network or server connection failed"
            )
        val ok = res.boolVal("ok") ?: false
        val err = res.strVal("error").takeIf { it.isNotBlank() }
        CloudSendResult(
            ok = ok,
            chatId = res.longVal("chatId") ?: chatId,
            message = res.strVal("message").ifBlank { err ?: "Sent to Windface Cloud." },
            errorDetail = err
        )
    }

    suspend fun setViewport(
        chatId: Long? = null,
        mode: String = "mobile",
        width: Int = 430,
        height: Int = 900
    ): Boolean = withContext(Dispatchers.IO) {
        val cleanMode = if (mode.equals("desktop", ignoreCase = true)) "desktop" else "mobile"
        val res = postJson(
            "${baseUrl()}/api/dashboard/chat/viewport",
            buildJsonObject {
                if (chatId != null && chatId > 0L) put("chatId", chatId)
                put("mode", cleanMode)
                put("width", width.coerceIn(320, 1920))
                put("height", height.coerceIn(480, 1440))
            }
        )
        res?.boolVal("ok") == true
    }

    suspend fun stopChat(chatId: Long? = null): Boolean = withContext(Dispatchers.IO) {
        val res = postJson(
            "${baseUrl()}/api/dashboard/chat/stop",
            buildJsonObject {
                if (chatId != null && chatId > 0L) put("chatId", chatId)
            }
        )
        res?.boolVal("ok") == true
    }

    /**
     * Streams real-time SSE events from GET /api/dashboard/chat/stream?chatId=...
     * Cleans up the OkHttp Call and response reader deterministically on cancellation or disconnect.
     * Returns true if the stream connected (even if terminated via Done), false if failed to open.
     */
    suspend fun streamChatEvents(
        chatId: Long,
        callHolder: AtomicReference<Call?>,
        onEvent: suspend (CloudSseEvent) -> Unit
    ): Boolean = withContext(Dispatchers.IO) {
        val query = if (chatId > 0L) "?chatId=$chatId" else ""
        val req = Request.Builder()
            .url("${baseUrl()}/api/dashboard/chat/stream$query")
            .header("Accept", "text/event-stream")
            .header("Cache-Control", "no-cache")
            .header("User-Agent", "WindfaceAndroid/2.1")
            .get()
            .build()

        val call = streamClient.newCall(req)
        callHolder.set(call)
        var connected = false
        try {
            call.execute().use { resp ->
                if (!resp.isSuccessful) {
                    return@withContext false
                }
                connected = true
                val body = resp.body ?: return@withContext true
                BufferedReader(InputStreamReader(body.byteStream(), Charsets.UTF_8)).use { reader ->
                    var eventName = ""
                    val dataBuilder = StringBuilder()

                    suspend fun dispatchBufferedEvent(): Boolean {
                        val rawData = dataBuilder.toString().trim()
                        val evtType = eventName.trim()
                        eventName = ""
                        dataBuilder.clear()
                        if (rawData.isBlank() && evtType.isBlank()) return true

                        val parsedList = parseSsePayload(evtType, rawData)
                        for (ev in parsedList) {
                            onEvent(ev)
                            if (ev is CloudSseEvent.Done) {
                                return false
                            }
                        }
                        return true
                    }

                    while (currentCoroutineContext().isActive) {
                        val line = reader.readLine() ?: break
                        when {
                            line.startsWith(":") -> {
                                // 20s SSE heartbeat / comment — ignore
                            }
                            line.isEmpty() -> {
                                val shouldContinue = dispatchBufferedEvent()
                                if (!shouldContinue) break
                            }
                            line.startsWith("event:") -> {
                                eventName = line.removePrefix("event:").trim()
                            }
                            line.startsWith("data:") -> {
                                if (dataBuilder.isNotEmpty()) dataBuilder.append('\n')
                                dataBuilder.append(line.removePrefix("data:").trimStart())
                            }
                        }
                    }
                }
            }
            connected
        } catch (_: Exception) {
            connected
        } finally {
            callHolder.compareAndSet(call, null)
            runCatching { call.cancel() }
        }
    }

    suspend fun createNewThread(title: String? = null): CloudThreadCreateResult = withContext(Dispatchers.IO) {
        val body = buildJsonObject {
            if (!title.isNullOrBlank()) put("title", title)
        }
        val res = postJson("${baseUrl()}/api/dashboard/chat/new", body)
            ?: return@withContext CloudThreadCreateResult(ok = false, thread = null)
        val ok = res.boolVal("ok") ?: false
        val thread = res["thread"]?.asObjectOrNull()?.let { parseThreadObject(it) }
        val threads = res["threads"]?.asArrayOrNull().orEmpty().mapNotNull { parseThreadObject(it.asObjectOrNull()) }
        CloudThreadCreateResult(ok = ok, thread = thread, threads = threads)
    }

    suspend fun switchThread(chatId: Long): Boolean = withContext(Dispatchers.IO) {
        val res = postJson(
            "${baseUrl()}/api/dashboard/chat/switch",
            buildJsonObject { put("chatId", chatId) }
        )
        res?.boolVal("ok") == true
    }

    suspend fun renameThread(chatId: Long, title: String): Boolean = withContext(Dispatchers.IO) {
        val res = postJson(
            "${baseUrl()}/api/dashboard/chat/rename",
            buildJsonObject {
                put("chatId", chatId)
                put("title", title)
            }
        )
        res?.boolVal("ok") == true
    }

    suspend fun togglePinThread(chatId: Long): Boolean = withContext(Dispatchers.IO) {
        val res = postJson(
            "${baseUrl()}/api/dashboard/chat/pin",
            buildJsonObject { put("chatId", chatId) }
        )
        res?.boolVal("ok") == true
    }

    suspend fun deleteThread(chatId: Long): Long? = withContext(Dispatchers.IO) {
        val res = postJson(
            "${baseUrl()}/api/dashboard/chat/delete",
            buildJsonObject { put("chatId", chatId) }
        ) ?: return@withContext null
        if (res.boolVal("ok") == true) res.longVal("activeChatId") else null
    }

    suspend fun fetchLatestScreenshot(chatId: Long?, force: Boolean = false): String? = withContext(Dispatchers.IO) {
        val params = buildList {
            if (chatId != null && chatId > 0L) add("chatId=$chatId")
            if (force) add("force=1")
        }.joinToString("&")
        val suffix = if (params.isNotBlank()) "?$params" else ""
        val res = getJson("${baseUrl()}/api/dashboard/chat/screenshot$suffix") ?: return@withContext null
        res.strVal("imageDataUrl").takeIf { it.startsWith("data:image/", ignoreCase = true) || it.startsWith("http") }
    }

    // ---- Workspace Sync (Logins, Integrations, Memory, Nudges) ----

    suspend fun fetchLogins(): List<WebsiteLoginItem>? = withContext(Dispatchers.IO) {
        val root = getJson("${baseUrl()}/api/dashboard/logins") ?: return@withContext null
        val arr = root["logins"]?.asArrayOrNull() ?: return@withContext null
        arr.mapNotNull { el ->
            val obj = el.asObjectOrNull() ?: return@mapNotNull null
            val domain = obj.strVal("domain")
            if (domain.isBlank()) return@mapNotNull null
            val statusWire = obj.strVal("loginStatus").lowercase()
            val status = LoginStatus.entries.find { it.wireName == statusWire } ?: LoginStatus.LOGGED_IN
            val methodWire = obj.strVal("authMethod").lowercase()
            val method = AuthMethod.entries.find { it.wireName == methodWire } ?: AuthMethod.SESSION
            WebsiteLoginItem(
                domain = domain,
                siteName = obj.strVal("siteName").ifBlank { domain },
                category = obj.strVal("category").ifBlank { "Website Login" },
                loginStatus = status,
                accountHint = obj.strVal("accountHint"),
                cookieCount = obj.intVal("cookieCount") ?: 0,
                authCookies = obj["authCookies"]?.asArrayOrNull().orEmpty().map { it.asPrimitiveString() }.filter { it.isNotBlank() },
                hasLocalStorage = obj.boolVal("hasLocalStorage") ?: false,
                lastActiveAt = obj.strVal("lastActiveAt").ifBlank { WindfaceGuardrails.nowIso() },
                revokedAt = obj.strVal("revokedAt").takeIf { it.isNotBlank() },
                authMethod = method,
                username = obj.strVal("username"),
                email = obj.strVal("email"),
                phone = obj.strVal("phone"),
                hasPassword = obj.boolVal("hasPassword") ?: false,
                accountName = obj.strVal("accountName"),
                userId = obj.strVal("userId"),
                loginUrl = obj.strVal("loginUrl"),
                notes = obj.strVal("notes"),
                autoRelogin = obj.boolVal("autoRelogin") ?: true,
                storedInSupabase = obj.boolVal("storedInSupabase") ?: true
            )
        }
    }

    suspend fun saveLogin(item: WebsiteLoginItem): Boolean = withContext(Dispatchers.IO) {
        val res = postJson(
            "${baseUrl()}/api/dashboard/logins/save",
            buildJsonObject {
                put("domain", item.domain)
                put("siteName", item.siteName)
                put("category", item.category)
                put("authMethod", item.authMethod.wireName)
                put("loginUrl", item.loginUrl)
                put("username", item.username)
                put("email", item.email)
                put("phone", item.phone)
                if (item.password.isNotBlank()) put("password", item.password)
                put("notes", item.notes)
                put("autoRelogin", item.autoRelogin)
            }
        )
        res?.boolVal("ok") == true
    }

    suspend fun revokeLogin(domain: String): Boolean = withContext(Dispatchers.IO) {
        postJson(
            "${baseUrl()}/api/dashboard/logins/revoke",
            buildJsonObject { put("domain", domain) }
        )?.boolVal("ok") == true
    }

    suspend fun dismissLogin(domain: String): Boolean = withContext(Dispatchers.IO) {
        postJson(
            "${baseUrl()}/api/dashboard/logins/dismiss",
            buildJsonObject { put("domain", domain) }
        )?.boolVal("ok") == true
    }

    suspend fun fetchIntegrations(): List<IntegrationItem>? = withContext(Dispatchers.IO) {
        val root = getJson("${baseUrl()}/api/dashboard/integrations") ?: return@withContext null
        val arr = root["integrations"]?.asArrayOrNull() ?: return@withContext null
        arr.mapNotNull { el ->
            val obj = el.asObjectOrNull() ?: return@mapNotNull null
            val id = obj.strVal("id")
            if (id.isBlank()) return@mapNotNull null
            val statusStr = obj.strVal("status").lowercase()
            IntegrationItem(
                id = id,
                provider = obj.strVal("provider").ifBlank { "composio" },
                name = obj.strVal("name").ifBlank { id },
                category = obj.strVal("category").ifBlank { "Apps" },
                authMode = obj.strVal("authMode").ifBlank { "OAUTH2" },
                domain = obj.strVal("domain"),
                iconUrl = obj.strVal("iconUrl").ifBlank { obj.strVal("fallbackIconUrl") },
                description = obj.strVal("description"),
                scopes = obj["scopes"]?.asArrayOrNull().orEmpty().map { it.asPrimitiveString() }.filter { it.isNotBlank() },
                authUrl = obj.strVal("authUrl"),
                isConnected = statusStr == "connected" || statusStr == "active",
                connectedAccount = obj.strVal("connectedAccount").takeIf { it.isNotBlank() },
                connectedAccountId = obj.strVal("connectedAccountId").takeIf { it.isNotBlank() },
                connectedAt = obj.strVal("connectedAt").takeIf { it.isNotBlank() },
                actionCount = obj.intVal("actionCount") ?: 0
            )
        }
    }

    suspend fun initiateIntegration(appId: String): ComposioConnectResult? = withContext(Dispatchers.IO) {
        val res = postJson(
            "${baseUrl()}/api/dashboard/integrations/initiate",
            buildJsonObject { put("appId", appId) }
        ) ?: return@withContext null
        val redirectUrl = res.strVal("redirectUrl").ifBlank { res.strVal("authUrl") }.takeIf { it.isNotBlank() }
        val ok = res.boolVal("ok") == true || redirectUrl != null
        ComposioConnectResult(
            ok = ok,
            status = res.strVal("status").ifBlank { if (ok) "initiated" else "error" },
            redirectUrl = redirectUrl,
            connectedAccountId = res.strVal("connectedAccountId").takeIf { it.isNotBlank() },
            message = res.strVal("message").ifBlank {
                if (redirectUrl != null) "Opening OAuth connection for $appId..." else res.strVal("error").ifBlank { "Could not connect $appId." }
            }
        )
    }

    suspend fun disconnectIntegration(appId: String): Boolean = withContext(Dispatchers.IO) {
        postJson(
            "${baseUrl()}/api/dashboard/integrations/disconnect",
            buildJsonObject { put("appId", appId) }
        )?.boolVal("ok") == true
    }

    suspend fun executeIntegrationAction(
        appId: String,
        actionSlug: String,
        argsJson: String
    ): ComposioExecuteResult? = withContext(Dispatchers.IO) {
        val parsedArgs = runCatching {
            WindfaceJson.parseToJsonElement(argsJson.ifBlank { "{}" }).jsonObject
        }.getOrElse { buildJsonObject { } }
        val res = postJson(
            "${baseUrl()}/api/dashboard/integrations/execute",
            buildJsonObject {
                put("appId", appId)
                put("actionSlug", actionSlug)
                put("arguments", parsedArgs)
            }
        ) ?: return@withContext null
        val ok = res.boolVal("ok") == true
        ComposioExecuteResult(
            ok = ok,
            actionSlug = actionSlug,
            responseSummary = res.strVal("summary").ifBlank { res["result"]?.toString() ?: res.toString() }.take(1200),
            error = res.strVal("error").takeIf { it.isNotBlank() }
        )
    }

    suspend fun fetchMemory(): AgentMemoryState? = withContext(Dispatchers.IO) {
        val root = getJson("${baseUrl()}/api/dashboard/memory") ?: return@withContext null
        if (root.boolVal("ok") == false) return@withContext null
        AgentMemoryState(
            content = root.strVal("memory"),
            updatedAt = root.strVal("updatedAt").ifBlank { WindfaceGuardrails.nowIso() }
        )
    }

    suspend fun saveMemory(content: String): Boolean = withContext(Dispatchers.IO) {
        postJson(
            "${baseUrl()}/api/dashboard/memory",
            buildJsonObject { put("memory", content) }
        )?.boolVal("ok") == true
    }

    suspend fun clearMemory(): Boolean = withContext(Dispatchers.IO) {
        postJson("${baseUrl()}/api/dashboard/memory/clear", buildJsonObject { })?.boolVal("ok") == true
    }

    suspend fun fetchNudges(): CloudNudgesSync? = withContext(Dispatchers.IO) {
        val root = getJson("${baseUrl()}/api/dashboard/nudges") ?: return@withContext null
        val nudges = root["nudges"]?.asArrayOrNull().orEmpty().mapNotNull { el ->
            val obj = el.asObjectOrNull() ?: return@mapNotNull null
            val id = obj.strVal("id")
            if (id.isBlank()) return@mapNotNull null
            val typeWire = obj.strVal("nudgeType").lowercase()
            val freqWire = obj.strVal("frequency").lowercase()
            val statusWire = obj.strVal("status").lowercase()
            AgentNudgeItem(
                id = id,
                title = obj.strVal("title").ifBlank { "Nudge" },
                instruction = obj.strVal("instruction"),
                nudgeType = NudgeType.entries.find { it.wireName == typeWire } ?: NudgeType.RECURRING,
                frequency = NudgeFrequency.entries.find { it.wireName == freqWire } ?: NudgeFrequency.DAILY,
                daysOfWeek = obj["daysOfWeek"]?.asArrayOrNull().orEmpty().mapNotNull { it.jsonPrimitive.intOrNull },
                timesOfDay = obj["timesOfDay"]?.asArrayOrNull().orEmpty().map { it.asPrimitiveString() }.filter { it.isNotBlank() }.ifEmpty { listOf("09:00") },
                scheduledAt = obj.strVal("scheduledAt").takeIf { it.isNotBlank() },
                scheduledDateLabel = obj.strVal("scheduledDateLabel").takeIf { it.isNotBlank() },
                category = obj.strVal("category").ifBlank { "Daily Routine" },
                status = NudgeStatus.entries.find { it.wireName == statusWire } ?: NudgeStatus.ACTIVE,
                completedAt = obj.strVal("completedAt").takeIf { it.isNotBlank() },
                lastRunAt = obj.strVal("lastRunAt").takeIf { it.isNotBlank() },
                lastRunSummary = obj.strVal("lastRunSummary").takeIf { it.isNotBlank() },
                runCount = obj.intVal("runCount") ?: 0,
                createdBy = obj.strVal("createdBy").ifBlank { "user" },
                createdAt = obj.strVal("createdAt").ifBlank { WindfaceGuardrails.nowIso() },
                updatedAt = obj.strVal("updatedAt").ifBlank { WindfaceGuardrails.nowIso() }
            )
        }
        val proObj = root["proactiveConfig"]?.asObjectOrNull()
        val proactive = proObj?.let { p ->
            val logs = p["recentLogs"]?.asArrayOrNull().orEmpty().mapNotNull { el ->
                val l = el.asObjectOrNull() ?: return@mapNotNull null
                ProactiveCheckInLog(
                    id = l.strVal("id").ifBlank { "pro_${System.currentTimeMillis()}" },
                    slot = l.strVal("slot").ifBlank { "morning" },
                    dateKey = l.strVal("dateKey"),
                    sentAt = l.strVal("sentAt").ifBlank { WindfaceGuardrails.nowIso() },
                    message = l.strVal("message"),
                    contextSources = l["contextSources"]?.asArrayOrNull().orEmpty().map { it.asPrimitiveString() },
                    actionSuggested = l.strVal("actionSuggested").takeIf { it.isNotBlank() }
                )
            }
            ProactiveConfig(
                enabled = p.boolVal("enabled") ?: true,
                lastEvaluatedAt = p.strVal("lastEvaluatedAt").takeIf { it.isNotBlank() },
                lastProactiveSentAt = p.strVal("lastProactiveSentAt").takeIf { it.isNotBlank() },
                recentLogs = logs
            )
        }
        CloudNudgesSync(nudges = nudges, proactiveConfig = proactive)
    }

    suspend fun saveNudge(item: AgentNudgeItem): Boolean = withContext(Dispatchers.IO) {
        postJson(
            "${baseUrl()}/api/dashboard/nudges",
            buildJsonObject {
                put("id", item.id)
                put("title", item.title)
                put("instruction", item.instruction)
                put("nudgeType", item.nudgeType.wireName)
                put("frequency", item.frequency.wireName)
                putJsonArray("daysOfWeek") { item.daysOfWeek.forEach { add(JsonPrimitive(it)) } }
                putJsonArray("timesOfDay") { item.timesOfDay.forEach { add(JsonPrimitive(it)) } }
                item.scheduledAt?.let { put("scheduledAt", it) }
                item.scheduledDateLabel?.let { put("scheduledDateLabel", it) }
                put("category", item.category)
                put("status", item.status.wireName)
            }
        )?.boolVal("ok") == true
    }

    suspend fun toggleNudge(id: String): Boolean = withContext(Dispatchers.IO) {
        postJson("${baseUrl()}/api/dashboard/nudges/toggle", buildJsonObject { put("id", id) })?.boolVal("ok") == true
    }

    suspend fun deleteNudge(id: String): Boolean = withContext(Dispatchers.IO) {
        postJson("${baseUrl()}/api/dashboard/nudges/delete", buildJsonObject { put("id", id) })?.boolVal("ok") == true
    }

    suspend fun runNudgeNow(id: String): Boolean = withContext(Dispatchers.IO) {
        postJson("${baseUrl()}/api/dashboard/nudges/run", buildJsonObject { put("id", id) })?.boolVal("ok") == true
    }

    suspend fun triggerProactiveCheck(): Boolean = withContext(Dispatchers.IO) {
        postJson("${baseUrl()}/api/dashboard/nudges/proactive-check", buildJsonObject { })?.boolVal("ok") == true
    }

    suspend fun setProactiveConfig(enabled: Boolean): Boolean = withContext(Dispatchers.IO) {
        postJson(
            "${baseUrl()}/api/dashboard/nudges/proactive-config",
            buildJsonObject { put("enabled", enabled) }
        )?.boolVal("ok") == true
    }

    // ---- Internal Enrichment & JSON Helpers ----

    private data class PendingCloudImage(
        val dataUrl: String,
        val caption: String,
        val siteName: String
    )

    private fun buildEnrichedMessages(
        chatId: Long,
        rawMessages: List<JsonObject>,
        richEvents: List<JsonObject>,
        pendingAskUser: AskUserPrompt?,
        sandboxId: String,
        liveUrl: String,
        activeTask: String
    ): List<ChatMessageItem> {
        // 1. Index tool-result items by toolCallId so tool calls get crisp human-readable outcomes
        val toolResultByCallId = mutableMapOf<String, String>()
        for (obj in rawMessages) {
            val contentEl = obj["content"] ?: continue
            val arr = contentEl.asArrayOrNull() ?: continue
            for (el in arr) {
                val item = el.asObjectOrNull() ?: continue
                if (item.strVal("type") == "tool-result") {
                    val callId = item.strVal("toolCallId")
                    if (callId.isBlank()) continue
                    val outputEl = item["output"]
                    val outText = when (outputEl) {
                        is JsonPrimitive -> outputEl.contentOrNull.orEmpty()
                        is JsonObject -> outputEl.strVal("value").ifBlank { outputEl.strVal("text") }
                        else -> ""
                    }.trim()
                    if (outText.isNotBlank()) {
                        toolResultByCallId[callId] = sanitizeCloudStepText(outText)
                    }
                }
            }
        }

        val result = mutableListOf<ChatMessageItem>()
        val pendingTurnSteps = mutableListOf<AgentStepItem>()
        var pendingTurnImage: PendingCloudImage? = null
        var lastNavigatedSite = ""
        var stepCounter = 0

        fun flushPendingImageOnly(createdAt: String) {
            val img = pendingTurnImage ?: return
            val site = img.siteName.ifBlank { lastNavigatedSite }.ifBlank { "Browser view" }
            val caption = sanitizeUserVisibleText(img.caption)
            val card = LiveTaskCardPayload(
                appName = site,
                subtitle = caption.take(72),
                cardType = "browser_screenshot",
                screenshotUrl = img.dataUrl,
                liveUrl = liveUrl,
                sandboxId = sandboxId,
                summaryLines = listOfNotNull(caption.takeIf { it.isNotBlank() }),
                requiresManualAction = WindfaceGuardrails.requiresManualBrowserAction(caption)
            )
            result.add(
                ChatMessageItem(
                    id = 0L,
                    chatId = chatId,
                    role = ChatRole.ASSISTANT,
                    text = "",
                    steps = pendingTurnSteps.toList(),
                    liveCard = card,
                    createdAt = createdAt
                )
            )
            pendingTurnSteps.clear()
            pendingTurnImage = null
        }

        for ((idx, obj) in rawMessages.withIndex()) {
            val roleStr = obj.strVal("role").lowercase()
            if (roleStr == "tool" || roleStr == "system") continue

            val createdAt = obj.strVal("created_at").ifBlank { WindfaceGuardrails.nowIso() }
            val contentEl = obj["content"]

            if (roleStr == "user") {
                // If previous turn ended with an orphan image and no final assistant text, flush it cleanly
                if (pendingTurnImage != null) {
                    flushPendingImageOnly(createdAt)
                }
                pendingTurnSteps.clear()
                pendingTurnImage = null

                var userText = ""
                var attachmentName: String? = null
                when (contentEl) {
                    is JsonPrimitive -> userText = contentEl.contentOrNull.orEmpty().trim()
                    is JsonArray -> {
                        val texts = mutableListOf<String>()
                        for (el in contentEl) {
                            val item = el.asObjectOrNull() ?: continue
                            when (item.strVal("type")) {
                                "text" -> item.strVal("text").trim().takeIf { it.isNotBlank() }?.let { texts.add(it) }
                                "image", "user_image", "file" -> {
                                    if (attachmentName == null) {
                                        attachmentName = item.strVal("fileName").ifBlank { item.strVal("name") }.ifBlank { "Shared image" }
                                    }
                                }
                            }
                        }
                        userText = texts.joinToString("\n").trim()
                    }
                    else -> {}
                }
                if (userText.isBlank() && attachmentName == null) continue
                result.add(
                    ChatMessageItem(
                        id = obj.longVal("id") ?: (idx + 1L),
                        chatId = chatId,
                        role = ChatRole.USER,
                        text = userText,
                        attachmentName = attachmentName,
                        createdAt = createdAt
                    )
                )
                continue
            }

            // Assistant message: handle both plain string AND structured JsonArray content blocks
            if (contentEl is JsonArray) {
                val textParts = mutableListOf<String>()
                val reasoningParts = mutableListOf<String>()
                var hasNonFinishToolCall = false
                var finishSummary = ""

                for (el in contentEl) {
                    val item = el.asObjectOrNull() ?: continue
                    when (item.strVal("type")) {
                        "reasoning" -> {
                            item.strVal("text").trim().takeIf { it.isNotBlank() }?.let { reasoningParts.add(it) }
                        }
                        "text" -> {
                            item.strVal("text").trim().takeIf { it.isNotBlank() }?.let { textParts.add(it) }
                        }
                        "assistant_image" -> {
                            val dataUrl = item.strVal("dataUrl").ifBlank { item.strVal("url") }
                            if (dataUrl.isNotBlank()) {
                                val caption = item.strVal("caption").trim()
                                val detected = detectSiteName(caption).ifBlank { lastNavigatedSite }
                                pendingTurnImage = PendingCloudImage(
                                    dataUrl = dataUrl,
                                    caption = caption,
                                    siteName = detected
                                )
                            }
                        }
                        "tool-call" -> {
                            val toolName = item.strVal("toolName")
                            val inputObj = item["input"]?.asObjectOrNull() ?: item["args"]?.asObjectOrNull()
                            val callId = item.strVal("toolCallId")
                            val toolRes = toolResultByCallId[callId].orEmpty()

                            if (toolName == "finish") {
                                val rawSum = inputObj?.strVal("summary")?.trim().orEmpty()
                                if (rawSum.isNotBlank()) {
                                    finishSummary = if (rawSum == "Captured and sent the requested browser screenshot.") {
                                        "Here is a fresh look at the page for you!"
                                    } else rawSum
                                }
                            } else {
                                hasNonFinishToolCall = true
                                val navUrl = inputObj?.strVal("url").orEmpty()
                                if (navUrl.isNotBlank() && !WindfaceGuardrails.isInternalInfraUrl(navUrl)) {
                                    val host = runCatching {
                                        android.net.Uri.parse(navUrl).host?.removePrefix("www.")
                                    }.getOrNull().orEmpty()
                                    val friendly = detectSiteName(host).ifBlank { host.substringBefore(".").replaceFirstChar { it.uppercase() } }
                                    if (friendly.isNotBlank()) lastNavigatedSite = friendly
                                }
                                val (stepTitle, stepDetail) = formatHumanToolStep(toolName, inputObj, toolRes)
                                if (stepTitle.isNotBlank()) {
                                    val isErr = toolRes.startsWith("Error", ignoreCase = true)
                                    pendingTurnSteps.add(
                                        AgentStepItem(
                                            id = "hist_step_${stepCounter++}",
                                            toolName = toolName.ifBlank { "action" },
                                            title = stepTitle,
                                            detail = stepDetail,
                                            status = if (isErr) "error" else "done"
                                        )
                                    )
                                }
                            }
                        }
                    }
                }

                // Add concise reasoning step if present alongside tool calls
                val combinedReasoning = reasoningParts.joinToString(" ").trim()
                if (combinedReasoning.isNotBlank() && hasNonFinishToolCall) {
                    val firstSentence = combinedReasoning
                        .split(Regex("(?<=[.!?])\\s+|\\n+"))
                        .map { it.trim() }
                        .firstOrNull { it.length >= 8 }
                        .orEmpty()
                    if (firstSentence.isNotBlank()) {
                        val cleanTitle = sanitizeCloudStepText(
                            if (firstSentence.length > 110) firstSentence.take(107) + "..." else firstSentence
                        )
                        pendingTurnSteps.add(
                            0.coerceAtMost(pendingTurnSteps.size),
                            AgentStepItem(
                                id = "hist_think_${stepCounter++}",
                                toolName = "reasoning",
                                title = cleanTitle,
                                detail = "",
                                status = "done"
                            )
                        )
                    }
                }

                // Add narration text as a step if paired with tool calls, otherwise render as visible assistant text
                val visibleText = when {
                    finishSummary.isNotBlank() -> sanitizeUserVisibleText(finishSummary)
                    !hasNonFinishToolCall && textParts.isNotEmpty() -> sanitizeUserVisibleText(textParts.joinToString("\n"))
                    else -> {
                        val narration = textParts.joinToString(" ").trim()
                        if (narration.length in 4..160 && !narration.startsWith("[") && !narration.startsWith("{")) {
                            pendingTurnSteps.add(
                                AgentStepItem(
                                    id = "hist_note_${stepCounter++}",
                                    toolName = "agent_status",
                                    title = sanitizeCloudStepText(narration),
                                    detail = "",
                                    status = "done"
                                )
                            )
                        }
                        ""
                    }
                }

                if (visibleText.isNotBlank()) {
                    val extractedUpi = WindfaceGuardrails.extractFirstUpiUri(visibleText)?.let { WindfaceGuardrails.parseUpiDetails(it) }
                    val breakdown = WindfaceGuardrails.parseCheckoutBreakdown(visibleText, extractedUpi?.payeeName.orEmpty())
                    val attachedCard = pendingTurnImage?.let { img ->
                        val site = img.siteName.ifBlank { lastNavigatedSite }.ifBlank { "Screenshot" }
                        val caption = sanitizeUserVisibleText(img.caption)
                        LiveTaskCardPayload(
                            appName = site,
                            subtitle = caption.take(72),
                            cardType = "browser_screenshot",
                            screenshotUrl = img.dataUrl,
                            liveUrl = liveUrl,
                            sandboxId = sandboxId,
                            summaryLines = listOfNotNull(caption.takeIf { it.isNotBlank() }),
                            requiresManualAction = WindfaceGuardrails.requiresManualBrowserAction("$visibleText $caption")
                        )
                    }
                    result.add(
                        ChatMessageItem(
                            id = obj.longVal("id") ?: (idx + 1L),
                            chatId = chatId,
                            role = ChatRole.ASSISTANT,
                            text = visibleText,
                            steps = pendingTurnSteps.toList(),
                            liveCard = attachedCard,
                            checkoutBreakdown = breakdown,
                            upiPayload = extractedUpi,
                            createdAt = createdAt
                        )
                    )
                    pendingTurnSteps.clear()
                    pendingTurnImage = null
                }
            } else {
                val rawContent = obj.strVal("content").trim()
                val content = sanitizeUserVisibleText(rawContent)
                if (content.isBlank()) continue
                val extractedUpi = WindfaceGuardrails.extractFirstUpiUri(content)?.let { WindfaceGuardrails.parseUpiDetails(it) }
                val breakdown = WindfaceGuardrails.parseCheckoutBreakdown(content, extractedUpi?.payeeName.orEmpty())
                val attachedCard = pendingTurnImage?.let { img ->
                    val site = img.siteName.ifBlank { lastNavigatedSite }.ifBlank { "Screenshot" }
                    val caption = sanitizeUserVisibleText(img.caption)
                    LiveTaskCardPayload(
                        appName = site,
                        subtitle = caption.take(72),
                        cardType = "browser_screenshot",
                        screenshotUrl = img.dataUrl,
                        liveUrl = liveUrl,
                        sandboxId = sandboxId,
                        summaryLines = listOfNotNull(caption.takeIf { it.isNotBlank() }),
                        requiresManualAction = WindfaceGuardrails.requiresManualBrowserAction("$content $caption")
                    )
                }
                result.add(
                    ChatMessageItem(
                        id = obj.longVal("id") ?: (idx + 1L),
                        chatId = chatId,
                        role = ChatRole.ASSISTANT,
                        text = content,
                        steps = pendingTurnSteps.toList(),
                        liveCard = attachedCard,
                        checkoutBreakdown = breakdown,
                        upiPayload = extractedUpi,
                        createdAt = createdAt
                    )
                )
                pendingTurnSteps.clear()
                pendingTurnImage = null
            }
        }

        // Flush any trailing image captured without a follow-up text message
        if (pendingTurnImage != null) {
            flushPendingImageOnly(WindfaceGuardrails.nowIso())
        }

        // Attach richEvents (upi_qr, photo, checkout_breakdown) onto matching/latest assistant message
        val latestPhotoEvent = richEvents.lastOrNull { it.strVal("type") == "photo" && it.strVal("imageDataUrl").isNotBlank() }
        val latestUpiEvent = richEvents.lastOrNull { it.strVal("type") == "upi_qr" && it.strVal("upiUri").isNotBlank() }
        val latestBreakdownEvent = richEvents.lastOrNull { it.strVal("type") == "checkout_breakdown" }
        val structuredBreakdown = parseCheckoutBreakdownObject(latestBreakdownEvent)

        if (structuredBreakdown != null) {
            val lastAssistantIdx = result.indexOfLast { it.role == ChatRole.ASSISTANT }
            if (lastAssistantIdx >= 0) {
                result[lastAssistantIdx] = result[lastAssistantIdx].copy(
                    checkoutBreakdown = structuredBreakdown
                )
            } else {
                result.add(
                    ChatMessageItem(
                        chatId = chatId,
                        role = ChatRole.ASSISTANT,
                        text = "",
                        checkoutBreakdown = structuredBreakdown,
                        createdAt = latestBreakdownEvent?.strVal("createdAt")?.ifBlank { WindfaceGuardrails.nowIso() }
                            ?: WindfaceGuardrails.nowIso()
                    )
                )
            }
        }

        if (latestUpiEvent != null) {
            val rawUri = latestUpiEvent.strVal("upiUri")
            val parsed = WindfaceGuardrails.parseUpiDetails(rawUri)
            val upi = UpiPayload(
                upiUri = rawUri,
                payeeName = latestUpiEvent.strVal("payeeName").ifBlank { parsed?.payeeName ?: "Verified Merchant" },
                payeeVpa = latestUpiEvent.strVal("payeeVpa").ifBlank { parsed?.payeeVpa.orEmpty() },
                amount = latestUpiEvent.strVal("amount").ifBlank { parsed?.amount.orEmpty() }
            )
            val lastAssistantIdx = result.indexOfLast { it.role == ChatRole.ASSISTANT }
            if (lastAssistantIdx >= 0) {
                val target = result[lastAssistantIdx]
                result[lastAssistantIdx] = target.copy(
                    upiPayload = upi,
                    checkoutBreakdown = target.checkoutBreakdown
                        ?: structuredBreakdown
                        ?: WindfaceGuardrails.parseCheckoutBreakdown(target.text, upi.payeeName)
                )
            } else {
                result.add(
                    ChatMessageItem(
                        chatId = chatId,
                        role = ChatRole.ASSISTANT,
                        text = sanitizeUserVisibleText(latestUpiEvent.strVal("caption")).ifBlank { "Ready for instant UPI checkout." },
                        checkoutBreakdown = structuredBreakdown,
                        upiPayload = upi,
                        createdAt = latestUpiEvent.strVal("createdAt").ifBlank { WindfaceGuardrails.nowIso() }
                    )
                )
            }
        }

        if (latestPhotoEvent != null) {
            val imgUrl = latestPhotoEvent.strVal("imageDataUrl")
            val photoCreatedAt = latestPhotoEvent.strVal("createdAt")
            val alreadyAttached = result.any { it.liveCard?.screenshotUrl == imgUrl }
            val lastUserCreatedAt = result.lastOrNull { it.role == ChatRole.USER }?.createdAt.orEmpty()
            val isStaleBeforeLastUserTurn = photoCreatedAt.isNotBlank() &&
                lastUserCreatedAt.isNotBlank() &&
                photoCreatedAt < lastUserCreatedAt

            if (!alreadyAttached && !isStaleBeforeLastUserTurn) {
                val rawCaption = latestPhotoEvent.strVal("caption")
                val cleanCaption = sanitizeUserVisibleText(rawCaption)
                val lastAssistantIdx = result.indexOfLast { it.role == ChatRole.ASSISTANT }
                val contextText = if (lastAssistantIdx >= 0) "${result[lastAssistantIdx].text} $cleanCaption" else "$activeTask $cleanCaption"
                val detectedSite = lastNavigatedSite
                    .ifBlank { detectSiteName(cleanCaption) }
                    .ifBlank { "Screenshot" }
                val needsManual = WindfaceGuardrails.requiresManualBrowserAction(contextText)
                val liveCard = LiveTaskCardPayload(
                    appName = detectedSite,
                    subtitle = cleanCaption.take(72),
                    cardType = "browser_screenshot",
                    screenshotUrl = imgUrl,
                    liveUrl = liveUrl,
                    sandboxId = sandboxId,
                    summaryLines = listOfNotNull(cleanCaption.takeIf { it.isNotBlank() }),
                    requiresManualAction = needsManual
                )
                if (lastAssistantIdx >= 0 && result[lastAssistantIdx].liveCard == null) {
                    result[lastAssistantIdx] = result[lastAssistantIdx].copy(liveCard = liveCard)
                } else if (lastAssistantIdx < 0) {
                    result.add(
                        ChatMessageItem(
                            chatId = chatId,
                            role = ChatRole.ASSISTANT,
                            text = cleanCaption,
                            liveCard = liveCard,
                            createdAt = photoCreatedAt.ifBlank { WindfaceGuardrails.nowIso() }
                        )
                    )
                }
            }
        }

        // Attach pendingAskUser inline as a normal assistant chat bubble (no separate modal!)
        if (pendingAskUser != null && pendingAskUser.question.isNotBlank()) {
            val cleanQuestion = sanitizeUserVisibleText(pendingAskUser.question)
            val cleanAsk = pendingAskUser.copy(question = cleanQuestion)
            val lastAssistantIdx = result.indexOfLast { it.role == ChatRole.ASSISTANT }
            val lastMsg = result.lastOrNull()
            val alreadyShown = lastMsg?.role == ChatRole.ASSISTANT &&
                lastMsg.text.trim().contains(cleanQuestion.trim().take(36), ignoreCase = true)
            if (alreadyShown && lastAssistantIdx >= 0) {
                val existing = result[lastAssistantIdx]
                val needsManual = WindfaceGuardrails.requiresManualBrowserAction(cleanQuestion)
                result[lastAssistantIdx] = existing.copy(
                    askUserPrompt = cleanAsk,
                    liveCard = existing.liveCard?.let { card ->
                        if (needsManual) card.copy(requiresManualAction = true) else card
                    }
                )
            } else {
                result.add(
                    ChatMessageItem(
                        chatId = chatId,
                        role = ChatRole.ASSISTANT,
                        text = cleanQuestion,
                        askUserPrompt = cleanAsk,
                        createdAt = WindfaceGuardrails.nowIso()
                    )
                )
            }
        }

        // Final safeguard: never emit empty/blank bubbles with no text and no rich cards
        return result.filter { msg ->
            msg.text.isNotBlank() ||
                !msg.attachmentName.isNullOrBlank() ||
                msg.liveCard != null ||
                msg.upiPayload != null ||
                msg.checkoutBreakdown != null ||
                msg.askUserPrompt != null
        }
    }

    private fun formatHumanToolStep(
        toolName: String,
        input: JsonObject?,
        toolResult: String
    ): Pair<String, String> {
        val lower = toolName.lowercase()
        return when {
            lower.contains("navigate") || lower.contains("open_url") -> {
                val rawUrl = input?.strVal("url").orEmpty()
                val host = runCatching {
                    android.net.Uri.parse(rawUrl).host?.removePrefix("www.")
                }.getOrNull().orEmpty().takeIf { !WindfaceGuardrails.isInternalInfraUrl(it) }.orEmpty()
                val title = if (host.isNotBlank()) "Opened $host" else "Opened website"
                val detail = if (toolResult.contains("Title:", ignoreCase = true)) {
                    toolResult.substringAfter("Title:").trim().trim('"', ')', ' ')
                        .takeIf { it.isNotBlank() && !it.equals("Just a moment...", ignoreCase = true) }.orEmpty()
                } else ""
                title to detail.take(90)
            }
            lower.contains("screenshot") || lower.contains("send_sandbox_image") -> {
                "Captured page screenshot" to ""
            }
            lower.contains("click") -> {
                val target = input?.strVal("selector").orEmpty()
                    .ifBlank { input?.strVal("text").orEmpty() }
                    .ifBlank { input?.strVal("element").orEmpty() }
                val title = if (target.isNotBlank()) "Clicked ${target.take(40)}" else "Clicked on page"
                title to ""
            }
            lower.contains("type") || lower.contains("fill") -> {
                val text = input?.strVal("text").orEmpty()
                val safeText = if (text.length in 4..8 && text.all { it.isDigit() }) "••••" else text.take(36)
                val title = if (safeText.isNotBlank()) "Typed \"$safeText\"" else "Entered text"
                title to ""
            }
            lower.contains("scroll") -> "Scrolled page" to ""
            lower.contains("wait") -> "Waited for page to load" to ""
            lower.contains("press_key") || lower.contains("key") -> {
                val key = input?.strVal("key").orEmpty()
                (if (key.isNotBlank()) "Pressed $key" else "Pressed key") to ""
            }
            lower.contains("mouse_move") -> "" to "" // Skip noisy raw mouse movements in step history
            lower.contains("search") -> {
                val q = input?.strVal("query").orEmpty().ifBlank { input?.strVal("q").orEmpty() }
                (if (q.isNotBlank()) "Searched \"${q.take(45)}\"" else "Searched web") to ""
            }
            lower.contains("upi") || lower.contains("qr") -> "Prepared UPI checkout" to ""
            lower.contains("ask_user") -> "Asked for confirmation" to ""
            lower.contains("memory") -> "Checked saved memory" to ""
            lower.contains("login") || lower.contains("cookie") -> "Checked saved website login" to ""
            lower.contains("bash") || lower.contains("shell") || lower.contains("exec") -> "Ran cloud command" to ""
            else -> {
                val label = toolName.replace("_", " ").trim().replaceFirstChar { it.uppercase() }
                label to ""
            }
        }
    }

    private fun parseSsePayload(eventName: String, rawData: String): List<CloudSseEvent> {
        if (eventName.equals("done", ignoreCase = true) && rawData.isBlank()) {
            return listOf(CloudSseEvent.Done(isRunning = false))
        }
        val obj = runCatching { WindfaceJson.parseToJsonElement(rawData).asObjectOrNull() }.getOrNull()
        if (obj == null) {
            return when (eventName.lowercase()) {
                "done" -> listOf(CloudSseEvent.Done(isRunning = false))
                "status" -> rawData.takeIf { it.isNotBlank() }?.let {
                    listOf(CloudSseEvent.Status(sanitizeCloudStepText(it), isRunning = true))
                }.orEmpty()
                "step" -> rawData.takeIf { it.isNotBlank() }?.let {
                    listOf(
                        CloudSseEvent.Step(
                            AgentStepItem(
                                id = "sse_step_${System.nanoTime()}",
                                toolName = "cloud_e2b",
                                title = sanitizeCloudStepText(it),
                                status = "running"
                            )
                        )
                    )
                }.orEmpty()
                else -> emptyList()
            }
        }

        val resolvedType = eventName.ifBlank { obj.strVal("type") }.lowercase()
        val events = mutableListOf<CloudSseEvent>()

        // Handle catch-up payload containing initial snapshot fields
        obj["liveSteps"]?.asArrayOrNull()?.forEachIndexed { idx, el ->
            val raw = el.asPrimitiveString().trim()
            if (raw.isNotBlank()) {
                events.add(
                    CloudSseEvent.Step(
                        AgentStepItem(
                            id = "sse_catchup_$idx",
                            toolName = "cloud_e2b",
                            title = sanitizeCloudStepText(raw),
                            status = "running"
                        )
                    )
                )
            }
        }

        when (resolvedType) {
            "step" -> {
                val title = sanitizeCloudStepText(
                    obj.strVal("title")
                        .ifBlank { obj.strVal("step") }
                        .ifBlank { obj.strVal("message") }
                        .ifBlank { obj.strVal("text") }
                )
                if (title.isNotBlank()) {
                    val status = obj.strVal("status").ifBlank { "running" }
                    val detail = sanitizeCloudStepText(obj.strVal("detail"))
                    events.add(
                        CloudSseEvent.Step(
                            AgentStepItem(
                                id = obj.strVal("id").ifBlank { "sse_step_${System.nanoTime()}" },
                                toolName = obj.strVal("toolName").ifBlank { "cloud_e2b" },
                                title = title,
                                detail = detail,
                                status = status
                            )
                        )
                    )
                }
            }
            "status" -> {
                val statusText = sanitizeCloudStepText(
                    obj.strVal("status")
                        .ifBlank { obj.strVal("latestStatus") }
                        .ifBlank { obj.strVal("message") }
                )
                val running = obj.boolVal("isRunning") ?: true
                if (statusText.isNotBlank() || obj.boolVal("isRunning") != null) {
                    events.add(CloudSseEvent.Status(statusText, running))
                }
            }
            "live_url", "liveurl" -> {
                val rawLive = obj.strVal("liveUrl").ifBlank { obj.strVal("url") }
                val sandboxId = obj.strVal("sandboxId")
                val normalized = WindfaceGuardrails.normalizeE2bVncUrl(rawLive, sandboxId)
                if (normalized.isNotBlank() || sandboxId.isNotBlank()) {
                    events.add(CloudSseEvent.LiveUrl(normalized, sandboxId))
                }
            }
            "ask_user" -> {
                val prompt = parseAskUserObject(obj["askUser"]?.asObjectOrNull() ?: obj)
                if (prompt != null) events.add(CloudSseEvent.AskUser(prompt))
            }
            "upi_qr" -> {
                val upiObj = obj["upi"]?.asObjectOrNull() ?: obj
                val rawUri = upiObj.strVal("upiUri")
                if (rawUri.isNotBlank()) {
                    val parsed = WindfaceGuardrails.parseUpiDetails(rawUri)
                    events.add(
                        CloudSseEvent.UpiQr(
                            payload = UpiPayload(
                                upiUri = rawUri,
                                payeeName = upiObj.strVal("payeeName").ifBlank { parsed?.payeeName ?: "Verified Merchant" },
                                payeeVpa = upiObj.strVal("payeeVpa").ifBlank { parsed?.payeeVpa.orEmpty() },
                                amount = upiObj.strVal("amount").ifBlank { parsed?.amount.orEmpty() }
                            ),
                            caption = sanitizeUserVisibleText(upiObj.strVal("caption"))
                        )
                    )
                }
            }
            "checkout_breakdown" -> {
                parseCheckoutBreakdownObject(obj)?.let { events.add(CloudSseEvent.CheckoutBreakdown(it)) }
            }
            "photo" -> {
                val imgUrl = obj.strVal("imageDataUrl").ifBlank { obj.strVal("dataUrl") }
                if (imgUrl.isNotBlank()) {
                    val caption = sanitizeUserVisibleText(obj.strVal("caption"))
                    val site = detectSiteName(caption).ifBlank { obj.strVal("siteName") }.ifBlank { "Browser view" }
                    events.add(CloudSseEvent.Photo(imgUrl, caption, site))
                }
            }
            "message" -> {
                val text = sanitizeUserVisibleText(
                    obj.strVal("text").ifBlank { obj.strVal("content") }.ifBlank { obj.strVal("summary") }
                )
                val role = obj.strVal("role").ifBlank { "assistant" }.lowercase()
                val createdAt = obj.strVal("createdAt").ifBlank { obj.strVal("created_at") }.ifBlank { WindfaceGuardrails.nowIso() }
                if (text.isNotBlank()) {
                    events.add(CloudSseEvent.Message(role = role, text = text, createdAt = createdAt))
                }
            }
            "done" -> {
                events.add(CloudSseEvent.Done(isRunning = obj.boolVal("isRunning") ?: false))
            }
        }
        return events
    }

    private fun parseCheckoutBreakdownObject(obj: JsonObject?): CheckoutBreakdownPayload? {
        if (obj == null) return null
        val root = obj["breakdown"]?.asObjectOrNull() ?: obj["data"]?.asObjectOrNull() ?: obj
        val merchantName = sanitizeUserVisibleText(root.strVal("merchantName"))
        val lines = root["lines"]?.asArrayOrNull().orEmpty().mapNotNull { el ->
            val l = el.asObjectOrNull() ?: return@mapNotNull null
            val label = sanitizeUserVisibleText(l.strVal("label"))
            val amount = l.flexibleScalarString("amount")
            if (label.isBlank() || amount.isBlank()) return@mapNotNull null
            val formattedAmount = when {
                amount.startsWith("-") || amount.startsWith("+") || amount.startsWith("₹") ||
                    amount.equals("FREE", ignoreCase = true) -> amount
                amount.firstOrNull()?.isDigit() == true -> "₹$amount"
                else -> amount
            }
            CheckoutBreakdownLine(
                label = label,
                amount = formattedAmount,
                isDiscount = l.boolVal("isDiscount") ?: (formattedAmount.startsWith("-") || formattedAmount.equals("FREE", ignoreCase = true))
            )
        }
        val removedExtras = root["removedExtras"]?.asArrayOrNull().orEmpty()
            .map { sanitizeUserVisibleText(it.asPrimitiveString()) }
            .filter { it.isNotBlank() }
        val totalSavings = root.flexibleScalarString("totalSavings").removePrefix("₹").trim()
        val totalPayable = root.flexibleScalarString("totalPayable").removePrefix("₹").trim()

        if (lines.isEmpty() && removedExtras.isEmpty() && totalPayable.isBlank()) {
            return null
        }
        return CheckoutBreakdownPayload(
            merchantName = merchantName,
            lines = lines,
            removedExtras = removedExtras,
            totalSavings = totalSavings,
            totalPayable = totalPayable
        )
    }

    private fun JsonObject.flexibleScalarString(key: String): String {
        val el = this[key] as? JsonPrimitive ?: return ""
        return el.contentOrNull?.takeIf { it != "null" }?.trim().orEmpty()
    }

    private fun parseAskUserObject(obj: JsonObject): AskUserPrompt? {
        val question = obj.strVal("question").trim()
        if (question.isBlank()) return null
        val options = obj["options"]?.asArrayOrNull().orEmpty()
            .map { it.asPrimitiveString().trim() }
            .filter { it.isNotBlank() }
        return AskUserPrompt(
            id = obj.strVal("id").ifBlank { "ask_${System.currentTimeMillis()}" },
            question = question,
            options = options,
            allowMultiple = obj.boolVal("allowMultiple") ?: false,
            customInputPlaceholder = obj.strVal("customInputPlaceholder").ifBlank { "Reply in chat..." },
            contextTitle = obj.strVal("contextTitle").ifBlank { "Windface" },
            answered = obj.boolVal("answered") ?: false,
            userAnswer = obj.strVal("userAnswer")
        )
    }

    private fun parseThreadObject(obj: JsonObject?): ChatThreadItem? {
        if (obj == null) return null
        val id = obj.longVal("chatId") ?: return null
        val title = WindfaceGuardrails.formatShortTaskTitle(
            obj.strVal("title"),
            fallback = "Task"
        )
        return ChatThreadItem(
            chatId = id,
            title = title,
            preview = obj.strVal("preview").ifBlank { "Ask Windface any task..." },
            tag = obj.strVal("tag").ifBlank { "General" },
            pinned = obj.boolVal("pinned") ?: false,
            customTitle = obj.boolVal("customTitle") ?: false,
            messageCount = obj.intVal("messageCount") ?: 0,
            createdAt = obj.strVal("createdAt").ifBlank { WindfaceGuardrails.nowIso() },
            updatedAt = obj.strVal("updatedAt").ifBlank { WindfaceGuardrails.nowIso() }
        )
    }

    private fun sanitizeUserVisibleText(raw: String): String {
        if (raw.isBlank()) return ""
        return raw
            .replace(Regex("https?://[^\\s]*e2b\\.(?:app|dev)[^\\s]*", RegexOption.IGNORE_CASE), "")
            .replace(Regex("(?i)\\bE2B\\s+Cloud\\s+Browser\\b"), "Live Browser")
            .replace(Regex("(?i)\\bE2B\\s+Sandbox\\s+ID\\s*:\\s*\\S+"), "")
            .replace(Regex("\\n{3,}"), "\n\n")
            .trim()
    }

    private fun sanitizeCloudStepText(raw: String): String {
        return raw
            .replace(Regex("https?://[^\\s]*e2b\\.(?:app|dev)[^\\s]*", RegexOption.IGNORE_CASE), "cloud browser")
            .replace(Regex("(?i)\\bE2B\\s+Cloud\\s+Browser\\b"), "Live browser")
            .replace(Regex("(?i)\\bE2B\\s+Cloud\\b"), "Windface Cloud")
            .replace(Regex("(?i)\\bE2B\\s+sandbox\\b"), "cloud browser")
            .replace(Regex("\\s+"), " ")
            .trim()
    }

    private fun detectSiteName(text: String): String {
        val lower = text.lowercase()
        if (lower.contains("domino")) return "Domino's"
        if (lower.contains("blinkit")) return "Blinkit"
        if (lower.contains("jio") || lower.contains("myjio")) return "Jio"
        if (lower.contains("zepto")) return "Zepto"
        if (lower.contains("swiggy")) return "Swiggy"
        if (lower.contains("zomato")) return "Zomato"
        if (lower.contains("flipkart")) return "Flipkart"
        if (lower.contains("amazon")) return "Amazon"
        if (lower.contains("irctc")) return "IRCTC"
        if (lower.contains("confirmtkt")) return "ConfirmTkt"
        return WindfaceGuardrails.SITE_LABELS.values
            .firstOrNull { (name, _) -> lower.contains(name.substringBefore(" ").lowercase()) }
            ?.first.orEmpty()
    }

    private fun getJson(url: String): JsonObject? {
        return runCatching {
            val req = Request.Builder()
                .url(url)
                .header("Accept", "application/json")
                .header("User-Agent", "WindfaceAndroid/2.1")
                .get()
                .build()
            client.newCall(req).execute().use { resp ->
                val raw = resp.body?.string().orEmpty().trim()
                if (!resp.isSuccessful || !raw.startsWith("{")) return@use null
                WindfaceJson.parseToJsonElement(raw).jsonObject
            }
        }.getOrNull()
    }

    private fun postJson(url: String, bodyObj: JsonObject): JsonObject? {
        return runCatching {
            val req = Request.Builder()
                .url(url)
                .header("Accept", "application/json")
                .header("Content-Type", "application/json")
                .header("User-Agent", "WindfaceAndroid/2.1")
                .post(bodyObj.toString().toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { resp ->
                val raw = resp.body?.string().orEmpty().trim()
                if (!raw.startsWith("{")) return@use null
                WindfaceJson.parseToJsonElement(raw).jsonObject
            }
        }.getOrNull()
    }

    private fun JsonObject.strVal(key: String): String =
        (this[key] as? JsonPrimitive)?.contentOrNull?.takeIf { it != "null" }.orEmpty()

    private fun JsonObject.boolVal(key: String): Boolean? =
        (this[key] as? JsonPrimitive)?.booleanOrNull

    private fun JsonObject.intVal(key: String): Int? =
        (this[key] as? JsonPrimitive)?.intOrNull

    private fun JsonObject.longVal(key: String): Long? =
        (this[key] as? JsonPrimitive)?.longOrNull ?: strVal(key).toLongOrNull()

    private fun kotlinx.serialization.json.JsonElement.asObjectOrNull(): JsonObject? =
        this as? JsonObject

    private fun kotlinx.serialization.json.JsonElement.asArrayOrNull(): JsonArray? =
        this as? JsonArray

    private fun kotlinx.serialization.json.JsonElement.asPrimitiveString(): String =
        (this as? JsonPrimitive)?.contentOrNull.orEmpty()

    companion object {
        const val DEFAULT_BASE_URL = "https://windface.pro"
    }
}
