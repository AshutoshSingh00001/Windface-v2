package com.example.ui.screens

import android.Manifest
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.OpenableColumns
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.selection.LocalTextSelectionColors
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.text.selection.TextSelectionColors
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.filled.Reply
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.AttachFile
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.MicOff
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.PhotoLibrary
import androidx.compose.material.icons.filled.RecordVoiceOver
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.filled.ThumbDown
import androidx.compose.material.icons.filled.ThumbUp
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.FormatListBulleted
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material.icons.outlined.ShoppingBasket
import androidx.compose.material.icons.outlined.Smartphone
import androidx.compose.material.icons.outlined.ThumbDown
import androidx.compose.material.icons.outlined.ThumbUp
import androidx.compose.material.icons.outlined.Train
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupProperties
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import com.example.R
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.exp
import kotlin.math.roundToInt
import com.example.domain.AgentNudgeItem
import com.example.domain.AgentStepItem
import com.example.domain.ChatAvatarSelection
import com.example.domain.ChatMessageItem
import com.example.domain.ChatRole
import com.example.domain.ChatThreadItem
import com.example.domain.PreferredPaymentApp
import com.example.domain.WindfaceAvatarCatalog
import com.example.domain.WindfaceAvatarPreset
import com.example.ui.components.AskUserQuickPills
import com.example.ui.components.AssistantBubbleGray
import com.example.ui.components.CheckoutBreakdownCard
import com.example.ui.components.LiveTaskActionCard
import com.example.ui.components.MessageContextMenuOverlay
import com.example.ui.components.MessageSelectTextSheet
import com.example.ui.components.StatusPill
import com.example.ui.components.TaskStepsActivitySheet
import com.example.ui.components.UpiQrCheckoutCard
import com.example.ui.components.WindfaceChatAvatarBadge
import com.example.ui.components.WindfaceIcons
import com.example.ui.components.WindfaceMarkdownText
import com.example.ui.theme.InterFontFamily
import com.example.ui.theme.WindSurfaceWhite
import com.example.ui.theme.Zinc900
import com.example.util.VoiceController
import java.io.File
import java.time.LocalTime

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChatScreen(
    activeThread: ChatThreadItem?,
    activeAvatar: ChatAvatarSelection? = null,
    messages: List<ChatMessageItem>,
    liveSteps: List<AgentStepItem>,
    isAgentRunning: Boolean,
    activeLiveVncUrl: String = "",
    activeSandboxId: String = "",
    latestCloudStatus: String = "",
    preferredPaymentApp: PreferredPaymentApp = PreferredPaymentApp.GOOGLE_PAY,
    stealthMode: Boolean,
    voiceRepliesEnabled: Boolean,
    nudges: List<AgentNudgeItem>,
    onSendMessage: (text: String, attachmentName: String?, attachmentUri: String?, attachmentMime: String?) -> Unit,
    onAnswerAskUser: (ChatMessageItem, String) -> Unit,
    onSelectLiveSeat: (ChatMessageItem, String, String) -> Unit,
    onToggleStealthMode: () -> Unit,
    onToggleVoiceReplies: () -> Unit,
    onQuickPrompt: (String) -> Unit,
    onStopAgent: () -> Unit = {},
    onFetchCloudScreenshot: suspend (force: Boolean) -> String? = { null },
    onSetCloudViewport: suspend (mode: String, width: Int, height: Int) -> Boolean = { _, _, _ -> false },
    onOpenAvatarPicker: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val density = LocalDensity.current
    val mascotPreset = remember(activeAvatar?.avatarId) {
        WindfaceAvatarCatalog.presetFor(activeAvatar)
    }
    val bubbleTint by animateColorAsState(
        targetValue = mascotPreset.bubbleTint,
        animationSpec = tween(260),
        label = "chat_bubble_tint"
    )
    val accentSoft by animateColorAsState(
        targetValue = mascotPreset.accentSoft,
        animationSpec = tween(260),
        label = "chat_accent_soft"
    )
    val accentColor by animateColorAsState(
        targetValue = mascotPreset.accentColor,
        animationSpec = tween(260),
        label = "chat_accent_color"
    )

    var inputText by remember { mutableStateOf("") }
    var pendingAttachmentName by remember { mutableStateOf<String?>(null) }
    var pendingAttachmentUri by remember { mutableStateOf<String?>(null) }
    var pendingAttachmentMime by remember { mutableStateOf<String?>(null) }
    var replyingToMessage by remember { mutableStateOf<ChatMessageItem?>(null) }
    var contextMenuMessage by remember { mutableStateOf<ChatMessageItem?>(null) }
    var selectingTextForMessage by remember { mutableStateOf<String?>(null) }
    var showAttachMenu by remember { mutableStateOf(false) }
    var showNudgePicker by remember { mutableStateOf(false) }
    var showLiveStepsSheet by remember { mutableStateOf(false) }
    var inspectedHistorySteps by remember { mutableStateOf<Pair<Long, List<AgentStepItem>>?>(null) }
    var isListening by remember { mutableStateOf(false) }
    var cameraTempUri by remember { mutableStateOf<Uri?>(null) }
    // Optional emoji reaction badge selected from the long-press reaction pill
    val messageEmojiReactions = remember { mutableStateMapOf<Long, String>() }
    val composerFocusRequester = remember { FocusRequester() }

    LaunchedEffect(replyingToMessage?.id) {
        if (replyingToMessage != null) {
            runCatching { composerFocusRequester.requestFocus() }
        }
    }

    val mascotSelectionColors = remember(accentColor) {
        TextSelectionColors(
            handleColor = accentColor,
            backgroundColor = accentColor.copy(alpha = 0.24f)
        )
    }

    val listState = rememberLazyListState()

    val voiceController = remember(context) {
        VoiceController(
            context = context,
            onPartialOrFinalTranscript = { spoken -> inputText = spoken },
            onListeningStateChanged = { listening -> isListening = listening },
            onError = { msg -> Toast.makeText(context, msg, Toast.LENGTH_SHORT).show() }
        )
    }

    DisposableEffect(voiceController) {
        onDispose { voiceController.release() }
    }

    LaunchedEffect(messages.size, isAgentRunning) {
        val totalItems = messages.size + if (isAgentRunning) 1 else 0
        if (totalItems > 0) {
            listState.animateScrollToItem(totalItems - 1)
            val latest = messages.lastOrNull()
            if (!isAgentRunning && voiceRepliesEnabled && latest?.role == ChatRole.ASSISTANT && latest.text.isNotBlank()) {
                voiceController.speak(latest.text)
            }
        }
    }

    // Photo Picker (Zero-permission per Play policy)
    val photoPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            pendingAttachmentUri = uri.toString()
            pendingAttachmentName = resolveDisplayName(context, uri) ?: "photo.jpg"
            pendingAttachmentMime = context.contentResolver.getType(uri) ?: "image/*"
        }
    }

    // Document Picker (OpenDocument)
    val docPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            pendingAttachmentUri = uri.toString()
            pendingAttachmentName = resolveDisplayName(context, uri) ?: "document"
            pendingAttachmentMime = context.contentResolver.getType(uri) ?: "application/octet-stream"
        }
    }

    // Camera capture
    val takePictureLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.TakePicture()
    ) { success ->
        if (success && cameraTempUri != null) {
            pendingAttachmentUri = cameraTempUri.toString()
            pendingAttachmentName = "camera_${System.currentTimeMillis()}.jpg"
            pendingAttachmentMime = "image/jpeg"
        }
    }

    val cameraPermLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            val file = File(context.cacheDir, "windface_cam_${System.currentTimeMillis()}.jpg")
            val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
            cameraTempUri = uri
            takePictureLauncher.launch(uri)
        } else {
            Toast.makeText(context, "Camera permission denied", Toast.LENGTH_SHORT).show()
        }
    }

    val micPermLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            voiceController.startListening()
        } else {
            Toast.makeText(context, "Microphone permission denied", Toast.LENGTH_SHORT).show()
        }
    }

    fun startOrToggleVoiceInput() {
        if (isListening) {
            voiceController.stopListening()
        } else {
            val granted = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.RECORD_AUDIO
            ) == PackageManager.PERMISSION_GRANTED
            if (granted) voiceController.startListening()
            else micPermLauncher.launch(Manifest.permission.RECORD_AUDIO)
        }
    }

    CompositionLocalProvider(LocalTextSelectionColors provides mascotSelectionColors) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .background(WindSurfaceWhite)
    ) {
        // Subtle Stealth mode banner if active
        if (stealthMode) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 98.dp, start = 20.dp, end = 20.dp, bottom = 2.dp),
                contentAlignment = Alignment.Center
            ) {
                StatusPill(
                    label = "Stealth Mode Active · Minimal Telemetry",
                    containerColor = accentSoft,
                    contentColor = accentColor
                )
            }
        }

        // Messages stream or clean New Chat welcome cards
        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
        ) {
            if (messages.isEmpty() && !isAgentRunning) {
                EmptyChatWelcomeView(
                    activeAvatar = activeAvatar,
                    onOpenAvatarPicker = onOpenAvatarPicker,
                    onPickSuggestion = { prompt -> onSendMessage(prompt, null, null, null) }
                )
            } else {
                val visibleMessages = remember(messages) {
                    messages.filter { msg ->
                        msg.text.isNotBlank() ||
                            msg.attachmentName != null ||
                            msg.liveCard != null ||
                            msg.upiPayload != null ||
                            msg.checkoutBreakdown != null ||
                            msg.askUserPrompt != null
                    }
                }
                LazyColumn(
                    state = listState,
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(
                        start = 16.dp,
                        end = 16.dp,
                        top = if (stealthMode) 8.dp else 112.dp,
                        bottom = 12.dp
                    ),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    items(visibleMessages, key = { it.id }) { msg ->
                        ChatMessageBubble(
                            msg = msg,
                            userBubbleColor = bubbleTint,
                            accentSoft = accentSoft,
                            accentColor = accentColor,
                            preferredPaymentApp = preferredPaymentApp,
                            activeLiveVncUrl = activeLiveVncUrl,
                            activeSandboxId = activeSandboxId,
                            emojiReaction = messageEmojiReactions[msg.id],
                            onClearEmojiReaction = {
                                messageEmojiReactions.remove(msg.id)
                            },
                            onLongPressMessage = { targetMsg ->
                                contextMenuMessage = targetMsg
                            },
                            onReplyToMessage = { targetMsg ->
                                replyingToMessage = targetMsg
                            },
                            onCopyMessageText = { textToCopy ->
                                val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
                                cm?.setPrimaryClip(ClipData.newPlainText("Windface message", textToCopy))
                                Toast.makeText(context, "Copied", Toast.LENGTH_SHORT).show()
                            },
                            onSelectMessageText = { textToSelect ->
                                selectingTextForMessage = textToSelect
                            },
                            onOpenMessageActivity = { historySteps ->
                                inspectedHistorySteps = System.nanoTime() to historySteps
                            },
                            onFetchCloudScreenshot = onFetchCloudScreenshot,
                            onSetCloudViewport = onSetCloudViewport,
                            onAnswerAskUser = { answer -> onAnswerAskUser(msg, answer) },
                            onSelectSeat = { seatCode, seatNum ->
                                onSelectLiveSeat(msg, seatCode, seatNum)
                            }
                        )
                    }
                    if (isAgentRunning) {
                        item(key = "live_running_indicator") {
                            TypingThreeDotsBubble(
                                accentColor = accentColor,
                                onClick = { showLiveStepsSheet = true }
                            )
                        }
                    }
                }
            }
        }

        // Pending attachment chip
        if (pendingAttachmentName != null) {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp, vertical = 4.dp),
                shape = RoundedCornerShape(16.dp),
                color = accentSoft
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(
                            Icons.Default.AttachFile,
                            contentDescription = null,
                            tint = accentColor,
                            modifier = Modifier.size(16.dp)
                        )
                        Text(
                            text = pendingAttachmentName.orEmpty(),
                            style = MaterialTheme.typography.labelLarge,
                            color = Zinc900,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    IconButton(
                        onClick = {
                            pendingAttachmentName = null
                            pendingAttachmentUri = null
                            pendingAttachmentMime = null
                        },
                        modifier = Modifier.size(40.dp)
                    ) {
                        Icon(Icons.Default.Close, contentDescription = "Remove attachment", tint = Zinc900)
                    }
                }
            }
        }

        // Unified Soft-Gray Composer Capsule with Seamless Monochrome Integrated Reply Header
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = 16.dp, end = 16.dp, top = 4.dp, bottom = 8.dp),
            contentAlignment = Alignment.Center
        ) {
            Surface(
                modifier = Modifier
                    .widthIn(max = 600.dp)
                    .fillMaxWidth()
                    .animateContentSize(
                        animationSpec = spring(
                            dampingRatio = Spring.DampingRatioNoBouncy,
                            stiffness = Spring.StiffnessMediumLow
                        )
                    ),
                shape = RoundedCornerShape(28.dp),
                color = Color(0xFFF2F2F4)
            ) {
                Column(modifier = Modifier.fillMaxWidth()) {
                    // Integrated Monochrome Neutral Reply Header inside the top of the composer pill
                    replyingToMessage?.let { quoted ->
                        val mascotName = activeAvatar?.customName?.takeIf { it.isNotBlank() } ?: mascotPreset.defaultName
                        val quotedAuthor = if (quoted.role == ChatRole.USER) "yourself" else mascotName
                        val quotedSnippet = remember(quoted.id, quoted.text, quoted.liveCard) {
                            extractCleanReplySnippet(quoted)
                        }
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(start = 18.dp, end = 10.dp, top = 12.dp, bottom = 4.dp)
                                .testTag("chat_reply_preview_banner"),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Column(
                                modifier = Modifier.weight(1f),
                                verticalArrangement = Arrangement.spacedBy(2.dp)
                            ) {
                                Text(
                                    text = "Reply to $quotedAuthor",
                                    style = MaterialTheme.typography.labelMedium.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 13.5.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        letterSpacing = (-0.1).sp
                                    ),
                                    color = Color(0xFF111113),
                                    maxLines = 1
                                )
                                Text(
                                    text = quotedSnippet,
                                    style = MaterialTheme.typography.bodySmall.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 13.sp,
                                        lineHeight = 17.sp
                                    ),
                                    color = Color(0xFF71717A),
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Box(
                                modifier = Modifier
                                    .size(36.dp)
                                    .clip(CircleShape)
                                    .clickable { replyingToMessage = null }
                                    .testTag("chat_reply_preview_close"),
                                contentAlignment = Alignment.Center
                            ) {
                                Surface(
                                    modifier = Modifier.size(26.dp),
                                    shape = CircleShape,
                                    color = Color(0xFFE5E5EA)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(
                                            imageVector = Icons.Default.Close,
                                            contentDescription = "Cancel reply",
                                            tint = Color(0xFF3F3F46),
                                            modifier = Modifier.size(14.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = 4.dp, end = 5.dp, top = 4.dp, bottom = 4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(2.dp)
                    ) {
                    // "+" button with anchored minimal floating menu right above it
                    Box {
                        IconButton(
                            onClick = { showAttachMenu = !showAttachMenu },
                            modifier = Modifier
                                .size(48.dp)
                                .testTag("chat_attach_button")
                        ) {
                            Icon(
                                imageVector = WindfaceIcons.PlusThin,
                                contentDescription = stringResource(R.string.cd_attach),
                                tint = Color(0xFF18181B),
                                modifier = Modifier.size(21.dp)
                            )
                        }

                        if (showAttachMenu) {
                            val verticalOffsetPx = with(density) { 58.dp.roundToPx() }
                            Popup(
                                alignment = Alignment.BottomStart,
                                offset = IntOffset(0, -verticalOffsetPx),
                                onDismissRequest = { showAttachMenu = false },
                                properties = PopupProperties(focusable = true)
                            ) {
                                Surface(
                                    modifier = Modifier
                                        .width(232.dp)
                                        .testTag("chat_attach_floating_menu"),
                                    shape = RoundedCornerShape(22.dp),
                                    color = WindSurfaceWhite,
                                    border = BorderStroke(0.75.dp, Color(0xFFE9E9EF)),
                                    shadowElevation = 10.dp
                                ) {
                                    Column(
                                        modifier = Modifier.padding(vertical = 8.dp, horizontal = 6.dp),
                                        verticalArrangement = Arrangement.spacedBy(2.dp)
                                    ) {
                                        FloatingMenuActionRow(
                                            icon = Icons.Default.PhotoLibrary,
                                            label = "Photo",
                                            accentColor = accentColor,
                                            onClick = {
                                                showAttachMenu = false
                                                photoPickerLauncher.launch(
                                                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                                )
                                            }
                                        )
                                        FloatingMenuActionRow(
                                            icon = Icons.Default.CameraAlt,
                                            label = "Camera",
                                            accentColor = accentColor,
                                            onClick = {
                                                showAttachMenu = false
                                                val granted = ContextCompat.checkSelfPermission(
                                                    context,
                                                    Manifest.permission.CAMERA
                                                ) == PackageManager.PERMISSION_GRANTED
                                                if (granted) {
                                                    val file = File(context.cacheDir, "windface_cam_${System.currentTimeMillis()}.jpg")
                                                    val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
                                                    cameraTempUri = uri
                                                    takePictureLauncher.launch(uri)
                                                } else {
                                                    cameraPermLauncher.launch(Manifest.permission.CAMERA)
                                                }
                                            }
                                        )
                                        FloatingMenuActionRow(
                                            icon = Icons.Default.AttachFile,
                                            label = "File or PDF",
                                            accentColor = accentColor,
                                            onClick = {
                                                showAttachMenu = false
                                                docPickerLauncher.launch(arrayOf("*/*"))
                                            }
                                        )
                                        FloatingMenuActionRow(
                                            icon = Icons.Default.NotificationsActive,
                                            label = "Run nudge",
                                            accentColor = accentColor,
                                            onClick = {
                                                showAttachMenu = false
                                                showNudgePicker = true
                                            }
                                        )

                                        HorizontalDivider(
                                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                                            color = Color(0xFFF0F0F5),
                                            thickness = 1.dp
                                        )

                                        FloatingMenuToggleRow(
                                            icon = Icons.Default.RecordVoiceOver,
                                            label = "Voice replies",
                                            checked = voiceRepliesEnabled,
                                            accentColor = accentColor,
                                            onToggle = onToggleVoiceReplies
                                        )
                                        FloatingMenuToggleRow(
                                            icon = Icons.Default.VisibilityOff,
                                            label = "Stealth mode",
                                            checked = stealthMode,
                                            accentColor = accentColor,
                                            onToggle = onToggleStealthMode
                                        )
                                    }
                                }
                            }
                        }
                    }

                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .padding(vertical = 8.dp)
                            .testTag("chat_composer_input"),
                        contentAlignment = Alignment.CenterStart
                    ) {
                        if (inputText.isEmpty()) {
                            Text(
                                text = when {
                                    isListening -> "Listening..."
                                    replyingToMessage != null -> "Reply to message..."
                                    else -> "Ask Windface"
                                },
                                style = MaterialTheme.typography.bodyLarge.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 16.5.sp
                                ),
                                color = if (isListening) accentColor else Color(0xFFA1A1AA)
                            )
                        }
                        BasicTextField(
                            value = inputText,
                            onValueChange = { inputText = it },
                            textStyle = MaterialTheme.typography.bodyLarge.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 16.5.sp,
                                color = Color(0xFF09090B)
                            ),
                            cursorBrush = SolidColor(accentColor),
                            maxLines = 4,
                            modifier = Modifier
                                .fillMaxWidth()
                                .focusRequester(composerFocusRequester)
                        )
                    }

                    IconButton(
                        onClick = { startOrToggleVoiceInput() },
                        modifier = Modifier
                            .size(48.dp)
                            .testTag("chat_voice_button")
                    ) {
                        Icon(
                            imageVector = if (isListening) Icons.Default.MicOff else WindfaceIcons.MicOutline,
                            contentDescription = stringResource(R.string.cd_voice_input),
                            tint = if (isListening) accentColor else Color(0xFF18181B),
                            modifier = Modifier.size(21.dp)
                        )
                    }

                    val hasSendableInput = inputText.isNotBlank() || pendingAttachmentName != null
                    Box(
                        modifier = Modifier
                            .size(48.dp)
                            .clip(CircleShape)
                            .clickable {
                                when {
                                    isAgentRunning -> onStopAgent()
                                    hasSendableInput -> {
                                        val rawTxt = inputText.trim()
                                        val quoted = replyingToMessage
                                        val finalTxt = if (quoted != null && rawTxt.isNotBlank()) {
                                            val snippet = extractCleanReplySnippet(quoted).take(120)
                                            "> $snippet\n\n$rawTxt"
                                        } else {
                                            rawTxt
                                        }
                                        val attN = pendingAttachmentName
                                        val attU = pendingAttachmentUri
                                        val attM = pendingAttachmentMime
                                        inputText = ""
                                        replyingToMessage = null
                                        pendingAttachmentName = null
                                        pendingAttachmentUri = null
                                        pendingAttachmentMime = null
                                        onSendMessage(finalTxt, attN, attU, attM)
                                    }
                                    else -> startOrToggleVoiceInput()
                                }
                            }
                            .testTag(if (isAgentRunning) "chat_stop_button" else "chat_send_button"),
                        contentAlignment = Alignment.Center
                    ) {
                        Surface(
                            modifier = Modifier.size(42.dp),
                            shape = CircleShape,
                            color = Color(0xFF09090B)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    imageVector = when {
                                        isAgentRunning -> Icons.Default.Stop
                                        hasSendableInput -> Icons.AutoMirrored.Filled.Send
                                        else -> WindfaceIcons.PhoneSolid
                                    },
                                    contentDescription = when {
                                        isAgentRunning -> stringResource(R.string.cd_stop_agent)
                                        hasSendableInput -> stringResource(R.string.cd_send_message)
                                        else -> stringResource(R.string.cd_voice_input)
                                    },
                                    tint = WindSurfaceWhite,
                                    modifier = Modifier.size(if (isAgentRunning) 20.dp else 18.dp)
                                )
                            }
                        }
                    }
                    }
                }
            }
        }
    }

    if (showNudgePicker) {
        ModalBottomSheet(
            onDismissRequest = { showNudgePicker = false },
            containerColor = WindSurfaceWhite
        ) {
            Column(modifier = Modifier.padding(horizontal = 20.dp, vertical = 12.dp)) {
                Text("Quick /nudge Commands", style = MaterialTheme.typography.titleLarge, color = Zinc900)
                Spacer(Modifier.height(8.dp))
                listOf(
                    "/morning" to "Daily 8:00 AM milk stock check on Zepto & Blinkit",
                    "/weekly-irctc" to "Weekly Monday 9:00 AM IRCTC Tatkal seat reminder"
                ).forEach { (cmd, desc) ->
                    ListItem(
                        headlineContent = { Text(cmd) },
                        supportingContent = { Text(desc) },
                        modifier = Modifier.clickable {
                            showNudgePicker = false
                            onQuickPrompt(cmd)
                        }
                    )
                }
                if (nudges.isNotEmpty()) {
                    HorizontalDivider(modifier = Modifier.padding(vertical = 8.dp))
                    Text("Saved Nudges", style = MaterialTheme.typography.titleMedium, color = Zinc900)
                    nudges.take(5).forEach { n ->
                        ListItem(
                            headlineContent = { Text(n.title) },
                            supportingContent = { Text(n.instruction, maxLines = 2, overflow = TextOverflow.Ellipsis) },
                            modifier = Modifier.clickable {
                                showNudgePicker = false
                                onQuickPrompt(n.instruction)
                            }
                        )
                    }
                }
                Spacer(Modifier.height(16.dp))
            }
        }
    }

    if (showLiveStepsSheet) {
        TaskStepsActivitySheet(
            steps = liveSteps,
            isRunning = isAgentRunning,
            latestStatus = latestCloudStatus,
            accentSoft = accentSoft,
            accentColor = accentColor,
            onDismiss = { showLiveStepsSheet = false }
        )
    }

    inspectedHistorySteps?.let { (sheetKey, historySteps) ->
        androidx.compose.runtime.key(sheetKey) {
            TaskStepsActivitySheet(
                steps = historySteps,
                isRunning = false,
                accentSoft = accentSoft,
                accentColor = accentColor,
                onDismiss = { inspectedHistorySteps = null }
            )
        }
    }

    contextMenuMessage?.let { target ->
        val rawBody = remember(target.id, target.text, target.liveCard, target.upiPayload) {
            val clean = if (target.role == ChatRole.USER) {
                parseQuotedUserMessage(target.text).second
            } else {
                target.text
            }
            clean.trim()
                .ifBlank { target.liveCard?.summaryLines?.joinToString("\n").orEmpty() }
                .ifBlank { target.liveCard?.appName?.let { "$it snapshot" }.orEmpty() }
                .ifBlank { target.upiPayload?.payeeName?.let { "Payment to $it" }.orEmpty() }
        }
        MessageContextMenuOverlay(
            message = target,
            previewText = rawBody,
            selectedEmoji = messageEmojiReactions[target.id],
            onSelectEmoji = { emoji ->
                if (messageEmojiReactions[target.id] == emoji) {
                    messageEmojiReactions.remove(target.id)
                } else {
                    messageEmojiReactions[target.id] = emoji
                }
            },
            onReply = { replyingToMessage = target },
            onCopy = {
                val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
                cm?.setPrimaryClip(ClipData.newPlainText("Windface message", rawBody))
                Toast.makeText(context, "Copied", Toast.LENGTH_SHORT).show()
            },
            onSelectText = {
                if (rawBody.isNotBlank()) {
                    selectingTextForMessage = rawBody
                }
            },
            onShare = {
                val shareIntent = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_TEXT, rawBody)
                }
                runCatching {
                    context.startActivity(Intent.createChooser(shareIntent, "Share message"))
                }
            },
            onOpenActivity = if (target.steps.isNotEmpty()) {
                { inspectedHistorySteps = System.nanoTime() to target.steps }
            } else {
                null
            },
            onDismiss = { contextMenuMessage = null }
        )
    }

    selectingTextForMessage?.let { selectableText ->
        MessageSelectTextSheet(
            text = selectableText,
            onCopyAll = {
                val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
                cm?.setPrimaryClip(ClipData.newPlainText("Windface message", selectableText))
                Toast.makeText(context, "Copied", Toast.LENGTH_SHORT).show()
            },
            onDismiss = { selectingTextForMessage = null }
        )
    }
    }
}

