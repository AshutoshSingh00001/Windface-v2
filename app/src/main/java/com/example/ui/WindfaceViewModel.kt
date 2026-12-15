package com.example.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.WindfaceApp
import com.example.domain.AgentMemoryState
import com.example.domain.AgentNudgeItem
import com.example.domain.AgentStepItem
import com.example.domain.AuthMethod
import com.example.domain.ChatAvatarSelection
import com.example.domain.ChatMessageItem
import com.example.domain.ChatThreadItem
import com.example.domain.DashboardTab
import com.example.domain.IntegrationItem
import com.example.domain.PreferredPaymentApp
import com.example.domain.ProactiveConfig
import com.example.domain.VaultCategory
import com.example.domain.VaultDocument
import com.example.domain.VaultPermission
import com.example.domain.WebsiteLoginItem
import com.example.domain.WindfaceAvatarCatalog
import com.example.domain.WindfaceGuardrails
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

@OptIn(ExperimentalCoroutinesApi::class)
class WindfaceViewModel(application: Application) : AndroidViewModel(application) {

    private val repo = (application as WindfaceApp).repository
    private var activeAgentJob: Job? = null

    private val _selectedTab = MutableStateFlow(DashboardTab.CHAT)
    val selectedTab: StateFlow<DashboardTab> = _selectedTab.asStateFlow()

    private val _activeChatId = MutableStateFlow<Long?>(1001L)
    val activeChatId: StateFlow<Long?> = _activeChatId.asStateFlow()

    private val _stealthMode = MutableStateFlow(false)
    val stealthMode: StateFlow<Boolean> = _stealthMode.asStateFlow()

    private val _voiceRepliesEnabled = MutableStateFlow(false)
    val voiceRepliesEnabled: StateFlow<Boolean> = _voiceRepliesEnabled.asStateFlow()

    private val _isAgentRunning = MutableStateFlow(false)
    val isAgentRunning: StateFlow<Boolean> = _isAgentRunning.asStateFlow()

    private val _liveAgentSteps = MutableStateFlow<List<AgentStepItem>>(emptyList())
    val liveAgentSteps: StateFlow<List<AgentStepItem>> = _liveAgentSteps.asStateFlow()

    private val _statusBanner = MutableStateFlow<String?>(null)
    val statusBanner: StateFlow<String?> = _statusBanner.asStateFlow()

    private val _pendingOAuthUrl = MutableStateFlow<String?>(null)
    val pendingOAuthUrl: StateFlow<String?> = _pendingOAuthUrl.asStateFlow()

    private val _isSyncingSupabase = MutableStateFlow(false)
    val isSyncingSupabase: StateFlow<Boolean> = _isSyncingSupabase.asStateFlow()

    private val _supabaseSyncStatus = MutableStateFlow<String?>(null)
    val supabaseSyncStatus: StateFlow<String?> = _supabaseSyncStatus.asStateFlow()

    private val _supabaseSyncDetail = MutableStateFlow<String?>(null)
    val supabaseSyncDetail: StateFlow<String?> = _supabaseSyncDetail.asStateFlow()

    private val _supabaseSyncOk = MutableStateFlow<Boolean?>(null)
    val supabaseSyncOk: StateFlow<Boolean?> = _supabaseSyncOk.asStateFlow()

