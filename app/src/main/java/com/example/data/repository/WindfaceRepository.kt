package com.example.data.repository

import android.content.Context
import android.net.Uri
import android.util.Base64
import com.example.data.local.AgentMemoryEntity
import com.example.data.local.AppDatabase
import com.example.data.local.ProactiveSettingsEntity
import com.example.data.local.toDomain
import com.example.data.local.toEntity
import com.example.data.remote.CloudChatSnapshot
import com.example.data.remote.CloudSseEvent
import com.example.data.remote.ComposioApiClient
import com.example.data.remote.ComposioConnectResult
import com.example.data.remote.ComposioExecuteResult
import com.example.data.remote.RemoteChatMessage
import com.example.data.remote.SupabaseChatsFetchResult
import com.example.data.remote.SupabaseSyncClient
import com.example.data.remote.WindfaceCloudClient
import com.example.domain.AgentMemoryState
import com.example.domain.AgentNudgeItem
import com.example.domain.AgentStepItem
import com.example.domain.AskUserPrompt
import com.example.domain.AuthMethod
import com.example.domain.ChatAvatarStore
import com.example.domain.ChatMessageItem
import com.example.domain.ChatRole
import com.example.domain.ChatThreadItem
import com.example.domain.CheckoutBreakdownPayload
import com.example.domain.IntegrationItem
import com.example.domain.LiveTaskCardPayload
import com.example.domain.LoginStatus
import com.example.domain.NudgeStatus
import com.example.domain.PreferredPaymentApp
import com.example.domain.ProactiveCheckInLog
import com.example.domain.ProactiveConfig
import com.example.domain.UpiPayload
import com.example.domain.VaultDocument
import com.example.domain.VaultPermission
import com.example.domain.WebsiteLoginItem
import com.example.domain.WindfaceGuardrails
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.withContext
import okhttp3.Call
import java.time.LocalDate
import java.time.ZoneId
import java.util.UUID
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicReference

class WindfaceRepository(context: Context) {

    private val appContext = context.applicationContext
    private val db = AppDatabase.getInstance(appContext)
    private val chatDao = db.chatDao()
    private val vaultDao = db.vaultDao()
    private val loginDao = db.websiteLoginDao()
    private val memoryDao = db.memoryDao()
    private val nudgeDao = db.nudgeDao()
    private val integrationDao = db.integrationDao()

    val browserDriver = com.example.data.remote.AndroidBrowserDriver(appContext)
    val playwrightClient = com.example.data.remote.E2BPlaywrightClient(appContext, browserDriver)
    val cloudClient = WindfaceCloudClient(
        context = appContext,
        serverUrlProvider = { playwrightClient.getWindfaceServerUrl() },
        apiTokenProvider = { playwrightClient.getWindfaceApiToken() }
    )
    val composioClient = ComposioApiClient(appContext) { playwrightClient.getComposioApiKey() }
    val supabaseClient = SupabaseSyncClient(appContext)
    val avatarStore = ChatAvatarStore(appContext)

    private val activeAgentSseCall = AtomicReference<Call?>(null)
    private val userStopRequested = AtomicBoolean(false)

    private val _activeLiveVncUrl = MutableStateFlow("")
    val activeLiveVncUrl: StateFlow<String> = _activeLiveVncUrl.asStateFlow()

    private val _activeSandboxId = MutableStateFlow("")
    val activeSandboxId: StateFlow<String> = _activeSandboxId.asStateFlow()

    private val _latestCloudStatus = MutableStateFlow("")
    val latestCloudStatus: StateFlow<String> = _latestCloudStatus.asStateFlow()

    private val userPrefs = appContext.getSharedPreferences("windface_user_prefs", Context.MODE_PRIVATE)

    private val _preferredPaymentApp = MutableStateFlow(
        PreferredPaymentApp.fromWireName(userPrefs.getString("preferred_payment_app", PreferredPaymentApp.GOOGLE_PAY.wireName))
    )
    val preferredPaymentApp: StateFlow<PreferredPaymentApp> = _preferredPaymentApp.asStateFlow()

    fun setPreferredPaymentApp(app: PreferredPaymentApp) {
        _preferredPaymentApp.value = app
        userPrefs.edit().putString("preferred_payment_app", app.wireName).apply()
    }

    private val _cloudConnected = MutableStateFlow(false)
    val cloudConnected: StateFlow<Boolean> = _cloudConnected.asStateFlow()

    val threads: Flow<List<ChatThreadItem>> = chatDao.observeThreads().map { list -> list.map { it.toDomain() } }
    val vaultDocs: Flow<List<VaultDocument>> = vaultDao.observeDocuments().map { list -> list.map { it.toDomain() } }
    val websiteLogins: Flow<List<WebsiteLoginItem>> = loginDao.observeLogins().map { list -> list.map { it.toDomain() } }
    val integrations: Flow<List<IntegrationItem>> = integrationDao.observeIntegrations().map { list -> list.map { it.toDomain() } }
    val nudges: Flow<List<AgentNudgeItem>> = nudgeDao.observeNudges().map { list -> list.map { it.toDomain() } }

    val agentMemory: Flow<AgentMemoryState> = memoryDao.observeMemory().map { entity ->
        AgentMemoryState(
            content = entity?.content.orEmpty(),
            updatedAt = entity?.updatedAt ?: WindfaceGuardrails.nowIso()
        )
    }

    val proactiveConfig: Flow<ProactiveConfig> = combine(
        nudgeDao.observeProactiveSettings(),
        nudgeDao.observeProactiveLogs()
    ) { settings, logs ->
        ProactiveConfig(
            enabled = settings?.enabled ?: true,
            lastEvaluatedAt = settings?.lastEvaluatedAt,
            lastProactiveSentAt = settings?.lastProactiveSentAt,
            recentLogs = logs.map { it.toDomain() }
        )
    }

    fun observeMessages(chatId: Long): Flow<List<ChatMessageItem>> =
        chatDao.observeMessages(chatId).map { list -> list.map { it.toDomain() } }