/**
 * Clean minimal 3-dot bouncing loading bubble.
 * Tapping anywhere on the 3-dot pill opens the swipe-down TaskStepsActivitySheet.
 */
@Composable
private fun TypingThreeDotsBubble(
    accentColor: Color = Color(0xFF52525B),
    onClick: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    val infinite = rememberInfiniteTransition(label = "typing_dots")

    val dot1 by infinite.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 520, delayMillis = 0, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "dot_1"
    )
    val dot2 by infinite.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 520, delayMillis = 160, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "dot_2"
    )
    val dot3 by infinite.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 520, delayMillis = 320, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "dot_3"
    )

    Row(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.Start
    ) {
        Surface(
            modifier = Modifier
                .heightIn(min = 42.dp)
                .clip(RoundedCornerShape(21.dp))
                .clickable(onClick = onClick)
                .testTag("chat_typing_indicator"),
            shape = RoundedCornerShape(21.dp),
            color = AssistantBubbleGray
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 14.dp),
                horizontalArrangement = Arrangement.spacedBy(5.5.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                listOf(dot1, dot2, dot3).forEach { progress ->
                    Box(
                        modifier = Modifier
                            .offset(y = (-3f * progress).dp)
                            .size(6.5.dp)
                            .alpha(0.35f + 0.58f * progress)
                            .clip(CircleShape)
                            .background(accentColor)
                    )
                }
            }
        }
    }
}

