package com.example

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.windowsizeclass.ExperimentalMaterial3WindowSizeClassApi
import androidx.compose.material3.windowsizeclass.calculateWindowSizeClass
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.domain.DashboardTab
import com.example.domain.NudgeStatus
import com.example.ui.WindfaceViewModel
import com.example.ui.components.WindfaceAppShell
import com.example.ui.components.WindfaceAvatarPickerSheet
import com.example.ui.screens.ChatScreen
import com.example.ui.screens.ControlCenterScreen
import com.example.ui.screens.IntegrationsScreen
import com.example.ui.screens.MascotProfileScreen
import com.example.ui.screens.MemoryScreen
import com.example.ui.screens.NudgesScreen
import com.example.ui.screens.VaultScreen
import com.example.ui.theme.WindfaceTheme
import com.example.util.UpiLauncher

class MainActivity : ComponentActivity() {

    @OptIn(ExperimentalMaterial3WindowSizeClassApi::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        val initialUpiDeepLink = extractUpiFromIntent(intent)

        setContent {
            WindfaceTheme {
                val widthSizeClass = calculateWindowSizeClass(this).widthSizeClass
                val vm: WindfaceViewModel = viewModel()

                val selectedTab by vm.selectedTab.collectAsStateWithLifecycle()
                val threads by vm.threads.collectAsStateWithLifecycle()
                val activeChatId by vm.activeChatId.collectAsStateWithLifecycle()
                val messages by vm.activeMessages.collectAsStateWithLifecycle()
                val liveSteps by vm.liveAgentSteps.collectAsStateWithLifecycle()
                val isAgentRunning by vm.isAgentRunning.collectAsStateWithLifecycle()
                val stealthMode by vm.stealthMode.collectAsStateWithLifecycle()
                val voiceRepliesEnabled by vm.voiceRepliesEnabled.collectAsStateWithLifecycle()
                val vaultDocs by vm.vaultDocs.collectAsStateWithLifecycle()
                val websiteLogins by vm.websiteLogins.collectAsStateWithLifecycle()
                val integrations by vm.integrations.collectAsStateWithLifecycle()
                val nudges by vm.nudges.collectAsStateWithLifecycle()
                val agentMemory by vm.agentMemory.collectAsStateWithLifecycle()
                val proactiveConfig by vm.proactiveConfig.collectAsStateWithLifecycle()
                val statusBanner by vm.statusBanner.collectAsStateWithLifecycle()
                val pendingOAuthUrl by vm.pendingOAuthUrl.collectAsStateWithLifecycle()
                val isSyncingSupabase by vm.isSyncingSupabase.collectAsStateWithLifecycle()
                val supabaseSyncStatus by vm.supabaseSyncStatus.collectAsStateWithLifecycle()
                val supabaseSyncDetail by vm.supabaseSyncDetail.collectAsStateWithLifecycle()
                val supabaseSyncOk by vm.supabaseSyncOk.collectAsStateWithLifecycle()
                val avatarsByChatId by vm.avatarsByChatId.collectAsStateWithLifecycle()
                val activeLiveVncUrl by vm.activeLiveVncUrl.collectAsStateWithLifecycle()
                val activeSandboxId by vm.activeSandboxId.collectAsStateWithLifecycle()
                val latestCloudStatus by vm.latestCloudStatus.collectAsStateWithLifecycle()
                val preferredPaymentApp by vm.preferredPaymentApp.collectAsStateWithLifecycle()
                var showMascotProfile by remember { mutableStateOf(false) }
                var showAvatarPicker by remember { mutableStateOf(false) }

                LaunchedEffect(initialUpiDeepLink) {
                    if (!initialUpiDeepLink.isNullOrBlank()) {
                        vm.handleIncomingDeepLinkUpi(initialUpiDeepLink)
                    }
                }

                LaunchedEffect(pendingOAuthUrl) {
                    val url = pendingOAuthUrl
                    if (!url.isNullOrBlank()) {
                        UpiLauncher.launchCustomTab(this@MainActivity, url)
                        vm.clearPendingOAuthUrl()
                    }
                }

                val activeThread = threads.find { it.chatId == activeChatId }
                val activeAvatar = activeChatId?.let { avatarsByChatId[it] } ?: avatarsByChatId[-1L]
                val activeNudgesCount = nudges.count { it.status != NudgeStatus.COMPLETED }

                Box(modifier = Modifier.fillMaxSize()) {
                WindfaceAppShell(
                    widthSizeClass = widthSizeClass,
                    selectedTab = selectedTab,
                    threads = threads,
                    activeChatId = activeChatId,
                    activeAvatar = activeAvatar,
                    avatarsByChatId = avatarsByChatId,
                    voiceRepliesEnabled = voiceRepliesEnabled,
                    vaultCount = vaultDocs.size,
                    savedLoginsCount = websiteLogins.size,
                    nudgesCount = activeNudgesCount,
                    statusBanner = statusBanner,
                    onClearBanner = vm::clearBanner,
                    onSelectTab = vm::selectTab,
                    onSelectThread = vm::openChat,
                    onNewTask = vm::startNewChatAndOpen,
                    onOpenAvatarPicker = { showMascotProfile = true },
                    onToggleVoiceReplies = vm::toggleVoiceReplies,
                    onRenameThread = vm::renameThread,
                    onTogglePinThread = vm::togglePinThread,
                    onDeleteThread = vm::deleteThread,
                    onGetRuntimeKeys = vm::getRuntimeKeys,
                    onGetServerUrl = vm::getWindfaceServerUrl,
                    onSaveRuntimeKeys = vm::saveRuntimeKeys,
                    isSyncingSupabase = isSyncingSupabase,
                    onSyncSupabaseChats = { vm.syncChatsFromSupabase(showBanner = true) }
                ) {
                    when (selectedTab) {
                        DashboardTab.CHAT -> ChatScreen(
                            activeThread = activeThread,
                            activeAvatar = activeAvatar,
                            messages = messages,
                            liveSteps = liveSteps,
                            isAgentRunning = isAgentRunning,
                            activeLiveVncUrl = activeLiveVncUrl,
                            activeSandboxId = activeSandboxId,
                            latestCloudStatus = latestCloudStatus,
                            preferredPaymentApp = preferredPaymentApp,
                            stealthMode = stealthMode,
                            voiceRepliesEnabled = voiceRepliesEnabled,
                            nudges = nudges,
                            onSendMessage = vm::sendChatMessage,
                            onAnswerAskUser = vm::answerAskUser,
                            onSelectLiveSeat = vm::selectLiveSeat,
                            onToggleStealthMode = vm::toggleStealthMode,
                            onToggleVoiceReplies = vm::toggleVoiceReplies,
                            onQuickPrompt = vm::launchPromptFromHome,
                            onStopAgent = vm::stopActiveTask,
                            onFetchCloudScreenshot = vm::fetchLiveCloudScreenshot,
                            onSetCloudViewport = vm::setCloudViewport,
                            onOpenAvatarPicker = { showMascotProfile = true }
                        )

                        DashboardTab.CONTROL -> ControlCenterScreen(
                            logins = websiteLogins,
                            onSaveLogin = vm::saveWebsiteLogin,
                            onRevokeLogin = vm::revokeWebsiteLogin,
                            onDeleteLogin = vm::deleteWebsiteLogin
                        )

                        DashboardTab.VAULT -> VaultScreen(
                            docs = vaultDocs,
                            onSaveDoc = vm::saveVaultDocument,
                            onSetPermission = vm::updateVaultPermission,
                            onDeleteDoc = vm::deleteVaultDocument
                        )

                        DashboardTab.INTEGRATIONS -> IntegrationsScreen(
                            integrations = integrations,
                            onConnect = vm::connectIntegration,
                            onDisconnect = vm::disconnectIntegration,
                            onRefresh = vm::refreshComposioStatuses,
                            onExecuteAction = vm::executeIntegrationAction
                        )

                        DashboardTab.MEMORY -> MemoryScreen(
                            memory = agentMemory,
                            activeAvatar = activeAvatar,
                            threadsCount = threads.size,
                            totalMessagesCount = threads.sumOf { it.messageCount },
                            vaultCount = vaultDocs.size,
                            savedLoginsCount = websiteLogins.size,
                            connectedIntegrationsCount = integrations.count { it.isConnected },
                            connectedSites = websiteLogins.map { it.siteName to it.domain },
                            voiceRepliesEnabled = voiceRepliesEnabled,
                            stealthMode = stealthMode,
                            preferredPaymentApp = preferredPaymentApp,
                            onSelectPaymentApp = vm::setPreferredPaymentApp,
                            onToggleVoiceReplies = vm::toggleVoiceReplies,
                            onToggleStealthMode = vm::toggleStealthMode,
                            onOpenVault = { vm.selectTab(DashboardTab.VAULT) },
                            onOpenConnections = { vm.selectTab(DashboardTab.CONTROL) },
                            onOpenIntegrations = { vm.selectTab(DashboardTab.INTEGRATIONS) },
                            onOpenAvatarPicker = { showAvatarPicker = true },
                            cloudApiToken = vm.getWindfaceApiToken(),
                            onSaveCloudApiToken = vm::saveWindfaceApiToken,
                            onSaveMemory = vm::saveMemory,
                            onClearMemory = vm::clearAllMemory,
                            onResetSessions = vm::resetAllSessions
                        )

                        DashboardTab.NUDGES -> NudgesScreen(
                            nudges = nudges,
                            proactiveConfig = proactiveConfig,
                            onSaveNudge = vm::saveNudge,
                            onToggleStatus = vm::toggleNudgeStatus,
                            onDeleteNudge = vm::deleteNudge,
                            onRunNow = vm::runNudgeNow,
                            onToggleProactive = vm::toggleProactiveCheckIns,
                            onCheckProactiveNow = vm::triggerProactiveCheckNow
                        )
                    }
                }

                AnimatedVisibility(
                    visible = showMascotProfile,
                    enter = fadeIn() + slideInVertically(initialOffsetY = { it / 16 }),
                    exit = fadeOut() + slideOutVertically(targetOffsetY = { it / 16 })
                ) {
                    MascotProfileScreen(
                        activeAvatar = activeAvatar,
                        threads = threads,
                        messages = messages,
                        nudges = nudges,
                        websiteLogins = websiteLogins,
                        integrations = integrations,
                        onBack = { showMascotProfile = false },
                        onOpenAvatarPicker = { showAvatarPicker = true },
                        onAskMascot = {
                            showMascotProfile = false
                            vm.selectTab(DashboardTab.CHAT)
                        },
                        onOpenThread = { chatId ->
                            showMascotProfile = false
                            vm.openChat(chatId)
                        },
                        onToggleNudgeStatus = { nudge -> vm.toggleNudgeStatus(nudge.id) },
                        onRunNudgeNow = { nudge -> vm.runNudgeNow(nudge.id) },
                        onOpenNudgesTab = {
                            showMascotProfile = false
                            vm.selectTab(DashboardTab.NUDGES)
                        },
                        onOpenControlCenter = {
                            showMascotProfile = false
                            vm.selectTab(DashboardTab.CONTROL)
                        },
                        onOpenIntegrations = {
                            showMascotProfile = false
                            vm.selectTab(DashboardTab.INTEGRATIONS)
                        }
                    )
                }

                if (showAvatarPicker) {
                    WindfaceAvatarPickerSheet(
                        currentSelection = activeAvatar,
                        onDismiss = { showAvatarPicker = false },
                        onSaveAvatar = { avatarId, customName ->
                            vm.saveAvatarForActiveChat(avatarId, customName, showBanner = false)
                        }
                    )
                }
                }
            }
        }
    }

    private fun extractUpiFromIntent(intent: Intent?): String? {
        val data = intent?.data ?: return null
        return if (data.scheme.equals("upi", ignoreCase = true)) data.toString() else null
    }
}