    suspend fun initializeIfNeeded(): Pair<Long?, SupabaseChatsFetchResult?> {
        if (integrationDao.countIntegrations() == 0) {
            val bundled = composioClient.loadBundledCatalog()
            if (bundled.isNotEmpty()) {
                integrationDao.upsertIntegrations(bundled.map { it.toEntity() })
            }
        }
        if (nudgeDao.getProactiveSettingsOnce() == null) {
            nudgeDao.upsertProactiveSettings(
                ProactiveSettingsEntity(
                    id = 1,
                    enabled = true,
                    lastEvaluatedAt = null,
                    lastProactiveSentAt = null
                )
            )
        }
        if (memoryDao.getMemoryOnce() == null) {
            memoryDao.upsertMemory(
                AgentMemoryEntity(
                    id = 1,
                    content = "",
                    updatedAt = WindfaceGuardrails.nowIso()
                )
            )
        }

        // Primary path: 100% E2B Cloud sync directly from live Windface-v2 server (https://windface.pro)
        val cloudSnapshot = syncFromWindfaceCloud(chatId = null)
        if (cloudSnapshot != null && cloudSnapshot.ok) {
            syncWorkspaceFromCloud()
            val status = SupabaseChatsFetchResult(
                ok = true,
                configured = true,
                statusMessage = "Connected to ${cloudClient.baseUrl()} · ${cloudSnapshot.threads.size} cloud tasks synced."
            )
            return cloudSnapshot.chatId.takeIf { it > 0L } to status
        }

        // Offline fallback: preserve local cache or seed starter thread if empty
        val existingThreads = chatDao.getThreadsOnce()
        if (existingThreads.isEmpty()) {
            seedDefaultJaipurTrainThread()
        }
        val offlineStatus = SupabaseChatsFetchResult(
            ok = false,
            configured = true,
            statusMessage = "Offline cache active · Could not reach ${cloudClient.baseUrl()}."
        )
        return chatDao.getThreadsOnce().firstOrNull()?.chatId to offlineStatus
    }

    suspend fun syncFromWindfaceCloud(chatId: Long? = null): CloudChatSnapshot? {
        val snapshot = cloudClient.fetchDashboardChat(chatId) ?: run {
            _cloudConnected.value = false
            return null
        }
        _cloudConnected.value = true
        _activeSandboxId.value = snapshot.sandboxId
        if (snapshot.liveUrl.isNotBlank()) {
            _activeLiveVncUrl.value = snapshot.liveUrl
        }
        _latestCloudStatus.value = snapshot.latestStatus

        // Replace stale demo threads once real cloud threads are available
        if (snapshot.threads.isNotEmpty()) {
            val cloudIds = snapshot.threads.map { it.chatId }.toSet()
            val demoIds = setOf(1001L, 1002L, 1003L, 1004L, 1005L, 1006L)
            for (demoId in demoIds) {
                if (!cloudIds.contains(demoId)) {
                    chatDao.deleteMessagesForThread(demoId)
                    chatDao.deleteThread(demoId)
                }
            }
            for (thread in snapshot.threads) {
                chatDao.upsertThread(thread.toEntity())
            }
        }

        if (snapshot.chatId > 0L) {
            if (chatDao.getThread(snapshot.chatId) == null) {
                val fallbackThread = ChatThreadItem(
                    chatId = snapshot.chatId,
                    title = WindfaceGuardrails.formatShortTaskTitle(
                        snapshot.activeTask.ifBlank { snapshot.messages.firstOrNull()?.text.orEmpty() },
                        fallback = "Windface Task"
                    ),
                    preview = snapshot.messages.lastOrNull()?.text?.take(90).orEmpty().ifBlank { "Ask Windface any task..." },
                    tag = "General",
                    pinned = false,
                    customTitle = false,
                    messageCount = snapshot.messages.size,
                    createdAt = snapshot.messages.firstOrNull()?.createdAt ?: WindfaceGuardrails.nowIso(),
                    updatedAt = snapshot.messages.lastOrNull()?.createdAt ?: WindfaceGuardrails.nowIso()
                )
                chatDao.upsertThread(fallbackThread.toEntity())
            }
            if (snapshot.messages.isNotEmpty()) {
                replaceThreadMessagesCleanly(snapshot.chatId, snapshot.messages)
            }
        }

        return snapshot
    }

    suspend fun syncWorkspaceFromCloud() {
        runCatching {
            cloudClient.fetchLogins()?.let { remoteLogins ->
                for (item in remoteLogins) {
                    loginDao.upsertLogin(item.toEntity())
                }
            }
        }
        runCatching {
            cloudClient.fetchIntegrations()?.let { remoteApps ->
                if (remoteApps.isNotEmpty()) {
                    val existingById = integrationDao.getIntegrationsOnce().associateBy { it.id.lowercase() }
                    val merged = remoteApps.map { remote ->
                        val local = existingById[remote.id.lowercase()]?.toDomain()
                        remote.copy(
                            actions = if (remote.actions.isNotEmpty()) remote.actions else local?.actions.orEmpty()
                        ).toEntity()
                    }
                    integrationDao.upsertIntegrations(merged)
                }
            }
        }
        runCatching {
            cloudClient.fetchMemory()?.let { mem ->
                memoryDao.upsertMemory(
                    AgentMemoryEntity(
                        id = 1,
                        content = mem.content,
                        updatedAt = mem.updatedAt
                    )
                )
            }
        }
        runCatching {
            cloudClient.fetchNudges()?.let { sync ->
                for (n in sync.nudges) {
                    nudgeDao.upsertNudge(n.toEntity())
                }
                sync.proactiveConfig?.let { pro ->
                    nudgeDao.upsertProactiveSettings(
                        ProactiveSettingsEntity(
                            id = 1,
                            enabled = pro.enabled,
                            lastEvaluatedAt = pro.lastEvaluatedAt,
                            lastProactiveSentAt = pro.lastProactiveSentAt
                        )
                    )
                    for (log in pro.recentLogs) {
                        nudgeDao.insertProactiveLog(log.toEntity())
                    }
                }
            }
        }
    }