@Composable
private fun FloatingMenuActionRow(
    icon: ImageVector,
    label: String,
    accentColor: Color,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 44.dp)
            .clip(RoundedCornerShape(14.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = Color(0xFF27272A),
            modifier = Modifier.size(19.dp)
        )
        Text(
            text = label,
            style = MaterialTheme.typography.bodyMedium.copy(
                fontFamily = InterFontFamily,
                fontSize = 14.5.sp,
                fontWeight = FontWeight.Medium
            ),
            color = Color(0xFF111113),
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

@Composable
private fun FloatingMenuToggleRow(
    icon: ImageVector,
    label: String,
    checked: Boolean,
    accentColor: Color,
    onToggle: () -> Unit
) {
    val trackColor by animateColorAsState(
        targetValue = if (checked) accentColor else Color(0xFFE4E4EA),
        animationSpec = tween(180),
        label = "mini_switch_track"
    )
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 44.dp)
            .clip(RoundedCornerShape(14.dp))
            .clickable(onClick = onToggle)
            .padding(horizontal = 12.dp, vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            modifier = Modifier.weight(1f)
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = if (checked) accentColor else Color(0xFF52525B),
                modifier = Modifier.size(18.dp)
            )
            Text(
                text = label,
                style = MaterialTheme.typography.bodyMedium.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Medium
                ),
                color = Color(0xFF111113),
                maxLines = 1
            )
        }
        // Sleek compact pill toggle
        Box(
            modifier = Modifier
                .width(38.dp)
                .height(22.dp)
                .clip(CircleShape)
                .background(trackColor)
                .padding(2.dp),
            contentAlignment = if (checked) Alignment.CenterEnd else Alignment.CenterStart
        ) {
            Box(
                modifier = Modifier
                    .size(18.dp)
                    .clip(CircleShape)
                    .background(WindSurfaceWhite)
            )
        }
    }
}

