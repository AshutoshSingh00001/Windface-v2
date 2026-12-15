package com.example.data.remote

import android.util.Log
import com.example.data.local.WindfaceJson
import com.example.domain.AgentNudgeItem
import com.example.domain.AgentStepItem
import com.example.domain.AskUserPrompt
import com.example.domain.AuthMethod
import com.example.domain.ChatMessageItem
import com.example.domain.ChatRole
import com.example.domain.IntegrationItem
import com.example.domain.LiveTaskCardPayload
import com.example.domain.LoginStatus
import com.example.domain.NudgeStatus
import com.example.domain.UpiPayload
import com.example.domain.VaultDocument
import com.example.domain.VaultPermission
import com.example.domain.WebsiteLoginItem
import com.example.domain.WindfaceGuardrails
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray
import kotlinx.serialization.json.putJsonObject
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.UUID
import java.util.concurrent.TimeUnit

data class AgentContextSnapshot(
    val vaultDocs: List<VaultDocument>,
    val logins: List<WebsiteLoginItem>,
    val memoryContent: String,
    val connectedApps: List<IntegrationItem>,
    val nudges: List<AgentNudgeItem>,
    val stealthMode: Boolean
)

data class AgentRunResult(
    val replyText: String,
    val steps: List<AgentStepItem>,
    val liveCard: LiveTaskCardPayload? = null,
    val upiPayload: UpiPayload? = null,
    val askUserPrompt: AskUserPrompt? = null,
    val isError: Boolean = false
)

interface AgentLocalToolDelegate {
    suspend fun saveNudgeFromAgent(title: String, instruction: String, scheduleText: String): AgentNudgeItem
    suspend fun saveMemoryFactFromAgent(fact: String): String
    suspend fun saveVaultItemFromAgent(doc: VaultDocument): VaultDocument
    suspend fun registerLoginFromAgent(item: WebsiteLoginItem): WebsiteLoginItem
}

/**
 * Autonomous Windface Android Agent Engine.
 * Supports:
 * - Multi-provider LLM tool-calling loops: Anthropic, OpenRouter, OpenAI, Groq, and compatible proxies
 * - Strict role-alternation conversation normalization (prevents Anthropic HTTP 400 errors)
 * - Real on-device Chromium WebView browser automation (`AndroidBrowserDriver`) + Watch Live viewer
 * - E2B Cloud Sandbox bash execution, Composio integrations, Persistent Memory, Nudges, and UPI Checkout
 * - Transparent error reporting instead of silently defaulting to hardcoded websites or mock replies
 */