    private suspend fun replaceThreadMessagesCleanly(
        chatId: Long,
        cloudMessages: List<ChatMessageItem>
    ) {
        val existing = chatDao.getMessagesOnce(chatId).map { it.toDomain() }
        // Preserve locally collected live steps on matching assistant messages if cloud snapshot omits them
        val existingStepsByAssistantText = existing
            .filter { it.role == ChatRole.ASSISTANT && it.steps.isNotEmpty() && it.text.isNotBlank() }
            .associateBy({ it.text.trim() }, { it.steps })
        val mergedMessages = cloudMessages.mapIndexed { idx, msg ->
            if (msg.role == ChatRole.ASSISTANT && msg.steps.isEmpty()) {
                val preserved = existingStepsByAssistantText[msg.text.trim()]
                    ?: existing.getOrNull(idx)?.takeIf { it.role == ChatRole.ASSISTANT && it.steps.isNotEmpty() }?.steps
                if (!preserved.isNullOrEmpty()) msg.copy(steps = preserved) else msg
            } else {
                msg
            }
        }

        // Skip write if identical to prevent unnecessary LazyColumn recomposition flicker
        if (existing.size == mergedMessages.size &&
            existing.zip(mergedMessages).all { (a, b) ->
                a.role == b.role &&
                    a.text == b.text &&
                    a.steps == b.steps &&
                    a.upiPayload == b.upiPayload &&
                    a.checkoutBreakdown == b.checkoutBreakdown &&
                    a.liveCard?.screenshotUrl == b.liveCard?.screenshotUrl &&
                    a.liveCard?.requiresManualAction == b.liveCard?.requiresManualAction &&
                    a.askUserPrompt?.id == b.askUserPrompt?.id &&
                    a.askUserPrompt?.answered == b.askUserPrompt?.answered
            }
        ) {
            return
        }
        chatDao.deleteMessagesForThread(chatId)
        for (msg in mergedMessages) {
            chatDao.upsertMessage(msg.copy(id = 0).toEntity())
        }
    }

    suspend fun getFirstThreadId(): Long? = chatDao.getThreadsOnce().firstOrNull()?.chatId

    suspend fun hasThread(chatId: Long): Boolean = chatDao.getThread(chatId) != null

    suspend fun switchAndSyncCloudChat(chatId: Long): CloudChatSnapshot? {
        cloudClient.switchThread(chatId)
        return syncFromWindfaceCloud(chatId)
    }

    suspend fun syncAllFromCloud(): SupabaseChatsFetchResult {
        val snap = syncFromWindfaceCloud(chatId = null)
        if (snap != null && snap.ok) {
            syncWorkspaceFromCloud()
            return SupabaseChatsFetchResult(
                ok = true,
                configured = true,
                statusMessage = "Synced ${snap.threads.size} tasks from ${cloudClient.baseUrl()}."
            )
        }
        return SupabaseChatsFetchResult(
            ok = false,
            configured = true,
            statusMessage = "Could not reach ${cloudClient.baseUrl()}. Check internet or server URL."
        )
    }

    suspend fun syncChatsFromSupabase(fetchTopThreadMessages: Boolean = true): SupabaseChatsFetchResult {
        // Prefer live windface.pro sync first; fall back to direct Supabase only if cloud server unreachable
        val cloudRes = syncAllFromCloud()
        if (cloudRes.ok) return cloudRes
        if (!supabaseClient.isConfigured()) return cloudRes
        val result = supabaseClient.fetchConversations()
        if (!result.ok) return result
        for (remote in result.threads) {
            chatDao.upsertThread(remote.thread.toEntity())
            if (remote.embeddedMessages.isNotEmpty()) {
                mergeRemoteMessagesIntoRoom(remote.thread.chatId, remote.embeddedMessages)
            }
        }
        return result
    }

    suspend fun syncMessagesForThread(chatId: Long, remoteKeyOverride: String? = null): Int {
        val cloudSnap = syncFromWindfaceCloud(chatId)
        if (cloudSnap != null && cloudSnap.ok) {
            return cloudSnap.messages.size
        }
        if (!supabaseClient.isConfigured()) return 0
        val res = supabaseClient.fetchMessagesForConversation(chatId, remoteKeyOverride)
        if (!res.ok || res.messages.isEmpty()) return 0
        return mergeRemoteMessagesIntoRoom(chatId, res.messages)
    }

    private suspend fun mergeRemoteMessagesIntoRoom(
        chatId: Long,
        remoteMessages: List<RemoteChatMessage>
    ): Int {
        val local = chatDao.getMessagesOnce(chatId).map { it.toDomain() }
        val existingKeys = local.map { "${it.role.name}|${it.text.trim()}|${it.createdAt.take(19)}" }.toMutableSet()
        var inserted = 0
        for (rm in remoteMessages) {
            val key = "${rm.role.name}|${rm.text.trim()}|${rm.createdAt.take(19)}"
            if (existingKeys.add(key)) {
                chatDao.upsertMessage(
                    ChatMessageItem(
                        chatId = chatId,
                        role = rm.role,
                        text = rm.text,
                        attachmentName = rm.attachmentName,
                        createdAt = rm.createdAt
                    ).toEntity()
                )
                inserted++
            }
        }
        return inserted
    }

    private suspend fun seedDefaultJaipurTrainThread() {
        val chatId = 1001L
        if (chatDao.getThread(chatId) != null) return
        val now = WindfaceGuardrails.nowIso()
        val thread = ChatThreadItem(
            chatId = chatId,
            title = "Train to Jaipur",
            preview = "Got seat 14 by the window. ₹419 — want me to pay with Google Pay?",
            tag = "Travel",
            pinned = true,
            customTitle = true,
            messageCount = 3,
            createdAt = now,
            updatedAt = now
        )
        chatDao.upsertThread(thread.toEntity())
        chatDao.upsertMessage(
            ChatMessageItem(
                chatId = chatId,
                role = ChatRole.USER,
                text = "Book a train to Jaipur tomorrow morning, window seat",
                createdAt = now
            ).toEntity()
        )
        chatDao.upsertMessage(
            ChatMessageItem(
                chatId = chatId,
                role = ChatRole.ASSISTANT,
                text = "Got seat 14 by the window on Ajmer Shatabdi (06:05 AM). ₹419 — want me to pay with Google Pay?",
                askUserPrompt = AskUserPrompt(
                    id = "ask_jaipur_419",
                    question = "Got seat 14 by the window. ₹419 — want me to pay with Google Pay?",
                    options = listOf("Change", "Pay ₹419"),
                    contextTitle = "ConfirmTkt Payment"
                ),
                createdAt = now
            ).toEntity()
        )
    }