private fun extractCleanReplySnippet(msg: ChatMessageItem): String {
    val cleanText = msg.text
        .lines()
        .filterNot { it.trimStart().startsWith(">") }
        .joinToString(" ")
        .replace(Regex("\\s+"), " ")
        .trim()
    return when {
        cleanText.isNotBlank() -> cleanText
        msg.liveCard != null -> "${msg.liveCard.appName} screenshot"
        msg.upiPayload != null -> "Payment to ${msg.upiPayload.payeeName}"
        msg.attachmentName != null -> "Attachment: ${msg.attachmentName}"
        else -> "Message"
    }
}

private fun parseQuotedUserMessage(raw: String): Pair<String?, String> {
    val trimmed = raw.trim()
    if (!trimmed.startsWith("> ")) return null to raw
    val splitIdx = trimmed.indexOf("\n\n")
    if (splitIdx <= 2) return null to raw
    val quote = trimmed.substring(2, splitIdx).trim().takeIf { it.isNotBlank() }
    val body = trimmed.substring(splitIdx + 2).trim()
    return if (quote != null && body.isNotBlank()) quote to body else null to raw
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun ChatMessageBubble(
    msg: ChatMessageItem,
    userBubbleColor: Color,
    accentSoft: Color,
    accentColor: Color,
    preferredPaymentApp: PreferredPaymentApp,
    activeLiveVncUrl: String,
    activeSandboxId: String,
    emojiReaction: String?,
    onClearEmojiReaction: () -> Unit,
    onLongPressMessage: (ChatMessageItem) -> Unit,
    onReplyToMessage: (ChatMessageItem) -> Unit,
    onCopyMessageText: (String) -> Unit,
    onSelectMessageText: (String) -> Unit,
    onOpenMessageActivity: (List<AgentStepItem>) -> Unit,
    onFetchCloudScreenshot: suspend (force: Boolean) -> String?,
    onSetCloudViewport: suspend (mode: String, width: Int, height: Int) -> Boolean,
    onAnswerAskUser: (String) -> Unit,
    onSelectSeat: (String, String) -> Unit
) {
    val density = LocalDensity.current
    val haptics = LocalHapticFeedback.current
    val scope = rememberCoroutineScope()
    val isUser = msg.role == ChatRole.USER

    val swipeOffsetX = remember(msg.id) { Animatable(0f) }
    var rawDragPx by remember(msg.id) { mutableStateOf(0f) }
    var hapticTriggered by remember(msg.id) { mutableStateOf(false) }
    val triggerThresholdPx = with(density) { 46.dp.toPx() }
    val maxSwipePx = with(density) { 64.dp.toPx() }

    val replyProgress = (swipeOffsetX.value / triggerThresholdPx).coerceIn(0f, 1f)
    val reachedThreshold = replyProgress >= 0.96f

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .pointerInput(msg.id) {
                detectHorizontalDragGestures(
                    onDragStart = {
                        rawDragPx = 0f
                        hapticTriggered = false
                    },
                    onHorizontalDrag = { _, dragAmount ->
                        rawDragPx = (rawDragPx + dragAmount).coerceAtLeast(0f)
                        // Smooth progressive rubber-band damping for a refined native feel
                        val damped = maxSwipePx * (1f - exp((-rawDragPx / (maxSwipePx * 1.45f)).toDouble()).toFloat())
                        if (damped >= triggerThresholdPx && !hapticTriggered) {
                            hapticTriggered = true
                            haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        } else if (damped < triggerThresholdPx * 0.72f) {
                            hapticTriggered = false
                        }
                        scope.launch { swipeOffsetX.snapTo(damped) }
                    },
                    onDragEnd = {
                        val shouldReply = swipeOffsetX.value >= triggerThresholdPx
                        rawDragPx = 0f
                        if (shouldReply) {
                            onReplyToMessage(msg)
                        }
                        scope.launch {
                            swipeOffsetX.animateTo(
                                targetValue = 0f,
                                animationSpec = spring(
                                    dampingRatio = Spring.DampingRatioNoBouncy,
                                    stiffness = Spring.StiffnessMediumLow
                                )
                            )
                        }
                    },
                    onDragCancel = {
                        rawDragPx = 0f
                        scope.launch {
                            swipeOffsetX.animateTo(
                                targetValue = 0f,
                                animationSpec = spring(
                                    dampingRatio = Spring.DampingRatioNoBouncy,
                                    stiffness = Spring.StiffnessMedium
                                )
                            )
                        }
                    }
                )
            }
    ) {
        // Ultra-clean neutral monochrome reply arrow peeking smoothly behind the left edge
        if (replyProgress > 0.06f) {
            val iconScale = if (reachedThreshold) 1.06f else (0.58f + 0.42f * replyProgress)
            Surface(
                modifier = Modifier
                    .align(Alignment.CenterStart)
                    .padding(start = 2.dp)
                    .size(32.dp)
                    .scale(iconScale)
                    .alpha((replyProgress * 1.15f).coerceIn(0f, 1f)),
                shape = CircleShape,
                color = if (reachedThreshold) Color(0xFFE7E7EC) else Color(0xFFF3F3F6)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.Reply,
                        contentDescription = "Reply",
                        tint = if (reachedThreshold) Color(0xFF111113) else Color(0xFF71717A),
                        modifier = Modifier.size(16.dp)
                    )
                }
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .offset { IntOffset(swipeOffsetX.value.roundToInt(), 0) },
            horizontalAlignment = if (isUser) Alignment.End else Alignment.Start,
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            // Main text bubble with long-press context menu (Reply, Copy, Select, Share + Emoji bar)
            if (msg.text.isNotBlank() || msg.attachmentName != null) {
                val (quotedHeader, userBodyText) = remember(msg.text, isUser) {
                    if (isUser) parseQuotedUserMessage(msg.text) else null to msg.text
                }
                Box {
                    Surface(
                        modifier = Modifier
                            .padding(bottom = if (emojiReaction != null) 10.dp else 0.dp)
                            .widthIn(max = if (isUser) 292.dp else 318.dp)
                            .clip(RoundedCornerShape(22.dp))
                            .combinedClickable(
                                onClick = {},
                                onLongClick = {
                                    haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                                    onLongPressMessage(msg)
                                }
                            ),
                        shape = RoundedCornerShape(22.dp),
                        color = if (isUser) userBubbleColor else AssistantBubbleGray
                    ) {
                        Column(
                            modifier = Modifier.padding(horizontal = 16.dp, vertical = 13.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            if (quotedHeader != null) {
                                // Clean monochrome neutral quoted snippet inside sent reply bubble
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(Color.Black.copy(alpha = 0.045f))
                                        .padding(horizontal = 9.dp, vertical = 6.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(7.dp)
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .width(2.dp)
                                            .height(20.dp)
                                            .clip(CircleShape)
                                            .background(Color(0xFF8E8E98))
                                    )
                                    Text(
                                        text = quotedHeader,
                                        style = MaterialTheme.typography.bodySmall.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 12.sp,
                                            lineHeight = 16.sp
                                        ),
                                        color = Color(0xFF52525B),
                                        maxLines = 2,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                            if (msg.attachmentName != null) {
                                StatusPill(
                                    label = "Attachment: ${msg.attachmentName}",
                                    containerColor = WindSurfaceWhite,
                                    contentColor = Zinc900
                                )
                            }
                            if (userBodyText.isNotBlank()) {
                                if (isUser) {
                                    Text(
                                        text = userBodyText,
                                        style = MaterialTheme.typography.bodyLarge.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 15.5.sp,
                                            lineHeight = 22.sp,
                                            fontWeight = FontWeight.Normal
                                        ),
                                        color = Color(0xFF111113)
                                    )
                                } else {
                                    WindfaceMarkdownText(
                                        markdown = userBodyText,
                                        textColor = Color(0xFF111113),
                                        linkColor = accentColor,
                                        dividerColor = Color(0xFFDDDDE4),
                                        codeBgColor = Color(0xFFE7E7EE)
                                    )
                                }
                            }
                        }
                    }

                    // Crisp floating emoji reaction badge tucked onto the bottom corner of the bubble
                    if (emojiReaction != null) {
                        Surface(
                            modifier = Modifier
                                .align(if (isUser) Alignment.BottomStart else Alignment.BottomEnd)
                                .offset(x = if (isUser) 10.dp else (-10).dp)
                                .clip(CircleShape)
                                .clickable(onClick = onClearEmojiReaction),
                            shape = CircleShape,
                            color = WindSurfaceWhite,
                            shadowElevation = 3.dp,
                            border = BorderStroke(0.5.dp, Color(0xFFEAEAEF))
                        ) {
                            Text(
                                text = emojiReaction,
                                fontSize = 13.5.sp,
                                modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp)
                            )
                        }
                    }
                }
            }

            // Rich Page Screenshot / Live Action Card (also supports long-press context menu)
            if (msg.liveCard != null) {
                Box(
                    modifier = Modifier
                        .widthIn(max = 328.dp)
                        .combinedClickable(
                            onClick = {},
                            onLongClick = {
                                haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                                onLongPressMessage(msg)
                            }
                        )
                ) {
                    val copyableBody = remember(msg.id, msg.text, msg.liveCard) {
                        msg.text.trim()
                            .ifBlank { msg.liveCard?.summaryLines?.joinToString("\n").orEmpty().trim() }
                    }
                    LiveTaskActionCard(
                        card = msg.liveCard,
                        steps = msg.steps,
                        accentSoft = accentSoft,
                        accentColor = accentColor,
                        activeLiveVncUrl = activeLiveVncUrl,
                        activeSandboxId = activeSandboxId,
                        onFetchCloudScreenshot = onFetchCloudScreenshot,
                        onSetViewport = onSetCloudViewport,
                        onReplyMessage = { onReplyToMessage(msg) },
                        onCopyMessage = if (copyableBody.isNotBlank()) {
                            { onCopyMessageText(copyableBody) }
                        } else null,
                        onSelectMessageText = if (copyableBody.isNotBlank()) {
                            { onSelectMessageText(copyableBody) }
                        } else null,
                        onOpenActivity = if (msg.steps.isNotEmpty()) {
                            { onOpenMessageActivity(msg.steps) }
                        } else null,
                        onSelectSeat = onSelectSeat,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }

            // Windface-styled Checkout Fee Breakdown Card
            if (msg.checkoutBreakdown != null) {
                Box(
                    modifier = Modifier
                        .widthIn(max = 328.dp)
                        .combinedClickable(
                            onClick = {},
                            onLongClick = {
                                haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                                onLongPressMessage(msg)
                            }
                        )
                ) {
                    CheckoutBreakdownCard(
                        breakdown = msg.checkoutBreakdown,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }

            // Clean Mobile-Native Express Checkout Card (respects Workspace Payments selection)
            if (msg.upiPayload != null) {
                Box(
                    modifier = Modifier
                        .widthIn(max = 328.dp)
                        .combinedClickable(
                            onClick = {},
                            onLongClick = {
                                haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                                onLongPressMessage(msg)
                            }
                        )
                ) {
                    UpiQrCheckoutCard(
                        payload = msg.upiPayload,
                        preferredPaymentApp = preferredPaymentApp,
                        accentSoft = accentSoft,
                        accentColor = accentColor,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }

            // Optional compact quick-reply chips (only if agent supplied verified options; never a separate modal!)
            if (msg.askUserPrompt != null) {
                AskUserQuickPills(
                    prompt = msg.askUserPrompt,
                    onSubmitAnswer = onAnswerAskUser
                )
            }
        }
    }
}

private data class ChatSuggestionSpec(
    val title: String,
    val subtitle: String,
    val icon: ImageVector,
    val iconBg: Color,
    val iconTint: Color,
    val prompt: String
)

@Composable
private fun EmptyChatWelcomeView(
    activeAvatar: ChatAvatarSelection?,
    onOpenAvatarPicker: () -> Unit,
    onPickSuggestion: (String) -> Unit
) {
    val greeting = remember {
        val hour = LocalTime.now().hour
        when {
            hour < 12 -> "Good morning"
            hour < 17 -> "Good afternoon"
            else -> "Good evening"
        }
    }

    val suggestions = remember {
        listOf(
            ChatSuggestionSpec(
                title = "Book a train",
                subtitle = "IRCTC · ConfirmTkt",
                icon = Icons.Outlined.Train,
                iconBg = Color(0xFFFFF3E6),
                iconTint = Color(0xFFD95F02),
                prompt = "Book a train to Jaipur tomorrow morning, window seat"
            ),
            ChatSuggestionSpec(
                title = "Order groceries",
                subtitle = "Blinkit · Zepto",
                icon = Icons.Outlined.ShoppingBasket,
                iconBg = Color(0xFFFEF9C3),
                iconTint = Color(0xFFCA8A04),
                prompt = "Order 2L Amul milk on Blinkit"
            ),
            ChatSuggestionSpec(
                title = "Pay a bill",
                subtitle = "Electricity · Water",
                icon = Icons.Default.Bolt,
                iconBg = Color(0xFFDCFCE7),
                iconTint = Color(0xFF16A34A),
                prompt = "Check and pay my monthly electricity bill"
            ),
            ChatSuggestionSpec(
                title = "Recharge mobile",
                subtitle = "Jio · Airtel",
                icon = Icons.Outlined.Smartphone,
                iconBg = Color(0xFFDBEAFE),
                iconTint = Color(0xFF2563EB),
                prompt = "Recharge my Airtel prepaid plan with unlimited 5G"
            )
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(top = 104.dp, bottom = 16.dp, start = 20.dp, end = 20.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Text(
            text = greeting,
            style = MaterialTheme.typography.headlineMedium.copy(
                fontFamily = InterFontFamily,
                fontSize = 28.sp,
                fontWeight = FontWeight.Bold,
                letterSpacing = (-0.6).sp
            ),
            color = Color(0xFF111113)
        )
        Spacer(Modifier.height(6.dp))
        Text(
            text = "What should I take care of today?",
            style = MaterialTheme.typography.bodyMedium.copy(
                fontFamily = InterFontFamily,
                fontSize = 15.sp
            ),
            color = Color(0xFF8E8E98)
        )

        Spacer(Modifier.height(26.dp))

        Surface(
            modifier = Modifier
                .widthIn(max = 460.dp)
                .fillMaxWidth()
                .testTag("empty_chat_suggestions_list"),
            shape = RoundedCornerShape(22.dp),
            color = Color(0xFFF8F8FA),
            border = BorderStroke(0.75.dp, Color(0xFFECECF2))
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                suggestions.forEachIndexed { index, item ->
                    VerticalSuggestionRow(
                        spec = item,
                        onClick = { onPickSuggestion(item.prompt) }
                    )
                    if (index < suggestions.lastIndex) {
                        HorizontalDivider(
                            modifier = Modifier.padding(start = 66.dp, end = 16.dp),
                            color = Color(0xFFECECF2),
                            thickness = 0.75.dp
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun VerticalSuggestionRow(
    spec: ChatSuggestionSpec,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 60.dp)
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 12.dp)
            .testTag("chat_suggestion_${spec.title.lowercase().replace(' ', '_')}"),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(13.dp)
    ) {
        Surface(
            modifier = Modifier.size(38.dp),
            shape = RoundedCornerShape(12.dp),
            color = spec.iconBg
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = spec.icon,
                    contentDescription = spec.title,
                    tint = spec.iconTint,
                    modifier = Modifier.size(19.dp)
                )
            }
        }
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            Text(
                text = spec.title,
                style = MaterialTheme.typography.titleSmall.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.SemiBold,
                    letterSpacing = (-0.15).sp
                ),
                color = Color(0xFF111113),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Text(
                text = spec.subtitle,
                style = MaterialTheme.typography.bodySmall.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 12.5.sp
                ),
                color = Color(0xFF8E8E98),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
        Icon(
            imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
            contentDescription = null,
            tint = Color(0xFFB4B4BE),
            modifier = Modifier.size(19.dp)
        )
    }
}

private fun resolveDisplayName(context: android.content.Context, uri: Uri): String? {
    return runCatching {
        context.contentResolver.query(uri, null, null, null, null)?.use { cursor ->
            val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
            if (cursor.moveToFirst() && idx >= 0) cursor.getString(idx) else null
        }
    }.getOrNull()
}