    val threads: StateFlow<List<ChatThreadItem>> = repo.threads
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val activeMessages: StateFlow<List<ChatMessageItem>> = _activeChatId
        .flatMapLatest { chatId ->
            if (chatId == null) flowOf(emptyList()) else repo.observeMessages(chatId)
        }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val vaultDocs: StateFlow<List<VaultDocument>> = repo.vaultDocs
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val websiteLogins: StateFlow<List<WebsiteLoginItem>> = repo.websiteLogins
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val integrations: StateFlow<List<IntegrationItem>> = repo.integrations
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val nudges: StateFlow<List<AgentNudgeItem>> = repo.nudges
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val agentMemory: StateFlow<AgentMemoryState> = repo.agentMemory
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), AgentMemoryState())

    val proactiveConfig: StateFlow<ProactiveConfig> = repo.proactiveConfig
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), ProactiveConfig())

    val activeLiveVncUrl: StateFlow<String> = repo.activeLiveVncUrl
    val activeSandboxId: StateFlow<String> = repo.activeSandboxId
    val latestCloudStatus: StateFlow<String> = repo.latestCloudStatus
    val cloudConnected: StateFlow<Boolean> = repo.cloudConnected
    val preferredPaymentApp: StateFlow<PreferredPaymentApp> = repo.preferredPaymentApp

    val avatarsByChatId: StateFlow<Map<Long, ChatAvatarSelection>> = repo.avatarStore.avatarsByChatId

    init {
        viewModelScope.launch {
            _isSyncingSupabase.value = true
            try {
                val (initialCloudChatId, startupSync) = repo.initializeIfNeeded()
                if (startupSync != null) {
                    _supabaseSyncStatus.value = startupSync.statusMessage
                    _supabaseSyncDetail.value = startupSync.diagnosticDetail
                    _supabaseSyncOk.value = startupSync.ok
                }
                if (initialCloudChatId != null && initialCloudChatId > 0L) {
                    _activeChatId.value = initialCloudChatId
                } else {
                    val currentId = _activeChatId.value
                    if (currentId == null || !repo.hasThread(currentId)) {
                        _activeChatId.value = repo.getFirstThreadId()
                    }
                }
            } finally {
                _isSyncingSupabase.value = false
            }
        }
    }

    fun selectTab(tab: DashboardTab) {
        _selectedTab.value = tab
    }

    fun openChat(chatId: Long) {
        _activeChatId.value = chatId
        _selectedTab.value = DashboardTab.CHAT
        viewModelScope.launch {
            repo.switchAndSyncCloudChat(chatId)
        }
    }

    suspend fun fetchLiveCloudScreenshot(force: Boolean = false): String? {
        return repo.fetchLiveCloudScreenshot(_activeChatId.value, force)
    }

    suspend fun setCloudViewport(
        mode: String = "mobile",
        width: Int = 430,
        height: Int = 900
    ): Boolean {
        return repo.setCloudViewport(_activeChatId.value, mode, width, height)
    }

    fun stopActiveTask() {
        val targetChatId = _activeChatId.value
        activeAgentJob?.cancel()
        activeAgentJob = null
        _isAgentRunning.value = false
        _liveAgentSteps.value = emptyList()
        viewModelScope.launch {
            val stopped = repo.stopActiveAgentTask(targetChatId)
            if (stopped) {
                _statusBanner.value = "Task stopped cleanly."
            }
        }
    }

    fun syncChatsFromSupabase(showBanner: Boolean = true) {
        if (_isSyncingSupabase.value) return
        viewModelScope.launch {
            _isSyncingSupabase.value = true
            try {
                val res = repo.syncChatsFromSupabase(fetchTopThreadMessages = true)
                _supabaseSyncStatus.value = res.statusMessage
                _supabaseSyncDetail.value = res.diagnosticDetail
                _supabaseSyncOk.value = res.ok
                val currentId = _activeChatId.value
                if (res.ok && res.threads.isNotEmpty()) {
                    if (currentId == null || !repo.hasThread(currentId)) {
                        _activeChatId.value = res.threads.first().thread.chatId
                    } else {
                        repo.syncMessagesForThread(currentId)
                    }
                }
                if (showBanner) {
                    _statusBanner.value = res.statusMessage
                }
            } finally {
                _isSyncingSupabase.value = false
            }
        }
    }

    fun startNewChatAndOpen() {
        viewModelScope.launch {
            val thread = repo.createThread("New Task")
            _activeChatId.value = thread.chatId
            _selectedTab.value = DashboardTab.CHAT
        }
    }

    fun launchPromptFromHome(prompt: String) {
        val clean = prompt.trim()
        if (clean.isBlank()) return
        activeAgentJob?.cancel()
        activeAgentJob = viewModelScope.launch {
            val thread = repo.createThread(clean)
            _activeChatId.value = thread.chatId
            _selectedTab.value = DashboardTab.CHAT
            executePromptInChat(thread.chatId, clean, null, null, null)
        }
    }

    fun handleIncomingDeepLinkUpi(upiUri: String) {
        activeAgentJob?.cancel()
        activeAgentJob = viewModelScope.launch {
            val thread = _activeChatId.value?.let { id ->
                threads.value.find { it.chatId == id }
            } ?: repo.createThread("UPI Payment")
            _activeChatId.value = thread.chatId
            _selectedTab.value = DashboardTab.CHAT
            executePromptInChat(thread.chatId, upiUri, null, null, null)
        }
    }

    fun sendChatMessage(
        text: String,
        attachmentName: String? = null,
        attachmentUri: String? = null,
        attachmentMime: String? = null
    ) {
        val clean = text.trim()
        if (clean.isBlank() && attachmentName == null) return
        activeAgentJob?.cancel()
        activeAgentJob = viewModelScope.launch {
            val targetId = _activeChatId.value ?: repo.createThread(clean.ifBlank { attachmentName ?: "Attachment" }).also {
                _activeChatId.value = it.chatId
            }.chatId
            executePromptInChat(
                chatId = targetId,
                text = clean.ifBlank { "Shared attachment: $attachmentName" },
                attachmentName = attachmentName,
                attachmentUri = attachmentUri,
                attachmentMime = attachmentMime
            )
        }
    }

    private suspend fun executePromptInChat(
        chatId: Long,
        text: String,
        attachmentName: String?,
        attachmentUri: String?,
        attachmentMime: String?
    ) {
        _isAgentRunning.value = true
        _liveAgentSteps.value = emptyList()
        try {
            repo.sendMessageAndRunAgent(
                chatId = chatId,
                promptText = text,
                attachmentName = attachmentName,
                attachmentUri = attachmentUri,
                attachmentMime = attachmentMime,
                stealthMode = _stealthMode.value,
                onStepProgress = { steps -> _liveAgentSteps.value = steps }
            )
        } finally {
            _isAgentRunning.value = false
            _liveAgentSteps.value = emptyList()
        }
    }

    fun answerAskUser(message: ChatMessageItem, answerText: String) {
        if (answerText.isBlank()) return
        activeAgentJob?.cancel()
        activeAgentJob = viewModelScope.launch {
            _isAgentRunning.value = true
            _liveAgentSteps.value = emptyList()
            try {
                repo.answerAskUserPrompt(
                    message = message,
                    answerText = answerText.trim(),
                    stealthMode = _stealthMode.value,
                    onStepProgress = { steps -> _liveAgentSteps.value = steps }
                )
            } finally {
                _isAgentRunning.value = false
                _liveAgentSteps.value = emptyList()
            }
        }
    }

    fun selectLiveSeat(message: ChatMessageItem, seatCode: String, seatNumberLabel: String) {
        viewModelScope.launch {
            repo.updateLiveCardSeat(message, seatCode, seatNumberLabel)
            _statusBanner.value = "Selected seat $seatNumberLabel ($seatCode) in Coach C3."
        }
    }

    fun toggleStealthMode() {
        _stealthMode.value = !_stealthMode.value
        _statusBanner.value = if (_stealthMode.value) {
            "Stealth Mode enabled: ephemeral credentials minimized."
        } else {
            "Stealth Mode turned off."
        }
    }

    fun toggleVoiceReplies() {
        _voiceRepliesEnabled.value = !_voiceRepliesEnabled.value
        _statusBanner.value = if (_voiceRepliesEnabled.value) {
            "Spoken voice replies enabled."
        } else {
            "Spoken voice replies turned off."
        }
    }

    fun setPreferredPaymentApp(app: PreferredPaymentApp) {
        repo.setPreferredPaymentApp(app)
        _statusBanner.value = "Primary payment method set to ${app.displayName}."
    }

    fun renameThread(chatId: Long, newTitle: String) {
        viewModelScope.launch { repo.renameThread(chatId, newTitle) }
    }

    fun togglePinThread(chatId: Long) {
        viewModelScope.launch { repo.togglePinThread(chatId) }
    }

    fun deleteThread(chatId: Long) {
        viewModelScope.launch {
            repo.deleteThread(chatId)
            if (_activeChatId.value == chatId) {
                _activeChatId.value = null
            }
        }
    }

    // ---- Website Logins ----

    fun saveWebsiteLogin(
        domain: String,
        siteName: String,
        category: String,
        authMethod: AuthMethod,
        loginUrl: String,
        username: String,
        email: String,
        phone: String,
        password: String,
        notes: String
    ) {
        viewModelScope.launch {
            val item = WebsiteLoginItem(
                domain = domain,
                siteName = siteName,
                category = category,
                authMethod = authMethod,
                loginUrl = loginUrl,
                username = username,
                email = email,
                phone = phone,
                password = password,
                notes = notes,
                lastActiveAt = WindfaceGuardrails.nowIso()
            )
            val (_, strippedOtp) = repo.upsertWebsiteLogin(item)
            _statusBanner.value = if (strippedOtp) {
                "OTP-like code excluded: Control Center never stores temporary 4-8 digit OTPs as passwords."
            } else {
                "Saved login credentials for ${item.siteName.ifBlank { domain }}."
            }
        }
    }

    fun revokeWebsiteLogin(domain: String) {
        viewModelScope.launch {
            repo.revokeWebsiteLogin(domain)
            _statusBanner.value = "Session revoked for $domain."
        }
    }

    fun deleteWebsiteLogin(domain: String) {
        viewModelScope.launch { repo.deleteWebsiteLogin(domain) }
    }

    // ---- Vault ----

    fun saveVaultDocument(
        existingId: String?,
        heading: String,
        description: String,
        category: VaultCategory,
        docType: String,
        holderName: String,
        identifierNumber: String,
        issuedBy: String,
        validUntil: String,
        notes: String,
        permission: VaultPermission
    ) {
        viewModelScope.launch {
            val now = WindfaceGuardrails.nowIso()
            val doc = VaultDocument(
                id = existingId.orEmpty(),
                heading = heading.trim(),
                description = description.trim(),
                category = category,
                docType = docType.trim().ifBlank { category.displayLabel },
                title = heading.trim(),
                holderName = holderName.trim(),
                identifierNumber = identifierNumber.trim(),
                issuedBy = issuedBy.trim(),
                validUntil = validUntil.trim(),
                notes = notes.trim(),
                agentPermission = permission,
                createdAt = now,
                updatedAt = now
            )
            val (_, redirectedToMemory) = repo.upsertVaultDocument(doc)
            _statusBanner.value = if (redirectedToMemory) {
                "Standalone phone numbers are kept cleanly in Agent Memory instead of cluttering your Vault."
            } else {
                "Saved \"${doc.heading}\" to Personal Vault."
            }
        }
    }

    fun updateVaultPermission(id: String, permission: VaultPermission) {
        viewModelScope.launch { repo.setVaultPermission(id, permission) }
    }

    fun deleteVaultDocument(id: String) {
        viewModelScope.launch { repo.deleteVaultDocument(id) }
    }

    // ---- Integrations ----

    fun connectIntegration(app: IntegrationItem) {
        viewModelScope.launch {
            val res = repo.connectIntegration(app)
            if (res.redirectUrl != null) {
                _pendingOAuthUrl.value = res.redirectUrl
            }
            _statusBanner.value = res.message
        }
    }

    fun clearPendingOAuthUrl() {
        _pendingOAuthUrl.value = null
    }

    fun disconnectIntegration(appId: String) {
        viewModelScope.launch {
            repo.disconnectIntegration(appId)
            _statusBanner.value = "Disconnected integration."
        }
    }

    fun refreshComposioStatuses() {
        viewModelScope.launch {
            repo.syncComposioStatuses()
            _statusBanner.value = if (repo.composioClient.hasApiKey()) {
                "Synced live Composio connected accounts."
            } else {
                "Showing bundled 100-app catalog. Set COMPOSIO_API_KEY in Secrets for live OAuth."
            }
        }
    }

    fun executeIntegrationAction(
        appId: String,
        actionSlug: String,
        argsJson: String,
        onResult: (String) -> Unit
    ) {
        viewModelScope.launch {
            val res = repo.executeIntegrationAction(appId, actionSlug, argsJson)
            onResult(if (res.ok) res.responseSummary else (res.error ?: res.responseSummary))
        }
    }

    // ---- Memory ----

    fun saveMemory(content: String) {
        viewModelScope.launch {
            repo.saveAgentMemory(content)
            _statusBanner.value = "Memory updated."
        }
    }

    fun clearAllMemory() {
        viewModelScope.launch {
            repo.clearAllMemory()
            _statusBanner.value = "Cleared all saved memory."
        }
    }

    fun resetAllSessions() {
        viewModelScope.launch {
            repo.resetAllChatSessions()
            _activeChatId.value = null
            _statusBanner.value = "All chat sessions and histories have been reset."
        }
    }

    // ---- Nudges ----

    fun saveNudge(
        id: String?,
        title: String,
        instruction: String,
        scheduleExpression: String,
        category: String
    ) {
        viewModelScope.launch {
            val item = repo.createOrUpdateNudge(id, title, instruction, scheduleExpression, category)
            _statusBanner.value = "Saved nudge \"${item.title}\" (${item.frequency.label})."
        }
    }

    fun toggleNudgeStatus(id: String) {
        viewModelScope.launch { repo.toggleNudgeStatus(id) }
    }

    fun deleteNudge(id: String) {
        viewModelScope.launch { repo.deleteNudge(id) }
    }

    fun runNudgeNow(id: String) {
        viewModelScope.launch {
            val res = repo.runNudgeNow(id)
            if (res != null) {
                _statusBanner.value = "Executed nudge \"${res.title}\"."
            }
        }
    }

    fun toggleProactiveCheckIns() {
        viewModelScope.launch {
            val enabled = repo.toggleProactiveCheckIns()
            _statusBanner.value = if (enabled) {
                "Proactive cloud check-ins enabled."
            } else {
                "Proactive cloud check-ins paused."
            }
        }
    }

    fun triggerProactiveCheckNow() {
        viewModelScope.launch {
            val log = repo.triggerProactiveCheckNow()
            _statusBanner.value = "Proactive check-in (${log.slot}) completed."
        }
    }

    fun clearBanner() {
        _statusBanner.value = null
    }

    fun getWindfaceServerUrl(): String {
        return repo.playwrightClient.getWindfaceServerUrl()
    }

    fun getWindfaceApiToken(): String {
        return repo.playwrightClient.getWindfaceApiToken()
    }

    fun saveWindfaceApiToken(token: String) {
        repo.playwrightClient.saveWindfaceApiToken(token)
        viewModelScope.launch {
            repo.syncAllFromCloud()
        }
        _statusBanner.value = if (token.isBlank()) {
            "Cleared cloud access token."
        } else {
            "Saved cloud access token and synced."
        }
    }

    fun getRuntimeKeys(): Triple<String, String, String> {
        return Triple(
            repo.playwrightClient.getAnthropicApiKey(),
            repo.playwrightClient.getE2bApiKey(),
            repo.playwrightClient.getComposioApiKey()
        )
    }

    fun saveRuntimeKeys(
        anthropicKey: String,
        e2bKey: String,
        composioKey: String,
        serverUrl: String = repo.playwrightClient.getWindfaceServerUrl()
    ) {
        repo.playwrightClient.saveRuntimeKeys(anthropicKey, e2bKey, composioKey, serverUrl)
        viewModelScope.launch {
            repo.syncAllFromCloud()
            if (composioKey.isNotBlank()) {
                repo.syncComposioStatuses()
            }
        }
        _statusBanner.value = "Updated Windface Cloud Server & API settings."
    }

    fun getSupabaseCredentials(): Pair<String, String> =
        repo.supabaseClient.getSupabaseUrl() to repo.supabaseClient.getSupabaseKey()

    fun isSupabaseConfigured(): Boolean = repo.supabaseClient.isConfigured()

    fun saveSupabaseCredentialsAndSync(url: String, key: String) {
        repo.supabaseClient.saveRuntimeCredentials(url, key)
        syncChatsFromSupabase(showBanner = true)
    }

    fun saveAvatarForActiveChat(avatarId: String, customName: String, showBanner: Boolean = false) {
        val preset = WindfaceAvatarCatalog.byId(avatarId) ?: WindfaceAvatarCatalog.presets.first()
        val cleanName = customName.trim().ifBlank { preset.defaultName }.take(28)
        repo.avatarStore.saveAvatar(_activeChatId.value, preset.id, cleanName)
        if (showBanner) {
            _statusBanner.value = "Updated Windface avatar to $cleanName."
        }
    }

    fun resetAvatarForActiveChat() {
        repo.avatarStore.resetAvatarForChat(_activeChatId.value)
        _statusBanner.value = "Restored classic Windface avatar."
    }
}