    suspend fun syncComposioStatuses() {
        val remote = cloudClient.fetchIntegrations()
        if (!remote.isNullOrEmpty()) {
            val existingById = integrationDao.getIntegrationsOnce().associateBy { it.id.lowercase() }
            integrationDao.upsertIntegrations(
                remote.map { app ->
                    val local = existingById[app.id.lowercase()]?.toDomain()
                    app.copy(actions = if (app.actions.isNotEmpty()) app.actions else local?.actions.orEmpty()).toEntity()
                }
            )
            return
        }
        val activeMap = composioClient.syncConnectedAccounts()
        if (activeMap.isEmpty()) return
        val existing = integrationDao.getIntegrationsOnce()
        val updated = existing.map { entity ->
            val match = activeMap[entity.id.lowercase()]
            if (match != null) {
                entity.copy(
                    isConnected = true,
                    connectedAccountId = match.first,
                    connectedAccount = match.second,
                    connectedAt = entity.connectedAt ?: WindfaceGuardrails.nowIso()
                )
            } else entity
        }
        integrationDao.upsertIntegrations(updated)
    }

    // ---- Chat Threads & 100% E2B Cloud Agent Execution ----

    suspend fun createThread(initialTitle: String = "New Task"): ChatThreadItem {
        val cloudRes = cloudClient.createNewThread(initialTitle.takeIf { it != "New Task" })
        if (cloudRes.ok && cloudRes.thread != null) {
            if (cloudRes.threads.isNotEmpty()) {
                cloudRes.threads.forEach { chatDao.upsertThread(it.toEntity()) }
            } else {
                chatDao.upsertThread(cloudRes.thread.toEntity())
            }
            return cloudRes.thread
        }
        val id = System.currentTimeMillis()
        val now = WindfaceGuardrails.nowIso()
        val thread = ChatThreadItem(
            chatId = id,
            title = WindfaceGuardrails.formatShortTaskTitle(initialTitle, fallback = "New Task"),
            preview = "Ask Windface any task...",
            tag = "General",
            pinned = false,
            customTitle = false,
            messageCount = 0,
            createdAt = now,
            updatedAt = now
        )
        chatDao.upsertThread(thread.toEntity())
        return thread
    }

    suspend fun renameThread(chatId: Long, newTitle: String) {
        val formatted = WindfaceGuardrails.formatShortTaskTitle(newTitle, fallback = "Task")
        val existing = chatDao.getThread(chatId)?.toDomain() ?: return
        val updated = existing.copy(
            title = formatted,
            customTitle = true,
            updatedAt = WindfaceGuardrails.nowIso()
        )
        chatDao.upsertThread(updated.toEntity())
        cloudClient.renameThread(chatId, formatted)
    }

    suspend fun togglePinThread(chatId: Long) {
        val existing = chatDao.getThread(chatId)?.toDomain() ?: return
        val updated = existing.copy(pinned = !existing.pinned)
        chatDao.upsertThread(updated.toEntity())
        cloudClient.togglePinThread(chatId)
    }

    suspend fun deleteThread(chatId: Long) {
        chatDao.deleteMessagesForThread(chatId)
        chatDao.deleteThread(chatId)
        cloudClient.deleteThread(chatId)
    }