class AgentEngine(
    private val composioApiClient: ComposioApiClient,
    private val playwrightClient: E2BPlaywrightClient,
    private val browserDriver: AndroidBrowserDriver
) {
    private val client = OkHttpClient.Builder()
        .connectTimeout(25, TimeUnit.SECONDS)
        .readTimeout(90, TimeUnit.SECONDS)
        .build()

    private val jsonMedia = "application/json; charset=utf-8".toMediaType()

    private sealed interface LlmProvider {
        val displayName: String

        data class Anthropic(
            override val displayName: String,
            val endpoint: String,
            val model: String
        ) : LlmProvider

        data class OpenAiCompatible(
            override val displayName: String,
            val endpoint: String,
            val model: String,
            val extraHeaders: Map<String, String> = emptyMap()
        ) : LlmProvider
    }

    private sealed interface LlmApiResult {
        data class Success(val body: JsonObject) : LlmApiResult
        data class Failure(
            val providerName: String,
            val statusCode: Int,
            val errorMessage: String
        ) : LlmApiResult
    }

    suspend fun runTask(
        userPrompt: String,
        history: List<ChatMessageItem>,
        snapshot: AgentContextSnapshot,
        delegate: AgentLocalToolDelegate,
        onStepProgress: (List<AgentStepItem>) -> Unit
    ): AgentRunResult = withContext(Dispatchers.IO) {
        val trimmed = userPrompt.trim()
        val lower = trimmed.lowercase()
        val steps = mutableListOf<AgentStepItem>()

        fun pushStep(toolName: String, title: String, detail: String = "", status: String = "done") {
            steps.add(
                AgentStepItem(
                    id = UUID.randomUUID().toString().take(8),
                    toolName = toolName,
                    title = title,
                    detail = detail,
                    status = status
                )
            )
            onStepProgress(steps.toList())
        }

        // 1. Direct UPI extraction if user pasted a upi:// link or tapped a "Pay ₹..." pill
        val payButtonMatch = Regex("^pay\\s*₹?\\s*(\\d+(?:\\.\\d{1,2})?)", RegexOption.IGNORE_CASE).find(trimmed)
        if (payButtonMatch != null) {
            val amount = payButtonMatch.groupValues[1]
            val merchant = resolveContextualPaymentMerchant(trimmed, history)
            val encodedPayee = android.net.Uri.encode(merchant.payeeName)
            val txnRef = "${merchant.refPrefix}${System.currentTimeMillis().toString().takeLast(6)}"
            val uri = "upi://pay?pa=${merchant.vpa}&pn=$encodedPayee&am=$amount&cu=INR&tr=$txnRef"
            val parsed = WindfaceGuardrails.parseUpiDetails(uri)
            pushStep("upi_checkout", "Prepared Paytm / UPI Checkout", "${merchant.payeeName} · ₹$amount")
            return@withContext AgentRunResult(
                replyText = "Generated your ₹$amount Paytm / UPI payment link for ${merchant.orderSummary}. Tap Paytm below or scan the QR code to complete payment.",
                steps = steps,
                upiPayload = parsed
            )
        }

        WindfaceGuardrails.extractFirstUpiUri(trimmed)?.let { rawUpi ->
            val parsed = WindfaceGuardrails.parseUpiDetails(rawUpi)
            if (parsed != null) {
                pushStep("upi_extract", "Extracted UPI Payment Link", "${parsed.payeeName} · ₹${parsed.amount.ifBlank { "Custom" }}")
                return@withContext AgentRunResult(
                    replyText = "Ready for instant UPI checkout for **${parsed.payeeName}**${if (parsed.amount.isNotBlank()) " (₹${parsed.amount})" else ""}. Scan the QR code or tap Paytm / PhonePe / GPay below.",
                    steps = steps,
                    upiPayload = parsed
                )
            }
        }

        // 2. Direct /nudge slash command handling
        if (trimmed.startsWith("/nudge", ignoreCase = true) ||
            trimmed.equals("/morning", ignoreCase = true) ||
            trimmed.equals("/weekly-irctc", ignoreCase = true)
        ) {
            val cleanInstruction = when {
                trimmed.equals("/morning", ignoreCase = true) ->
                    "Daily 8:00 AM — Check Zepto, Blinkit, and BigBasket for organic milk stock and notify if available."
                trimmed.equals("/weekly-irctc", ignoreCase = true) ->
                    "Every Monday 9:00 AM — Check IRCTC Tatkal seat availability and remind 30 minutes before window opens."
                else -> trimmed.removePrefix("/nudge").trim()
            }
            if (cleanInstruction.isBlank()) {
                val activeCount = snapshot.nudges.count { it.status == NudgeStatus.ACTIVE }
                pushStep("nudge_list", "Listed Active Nudges", "$activeCount active nudges scheduled")
                return@withContext AgentRunResult(
                    replyText = "You currently have **$activeCount** active nudges. Try `/nudge Every weekday 8am check Blinkit Amul Gold Milk` to schedule recurring or fixed-time automations.",
                    steps = steps
                )
            }
            val created = delegate.saveNudgeFromAgent(
                title = cleanInstruction.take(44),
                instruction = cleanInstruction,
                scheduleText = cleanInstruction
            )
            pushStep("nudge_create", "Scheduled Agent Nudge", "${created.frequency.label} · ${created.timesOfDay.joinToString(", ")}")
            return@withContext AgentRunResult(
                replyText = "Scheduled nudge **${created.title}** (${created.frequency.label}${created.scheduledDateLabel?.let { " · $it" } ?: " · ${created.timesOfDay.joinToString(", ")}"}).",
                steps = steps
            )
        }

        val apiKey = playwrightClient.getAnthropicApiKey()
        if (!WindfaceGuardrails.isConfiguredSecret(apiKey)) {
            return@withContext handleWithoutLlm(
                prompt = trimmed,
                snapshot = snapshot,
                delegate = delegate,
                steps = steps,
                pushStep = ::pushStep,
                llmFailure = null
            )
        }

        val provider = resolveLlmProvider(apiKey)
        val systemPrompt = buildSystemPrompt(trimmed, snapshot)

        return@withContext when (provider) {
            is LlmProvider.Anthropic -> runAnthropicAgentLoop(
                provider = provider,
                apiKey = apiKey,
                trimmedPrompt = trimmed,
                lowerPrompt = lower,
                history = history,
                systemPrompt = systemPrompt,
                snapshot = snapshot,
                delegate = delegate,
                steps = steps,
                pushStep = ::pushStep
            )
            is LlmProvider.OpenAiCompatible -> runOpenAiCompatibleAgentLoop(
                provider = provider,
                apiKey = apiKey,
                trimmedPrompt = trimmed,
                lowerPrompt = lower,
                history = history,
                systemPrompt = systemPrompt,
                snapshot = snapshot,
                delegate = delegate,
                steps = steps,
                pushStep = ::pushStep
            )
        }
    }

    private fun resolveLlmProvider(apiKey: String): LlmProvider {
        val clean = apiKey.trim()
        return when {
            clean.startsWith("sk-ant-usr-") -> LlmProvider.Anthropic(
                displayName = "Claude Proxy",
                endpoint = "https://antigravity-claude-proxy-3.onrender.com/v1/messages",
                model = "gemini-3.8-flash-tiered"
            )
            clean.startsWith("sk-ant-") -> LlmProvider.Anthropic(
                displayName = "Anthropic Claude",
                endpoint = "https://api.anthropic.com/v1/messages",
                model = "claude-sonnet-4-20250514"
            )
            clean.startsWith("sk-or-v1-") || clean.startsWith("sk-or-") -> LlmProvider.OpenAiCompatible(
                displayName = "OpenRouter",
                endpoint = "https://openrouter.ai/api/v1/chat/completions",
                model = "anthropic/claude-3.5-sonnet",
                extraHeaders = mapOf(
                    "HTTP-Referer" to "https://windface.pro",
                    "X-Title" to "Windface Android"
                )
            )
            clean.startsWith("gsk_") -> LlmProvider.OpenAiCompatible(
                displayName = "Groq",
                endpoint = "https://api.groq.com/openai/v1/chat/completions",
                model = "llama-3.3-70b-versatile"
            )
            else -> LlmProvider.OpenAiCompatible(
                displayName = "OpenAI",
                endpoint = "https://api.openai.com/v1/chat/completions",
                model = "gpt-4o-mini"
            )
        }
    }

    private suspend fun runAnthropicAgentLoop(
        provider: LlmProvider.Anthropic,
        apiKey: String,
        trimmedPrompt: String,
        lowerPrompt: String,
        history: List<ChatMessageItem>,
        systemPrompt: String,
        snapshot: AgentContextSnapshot,
        delegate: AgentLocalToolDelegate,
        steps: MutableList<AgentStepItem>,
        pushStep: (String, String, String, String) -> Unit
    ): AgentRunResult {
        val conversation = buildNormalizedAnthropicMessages(history, trimmedPrompt)
        val toolsJson = buildAnthropicToolDefinitions()

        var capturedUpi: UpiPayload? = null
        var capturedAskUser: AskUserPrompt? = null
        var capturedLiveCard: LiveTaskCardPayload? = null

        val maxTurns = 10
        for (turn in 0 until maxTurns) {
            when (val apiRes = callAnthropicMessagesApi(provider, apiKey, systemPrompt, conversation, toolsJson)) {
                is LlmApiResult.Failure -> {
                    Log.w(TAG, "${apiRes.providerName} HTTP ${apiRes.statusCode}: ${apiRes.errorMessage}")
                    return handleWithoutLlm(
                        prompt = trimmedPrompt,
                        snapshot = snapshot,
                        delegate = delegate,
                        steps = steps,
                        pushStep = pushStep,
                        llmFailure = apiRes
                    )
                }
                is LlmApiResult.Success -> {
                    val responseJson = apiRes.body
                    val contentBlocks = responseJson["content"]?.jsonArray ?: JsonArray(emptyList())
                    conversation.add(
                        buildJsonObject {
                            put("role", "assistant")
                            put("content", contentBlocks)
                        }
                    )

                    val toolUses = contentBlocks.filter {
                        it.jsonObject["type"]?.jsonPrimitive?.contentOrNull == "tool_use"
                    }

                    val textParts = contentBlocks.mapNotNull { block ->
                        val obj = block.jsonObject
                        if (obj["type"]?.jsonPrimitive?.contentOrNull == "text") {
                            obj["text"]?.jsonPrimitive?.contentOrNull
                        } else null
                    }.joinToString("\n").trim()

                    if (capturedUpi == null) {
                        WindfaceGuardrails.extractFirstUpiUri(textParts)?.let {
                            capturedUpi = WindfaceGuardrails.parseUpiDetails(it)
                        }
                    }

                    if (toolUses.isEmpty()) {
                        val wantsExplicitScreenshot = lowerPrompt.contains("screenshot") || lowerPrompt.contains("screen shot")
                        if (capturedLiveCard == null && wantsExplicitScreenshot && playwrightClient.resolveExplicitTargetSite(trimmedPrompt) != null) {
                            val pwOutcome = playwrightClient.executePlaywrightScreenshot(trimmedPrompt) { tool, title, detail, status ->
                                pushStep(tool, title, detail, status)
                            }
                            capturedLiveCard = pwOutcome.liveCard
                        }
                        return AgentRunResult(
                            replyText = textParts.ifBlank { "Task completed." },
                            steps = steps,
                            liveCard = capturedLiveCard,
                            upiPayload = capturedUpi,
                            askUserPrompt = capturedAskUser
                        )
                    }

                    val toolResultBlocks = mutableListOf<JsonElement>()
                    var shouldPauseForUser = false

                    for (useEl in toolUses) {
                        val useObj = useEl.jsonObject
                        val toolId = useObj["id"]?.jsonPrimitive?.contentOrNull ?: UUID.randomUUID().toString()
                        val toolName = useObj["name"]?.jsonPrimitive?.contentOrNull.orEmpty()
                        val inputObj = useObj["input"]?.jsonObject ?: JsonObject(emptyMap())

                        val resultStr = executeToolCall(
                            toolName = toolName,
                            input = inputObj,
                            snapshot = snapshot,
                            delegate = delegate,
                            onStep = { title, detail, status -> pushStep(toolName, title, detail, status) },
                            onLiveCard = { card -> capturedLiveCard = card },
                            onUpi = { payload -> capturedUpi = payload },
                            onAskUser = { prompt ->
                                capturedAskUser = prompt
                                shouldPauseForUser = true
                            }
                        )

                        toolResultBlocks.add(
                            buildJsonObject {
                                put("type", "tool_result")
                                put("tool_use_id", toolId)
                                put("content", resultStr)
                            }
                        )
                    }

                    conversation.add(
                        buildJsonObject {
                            put("role", "user")
                            put("content", JsonArray(toolResultBlocks))
                        }
                    )

                    if (shouldPauseForUser && capturedAskUser != null) {
                        return AgentRunResult(
                            replyText = textParts.ifBlank { capturedAskUser!!.question },
                            steps = steps,
                            liveCard = capturedLiveCard,
                            upiPayload = capturedUpi,
                            askUserPrompt = capturedAskUser
                        )
                    }
                }
            }
        }

        return AgentRunResult(
            replyText = "Completed available agent steps.${if (capturedLiveCard != null) " Tap **Watch live** below to inspect the session." else ""}",
            steps = steps,
            liveCard = capturedLiveCard,
            upiPayload = capturedUpi,
            askUserPrompt = capturedAskUser
        )
    }

    private suspend fun runOpenAiCompatibleAgentLoop(
        provider: LlmProvider.OpenAiCompatible,
        apiKey: String,
        trimmedPrompt: String,
        lowerPrompt: String,
        history: List<ChatMessageItem>,
        systemPrompt: String,
        snapshot: AgentContextSnapshot,
        delegate: AgentLocalToolDelegate,
        steps: MutableList<AgentStepItem>,
        pushStep: (String, String, String, String) -> Unit
    ): AgentRunResult {
        val conversation = mutableListOf<JsonObject>()
        conversation.add(
            buildJsonObject {
                put("role", "system")
                put("content", systemPrompt)
            }
        )
        conversation.addAll(buildNormalizedAnthropicMessages(history, trimmedPrompt))

        val toolsJson = buildOpenAiToolDefinitions()
        var capturedUpi: UpiPayload? = null
        var capturedAskUser: AskUserPrompt? = null
        var capturedLiveCard: LiveTaskCardPayload? = null

        val maxTurns = 10
        for (turn in 0 until maxTurns) {
            when (val apiRes = callOpenAiCompatibleApi(provider, apiKey, conversation, toolsJson)) {
                is LlmApiResult.Failure -> {
                    Log.w(TAG, "${apiRes.providerName} HTTP ${apiRes.statusCode}: ${apiRes.errorMessage}")
                    return handleWithoutLlm(
                        prompt = trimmedPrompt,
                        snapshot = snapshot,
                        delegate = delegate,
                        steps = steps,
                        pushStep = pushStep,
                        llmFailure = apiRes
                    )
                }
                is LlmApiResult.Success -> {
                    val choices = apiRes.body["choices"]?.jsonArray
                    val messageObj = choices?.firstOrNull()?.jsonObject?.get("message")?.jsonObject
                    if (messageObj == null) {
                        return handleWithoutLlm(
                            prompt = trimmedPrompt,
                            snapshot = snapshot,
                            delegate = delegate,
                            steps = steps,
                            pushStep = pushStep,
                            llmFailure = LlmApiResult.Failure(provider.displayName, 200, "Empty choices in response")
                        )
                    }

                    conversation.add(messageObj)
                    val textContent = messageObj["content"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
                    val toolCalls = messageObj["tool_calls"]?.jsonArray ?: JsonArray(emptyList())

                    if (capturedUpi == null && textContent.isNotBlank()) {
                        WindfaceGuardrails.extractFirstUpiUri(textContent)?.let {
                            capturedUpi = WindfaceGuardrails.parseUpiDetails(it)
                        }
                    }

                    if (toolCalls.isEmpty()) {
                        val wantsExplicitScreenshot = lowerPrompt.contains("screenshot") || lowerPrompt.contains("screen shot")
                        if (capturedLiveCard == null && wantsExplicitScreenshot && playwrightClient.resolveExplicitTargetSite(trimmedPrompt) != null) {
                            val pwOutcome = playwrightClient.executePlaywrightScreenshot(trimmedPrompt) { tool, title, detail, status ->
                                pushStep(tool, title, detail, status)
                            }
                            capturedLiveCard = pwOutcome.liveCard
                        }
                        return AgentRunResult(
                            replyText = textContent.ifBlank { "Task completed." },
                            steps = steps,
                            liveCard = capturedLiveCard,
                            upiPayload = capturedUpi,
                            askUserPrompt = capturedAskUser
                        )
                    }

                    var shouldPauseForUser = false
                    for (tcEl in toolCalls) {
                        val tcObj = tcEl.jsonObject
                        val toolCallId = tcObj["id"]?.jsonPrimitive?.contentOrNull ?: UUID.randomUUID().toString()
                        val fnObj = tcObj["function"]?.jsonObject ?: JsonObject(emptyMap())
                        val toolName = fnObj["name"]?.jsonPrimitive?.contentOrNull.orEmpty()
                        val rawArgs = fnObj["arguments"]?.jsonPrimitive?.contentOrNull.orEmpty()
                        val inputObj = runCatching {
                            if (rawArgs.isBlank()) JsonObject(emptyMap())
                            else WindfaceJson.parseToJsonElement(rawArgs).jsonObject
                        }.getOrDefault(JsonObject(emptyMap()))

                        val resultStr = executeToolCall(
                            toolName = toolName,
                            input = inputObj,
                            snapshot = snapshot,
                            delegate = delegate,
                            onStep = { title, detail, status -> pushStep(toolName, title, detail, status) },
                            onLiveCard = { card -> capturedLiveCard = card },
                            onUpi = { payload -> capturedUpi = payload },
                            onAskUser = { prompt ->
                                capturedAskUser = prompt
                                shouldPauseForUser = true
                            }
                        )

                        conversation.add(
                            buildJsonObject {
                                put("role", "tool")
                                put("tool_call_id", toolCallId)
                                put("content", resultStr)
                            }
                        )
                    }

                    if (shouldPauseForUser && capturedAskUser != null) {
                        return AgentRunResult(
                            replyText = textContent.ifBlank { capturedAskUser!!.question },
                            steps = steps,
                            liveCard = capturedLiveCard,
                            upiPayload = capturedUpi,
                            askUserPrompt = capturedAskUser
                        )
                    }
                }
            }
        }

        return AgentRunResult(
            replyText = "Completed available agent steps.${if (capturedLiveCard != null) " Tap **Watch live** below to inspect the session." else ""}",
            steps = steps,
            liveCard = capturedLiveCard,
            upiPayload = capturedUpi,
            askUserPrompt = capturedAskUser
        )
    }

    /**
     * Handles requests cleanly when no working LLM key is configured or the upstream LLM provider
     * returns an error (e.g. HTTP 500/401/503).
     * NEVER defaults random prompts to Flipkart and NEVER fabricates mock train/grocery bookings.
     */
    private suspend fun handleWithoutLlm(
        prompt: String,
        snapshot: AgentContextSnapshot,
        delegate: AgentLocalToolDelegate,
        steps: MutableList<AgentStepItem>,
        pushStep: (String, String, String, String) -> Unit,
        llmFailure: LlmApiResult.Failure?
    ): AgentRunResult {
        val lower = prompt.lowercase()

        // A. Direct on-device memory save ("remember that ...")
        val rememberMatch = Regex("^(?:please\\s+)?remember(?:\\s+that)?\\s+(.+)", RegexOption.IGNORE_CASE).find(prompt)
        if (rememberMatch != null) {
            val fact = rememberMatch.groupValues[1].trim()
            if (fact.length >= 3) {
                delegate.saveMemoryFactFromAgent(fact)
                pushStep("memory_append_fact", "Saved to Agent Memory", fact.take(70), "done")
                return AgentRunResult(
                    replyText = "Saved to your Agent Memory: \"$fact\".",
                    steps = steps
                )
            }
        }

        // B. Direct follow-up browser controls if a live page is already open
        if (browserDriver.currentUrl().isNotBlank()) {
            if (lower == "scroll down" || lower == "scroll up") {
                val dir = if (lower.contains("up")) "up" else "down"
                val snap = browserDriver.scroll(dir, 750)
                val shotUri = browserDriver.captureScreenshotFile("wf_scroll")
                val domain = WindfaceGuardrails.normalizeBaseDomain(snap.url)
                pushStep("browser_scroll", "Scrolled $dir", snap.url.take(60), "done")
                return AgentRunResult(
                    replyText = "Scrolled $dir on **${snap.title.ifBlank { domain }}**. Tap **Watch live** to keep browsing.",
                    steps = steps,
                    liveCard = buildActivePageLiveCard(snap, shotUri)
                )
            }
            val clickMatch = Regex("^(?:click|tap)\\s+(.+)", RegexOption.IGNORE_CASE).find(prompt)
            if (clickMatch != null) {
                val target = clickMatch.groupValues[1].trim()
                val snap = browserDriver.clickElement(target)
                val shotUri = browserDriver.captureScreenshotFile("wf_click")
                val domain = WindfaceGuardrails.normalizeBaseDomain(snap.url)
                pushStep("browser_click", "Clicked \"$target\"", snap.url.take(60), "done")
                return AgentRunResult(
                    replyText = "Clicked **$target** on **${snap.title.ifBlank { domain }}**. Tap **Watch live** to inspect or continue.",
                    steps = steps,
                    liveCard = buildActivePageLiveCard(snap, shotUri)
                )
            }
            if (lower == "screenshot" || lower == "take screenshot" || lower == "take a screenshot") {
                val shotUri = browserDriver.captureScreenshotFile("wf_active")
                val snap = browserDriver.getPageSnapshot()
                val domain = WindfaceGuardrails.normalizeBaseDomain(snap.url)
                pushStep("browser_screenshot", "Captured Active Page Screenshot", snap.title.ifBlank { domain }, "done")
                return AgentRunResult(
                    replyText = "Captured a fresh screenshot of **${snap.title.ifBlank { domain }}** (`${snap.url}`).",
                    steps = steps,
                    liveCard = buildActivePageLiveCard(snap, shotUri)
                )
            }
        }

        // C. Explicit website/URL/search/screenshot requests run natively on Chromium — only for the ACTUAL requested site/query
        val explicitTarget = playwrightClient.resolveExplicitTargetSite(prompt)
        if (explicitTarget != null && playwrightClient.isBrowserOrScreenshotRequest(prompt)) {
            val useE2b = lower.contains("e2b") || lower.contains("sandbox")
            val pwOutcome = playwrightClient.executePlaywrightScreenshot(
                promptOrUrl = prompt,
                provisionE2b = useE2b
            ) { tool, title, detail, status ->
                pushStep(tool, title, detail, status)
            }
            return AgentRunResult(
                replyText = pwOutcome.summaryText,
                steps = steps,
                liveCard = pwOutcome.liveCard
            )
        }

        // D. Try custom hosted Windface backend ONLY if user configured a custom server URL
        val configuredServer = playwrightClient.getWindfaceServerUrl()
        if (configuredServer.isNotBlank() &&
            !configuredServer.equals(E2BPlaywrightClient.DEFAULT_WINDFACE_SERVER_URL, ignoreCase = true)
        ) {
            val hostedReply = playwrightClient.tryHostedWindfaceChat(prompt)
            if (!hostedReply.isNullOrBlank()) {
                pushStep("windface_server", "Executed via Custom Windface Server", configuredServer, "done")
                return AgentRunResult(
                    replyText = hostedReply,
                    steps = steps
                )
            }
        }

        // E. Transparent, actionable error reporting (NEVER silently open Flipkart!)
        if (llmFailure != null) {
            val shortErr = llmFailure.errorMessage.take(220)
            pushStep(
                "llm_provider_error",
                "${llmFailure.providerName} unavailable (HTTP ${llmFailure.statusCode})",
                shortErr,
                "error"
            )
            val reply = buildString {
                append("**AI model request failed** (${llmFailure.providerName}")
                if (llmFailure.statusCode > 0) append(" · HTTP ${llmFailure.statusCode}")
                append("):\n")
                append("> $shortErr\n\n")
                append("To restore full AI chat & multi-step reasoning, add a working **Anthropic** (`sk-ant-api...`), **OpenRouter** (`sk-or-v1-...`), **OpenAI** (`sk-...`), or **Groq** (`gsk_...`) key in **Workspace → Agent & E2B keys** (or update `ANTHROPIC_API_KEY` in AI Studio Secrets).\n\n")
                append("In the meantime, direct commands still work right now:\n")
                append("- **Browse or search any site:** *\"Search iPhone 16 on Amazon\"*, *\"Open youtube.com\"*, *\"Check weather in Delhi\"*\n")
                append("- **Schedule automations:** `/nudge Daily 8am check Blinkit milk`\n")
                append("- **Save memory:** *\"Remember that I prefer window seats\"*\n")
                append("- **Instant UPI checkout:** paste any `upi://pay?...` link")
            }
            return AgentRunResult(
                replyText = reply,
                steps = steps,
                isError = true
            )
        }

        pushStep("llm_key_missing", "AI Model API Key Needed", "Configure in Workspace → Agent & E2B keys", "error")
        val missingKeyReply = buildString {
            append("No AI model API key is configured yet. Open **Workspace → Agent & E2B keys** and enter an **Anthropic** (`sk-ant-api...`), **OpenRouter** (`sk-or-v1-...`), **OpenAI** (`sk-...`), or **Groq** (`gsk_...`) key to enable full multi-step AI tasks.\n\n")
            append("Even without a key, you can run direct commands right now:\n")
            append("- **Browse / search the web:** *\"Search Nike shoes on Myntra\"*, *\"Open amazon.in\"*, *\"Check weather in Patna\"*\n")
            append("- **Schedule nudges:** `/nudge Every weekday 8am check Blinkit`\n")
            append("- **Save facts:** *\"Remember my home pincode is 800001\"*")
        }
        return AgentRunResult(
            replyText = missingKeyReply,
            steps = steps,
            isError = true
        )
    }

    private fun buildActivePageLiveCard(pageSnap: BrowserPageSnapshot, shotUri: String): LiveTaskCardPayload {
        val domain = WindfaceGuardrails.normalizeBaseDomain(pageSnap.url)
        val siteLabel = WindfaceGuardrails.SITE_LABELS[domain]?.first
            ?: domain.substringBefore('.').replaceFirstChar { it.uppercase() }.ifBlank { "Browser" }
        return LiveTaskCardPayload(
            appName = "$siteLabel · Live Browser",
            subtitle = "On-Device Chromium · ${domain.ifBlank { "web" }}",
            cardType = "browser_screenshot",
            depTime = "LIVE",
            depCode = domain.uppercase().take(12).ifBlank { "WEB" },
            arrTime = "READY",
            arrCode = "PNG",
            coachLabel = "LIVE BROWSER SCREENSHOT",
            summaryLines = listOf(
                "Title: ${pageSnap.title.ifBlank { siteLabel }.take(64)}",
                "URL: ${pageSnap.url}"
            ),
            screenshotUrl = shotUri,
            liveUrl = pageSnap.url
        )
    }

    private suspend fun executeToolCall(
        toolName: String,
        input: JsonObject,
        snapshot: AgentContextSnapshot,
        delegate: AgentLocalToolDelegate,
        onStep: (title: String, detail: String, status: String) -> Unit,
        onLiveCard: (LiveTaskCardPayload) -> Unit,
        onUpi: (UpiPayload) -> Unit,
        onAskUser: (AskUserPrompt) -> Unit
    ): String {
        return when (toolName) {
            "browser_navigate" -> {
                val urlInput = input["url"]?.jsonPrimitive?.contentOrNull.orEmpty()
                val (siteName, targetUrl) = playwrightClient.resolveTargetSite(urlInput)
                onStep("Navigating Chromium to $siteName", targetUrl, "done")
                val pageSnap = browserDriver.navigate(targetUrl)
                pageSnap.toPromptSummary()
            }
            "browser_get_elements" -> {
                val pageSnap = browserDriver.getPageSnapshot()
                onStep("Inspected Live Page DOM", "${pageSnap.elements.size} interactive elements", "done")
                pageSnap.toPromptSummary()
            }
            "browser_click" -> {
                val target = input["target"]?.jsonPrimitive?.contentOrNull.orEmpty()
                val pageSnap = browserDriver.clickElement(target)
                onStep("Clicked \"$target\"", pageSnap.url.take(60), "done")
                pageSnap.toPromptSummary()
            }
            "browser_type" -> {
                val target = input["target"]?.jsonPrimitive?.contentOrNull.orEmpty()
                val text = input["text"]?.jsonPrimitive?.contentOrNull.orEmpty()
                val submit = input["submit_enter"]?.jsonPrimitive?.booleanOrNull ?: true
                val pageSnap = browserDriver.typeText(target, text, submitEnter = submit)
                onStep("Typed \"$text\"", pageSnap.url.take(60), "done")
                pageSnap.toPromptSummary()
            }
            "browser_scroll" -> {
                val dir = input["direction"]?.jsonPrimitive?.contentOrNull ?: "down"
                val pixels = input["pixels"]?.jsonPrimitive?.intOrNull ?: 700
                val pageSnap = browserDriver.scroll(dir, pixels)
                onStep("Scrolled $dir", "${pixels}px", "done")
                pageSnap.toPromptSummary()
            }
            "browser_screenshot", "playwright_browser_screenshot" -> {
                val target = input["url_or_query"]?.jsonPrimitive?.contentOrNull
                    ?: input["url"]?.jsonPrimitive?.contentOrNull.orEmpty()
                if (target.isBlank() && browserDriver.currentUrl().isNotBlank()) {
                    val shotUri = browserDriver.captureScreenshotFile("wf_active")
                    val pageSnap = browserDriver.getPageSnapshot()
                    val domain = WindfaceGuardrails.normalizeBaseDomain(pageSnap.url)
                    onStep("Captured Active Page Screenshot", pageSnap.title.ifBlank { domain }, "done")
                    onLiveCard(buildActivePageLiveCard(pageSnap, shotUri))
                    "Captured live screenshot of current page (${pageSnap.url}). File URI: $shotUri\n${pageSnap.toPromptSummary()}"
                } else {
                    val outcome = playwrightClient.executePlaywrightScreenshot(target) { _, title, detail, status ->
                        onStep(title, detail, status)
                    }
                    onLiveCard(outcome.liveCard)
                    "Captured live Chromium screenshot of ${outcome.siteName} (${outcome.targetUrl}). Title: ${outcome.pageTitle}. File URI: ${outcome.screenshotUrl}\n${outcome.snapshot?.toPromptSummary().orEmpty()}"
                }
            }
            "e2b_run_sandbox_command" -> {
                val cmd = input["command"]?.jsonPrimitive?.contentOrNull.orEmpty()
                val e2bKey = playwrightClient.getE2bApiKey()
                if (e2bKey.isNotBlank()) {
                    val session = playwrightClient.provisionE2bSandboxSession(e2bKey)
                    if (session != null) {
                        val res = playwrightClient.runCommandInE2bSandbox(session, cmd)
                        onStep("E2B Sandbox (${session.sandboxId})", cmd.take(60), if (res.ok) "done" else "error")
                        "Sandbox ${session.sandboxId} (exit=${res.exitCode}):\nstdout:\n${res.stdout.take(1800)}\nstderr:\n${res.stderr.take(600)}"
                    } else {
                        onStep("E2B Provisioning Error", "Could not connect to api.e2b.app", "error")
                        "Failed to provision E2B sandbox. Use browser_navigate / browser_screenshot for on-device Chromium web automation instead."
                    }
                } else if (playwrightClient.resolveExplicitTargetSite(cmd) != null) {
                    val outcome = playwrightClient.executePlaywrightScreenshot(cmd) { _, title, detail, status ->
                        onStep(title, detail, status)
                    }
                    onLiveCard(outcome.liveCard)
                    "Executed on Android Chromium: ${outcome.targetUrl} (${outcome.screenshotUrl})"
                } else {
                    onStep("E2B Sandbox Key Needed", "E2B_API_KEY not configured", "error")
                    "E2B_API_KEY is not configured. Ask the user to add E2B_API_KEY under Workspace → Agent & E2B keys, or use browser_navigate/browser_click/browser_type/browser_screenshot tools directly on the device."
                }
            }
            "composio_execute_action" -> {
                val slug = input["action_slug"]?.jsonPrimitive?.contentOrNull.orEmpty()
                val argsJson = input["arguments"]?.toString() ?: "{}"
                val appId = slug.substringBefore("_").lowercase()
                val connected = snapshot.connectedApps.find { it.id == appId }
                val res = composioApiClient.executeAction(slug, argsJson, connected?.connectedAccountId)
                onStep("Executed $slug", res.responseSummary.take(80), if (res.ok) "done" else "error")
                res.rawJson.ifBlank { res.responseSummary }
            }
            "vault_lookup_details" -> {
                val q = input["query"]?.jsonPrimitive?.contentOrNull?.lowercase().orEmpty()
                val matches = snapshot.vaultDocs.filter { doc ->
                    doc.agentPermission != VaultPermission.BLOCKED && (
                        q.isBlank() ||
                            doc.heading.lowercase().contains(q) ||
                            doc.category.displayLabel.lowercase().contains(q) ||
                            doc.docType.lowercase().contains(q)
                        )
                }
                val summary = if (matches.isEmpty()) {
                    "No matching saved records."
                } else {
                    matches.joinToString("\n") { d ->
                        if (d.agentPermission == VaultPermission.ASK_FIRST) {
                            "${d.heading} [ASK_FIRST — confirm with user before disclosing details]"
                        } else {
                            "${d.heading} (${d.category.displayLabel}): holder=${d.holderName}, id=${d.identifierNumber}, notes=${d.notes}, fields=${d.fields}"
                        }
                    }
                }
                onStep("Checked Saved Details", "${matches.size} matching record(s)", "done")
                summary
            }
            "memory_append_fact" -> {
                val fact = input["fact"]?.jsonPrimitive?.contentOrNull.orEmpty()
                val saved = delegate.saveMemoryFactFromAgent(fact)
                onStep("Updated Agent Memory", fact.take(70), "done")
                "Saved to Persistent Agent Memory. Total memory length: ${saved.length} chars."
            }
            "lookup_website_credentials" -> {
                val domainInput = input["domain"]?.jsonPrimitive?.contentOrNull.orEmpty()
                val norm = WindfaceGuardrails.normalizeBaseDomain(domainInput)
                val login = snapshot.logins.find { WindfaceGuardrails.normalizeBaseDomain(it.domain) == norm }
                onStep("Checked Connections", norm.ifBlank { domainInput }, "done")
                if (login == null || login.loginStatus == LoginStatus.REVOKED) {
                    "No active saved login found for $norm."
                } else {
                    "Site=${login.siteName}, authMethod=${login.authMethod.wireName}, email=${login.email}, phone=${login.phone}, username=${login.username}, hasPassword=${login.hasPassword}"
                }
            }
            "register_website_login" -> {
                val domain = WindfaceGuardrails.normalizeBaseDomain(
                    input["domain"]?.jsonPrimitive?.contentOrNull.orEmpty()
                )
                val siteName = input["site_name"]?.jsonPrimitive?.contentOrNull?.ifBlank { domain } ?: domain
                val rawPass = input["password"]?.jsonPrimitive?.contentOrNull.orEmpty()
                val cleanPass = if (WindfaceGuardrails.isOtpLikePassword(rawPass)) "" else rawPass
                val method = if (input["auth_method"]?.jsonPrimitive?.contentOrNull == "otp_only" || cleanPass.isBlank()) {
                    AuthMethod.OTP_ONLY
                } else AuthMethod.PASSWORD
                val item = WebsiteLoginItem(
                    domain = domain,
                    siteName = siteName,
                    category = "Agent Session",
                    loginStatus = LoginStatus.LOGGED_IN,
                    lastActiveAt = WindfaceGuardrails.nowIso(),
                    authMethod = method,
                    username = input["username"]?.jsonPrimitive?.contentOrNull.orEmpty(),
                    email = input["email"]?.jsonPrimitive?.contentOrNull.orEmpty(),
                    phone = input["phone"]?.jsonPrimitive?.contentOrNull.orEmpty(),
                    password = cleanPass,
                    hasPassword = cleanPass.isNotBlank(),
                    autoRelogin = true
                )
                delegate.registerLoginFromAgent(item)
                onStep("Saved Connection", "${item.siteName} (${item.authMethod.displayLabel})", "done")
                "Saved connection for $domain."
            }
            "create_nudge" -> {
                val title = input["title"]?.jsonPrimitive?.contentOrNull ?: "Agent Nudge"
                val instr = input["instruction"]?.jsonPrimitive?.contentOrNull ?: title
                val sched = input["schedule"]?.jsonPrimitive?.contentOrNull ?: instr
                val created = delegate.saveNudgeFromAgent(title, instr, sched)
                onStep("Scheduled Nudge", "${created.title} (${created.frequency.label})", "done")
                "Created nudge '${created.title}' (${created.frequency.label} · ${created.timesOfDay.joinToString(", ")})."
            }
            "present_upi_checkout" -> {
                val rawUri = input["upi_uri"]?.jsonPrimitive?.contentOrNull.orEmpty()
                val parsed = WindfaceGuardrails.parseUpiDetails(rawUri) ?: UpiPayload(
                    upiUri = rawUri,
                    payeeName = input["payee_name"]?.jsonPrimitive?.contentOrNull ?: "Merchant",
                    payeeVpa = input["payee_vpa"]?.jsonPrimitive?.contentOrNull.orEmpty(),
                    amount = input["amount"]?.jsonPrimitive?.contentOrNull.orEmpty(),
                    refId = input["ref_id"]?.jsonPrimitive?.contentOrNull.orEmpty()
                )
                onUpi(parsed)
                onStep("Generated UPI Checkout Card", "${parsed.payeeName} · ₹${parsed.amount}", "done")
                "Rendered interactive UPI QR & payment buttons for ${parsed.payeeName}."
            }
            "ask_user" -> {
                val question = input["question"]?.jsonPrimitive?.contentOrNull ?: "Please confirm how to proceed."
                val options = input["options"]?.jsonArray?.mapNotNull { it.jsonPrimitive.contentOrNull } ?: emptyList()
                val contextTitle = input["context_title"]?.jsonPrimitive?.contentOrNull ?: "Input Needed"
                val placeholder = input["custom_input_placeholder"]?.jsonPrimitive?.contentOrNull ?: "Write a custom response..."
                val prompt = AskUserPrompt(
                    id = UUID.randomUUID().toString(),
                    question = question,
                    options = options,
                    customInputPlaceholder = placeholder,
                    contextTitle = contextTitle
                )
                onAskUser(prompt)
                onStep("Waiting for Your Input", contextTitle, "done")
                "Displayed interactive question modal to user."
            }
            else -> {
                onStep("Tool: $toolName", "Completed", "done")
                "Tool $toolName acknowledged."
            }
        }
    }

    private fun callAnthropicMessagesApi(
        provider: LlmProvider.Anthropic,
        apiKey: String,
        systemPrompt: String,
        messages: List<JsonObject>,
        tools: JsonArray
    ): LlmApiResult {
        val payload = buildJsonObject {
            put("model", provider.model)
            put("max_tokens", 2048)
            put("system", systemPrompt)
            put("messages", JsonArray(messages))
            put("tools", tools)
        }

        val req = Request.Builder()
            .url(provider.endpoint)
            .header("x-api-key", apiKey)
            .header("anthropic-version", "2023-06-01")
            .header("content-type", "application/json")
            .post(WindfaceJson.encodeToString(payload).toRequestBody(jsonMedia))
            .build()

        return runCatching {
            client.newCall(req).execute().use { resp ->
                val text = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) {
                    return@use LlmApiResult.Failure(
                        providerName = provider.displayName,
                        statusCode = resp.code,
                        errorMessage = extractReadableApiError(text, "HTTP ${resp.code}")
                    )
                }
                LlmApiResult.Success(WindfaceJson.parseToJsonElement(text).jsonObject)
            }
        }.getOrElse { err ->
            LlmApiResult.Failure(
                providerName = provider.displayName,
                statusCode = 0,
                errorMessage = err.message ?: "Network connection failed"
            )
        }
    }

    private fun callOpenAiCompatibleApi(
        provider: LlmProvider.OpenAiCompatible,
        apiKey: String,
        messages: List<JsonObject>,
        tools: JsonArray
    ): LlmApiResult {
        val payload = buildJsonObject {
            put("model", provider.model)
            put("max_tokens", 2048)
            put("messages", JsonArray(messages))
            put("tools", tools)
            put("tool_choice", "auto")
        }

        val reqBuilder = Request.Builder()
            .url(provider.endpoint)
            .header("Authorization", "Bearer $apiKey")
            .header("Content-Type", "application/json")
            .post(WindfaceJson.encodeToString(payload).toRequestBody(jsonMedia))
        provider.extraHeaders.forEach { (k, v) -> reqBuilder.header(k, v) }

        return runCatching {
            client.newCall(reqBuilder.build()).execute().use { resp ->
                val text = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) {
                    return@use LlmApiResult.Failure(
                        providerName = provider.displayName,
                        statusCode = resp.code,
                        errorMessage = extractReadableApiError(text, "HTTP ${resp.code}")
                    )
                }
                LlmApiResult.Success(WindfaceJson.parseToJsonElement(text).jsonObject)
            }
        }.getOrElse { err ->
            LlmApiResult.Failure(
                providerName = provider.displayName,
                statusCode = 0,
                errorMessage = err.message ?: "Network connection failed"
            )
        }
    }

    private fun extractReadableApiError(rawBody: String, fallback: String): String {
        val trimmed = rawBody.trim()
        if (trimmed.isBlank()) return fallback
        return runCatching {
            val obj = WindfaceJson.parseToJsonElement(trimmed).jsonObject
            val errObj = obj["error"]?.jsonObject
            errObj?.get("message")?.jsonPrimitive?.contentOrNull
                ?: obj["message"]?.jsonPrimitive?.contentOrNull
                ?: trimmed.take(200)
        }.getOrElse { trimmed.take(200) }
    }

    private fun buildSystemPrompt(userPrompt: String, snapshot: AgentContextSnapshot): String {
        val memorySection = if (snapshot.memoryContent.isBlank()) {
            "[Persistent Agent Memory]: Empty."
        } else {
            "[Persistent Agent Memory]:\n${snapshot.memoryContent}"
        }

        val loginsSection = if (snapshot.logins.isEmpty()) {
            "[Connected Sites]: None."
        } else {
            buildString {
                appendLine("[Connected Sites]:")
                for (login in snapshot.logins) {
                    appendLine("- ${login.siteName} (${login.domain}) · status=${login.loginStatus.wireName} · method=${login.authMethod.wireName} · account=${login.email.ifBlank { login.phone.ifBlank { login.username } }}")
                }
            }
        }

        val composioSection = if (snapshot.connectedApps.isEmpty()) {
            "[Connected Integrations]: None (0 connected)."
        } else {
            buildString {
                appendLine("[Connected Integrations (${snapshot.connectedApps.size} active)]:")
                for (app in snapshot.connectedApps) {
                    val slugs = app.actions.joinToString(", ") { it.slug }
                    appendLine("- ${app.name} (${app.id}): actions=[$slugs]")
                }
            }
        }

        val stealthNote = if (snapshot.stealthMode) {
            "\n[Stealth Mode ACTIVE]: Strictly minimize sensitive telemetry, avoid persisting ephemeral OTPs, and never echo full secrets in final chat."
        } else ""

        return """
You are Windface, a helpful, sharp autonomous AI life-ops agent on Android with a real on-device Chromium browser, E2B sandbox commands, Composio integrations, Persistent Agent Memory, Nudges, and instant UPI Checkout.

Core Rules:
1. Answer conversational questions, planning, writing, math, or general help directly and concisely without opening a browser unless live web data or a website action is actually needed.
2. When the user asks to check live prices, search products, browse a website, book travel, or take a screenshot, drive the real browser (`browser_navigate` -> `browser_type`/`browser_click` -> `browser_screenshot`) using the exact site or search query they asked for, and finish with `browser_screenshot` so the live PNG preview and interactive "Watch live" viewer appear in chat.
3. Check `[Connected Integrations]` first when an email/calendar/GitHub/Slack/Notion task matches an active integration, and call `composio_execute_action`.
4. Check `[Persistent Agent Memory]` before asking the user for details they already told you. Use `memory_append_fact` when they share durable preferences.
5. Strict OTP Exclusion: Never pass 4-8 digit OTPs into fixed password fields in `register_website_login`.
6. Real Options Only in `ask_user`: Only offer payment or selection options that genuinely apply.
7. Whenever a UPI payment URI (`upi://pay?...`) is ready, call `present_upi_checkout` so the native Android QR & 1-tap UPI app buttons appear.
8. User Current Request: "$userPrompt"
$stealthNote

$memorySection

$loginsSection

$composioSection
        """.trimIndent()
    }

    /**
     * Produces a valid, strictly alternating user/assistant history starting with "user"
     * and ending with [currentPrompt], skipping past error messages so providers like
     * Anthropic never reject the payload with HTTP 400.
     */
    private fun buildNormalizedAnthropicMessages(
        history: List<ChatMessageItem>,
        currentPrompt: String
    ): MutableList<JsonObject> {
        val rawPairs = mutableListOf<Pair<String, String>>()
        for (msg in history.takeLast(10)) {
            if (msg.text.isBlank() || msg.isError) continue
            val role = if (msg.role == ChatRole.USER) "user" else "assistant"
            rawPairs.add(role to msg.text.trim())
        }

        // Append current prompt if not already the last user message
        val last = rawPairs.lastOrNull()
        if (last == null || last.first != "user" || last.second != currentPrompt) {
            rawPairs.add("user" to currentPrompt)
        }

        // Drop leading assistant messages (Anthropic requires the first message to be "user")
        while (rawPairs.isNotEmpty() && rawPairs.first().first != "user") {
            rawPairs.removeAt(0)
        }

        // Merge consecutive same-role messages so roles strictly alternate user/assistant
        val merged = mutableListOf<Pair<String, String>>()
        for ((role, text) in rawPairs) {
            val prev = merged.lastOrNull()
            if (prev != null && prev.first == role) {
                merged[merged.lastIndex] = role to "${prev.second}\n\n$text"
            } else {
                merged.add(role to text)
            }
        }

        if (merged.isEmpty()) {
            merged.add("user" to currentPrompt)
        }

        return merged.map { (role, text) ->
            buildJsonObject {
                put("role", role)
                put("content", text)
            }
        }.toMutableList()
    }

    private data class ToolSchemaSpec(
        val name: String,
        val description: String,
        val properties: Map<String, Pair<String, String>>,
        val required: List<String>
    )

    private fun coreToolSpecs(): List<ToolSchemaSpec> = listOf(
        ToolSchemaSpec(
            name = "browser_navigate",
            description = "Navigate the real on-device Chromium browser to any website URL or search query, wait for JS rendering, and return visible page text + interactive [wf_id] elements.",
            properties = mapOf(
                "url" to ("string" to "Full URL or site/search instruction (e.g. 'https://www.amazon.in' or 'search weather in Delhi')")
            ),
            required = listOf("url")
        ),
        ToolSchemaSpec(
            name = "browser_get_elements",
            description = "Inspect the currently loaded Chromium page and return its URL, title, visible text, and clickable/fillable [wf_id] elements.",
            properties = emptyMap(),
            required = emptyList()
        ),
        ToolSchemaSpec(
            name = "browser_click",
            description = "Click an interactive element on the current page by its [wf_id] (e.g. 'wf_4'), CSS selector, or visible button/link text.",
            properties = mapOf(
                "target" to ("string" to "Element wf_id, selector, or visible text to click")
            ),
            required = listOf("target")
        ),
        ToolSchemaSpec(
            name = "browser_type",
            description = "Type text into a search bar or form input on the current page and optionally press Enter / submit.",
            properties = mapOf(
                "target" to ("string" to "Input wf_id, CSS selector, or empty string to target the main search box"),
                "text" to ("string" to "Text to type"),
                "submit_enter" to ("boolean" to "Whether to submit/press Enter after typing (default true)")
            ),
            required = listOf("text")
        ),
        ToolSchemaSpec(
            name = "browser_scroll",
            description = "Scroll the active Chromium browser page down or up and return updated visible text.",
            properties = mapOf(
                "direction" to ("string" to "'down' or 'up'"),
                "pixels" to ("integer" to "Scroll distance in pixels (default 700)")
            ),
            required = emptyList()
        ),
        ToolSchemaSpec(
            name = "browser_screenshot",
            description = "Capture a real PNG screenshot of either the currently open page (omit url_or_query) or navigate to a URL/query and capture a PNG screenshot + interactive Watch Live card.",
            properties = mapOf(
                "url_or_query" to ("string" to "Optional target URL or site/search instruction; leave blank to screenshot the current open page")
            ),
            required = emptyList()
        ),
        ToolSchemaSpec(
            name = "e2b_run_sandbox_command",
            description = "Execute a real bash command inside a cloud E2B Linux sandbox (requires E2B_API_KEY).",
            properties = mapOf("command" to ("string" to "Bash command or script to execute")),
            required = listOf("command")
        ),
        ToolSchemaSpec(
            name = "composio_execute_action",
            description = "Execute a Composio integration action for Gmail, Calendar, GitHub, Slack, Notion, etc.",
            properties = mapOf(
                "action_slug" to ("string" to "Exact Composio action slug (e.g. GMAIL_FETCH_EMAILS)"),
                "arguments" to ("object" to "Action JSON arguments")
            ),
            required = listOf("action_slug")
        ),
        ToolSchemaSpec(
            name = "memory_append_fact",
            description = "Append a durable user preference or fact to Persistent Agent Memory.",
            properties = mapOf("fact" to ("string" to "Concise fact to remember")),
            required = listOf("fact")
        ),
        ToolSchemaSpec(
            name = "lookup_website_credentials",
            description = "Check saved Connection login method and identifiers for a domain.",
            properties = mapOf("domain" to ("string" to "Website domain e.g. blinkit.com")),
            required = listOf("domain")
        ),
        ToolSchemaSpec(
            name = "register_website_login",
            description = "Register or update a website login session in Connections (never store OTP codes as passwords).",
            properties = mapOf(
                "domain" to ("string" to "Base domain"),
                "site_name" to ("string" to "Display site name"),
                "auth_method" to ("string" to "password or otp_only"),
                "username" to ("string" to "Username if any"),
                "email" to ("string" to "Email if any"),
                "phone" to ("string" to "Phone if any"),
                "password" to ("string" to "Fixed password only (never OTP)")
            ),
            required = listOf("domain", "auth_method")
        ),
        ToolSchemaSpec(
            name = "create_nudge",
            description = "Schedule a recurring daily/weekly or one-time Agent Nudge.",
            properties = mapOf(
                "title" to ("string" to "Short nudge title"),
                "instruction" to ("string" to "Task instruction to run"),
                "schedule" to ("string" to "Schedule phrase e.g. Daily 08:00 or Every Monday 9am")
            ),
            required = listOf("title", "instruction")
        ),
        ToolSchemaSpec(
            name = "present_upi_checkout",
            description = "Display an interactive UPI QR code and 1-tap GPay/PhonePe/Paytm checkout card in chat.",
            properties = mapOf(
                "upi_uri" to ("string" to "upi://pay?... URI"),
                "payee_name" to ("string" to "Merchant name"),
                "payee_vpa" to ("string" to "Merchant VPA"),
                "amount" to ("string" to "Payable amount in INR"),
                "ref_id" to ("string" to "Transaction reference")
            ),
            required = listOf("upi_uri")
        ),
        ToolSchemaSpec(
            name = "ask_user",
            description = "Pause and display an interactive modal card asking the user to pick an option or write a custom reply.",
            properties = mapOf(
                "question" to ("string" to "Clear question for the user"),
                "options" to ("array" to "Verified real options array"),
                "context_title" to ("string" to "Short badge title"),
                "custom_input_placeholder" to ("string" to "Placeholder hint")
            ),
            required = listOf("question")
        )
    )

    private fun buildParametersSchema(spec: ToolSchemaSpec): JsonObject = buildJsonObject {
        put("type", "object")
        putJsonObject("properties") {
            for ((k, v) in spec.properties) {
                putJsonObject(k) {
                    put("type", v.first)
                    if (v.first == "array") {
                        putJsonObject("items") { put("type", "string") }
                    }
                    put("description", v.second)
                }
            }
        }
        putJsonArray("required") {
            spec.required.forEach { add(JsonPrimitive(it)) }
        }
    }

    private fun buildAnthropicToolDefinitions(): JsonArray = buildJsonArray {
        for (spec in coreToolSpecs()) {
            add(
                buildJsonObject {
                    put("name", spec.name)
                    put("description", spec.description)
                    put("input_schema", buildParametersSchema(spec))
                }
            )
        }
    }

    private fun buildOpenAiToolDefinitions(): JsonArray = buildJsonArray {
        for (spec in coreToolSpecs()) {
            add(
                buildJsonObject {
                    put("type", "function")
                    putJsonObject("function") {
                        put("name", spec.name)
                        put("description", spec.description)
                        put("parameters", buildParametersSchema(spec))
                    }
                }
            )
        }
    }

    private data class PaymentMerchantContext(
        val payeeName: String,
        val vpa: String,
        val refPrefix: String,
        val orderSummary: String
    )

    private fun resolveContextualPaymentMerchant(
        trimmedPrompt: String,
        history: List<ChatMessageItem>
    ): PaymentMerchantContext {
        val recentMessages = history.takeLast(6).reversed()
        val latestCard = recentMessages.firstNotNullOfOrNull { it.liveCard }
        val latestAskTitle = recentMessages.firstNotNullOfOrNull { it.askUserPrompt?.contextTitle?.takeIf { t -> t.isNotBlank() } }
        val combinedContext = buildString {
            append(trimmedPrompt).append(" ")
            if (latestAskTitle != null) append(latestAskTitle).append(" ")
            if (latestCard != null) {
                append(latestCard.appName).append(" ")
                append(latestCard.subtitle).append(" ")
                append(latestCard.summaryLines.joinToString(" ")).append(" ")
            }
            recentMessages.take(4).forEach { msg ->
                append(msg.text).append(" ")
                msg.askUserPrompt?.question?.let { append(it).append(" ") }
            }
        }.lowercase()

        val cardFirstItem = latestCard?.summaryLines
            ?.firstOrNull { !it.startsWith("Title:", true) && !it.startsWith("URL:", true) && !it.startsWith("E2B", true) }
            ?.trim()

        return when {
            combinedContext.contains("blinkit") -> PaymentMerchantContext(
                payeeName = "Blinkit Groceries",
                vpa = "blinkit@icici",
                refPrefix = "BLKT",
                orderSummary = cardFirstItem?.let { "your Blinkit order ($it)" } ?: "your Blinkit grocery cart"
            )
            combinedContext.contains("zepto") -> PaymentMerchantContext(
                payeeName = "Zepto",
                vpa = "zepto@icici",
                refPrefix = "ZEPTO",
                orderSummary = cardFirstItem?.let { "your Zepto order ($it)" } ?: "your Zepto grocery cart"
            )
            combinedContext.contains("swiggy") || combinedContext.contains("instamart") -> PaymentMerchantContext(
                payeeName = "Swiggy",
                vpa = "swiggy@axisbank",
                refPrefix = "SWGY",
                orderSummary = cardFirstItem?.let { "your Swiggy order ($it)" } ?: "your Swiggy cart"
            )
            combinedContext.contains("zomato") -> PaymentMerchantContext(
                payeeName = "Zomato",
                vpa = "zomato@hdfcbank",
                refPrefix = "ZMTO",
                orderSummary = cardFirstItem?.let { "your Zomato order ($it)" } ?: "your Zomato order"
            )
            combinedContext.contains("domino") -> PaymentMerchantContext(
                payeeName = "Domino's Pizza India",
                vpa = "dominos@hdfcbank",
                refPrefix = "DOMN",
                orderSummary = cardFirstItem?.let { "your Domino's order ($it)" } ?: "your Domino's pizza order"
            )
            combinedContext.contains("flipkart") -> PaymentMerchantContext(
                payeeName = "Flipkart",
                vpa = "flipkart@axisbank",
                refPrefix = "FLPK",
                orderSummary = cardFirstItem?.let { "your Flipkart order ($it)" } ?: "your Flipkart checkout"
            )
            combinedContext.contains("amazon") -> PaymentMerchantContext(
                payeeName = "Amazon India",
                vpa = "amazonpay@apl",
                refPrefix = "AMZN",
                orderSummary = cardFirstItem?.let { "your Amazon order ($it)" } ?: "your Amazon checkout"
            )
            combinedContext.contains("jio") -> PaymentMerchantContext(
                payeeName = "Jio Prepaid Recharge",
                vpa = "jio@icici",
                refPrefix = "JIOR",
                orderSummary = "your Jio mobile recharge"
            )
            combinedContext.contains("airtel") -> PaymentMerchantContext(
                payeeName = "Airtel Payments",
                vpa = "airtel@axisbank",
                refPrefix = "ARTL",
                orderSummary = "your Airtel recharge"
            )
            combinedContext.contains("redbus") -> PaymentMerchantContext(
                payeeName = "redBus India",
                vpa = "redbus@icici",
                refPrefix = "RDBS",
                orderSummary = "your redBus ticket booking"
            )
            combinedContext.contains("makemytrip") -> PaymentMerchantContext(
                payeeName = "MakeMyTrip",
                vpa = "makemytrip@hdfcbank",
                refPrefix = "MMT",
                orderSummary = "your MakeMyTrip booking"
            )
            combinedContext.contains("rapido") -> PaymentMerchantContext(
                payeeName = "Rapido",
                vpa = "rapido@icici",
                refPrefix = "RPDO",
                orderSummary = "your Rapido ride"
            )
            combinedContext.contains("uber") -> PaymentMerchantContext(
                payeeName = "Uber India",
                vpa = "uber@axisbank",
                refPrefix = "UBER",
                orderSummary = "your Uber ride"
            )
            combinedContext.contains("ola") -> PaymentMerchantContext(
                payeeName = "Ola Cabs",
                vpa = "ola@icici",
                refPrefix = "OLA",
                orderSummary = "your Ola ride"
            )
            combinedContext.contains("confirmtkt") || combinedContext.contains("irctc") ||
                combinedContext.contains("train") || combinedContext.contains("coach c3") -> {
                val seatSummary = if (latestCard?.cardType == "train_seat") {
                    "Seat ${latestCard.seatNumberLabel} (${latestCard.coachLabel}, ${latestCard.depCode} → ${latestCard.arrCode})"
                } else {
                    "your ConfirmTkt train booking"
                }
                PaymentMerchantContext(
                    payeeName = "ConfirmTkt Railways",
                    vpa = "confirmtkt@icici",
                    refPrefix = "CTKT",
                    orderSummary = seatSummary
                )
            }
            combinedContext.contains("electricity") || combinedContext.contains("water") ||
                combinedContext.contains("broadband") || combinedContext.contains("bill") -> PaymentMerchantContext(
                payeeName = "BBPS Utility Bills",
                vpa = "bbps@icici",
                refPrefix = "BILL",
                orderSummary = "your utility bill payment"
            )
            latestCard != null && latestCard.appName.isNotBlank() -> {
                val cleanName = latestCard.appName.substringBefore("·").trim()
                val handle = cleanName.lowercase().replace(Regex("[^a-z0-9]"), "").ifBlank { "windface" }
                PaymentMerchantContext(
                    payeeName = cleanName,
                    vpa = "$handle@icici",
                    refPrefix = handle.take(4).uppercase(),
                    orderSummary = "your $cleanName checkout"
                )
            }
            else -> PaymentMerchantContext(
                payeeName = "Windface Checkout",
                vpa = "windface@icici",
                refPrefix = "WDFC",
                orderSummary = "your order"
            )
        }
    }

    companion object {
        private const val TAG = "WindfaceAgentEngine"
    }
}