    /**
     * Executes a user message 100% in E2B Cloud via https://windface.pro/api/dashboard/chat/send
     * and streams live step logs, VNC URL, screenshots, checkout breakdowns, UPI payloads, and
     * inline ask_user prompts back into Room in real time. Never runs a local Android browser.
     */
    suspend fun sendMessageAndRunAgent(
        chatId: Long,
        promptText: String,
        attachmentName: String? = null,
        attachmentUri: String? = null,
        attachmentMime: String? = null,
        stealthMode: Boolean = false,
        onStepProgress: (List<AgentStepItem>) -> Unit
    ) {
        val existingThread = chatDao.getThread(chatId)?.toDomain() ?: createThread(promptText)
        val now = WindfaceGuardrails.nowIso()

        // Clear any pending ask_user pills on the latest assistant message when user replies in chat
        val priorMessages = chatDao.getMessagesOnce(chatId).map { it.toDomain() }
        val priorAssistantCount = priorMessages.count { it.role == ChatRole.ASSISTANT }
        val priorLastAssistantText = priorMessages.lastOrNull { it.role == ChatRole.ASSISTANT }?.text.orEmpty()
        priorMessages.lastOrNull { it.askUserPrompt != null && !it.askUserPrompt.answered }?.let { pending ->
            chatDao.upsertMessage(
                pending.copy(
                    askUserPrompt = pending.askUserPrompt?.copy(answered = true, userAnswer = promptText)
                ).toEntity()
            )
        }

        // Optimistic user bubble for instant responsiveness
        val userMsg = ChatMessageItem(
            chatId = chatId,
            role = ChatRole.USER,
            text = promptText,
            attachmentName = attachmentName,
            attachmentUri = attachmentUri,
            attachmentMime = attachmentMime,
            createdAt = now
        )
        chatDao.upsertMessage(userMsg.toEntity())

        val updatedTitle = if (!existingThread.customTitle && existingThread.messageCount == 0) {
            WindfaceGuardrails.formatShortTaskTitle(promptText, fallback = "Task")
        } else existingThread.title
        chatDao.upsertThread(
            existingThread.copy(
                title = updatedTitle,
                preview = promptText.take(80),
                messageCount = existingThread.messageCount + 1,
                updatedAt = now
            ).toEntity()
        )

        onStepProgress(
            listOf(
                AgentStepItem(
                    id = "cloud_connect",
                    toolName = "agent_status",
                    title = "Starting task...",
                    status = "running"
                )
            )
        )

        userStopRequested.set(false)
        val encodedAttachment = encodeAttachmentAsDataUrl(attachmentUri, attachmentMime)
        val sendRes = cloudClient.sendMessage(
            chatId = chatId,
            text = promptText,
            stealthMode = stealthMode,
            viewport = "mobile",
            imageDataUrl = encodedAttachment,
            imageMimeType = attachmentMime,
            imageName = attachmentName
        )

        if (!sendRes.ok) {
            val errorMsg = ChatMessageItem(
                chatId = chatId,
                role = ChatRole.ASSISTANT,
                text = "Could not reach Windface Cloud. ${sendRes.errorDetail ?: sendRes.message}\n\nPlease check your internet connection and try again.",
                isError = true,
                createdAt = WindfaceGuardrails.nowIso()
            )
            chatDao.upsertMessage(errorMsg.toEntity())
            return
        }

        val targetChatId = if (sendRes.chatId > 0L) sendRes.chatId else chatId
        val collectedLiveSteps = mutableListOf<AgentStepItem>()
        var streamDoneReceived = false
        var latestStructuredBreakdown: CheckoutBreakdownPayload? = null
        var latestSseUpi: UpiPayload? = null

        // Primary real-time path: live SSE stream (GET /api/dashboard/chat/stream?chatId=...)
        val sseConnected = cloudClient.streamChatEvents(targetChatId, activeAgentSseCall) { ev ->
            if (userStopRequested.get()) return@streamChatEvents
            when (ev) {
                is CloudSseEvent.Step -> {
                    val idx = collectedLiveSteps.indexOfFirst { it.id == ev.step.id || it.title == ev.step.title }
                    if (idx >= 0) {
                        collectedLiveSteps[idx] = ev.step
                    } else {
                        collectedLiveSteps.add(ev.step)
                    }
                    onStepProgress(
                        collectedLiveSteps.mapIndexed { i, st ->
                            if (i == collectedLiveSteps.lastIndex && st.status != "error") st.copy(status = "running")
                            else st.copy(status = if (st.status == "error") "error" else "done")
                        }
                    )
                }
                is CloudSseEvent.Status -> {
                    if (ev.status.isNotBlank()) {
                        _latestCloudStatus.value = ev.status
                        if (collectedLiveSteps.none { it.title == ev.status }) {
                            collectedLiveSteps.add(
                                AgentStepItem(
                                    id = "sse_status_${collectedLiveSteps.size}",
                                    toolName = "agent_status",
                                    title = ev.status,
                                    status = if (ev.isRunning) "running" else "done"
                                )
                            )
                        }
                        onStepProgress(
                            collectedLiveSteps.mapIndexed { i, st ->
                                st.copy(status = if (ev.isRunning && i == collectedLiveSteps.lastIndex) "running" else "done")
                            }
                        )
                    }
                    if (!ev.isRunning) {
                        streamDoneReceived = true
                    }
                }
                is CloudSseEvent.LiveUrl -> {
                    if (ev.liveUrl.isNotBlank()) _activeLiveVncUrl.value = ev.liveUrl
                    if (ev.sandboxId.isNotBlank()) _activeSandboxId.value = ev.sandboxId
                }
                is CloudSseEvent.CheckoutBreakdown -> {
                    latestStructuredBreakdown = ev.payload
                    val msgs = chatDao.getMessagesOnce(targetChatId).map { it.toDomain() }
                    val lastAssistant = msgs.lastOrNull { it.role == ChatRole.ASSISTANT }
                    if (lastAssistant != null) {
                        chatDao.upsertMessage(lastAssistant.copy(checkoutBreakdown = ev.payload).toEntity())
                    }
                }
                is CloudSseEvent.UpiQr -> {
                    latestSseUpi = ev.payload
                    val msgs = chatDao.getMessagesOnce(targetChatId).map { it.toDomain() }
                    val lastAssistant = msgs.lastOrNull { it.role == ChatRole.ASSISTANT }
                    if (lastAssistant != null) {
                        chatDao.upsertMessage(
                            lastAssistant.copy(
                                upiPayload = ev.payload,
                                checkoutBreakdown = lastAssistant.checkoutBreakdown ?: latestStructuredBreakdown
                            ).toEntity()
                        )
                    } else {
                        chatDao.upsertMessage(
                            ChatMessageItem(
                                chatId = targetChatId,
                                role = ChatRole.ASSISTANT,
                                text = ev.caption.ifBlank { "Ready for instant UPI checkout." },
                                upiPayload = ev.payload,
                                checkoutBreakdown = latestStructuredBreakdown,
                                createdAt = WindfaceGuardrails.nowIso()
                            ).toEntity()
                        )
                    }
                }
                is CloudSseEvent.AskUser -> {
                    val msgs = chatDao.getMessagesOnce(targetChatId).map { it.toDomain() }
                    val lastAssistant = msgs.lastOrNull { it.role == ChatRole.ASSISTANT }
                    if (lastAssistant != null) {
                        chatDao.upsertMessage(lastAssistant.copy(askUserPrompt = ev.prompt).toEntity())
                    } else {
                        chatDao.upsertMessage(
                            ChatMessageItem(
                                chatId = targetChatId,
                                role = ChatRole.ASSISTANT,
                                text = ev.prompt.question,
                                askUserPrompt = ev.prompt,
                                createdAt = WindfaceGuardrails.nowIso()
                            ).toEntity()
                        )
                    }
                }
                is CloudSseEvent.Photo -> {
                    val msgs = chatDao.getMessagesOnce(targetChatId).map { it.toDomain() }
                    val lastAssistant = msgs.lastOrNull { it.role == ChatRole.ASSISTANT }
                    val card = LiveTaskCardPayload(
                        appName = ev.siteName,
                        subtitle = ev.caption.take(72),
                        cardType = "browser_screenshot",
                        screenshotUrl = ev.imageDataUrl,
                        liveUrl = _activeLiveVncUrl.value,
                        sandboxId = _activeSandboxId.value,
                        summaryLines = listOfNotNull(ev.caption.takeIf { it.isNotBlank() }),
                        requiresManualAction = WindfaceGuardrails.requiresManualBrowserAction(ev.caption)
                    )
                    if (lastAssistant != null) {
                        chatDao.upsertMessage(lastAssistant.copy(liveCard = card).toEntity())
                    }
                }
                is CloudSseEvent.Message -> {
                    if (ev.role == "assistant") {
                        chatDao.upsertMessage(
                            ChatMessageItem(
                                chatId = targetChatId,
                                role = ChatRole.ASSISTANT,
                                text = ev.text,
                                steps = collectedLiveSteps.map { it.copy(status = "done") },
                                checkoutBreakdown = latestStructuredBreakdown,
                                upiPayload = latestSseUpi,
                                createdAt = ev.createdAt
                            ).toEntity()
                        )
                    }
                }
                is CloudSseEvent.Done -> {
                    streamDoneReceived = true
                }
            }
        }

        if (userStopRequested.get()) {
            syncFromWindfaceCloud(targetChatId)
            return
        }

        // Fallback adaptive polling ONLY if SSE stream failed to open or ended prematurely before done
        if (!sseConnected || !streamDoneReceived) {
            var seenRunning = false
            var idleAfterSendCount = 0
            for (attempt in 0 until 120) {
                if (userStopRequested.get()) break
                delay(if (attempt == 0) 650L else 1400L)
                val snap = syncFromWindfaceCloud(targetChatId) ?: continue

                if (snap.isRunning) {
                    seenRunning = true
                    idleAfterSendCount = 0
                }

                if (snap.liveSteps.isNotEmpty()) {
                    collectedLiveSteps.clear()
                    collectedLiveSteps.addAll(snap.liveSteps)
                } else if (snap.latestStatus.isNotBlank() && collectedLiveSteps.none { it.title == snap.latestStatus }) {
                    collectedLiveSteps.add(
                        AgentStepItem(
                            id = "live_status_${collectedLiveSteps.size}",
                            toolName = "agent_status",
                            title = snap.latestStatus,
                            status = if (snap.isRunning) "running" else "done"
                        )
                    )
                }

                val stepsToShow = when {
                    collectedLiveSteps.isNotEmpty() -> collectedLiveSteps.mapIndexed { i, st ->
                        st.copy(status = if (snap.isRunning && i == collectedLiveSteps.lastIndex) "running" else "done")
                    }
                    snap.isRunning -> listOf(
                        AgentStepItem(
                            id = "cloud_working",
                            toolName = "agent_status",
                            title = "Working on it...",
                            status = "running"
                        )
                    )
                    else -> emptyList()
                }
                if (stepsToShow.isNotEmpty()) {
                    onStepProgress(stepsToShow)
                }

                val newAssistantCount = snap.messages.count { it.role == ChatRole.ASSISTANT }
                val latestAssistant = snap.messages.lastOrNull { it.role == ChatRole.ASSISTANT }
                val hasNewReply = newAssistantCount > priorAssistantCount ||
                    (latestAssistant != null && latestAssistant.text.isNotBlank() && latestAssistant.text != priorLastAssistantText)
                val hasPendingQuestion = snap.pendingAskUser != null

                if (hasPendingQuestion || (!snap.isRunning && hasNewReply)) {
                    break
                }

                if (!snap.isRunning) {
                    idleAfterSendCount++
                    if ((!seenRunning && idleAfterSendCount >= 9) || (seenRunning && idleAfterSendCount >= 3)) {
                        break
                    }
                }
            }
        } else {
            // Final authoritative state sync from cloud once SSE Done arrives
            syncFromWindfaceCloud(targetChatId)
        }

        // Persist collected live steps onto the completed assistant reply if server didn't embed tool steps
        val cleanCompletedSteps = collectedLiveSteps
            .filter { it.title.isNotBlank() && it.title != "Starting task..." && it.title != "Working on it..." }
            .ifEmpty { collectedLiveSteps }
            .distinctBy { it.title }
            .map { it.copy(status = "done") }
        if (cleanCompletedSteps.isNotEmpty()) {
            val savedMessages = chatDao.getMessagesOnce(targetChatId).map { it.toDomain() }
            val lastAssistant = savedMessages.lastOrNull { it.role == ChatRole.ASSISTANT }
            if (lastAssistant != null && lastAssistant.steps.isEmpty()) {
                chatDao.upsertMessage(lastAssistant.copy(steps = cleanCompletedSteps).toEntity())
            }
        }
    }

    suspend fun stopActiveAgentTask(chatId: Long?): Boolean {
        userStopRequested.set(true)
        activeAgentSseCall.getAndSet(null)?.let { runCatching { it.cancel() } }
        val ok = cloudClient.stopChat(chatId)
        syncFromWindfaceCloud(chatId)
        return ok
    }

    suspend fun setCloudViewport(
        chatId: Long?,
        mode: String = "mobile",
        width: Int = 430,
        height: Int = 900
    ): Boolean {
        return cloudClient.setViewport(chatId = chatId, mode = mode, width = width, height = height)
    }

    suspend fun fetchLiveCloudScreenshot(chatId: Long?, force: Boolean = false): String? {
        return cloudClient.fetchLatestScreenshot(chatId, force)
    }

    private suspend fun encodeAttachmentAsDataUrl(uriStr: String?, mime: String?): String? = withContext(Dispatchers.IO) {
        if (uriStr.isNullOrBlank()) return@withContext null
        runCatching {
            val uri = Uri.parse(uriStr)
            appContext.contentResolver.openInputStream(uri)?.use { stream ->
                val bytes = stream.readBytes()
                if (bytes.isEmpty() || bytes.size > 4_500_000) return@use null
                val resolvedMime = mime?.takeIf { it.isNotBlank() } ?: "application/octet-stream"
                val b64 = Base64.encodeToString(bytes, Base64.NO_WRAP)
                "data:$resolvedMime;base64,$b64"
            }
        }.getOrNull()
    }

    suspend fun updateLiveCardSeat(message: ChatMessageItem, seatCode: String, seatNumberLabel: String) {
        val card = message.liveCard ?: return
        val updated = message.copy(
            liveCard = card.copy(
                selectedSeatCode = seatCode,
                seatNumberLabel = seatNumberLabel,
                subtitle = "Seat $seatNumberLabel ($seatCode) selected"
            )
        )
        chatDao.upsertMessage(updated.toEntity())
    }

    suspend fun answerAskUserPrompt(
        message: ChatMessageItem,
        answerText: String,
        stealthMode: Boolean,
        onStepProgress: (List<AgentStepItem>) -> Unit
    ) {
        val ask = message.askUserPrompt
        if (ask != null) {
            val updatedMsg = message.copy(
                askUserPrompt = ask.copy(answered = true, userAnswer = answerText)
            )
            chatDao.upsertMessage(updatedMsg.toEntity())
        }
        sendMessageAndRunAgent(
            chatId = message.chatId,
            promptText = answerText,
            stealthMode = stealthMode,
            onStepProgress = onStepProgress
        )
    }

    // ---- Vault (with Single-Phone Guardrail) ----

    suspend fun upsertVaultDocument(doc: VaultDocument): Pair<VaultDocument, Boolean> {
        val (isLightPhone, memoryFact) = WindfaceGuardrails.checkSinglePhoneLightweightCard(
            heading = doc.heading,
            docType = doc.docType,
            category = doc.category,
            identifierNumber = doc.identifierNumber,
            description = doc.description,
            fields = doc.fields
        )
        if (isLightPhone && memoryFact != null) {
            appendAgentMemoryFact(memoryFact)
            return doc to true
        }

        val now = WindfaceGuardrails.nowIso()
        val clean = doc.copy(
            id = doc.id.ifBlank { "vault_${UUID.randomUUID().toString().take(8)}" },
            updatedAt = now,
            createdAt = doc.createdAt.ifBlank { now }
        )
        vaultDao.upsertDocument(clean.toEntity())
        return clean to false
    }

    suspend fun setVaultPermission(id: String, permission: VaultPermission) {
        val existing = vaultDao.getDocumentsOnce().find { it.id == id }?.toDomain() ?: return
        vaultDao.upsertDocument(
            existing.copy(agentPermission = permission, updatedAt = WindfaceGuardrails.nowIso()).toEntity()
        )
    }

    suspend fun deleteVaultDocument(id: String) {
        vaultDao.deleteDocument(id)
    }

    // ---- Website Logins (Control Center) synced with windface.pro ----

    suspend fun upsertWebsiteLogin(raw: WebsiteLoginItem): Pair<WebsiteLoginItem, Boolean> {
        val normDomain = WindfaceGuardrails.normalizeBaseDomain(raw.domain.ifBlank { raw.siteName })
        var strippedOtp = false
        val cleanPass = if (WindfaceGuardrails.isOtpLikePassword(raw.password)) {
            strippedOtp = raw.password.isNotBlank()
            ""
        } else raw.password

        val cleanMethod = if (strippedOtp) AuthMethod.OTP_ONLY else raw.authMethod
        val labelPair = WindfaceGuardrails.SITE_LABELS[normDomain]
        val finalItem = raw.copy(
            domain = normDomain,
            siteName = raw.siteName.ifBlank { labelPair?.first ?: normDomain },
            category = raw.category.ifBlank { labelPair?.second ?: "Website Login" },
            authMethod = cleanMethod,
            password = cleanPass,
            hasPassword = cleanPass.isNotBlank(),
            lastActiveAt = WindfaceGuardrails.nowIso(),
            revokedAt = if (raw.loginStatus == LoginStatus.REVOKED) raw.revokedAt ?: WindfaceGuardrails.nowIso() else null
        )
        loginDao.upsertLogin(finalItem.toEntity())
        cloudClient.saveLogin(finalItem)
        return finalItem to strippedOtp
    }

    suspend fun revokeWebsiteLogin(domain: String) {
        val existing = loginDao.getLogin(domain)?.toDomain() ?: return
        val now = WindfaceGuardrails.nowIso()
        val revoked = existing.copy(
            loginStatus = LoginStatus.REVOKED,
            revokedAt = now,
            cookieCount = 0,
            authCookies = emptyList(),
            hasLocalStorage = false
        )
        loginDao.upsertLogin(revoked.toEntity())
        cloudClient.revokeLogin(domain)
    }

    suspend fun deleteWebsiteLogin(domain: String) {
        loginDao.deleteLogin(domain)
        cloudClient.dismissLogin(domain)
    }

    // ---- Agent Memory synced with windface.pro ----

    suspend fun saveAgentMemory(content: String) {
        val sanitized = WindfaceGuardrails.sanitizeAgentMemoryContent(content)
        memoryDao.upsertMemory(
            AgentMemoryEntity(
                id = 1,
                content = sanitized,
                updatedAt = WindfaceGuardrails.nowIso()
            )
        )
        cloudClient.saveMemory(sanitized)
    }

    suspend fun appendAgentMemoryFact(fact: String): String {
        val cleanFact = WindfaceGuardrails.sanitizeAgentMemoryContent(fact)
        if (cleanFact.isBlank()) return memoryDao.getMemoryOnce()?.content.orEmpty()
        val existing = memoryDao.getMemoryOnce()?.content.orEmpty()
        if (existing.lines().any { it.trim().equals(cleanFact, ignoreCase = true) }) {
            return existing
        }
        val combined = if (existing.isBlank()) "- $cleanFact" else "$existing\n- $cleanFact"
        memoryDao.upsertMemory(
            AgentMemoryEntity(
                id = 1,
                content = combined,
                updatedAt = WindfaceGuardrails.nowIso()
            )
        )
        cloudClient.saveMemory(combined)
        return combined
    }

    suspend fun clearAllMemory() {
        memoryDao.upsertMemory(
            AgentMemoryEntity(
                id = 1,
                content = "",
                updatedAt = WindfaceGuardrails.nowIso()
            )
        )
        cloudClient.clearMemory()
    }

    suspend fun resetAllChatSessions() {
        chatDao.deleteAllMessages()
        chatDao.deleteAllThreads()
    }

    // ---- Integrations (Composio via windface.pro Cloud) ----

    suspend fun connectIntegration(app: IntegrationItem): ComposioConnectResult {
        val cloudRes = cloudClient.initiateIntegration(app.id)
        val res = cloudRes ?: composioClient.initiateConnection(app)
        if (res.ok) {
            val updated = app.copy(
                isConnected = res.status == "connected" || res.redirectUrl != null,
                connectedAccountId = res.connectedAccountId,
                connectedAccount = "Composio OAuth (${app.id})",
                connectedAt = WindfaceGuardrails.nowIso()
            )
            integrationDao.upsertIntegration(updated.toEntity())
        }
        return res
    }

    suspend fun disconnectIntegration(appId: String) {
        val existing = integrationDao.getIntegration(appId)?.toDomain() ?: return
        integrationDao.upsertIntegration(
            existing.copy(
                isConnected = false,
                connectedAccount = null,
                connectedAccountId = null,
                connectedAt = null
            ).toEntity()
        )
        cloudClient.disconnectIntegration(appId)
    }

    suspend fun executeIntegrationAction(
        appId: String,
        actionSlug: String,
        argsJson: String
    ): ComposioExecuteResult {
        val cloudRes = cloudClient.executeIntegrationAction(appId, actionSlug, argsJson)
        if (cloudRes != null) return cloudRes
        val item = integrationDao.getIntegration(appId)?.toDomain()
        return composioClient.executeAction(actionSlug, argsJson, item?.connectedAccountId)
    }

    // ---- Nudges & Proactive Check-Ins synced with windface.pro ----

    suspend fun createOrUpdateNudge(
        id: String?,
        title: String,
        instruction: String,
        scheduleExpression: String,
        category: String = "Daily Routine",
        createdBy: String = "user"
    ): AgentNudgeItem {
        val parsed = WindfaceGuardrails.parseNaturalNudgeSchedule(scheduleExpression)
        val now = WindfaceGuardrails.nowIso()
        val existing = id?.let { nudgeDao.getNudge(it)?.toDomain() }
        val item = AgentNudgeItem(
            id = existing?.id ?: "nudge_${UUID.randomUUID().toString().take(8)}",
            title = title.trim().ifBlank { instruction.take(40) },
            instruction = instruction.trim(),
            nudgeType = parsed.nudgeType,
            frequency = parsed.frequency,
            daysOfWeek = parsed.daysOfWeek,
            timesOfDay = parsed.timesOfDay,
            scheduledAt = parsed.scheduledAt,
            scheduledDateLabel = parsed.scheduledDateLabel,
            category = category,
            status = existing?.status ?: NudgeStatus.ACTIVE,
            completedAt = existing?.completedAt,
            lastRunAt = existing?.lastRunAt,
            lastRunSummary = existing?.lastRunSummary,
            runCount = existing?.runCount ?: 0,
            createdBy = existing?.createdBy ?: createdBy,
            createdAt = existing?.createdAt ?: now,
            updatedAt = now
        )
        nudgeDao.upsertNudge(item.toEntity())
        cloudClient.saveNudge(item)
        return item
    }

    suspend fun toggleNudgeStatus(id: String) {
        val existing = nudgeDao.getNudge(id)?.toDomain() ?: return
        val nextStatus = when (existing.status) {
            NudgeStatus.ACTIVE -> NudgeStatus.PAUSED
            NudgeStatus.PAUSED -> NudgeStatus.ACTIVE
            NudgeStatus.COMPLETED -> NudgeStatus.ACTIVE
        }
        nudgeDao.upsertNudge(
            existing.copy(status = nextStatus, updatedAt = WindfaceGuardrails.nowIso()).toEntity()
        )
        cloudClient.toggleNudge(id)
    }

    suspend fun deleteNudge(id: String) {
        nudgeDao.deleteNudge(id)
        cloudClient.deleteNudge(id)
    }

    suspend fun runNudgeNow(id: String): AgentNudgeItem? {
        val existing = nudgeDao.getNudge(id)?.toDomain() ?: return null
        cloudClient.runNudgeNow(id)
        val now = WindfaceGuardrails.nowIso()
        val isOneTime = existing.frequency.wireName == "once"
        val updated = existing.copy(
            runCount = existing.runCount + 1,
            lastRunAt = now,
            lastRunSummary = "Triggered in Windface Cloud at ${now.take(16).replace('T', ' ')} UTC",
            status = if (isOneTime) NudgeStatus.COMPLETED else existing.status,
            completedAt = if (isOneTime) now else existing.completedAt,
            updatedAt = now
        )
        nudgeDao.upsertNudge(updated.toEntity())
        return updated
    }

    suspend fun toggleProactiveCheckIns(): Boolean {
        val cur = nudgeDao.getProactiveSettingsOnce() ?: ProactiveSettingsEntity(1, true, null, null)
        val nextEnabled = !cur.enabled
        nudgeDao.upsertProactiveSettings(cur.copy(enabled = nextEnabled))
        cloudClient.setProactiveConfig(nextEnabled)
        return nextEnabled
    }

    suspend fun triggerProactiveCheckNow(): ProactiveCheckInLog {
        cloudClient.triggerProactiveCheck()
        val now = WindfaceGuardrails.nowIso()
        val zone = ZoneId.of("Asia/Kolkata")
        val hour = java.time.LocalTime.now(zone).hour
        val slot = when {
            hour < 12 -> "morning"
            hour < 17 -> "afternoon"
            else -> "evening"
        }
        val activeNudges = nudgeDao.getNudgesOnce().count { it.status == "active" }
        val connectedApps = integrationDao.getIntegrationsOnce().count { it.isConnected }
        val vaultCount = vaultDao.getDocumentsOnce().size
        val summary = "Reviewed $activeNudges active nudges, $vaultCount Vault items, and $connectedApps connected apps in Windface Cloud."

        val log = ProactiveCheckInLog(
            id = "pro_${UUID.randomUUID().toString().take(8)}",
            slot = slot,
            dateKey = LocalDate.now(zone).toString(),
            sentAt = now,
            message = summary,
            contextSources = listOf("Windface Cloud", "Nudges", "Agent Memory", "Composio"),
            actionSuggested = if (activeNudges > 0) "Run active routine" else "Add a recurring nudge"
        )
        nudgeDao.insertProactiveLog(log.toEntity())
        val cur = nudgeDao.getProactiveSettingsOnce() ?: ProactiveSettingsEntity(1, true, null, null)
        nudgeDao.upsertProactiveSettings(cur.copy(lastEvaluatedAt = now, lastProactiveSentAt = now))
        return log
    }
}
