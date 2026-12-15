package com.example.ui.screens

import android.content.Intent
import androidx.activity.compose.BackHandler
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.Flight
import androidx.compose.material.icons.outlined.FormatListBulleted
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.ReceiptLong
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material.icons.outlined.ShoppingBag
import androidx.compose.material.icons.outlined.TaskAlt
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import coil.request.ImageRequest
import com.example.domain.AgentNudgeItem
import com.example.domain.AgentStepItem
import com.example.domain.ChatAvatarSelection
import com.example.domain.ChatMessageItem
import com.example.domain.ChatRole
import com.example.domain.ChatThreadItem
import com.example.domain.IntegrationItem
import com.example.domain.LoginStatus
import com.example.domain.NudgeStatus
import com.example.domain.WebsiteLoginItem
import com.example.domain.WindfaceAvatarCatalog
import com.example.ui.components.TaskStepsActivitySheet
import com.example.ui.theme.InterFontFamily
import com.example.ui.theme.WindMintBg
import com.example.ui.theme.WindMintInk
import com.example.ui.theme.WindSurfaceWhite

private data class CompletedTaskSummary(
    val id: String,
    val chatId: Long,
    val title: String,
    val subtitle: String,
    val domain: String?,
    val siteName: String?,
    val stepCount: Int,
    val steps: List<AgentStepItem>,
    val timestampLabel: String
)

private val KnownSiteDomains = listOf(
    "blinkit" to ("Blinkit" to "blinkit.com"),
    "zepto" to ("Zepto" to "zeptonow.com"),
    "swiggy" to ("Swiggy" to "swiggy.com"),
    "instamart" to ("Swiggy Instamart" to "swiggy.com"),
    "zomato" to ("Zomato" to "zomato.com"),
    "irctc" to ("IRCTC" to "irctc.co.in"),
    "confirmtkt" to ("ConfirmTkt" to "confirmtkt.com"),
    "amazon" to ("Amazon" to "amazon.in"),
    "flipkart" to ("Flipkart" to "flipkart.com"),
    "domino" to ("Domino's" to "dominos.co.in"),
    "jio" to ("Jio" to "jio.com"),
    "airtel" to ("Airtel" to "airtel.in"),
    "uber" to ("Uber" to "uber.com"),
    "ola" to ("Ola" to "olacabs.com"),
    "rapido" to ("Rapido" to "rapido.bike"),
    "makemytrip" to ("MakeMyTrip" to "makemytrip.com"),
    "bookmyshow" to ("BookMyShow" to "in.bookmyshow.com"),
    "gmail" to ("Gmail" to "mail.google.com"),
    "calendar" to ("Google Calendar" to "calendar.google.com"),
    "github" to ("GitHub" to "github.com"),
    "slack" to ("Slack" to "slack.com"),
    "notion" to ("Notion" to "notion.so"),
    "paytm" to ("Paytm" to "paytm.com"),
    "phonepe" to ("PhonePe" to "phonepe.com")
)

private fun detectSiteFromText(vararg parts: String?): Pair<String, String>? {
    val combined = parts.filterNotNull().joinToString(" ").lowercase()
    if (combined.isBlank()) return null
    return KnownSiteDomains.firstOrNull { (keyword, _) -> combined.contains(keyword) }?.second
}

private fun formatCompactTimestamp(raw: String?): String {
    if (raw.isNullOrBlank()) return ""
    val cleaned = raw.trim().replace("T", " ").substringBefore(".").substringBefore("Z")
    return if (cleaned.length >= 16) cleaned.substring(5, 16) else cleaned
}

/**
 * Full-screen Mascot Hub triggered by tapping the floating mascot badge:
 * - Centered mascot avatar with floating pencil badge (tapping opens the existing swipe avatar modal)
 * - 3-tab monochrome segmented pill:
 *   1. Tasks (List icon) — Completed tasks with site logos & step activity
 *   2. Nudges (Clock icon) — Nudges in clean list view with toggle & run
 *   3. Approvals (Tick icon) — Site access logins & MCP connection history with real logos
 */
@Composable
fun MascotProfileScreen(
    activeAvatar: ChatAvatarSelection?,
    threads: List<ChatThreadItem>,
    messages: List<ChatMessageItem>,
    nudges: List<AgentNudgeItem>,
    websiteLogins: List<WebsiteLoginItem>,
    integrations: List<IntegrationItem>,
    onBack: () -> Unit,
    onOpenAvatarPicker: () -> Unit,
    onAskMascot: () -> Unit,
    onOpenThread: (Long) -> Unit,
    onToggleNudgeStatus: (AgentNudgeItem) -> Unit,
    onRunNudgeNow: (AgentNudgeItem) -> Unit,
    onOpenNudgesTab: () -> Unit,
    onOpenControlCenter: () -> Unit,
    onOpenIntegrations: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val preset = remember(activeAvatar?.avatarId) { WindfaceAvatarCatalog.presetFor(activeAvatar) }
    val mascotName = activeAvatar?.customName?.takeIf { it.isNotBlank() } ?: preset.defaultName

    var selectedSegment by rememberSaveable { mutableIntStateOf(0) }
    var inspectedTaskSteps by remember { mutableStateOf<Pair<Long, List<AgentStepItem>>?>(null) }

    BackHandler(onBack = onBack)

    // Build real completed tasks from active messages with executed steps/cards + completed threads
    val completedTasks = remember(threads, messages) {
        val list = mutableListOf<CompletedTaskSummary>()
        val seenChatIds = mutableSetOf<Long>()

        // 1. Concrete multi-step or card-producing assistant completions in active chat
        messages
            .asReversed()
            .filter {
                it.role == ChatRole.ASSISTANT && !it.isError &&
                    (it.steps.isNotEmpty() || it.liveCard != null || it.upiPayload != null)
            }
            .forEach { msg ->
                val detected = detectSiteFromText(
                    msg.liveCard?.appName,
                    msg.upiPayload?.payeeName,
                    msg.text
                )
                val title = when {
                    msg.upiPayload != null -> "Checkout ready · ${msg.upiPayload.payeeName.ifBlank { "Payment" }}"
                    msg.liveCard != null -> "${msg.liveCard.appName} · ${msg.liveCard.subtitle.ifBlank { "Task completed" }}"
                    msg.steps.isNotEmpty() -> msg.steps.last().title.ifBlank { "Completed task" }
                    else -> "Completed task"
                }
                val subtitle = msg.text.lines()
                    .firstOrNull { it.isNotBlank() }
                    ?.replace(Regex("[*_`#>]"), "")
                    ?.trim()
                    .orEmpty()
                    .ifBlank { "${msg.steps.size} steps completed" }

                list.add(
                    CompletedTaskSummary(
                        id = "msg_${msg.id}",
                        chatId = msg.chatId,
                        title = title,
                        subtitle = subtitle,
                        domain = detected?.second,
                        siteName = detected?.first,
                        stepCount = msg.steps.size,
                        steps = msg.steps,
                        timestampLabel = formatCompactTimestamp(msg.createdAt)
                    )
                )
                seenChatIds.add(msg.chatId)
            }

        // 2. Other real completed threads from history (exclude empty/placeholder threads)
        threads
            .filter { it.messageCount >= 2 && it.chatId !in seenChatIds }
            .forEach { thread ->
                val detected = detectSiteFromText(thread.title, thread.preview, thread.tag)
                list.add(
                    CompletedTaskSummary(
                        id = "thread_${thread.chatId}",
                        chatId = thread.chatId,
                        title = thread.title.ifBlank { "Completed task" },
                        subtitle = thread.preview.ifBlank { "${thread.messageCount} messages" },
                        domain = detected?.second,
                        siteName = detected?.first,
                        stepCount = 0,
                        steps = emptyList(),
                        timestampLabel = formatCompactTimestamp(thread.updatedAt)
                    )
                )
            }

        list.toList()
    }

    val sortedLogins = remember(websiteLogins) {
        websiteLogins.sortedWith(
            compareBy<WebsiteLoginItem> { it.loginStatus != LoginStatus.LOGGED_IN }
                .thenByDescending { it.lastActiveAt }
        )
    }

    val mcpHistory = remember(integrations) {
        integrations
            .filter { it.isConnected || !it.connectedAt.isNullOrBlank() || !it.connectedAccount.isNullOrBlank() }
            .sortedWith(
                compareByDescending<IntegrationItem> { it.isConnected }
                    .thenByDescending { it.connectedAt.orEmpty() }
            )
    }

    val totalApprovalsCount = sortedLogins.size + mcpHistory.size

    Surface(
        modifier = modifier
            .fillMaxSize()
            .testTag("mascot_profile_screen"),
        color = WindSurfaceWhite
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding(),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Column(
                modifier = Modifier
                    .widthIn(max = 600.dp)
                    .fillMaxSize()
                    .padding(horizontal = 20.dp)
            ) {
                Spacer(Modifier.height(10.dp))

                // Top Header: Back Button + Center Editable Mascot + Share Button
                Box(
                    modifier = Modifier.fillMaxWidth()
                ) {
                    // Back circle button
                    Surface(
                        modifier = Modifier
                            .align(Alignment.TopStart)
                            .size(48.dp)
                            .clip(CircleShape)
                            .clickable(onClick = onBack)
                            .testTag("mascot_profile_back_button"),
                        shape = CircleShape,
                        color = WindSurfaceWhite,
                        border = BorderStroke(0.75.dp, Color(0xFFECECF1)),
                        shadowElevation = 2.dp
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                                contentDescription = "Back",
                                tint = Color(0xFF111113),
                                modifier = Modifier.size(20.dp)
                            )
                        }
                    }

                    // Share circle button
                    Surface(
                        modifier = Modifier
                            .align(Alignment.TopEnd)
                            .size(48.dp)
                            .clip(CircleShape)
                            .clickable {
                                val shareIntent = Intent(Intent.ACTION_SEND).apply {
                                    type = "text/plain"
                                    putExtra(Intent.EXTRA_SUBJECT, "Meet $mascotName on Windface")
                                    putExtra(
                                        Intent.EXTRA_TEXT,
                                        "Check out $mascotName on Windface — my AI life-ops assistant: https://windface.pro"
                                    )
                                }
                                runCatching {
                                    context.startActivity(Intent.createChooser(shareIntent, "Share Windface"))
                                }
                            }
                            .testTag("mascot_profile_share_button"),
                        shape = CircleShape,
                        color = WindSurfaceWhite,
                        border = BorderStroke(0.75.dp, Color(0xFFECECF1)),
                        shadowElevation = 2.dp
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = Icons.Outlined.Share,
                                contentDescription = "Share profile",
                                tint = Color(0xFF111113),
                                modifier = Modifier.size(19.dp)
                            )
                        }
                    }

                    // Center Mascot Stage with Floating Pencil Badge -> Opens existing Swipe Modal!
                    Column(
                        modifier = Modifier
                            .align(Alignment.TopCenter)
                            .padding(top = 2.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Box(
                            modifier = Modifier
                                .size(92.dp)
                                .clickable(onClick = onOpenAvatarPicker)
                                .testTag("mascot_profile_avatar_button"),
                            contentAlignment = Alignment.Center
                        ) {
                            Surface(
                                modifier = Modifier.size(88.dp),
                                shape = CircleShape,
                                color = WindSurfaceWhite,
                                border = BorderStroke(1.dp, Color(0xFFEEEEF3)),
                                shadowElevation = 2.dp
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Image(
                                        painter = painterResource(id = preset.drawableRes),
                                        contentDescription = "Customize $mascotName",
                                        contentScale = ContentScale.Fit,
                                        modifier = Modifier
                                            .size(72.dp)
                                            .padding(4.dp)
                                    )
                                }
                            }

                            // Floating circular edit pencil badge at bottom-right
                            Surface(
                                modifier = Modifier
                                    .align(Alignment.BottomEnd)
                                    .offset(x = 2.dp, y = 2.dp)
                                    .size(32.dp)
                                    .clip(CircleShape)
                                    .clickable(onClick = onOpenAvatarPicker)
                                    .testTag("mascot_profile_edit_badge"),
                                shape = CircleShape,
                                color = WindSurfaceWhite,
                                border = BorderStroke(0.75.dp, Color(0xFFE8E8EE)),
                                shadowElevation = 3.dp
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        imageVector = Icons.Outlined.Edit,
                                        contentDescription = "Edit mascot",
                                        tint = Color(0xFF18181B),
                                        modifier = Modifier.size(16.dp)
                                    )
                                }
                            }
                        }

                        Spacer(Modifier.height(12.dp))

                        Text(
                            text = mascotName,
                            style = MaterialTheme.typography.headlineSmall.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 22.sp,
                                fontWeight = FontWeight.SemiBold,
                                letterSpacing = (-0.4).sp
                            ),
                            color = Color(0xFF09090B),
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }

                Spacer(Modifier.height(22.dp))

                // 3-Tab Segmented Pill Control: Tasks (List) | Nudges (Clock) | Approvals (Tick)
                MascotSegmentedControl(
                    selectedIndex = selectedSegment,
                    onSelect = { selectedSegment = it }
                )

                Spacer(Modifier.height(22.dp))

                // Active Tab Content
                when (selectedSegment) {
                    0 -> TasksTabContent(
                        mascotName = mascotName,
                        tasks = completedTasks,
                        onAskMascot = onAskMascot,
                        onOpenTask = { task ->
                            if (task.steps.isNotEmpty()) {
                                inspectedTaskSteps = System.nanoTime() to task.steps
                            } else {
                                onOpenThread(task.chatId)
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )

                    1 -> NudgesTabContent(
                        nudges = nudges,
                        accentColor = preset.accentColor,
                        onToggleStatus = onToggleNudgeStatus,
                        onRunNow = { nudge ->
                            onRunNudgeNow(nudge)
                            onAskMascot()
                        },
                        onCreateNudge = onOpenNudgesTab,
                        modifier = Modifier.weight(1f)
                    )

                    else -> ApprovalsTabContent(
                        logins = sortedLogins,
                        mcpHistory = mcpHistory,
                        totalApprovalsCount = totalApprovalsCount,
                        onOpenControlCenter = onOpenControlCenter,
                        onOpenIntegrations = onOpenIntegrations,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }

    inspectedTaskSteps?.let { (sheetKey, stepsList) ->
        androidx.compose.runtime.key(sheetKey) {
            TaskStepsActivitySheet(
                steps = stepsList,
                isRunning = false,
                accentSoft = preset.accentSoft,
                accentColor = preset.accentColor,
                onDismiss = { inspectedTaskSteps = null }
            )
        }
    }
}

@Composable
private fun MascotSegmentedControl(
    selectedIndex: Int,
    onSelect: (Int) -> Unit
) {
    val tabs = listOf(
        Triple(0, Icons.Outlined.FormatListBulleted, "Tasks"),
        Triple(1, Icons.Outlined.Schedule, "Nudges"),
        Triple(2, Icons.Outlined.TaskAlt, "Approvals")
    )

    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .height(48.dp)
            .testTag("mascot_segmented_tabs"),
        shape = CircleShape,
        color = Color(0xFFF2F2F4)
    ) {
        Row(
            modifier = Modifier
                .fillMaxSize()
                .padding(4.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            tabs.forEach { (idx, icon, label) ->
                val isSelected = selectedIndex == idx
                val iconTint by animateColorAsState(
                    targetValue = if (isSelected) Color(0xFF09090B) else Color(0xFF71717A),
                    animationSpec = tween(180),
                    label = "segment_tint_$idx"
                )
                Surface(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight()
                        .clip(CircleShape)
                        .clickable { onSelect(idx) }
                        .testTag("mascot_tab_${label.lowercase()}"),
                    shape = CircleShape,
                    color = if (isSelected) WindSurfaceWhite else Color.Transparent,
                    shadowElevation = if (isSelected) 2.dp else 0.dp
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = icon,
                            contentDescription = label,
                            tint = iconTint,
                            modifier = Modifier.size(21.dp)
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun TasksTabContent(
    mascotName: String,
    tasks: List<CompletedTaskSummary>,
    onAskMascot: () -> Unit,
    onOpenTask: (CompletedTaskSummary) -> Unit,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier.fillMaxWidth()) {
        SectionHeaderRow(
            title = "Tasks",
            count = tasks.size.takeIf { it > 0 }
        )

        if (tasks.isEmpty()) {
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentAlignment = Alignment.Center
            ) {
                MascotEmptyStateBlock(
                    visual = { TaskClusterIllustration() },
                    title = "Hand it off to $mascotName",
                    subtitle = "Ask $mascotName to order, shop, book and research for you. Anything you hand off shows up here with live progress.",
                    ctaLabel = "Ask $mascotName",
                    ctaTestTag = "mascot_tasks_empty_cta",
                    onCtaClick = onAskMascot
                )
            }
        } else {
            Spacer(Modifier.height(12.dp))
            LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(tasks, key = { it.id }) { task ->
                    CompletedTaskRowCard(
                        task = task,
                        onClick = { onOpenTask(task) }
                    )
                }
            }
        }
    }
}

@Composable
private fun CompletedTaskRowCard(
    task: CompletedTaskSummary,
    onClick: () -> Unit
) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .clickable(onClick = onClick)
            .testTag("mascot_task_row_${task.id}"),
        shape = RoundedCornerShape(20.dp),
        color = Color(0xFFF7F7F9),
        border = BorderStroke(0.75.dp, Color(0xFFEEEEF3))
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 13.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (!task.domain.isNullOrBlank()) {
                SiteFaviconTile(
                    name = task.siteName ?: task.title,
                    domain = task.domain,
                    iconUrl = null,
                    showActiveDot = false,
                    size = 42.dp
                )
            } else {
                Surface(
                    modifier = Modifier.size(42.dp),
                    shape = RoundedCornerShape(13.dp),
                    color = WindSurfaceWhite,
                    border = BorderStroke(0.75.dp, Color(0xFFEAEAF0))
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = Icons.Outlined.TaskAlt,
                            contentDescription = null,
                            tint = Color(0xFF18181B),
                            modifier = Modifier.size(20.dp)
                        )
                    }
                }
            }

            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(3.dp)
            ) {
                Text(
                    text = task.title,
                    style = MaterialTheme.typography.titleSmall.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 14.5.sp,
                        fontWeight = FontWeight.SemiBold,
                        letterSpacing = (-0.15).sp
                    ),
                    color = Color(0xFF09090B),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = task.subtitle,
                    style = MaterialTheme.typography.bodySmall.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 12.5.sp,
                        lineHeight = 17.sp
                    ),
                    color = Color(0xFF71717A),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Surface(
                        shape = CircleShape,
                        color = WindMintBg
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(3.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.Check,
                                contentDescription = null,
                                tint = WindMintInk,
                                modifier = Modifier.size(11.dp)
                            )
                            Text(
                                text = "Done",
                                style = MaterialTheme.typography.labelSmall.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.SemiBold
                                ),
                                color = WindMintInk
                            )
                        }
                    }
                    if (task.stepCount > 0) {
                        Text(
                            text = "${task.stepCount} steps",
                            style = MaterialTheme.typography.labelSmall.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 11.5.sp
                            ),
                            color = Color(0xFF8E8E98)
                        )
                    }
                    if (task.timestampLabel.isNotBlank()) {
                        Text(
                            text = "· ${task.timestampLabel}",
                            style = MaterialTheme.typography.labelSmall.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 11.5.sp
                            ),
                            color = Color(0xFF8E8E98),
                            maxLines = 1
                        )
                    }
                }
            }

            Icon(
                imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
                contentDescription = null,
                tint = Color(0xFFB4B4BE),
                modifier = Modifier.size(18.dp)
            )
        }
    }
}

@Composable
private fun NudgesTabContent(
    nudges: List<AgentNudgeItem>,
    accentColor: Color,
    onToggleStatus: (AgentNudgeItem) -> Unit,
    onRunNow: (AgentNudgeItem) -> Unit,
    onCreateNudge: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            SectionHeaderRow(
                title = "Nudges",
                count = nudges.size.takeIf { it > 0 }
            )
            if (nudges.isNotEmpty()) {
                Surface(
                    modifier = Modifier
                        .clip(CircleShape)
                        .clickable(onClick = onCreateNudge)
                        .testTag("mascot_nudges_manage_button"),
                    shape = CircleShape,
                    color = Color(0xFFF2F2F4)
                ) {
                    Text(
                        text = "Manage",
                        style = MaterialTheme.typography.labelMedium.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 12.5.sp,
                            fontWeight = FontWeight.SemiBold
                        ),
                        color = Color(0xFF18181B),
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    )
                }
            }
        }

        if (nudges.isEmpty()) {
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentAlignment = Alignment.Center
            ) {
                MascotEmptyStateBlock(
                    visual = {
                        SingleGlyphCluster(
                            icon = Icons.Outlined.Schedule,
                            badgeIcon = Icons.Outlined.Bolt
                        )
                    },
                    title = "No nudges yet",
                    subtitle = "Schedule daily checks, price alerts, or recurring reminders so Windface handles them automatically.",
                    ctaLabel = "Create a nudge",
                    ctaTestTag = "mascot_nudges_empty_cta",
                    onCtaClick = onCreateNudge
                )
            }
        } else {
            Spacer(Modifier.height(12.dp))
            LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(nudges, key = { it.id }) { nudge ->
                    NudgeCompactListRow(
                        nudge = nudge,
                        accentColor = accentColor,
                        onToggle = { onToggleStatus(nudge) },
                        onRunNow = { onRunNow(nudge) }
                    )
                }
            }
        }
    }
}

@Composable
private fun NudgeCompactListRow(
    nudge: AgentNudgeItem,
    accentColor: Color,
    onToggle: () -> Unit,
    onRunNow: () -> Unit
) {
    val isActive = nudge.status == NudgeStatus.ACTIVE
    val timeLabel = nudge.timesOfDay.firstOrNull()?.let { "${nudge.frequency.label} · $it" }
        ?: nudge.frequency.label
    val detectedSite = remember(nudge.title, nudge.instruction) {
        detectSiteFromText(nudge.title, nudge.instruction)
    }

    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .testTag("mascot_nudge_row_${nudge.id}"),
        shape = RoundedCornerShape(20.dp),
        color = Color(0xFFF7F7F9),
        border = BorderStroke(0.75.dp, Color(0xFFEEEEF3))
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 13.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (detectedSite != null) {
                SiteFaviconTile(
                    name = detectedSite.first,
                    domain = detectedSite.second,
                    iconUrl = null,
                    showActiveDot = isActive,
                    size = 42.dp
                )
            } else {
                Surface(
                    modifier = Modifier.size(42.dp),
                    shape = RoundedCornerShape(13.dp),
                    color = WindSurfaceWhite,
                    border = BorderStroke(0.75.dp, Color(0xFFEAEAF0))
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = Icons.Outlined.Schedule,
                            contentDescription = null,
                            tint = if (isActive) Color(0xFF09090B) else Color(0xFF9A9AA4),
                            modifier = Modifier.size(20.dp)
                        )
                    }
                }
            }

            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(3.dp)
            ) {
                Text(
                    text = nudge.title,
                    style = MaterialTheme.typography.titleSmall.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 14.5.sp,
                        fontWeight = FontWeight.SemiBold,
                        letterSpacing = (-0.15).sp
                    ),
                    color = if (isActive) Color(0xFF09090B) else Color(0xFF71717A),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = nudge.instruction,
                    style = MaterialTheme.typography.bodySmall.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 12.5.sp,
                        lineHeight = 17.sp
                    ),
                    color = Color(0xFF71717A),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = timeLabel,
                        style = MaterialTheme.typography.labelSmall.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 11.5.sp,
                            fontWeight = FontWeight.Medium
                        ),
                        color = Color(0xFF52525B)
                    )
                    if (nudge.runCount > 0) {
                        Text(
                            text = "· Ran ${nudge.runCount}x",
                            style = MaterialTheme.typography.labelSmall.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 11.5.sp
                            ),
                            color = Color(0xFF8E8E98)
                        )
                    }
                }
            }

            // Quick Run Button
            Surface(
                modifier = Modifier
                    .size(34.dp)
                    .clip(CircleShape)
                    .clickable(onClick = onRunNow)
                    .testTag("mascot_nudge_run_${nudge.id}"),
                shape = CircleShape,
                color = WindSurfaceWhite,
                border = BorderStroke(0.75.dp, Color(0xFFE6E6EE))
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = Icons.Outlined.PlayArrow,
                        contentDescription = "Run nudge now",
                        tint = Color(0xFF111113),
                        modifier = Modifier.size(18.dp)
                    )
                }
            }

            // Sleek Compact Active Toggle
            val trackColor by animateColorAsState(
                targetValue = if (isActive) accentColor else Color(0xFFDCDCE4),
                animationSpec = tween(180),
                label = "nudge_hub_toggle_${nudge.id}"
            )
            Box(
                modifier = Modifier
                    .width(40.dp)
                    .height(24.dp)
                    .clip(CircleShape)
                    .background(trackColor)
                    .clickable(onClick = onToggle)
                    .padding(2.5.dp)
                    .testTag("mascot_nudge_toggle_${nudge.id}"),
                contentAlignment = if (isActive) Alignment.CenterEnd else Alignment.CenterStart
            ) {
                Box(
                    modifier = Modifier
                        .size(19.dp)
                        .clip(CircleShape)
                        .background(WindSurfaceWhite)
                )
            }
        }
    }
}

@Composable
private fun ApprovalsTabContent(
    logins: List<WebsiteLoginItem>,
    mcpHistory: List<IntegrationItem>,
    totalApprovalsCount: Int,
    onOpenControlCenter: () -> Unit,
    onOpenIntegrations: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier.fillMaxWidth()) {
        SectionHeaderRow(
            title = "Approvals",
            count = totalApprovalsCount.takeIf { it > 0 }
        )

        if (totalApprovalsCount == 0) {
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentAlignment = Alignment.Center
            ) {
                MascotEmptyStateBlock(
                    visual = {
                        SingleGlyphCluster(
                            icon = Icons.Outlined.TaskAlt,
                            badgeIcon = Icons.Outlined.CheckCircle
                        )
                    },
                    title = "No approvals yet",
                    subtitle = "Approved website logins, site access sessions, and connected MCP apps appear here so you stay in control.",
                    ctaLabel = "Connect apps & sites",
                    ctaTestTag = "mascot_approvals_empty_cta",
                    onCtaClick = onOpenIntegrations
                )
            }
        } else {
            Spacer(Modifier.height(12.dp))
            LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                // Section 1: Website Logins & Site Access Approvals
                if (logins.isNotEmpty()) {
                    item(key = "approvals_sites_header") {
                        ApprovalSubSectionHeader(
                            title = "Site access & logins",
                            actionLabel = "Manage",
                            onAction = onOpenControlCenter
                        )
                    }
                    item(key = "approvals_sites_card") {
                        Surface(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(22.dp),
                            color = Color(0xFFF7F7F9),
                            border = BorderStroke(0.75.dp, Color(0xFFEEEEF3))
                        ) {
                            Column(modifier = Modifier.fillMaxWidth()) {
                                logins.forEachIndexed { idx, login ->
                                    SiteApprovalRow(
                                        login = login,
                                        onClick = onOpenControlCenter
                                    )
                                    if (idx < logins.lastIndex) {
                                        HorizontalDivider(
                                            modifier = Modifier.padding(start = 68.dp, end = 16.dp),
                                            color = Color(0xFFECECF2),
                                            thickness = 0.75.dp
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                // Section 2: MCP & App Connection History
                if (mcpHistory.isNotEmpty()) {
                    item(key = "approvals_mcp_header") {
                        ApprovalSubSectionHeader(
                            title = "MCP & app connections",
                            actionLabel = "All apps",
                            onAction = onOpenIntegrations
                        )
                    }
                    item(key = "approvals_mcp_card") {
                        Surface(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(22.dp),
                            color = Color(0xFFF7F7F9),
                            border = BorderStroke(0.75.dp, Color(0xFFEEEEF3))
                        ) {
                            Column(modifier = Modifier.fillMaxWidth()) {
                                mcpHistory.forEachIndexed { idx, app ->
                                    McpApprovalRow(
                                        app = app,
                                        onClick = onOpenIntegrations
                                    )
                                    if (idx < mcpHistory.lastIndex) {
                                        HorizontalDivider(
                                            modifier = Modifier.padding(start = 68.dp, end = 16.dp),
                                            color = Color(0xFFECECF2),
                                            thickness = 0.75.dp
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ApprovalSubSectionHeader(
    title: String,
    actionLabel: String,
    onAction: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 2.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = title,
            style = MaterialTheme.typography.labelLarge.copy(
                fontFamily = InterFontFamily,
                fontSize = 13.sp,
                fontWeight = FontWeight.SemiBold
            ),
            color = Color(0xFF71717A)
        )
        Text(
            text = actionLabel,
            style = MaterialTheme.typography.labelMedium.copy(
                fontFamily = InterFontFamily,
                fontSize = 12.5.sp,
                fontWeight = FontWeight.Medium
            ),
            color = Color(0xFF3F3F46),
            modifier = Modifier
                .clip(RoundedCornerShape(8.dp))
                .clickable(onClick = onAction)
                .padding(horizontal = 6.dp, vertical = 2.dp)
        )
    }
}

@Composable
private fun SiteApprovalRow(
    login: WebsiteLoginItem,
    onClick: () -> Unit
) {
    val isApproved = login.loginStatus == LoginStatus.LOGGED_IN
    val accountDetail = login.accountHint.ifBlank {
        login.email.ifBlank {
            login.username.ifBlank { login.domain }
        }
    }
    val timeText = formatCompactTimestamp(login.revokedAt ?: login.lastActiveAt)

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 13.dp)
            .testTag("mascot_approval_site_${login.domain}"),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        SiteFaviconTile(
            name = login.siteName,
            domain = login.domain,
            iconUrl = null,
            showActiveDot = isApproved,
            size = 42.dp
        )

        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            Text(
                text = login.siteName.ifBlank { login.domain },
                style = MaterialTheme.typography.titleSmall.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 14.5.sp,
                    fontWeight = FontWeight.SemiBold,
                    letterSpacing = (-0.15).sp
                ),
                color = Color(0xFF09090B),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Text(
                text = buildString {
                    append(accountDetail)
                    if (timeText.isNotBlank()) append(" · $timeText")
                },
                style = MaterialTheme.typography.bodySmall.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 12.sp
                ),
                color = Color(0xFF71717A),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }

        ApprovalStatusBadge(
            approved = isApproved,
            label = if (isApproved) "Approved" else login.loginStatus.displayLabel
        )
    }
}

@Composable
private fun McpApprovalRow(
    app: IntegrationItem,
    onClick: () -> Unit
) {
    val isConnected = app.isConnected
    val detailText = buildString {
        append(app.connectedAccount?.takeIf { it.isNotBlank() } ?: app.category)
        val ts = formatCompactTimestamp(app.connectedAt)
        if (ts.isNotBlank()) append(" · $ts")
    }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 13.dp)
            .testTag("mascot_approval_mcp_${app.id}"),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        SiteFaviconTile(
            name = app.name,
            domain = app.domain.ifBlank { "${app.id.lowercase()}.com" },
            iconUrl = app.iconUrl.takeIf { it.isNotBlank() },
            showActiveDot = isConnected,
            size = 42.dp
        )

        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text(
                    text = app.name,
                    style = MaterialTheme.typography.titleSmall.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 14.5.sp,
                        fontWeight = FontWeight.SemiBold,
                        letterSpacing = (-0.15).sp
                    ),
                    color = Color(0xFF09090B),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Surface(
                    shape = RoundedCornerShape(6.dp),
                    color = Color(0xFFECECF1)
                ) {
                    Text(
                        text = "MCP",
                        style = MaterialTheme.typography.labelSmall.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.SemiBold
                        ),
                        color = Color(0xFF52525B),
                        modifier = Modifier.padding(horizontal = 5.dp, vertical = 1.dp)
                    )
                }
            }
            Text(
                text = detailText,
                style = MaterialTheme.typography.bodySmall.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 12.sp
                ),
                color = Color(0xFF71717A),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }

        ApprovalStatusBadge(
            approved = isConnected,
            label = if (isConnected) "Connected" else "History"
        )
    }
}

@Composable
private fun ApprovalStatusBadge(
    approved: Boolean,
    label: String
) {
    Surface(
        shape = CircleShape,
        color = if (approved) WindMintBg else Color(0xFFEEEEF2)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            if (approved) {
                Icon(
                    imageVector = Icons.Default.Check,
                    contentDescription = null,
                    tint = WindMintInk,
                    modifier = Modifier.size(12.dp)
                )
            }
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 11.5.sp,
                    fontWeight = FontWeight.SemiBold
                ),
                color = if (approved) WindMintInk else Color(0xFF71717A)
            )
        }
    }
}

@Composable
private fun SiteFaviconTile(
    name: String,
    domain: String,
    iconUrl: String?,
    showActiveDot: Boolean,
    size: Dp = 42.dp
) {
    val context = LocalContext.current
    val resolvedUrl = remember(iconUrl, domain) {
        iconUrl?.takeIf { it.isNotBlank() }
            ?: "https://www.google.com/s2/favicons?domain=${domain.trim().lowercase()}&sz=128"
    }
    var loaded by remember(resolvedUrl) { mutableStateOf(false) }

    Box(modifier = Modifier.size(size)) {
        Surface(
            modifier = Modifier.fillMaxSize(),
            shape = RoundedCornerShape(13.dp),
            color = WindSurfaceWhite,
            border = BorderStroke(0.75.dp, Color(0xFFE6E6EE)),
            shadowElevation = 0.5.dp
        ) {
            Box(contentAlignment = Alignment.Center) {
                if (!loaded) {
                    Text(
                        text = name.trim().take(1).uppercase().ifBlank { "W" },
                        style = MaterialTheme.typography.labelLarge.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold
                        ),
                        color = Color(0xFF52525B)
                    )
                }
                AsyncImage(
                    model = ImageRequest.Builder(context)
                        .data(resolvedUrl)
                        .crossfade(true)
                        .build(),
                    contentDescription = "$name logo",
                    contentScale = ContentScale.Fit,
                    onSuccess = { loaded = true },
                    modifier = Modifier
                        .size(23.dp)
                        .clip(RoundedCornerShape(6.dp))
                )
            }
        }
        if (showActiveDot) {
            Box(
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(2.dp)
                    .size(9.dp)
                    .clip(CircleShape)
                    .background(WindSurfaceWhite)
                    .padding(1.3.dp)
                    .clip(CircleShape)
                    .background(Color(0xFF10B981))
            )
        }
    }
}

@Composable
private fun SectionHeaderRow(
    title: String,
    count: Int? = null
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Text(
            text = title,
            style = MaterialTheme.typography.titleLarge.copy(
                fontFamily = InterFontFamily,
                fontSize = 19.sp,
                fontWeight = FontWeight.SemiBold,
                letterSpacing = (-0.3).sp
            ),
            color = Color(0xFF09090B)
        )
        if (count != null) {
            Surface(
                shape = CircleShape,
                color = Color(0xFFF2F2F4)
            ) {
                Text(
                    text = "$count",
                    style = MaterialTheme.typography.labelSmall.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold
                    ),
                    color = Color(0xFF52525B),
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                )
            }
        }
    }
}

@Composable
private fun MascotEmptyStateBlock(
    visual: @Composable () -> Unit,
    title: String,
    subtitle: String,
    ctaLabel: String,
    ctaTestTag: String,
    onCtaClick: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp)
            .padding(bottom = 52.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        visual()
        Spacer(Modifier.height(18.dp))
        Text(
            text = title,
            style = MaterialTheme.typography.titleMedium.copy(
                fontFamily = InterFontFamily,
                fontSize = 18.sp,
                fontWeight = FontWeight.SemiBold,
                letterSpacing = (-0.25).sp
            ),
            color = Color(0xFF18181B),
            textAlign = TextAlign.Center
        )
        Spacer(Modifier.height(8.dp))
        Text(
            text = subtitle,
            style = MaterialTheme.typography.bodyMedium.copy(
                fontFamily = InterFontFamily,
                fontSize = 14.sp,
                lineHeight = 20.sp
            ),
            color = Color(0xFF8E8E98),
            textAlign = TextAlign.Center,
            modifier = Modifier.widthIn(max = 284.dp)
        )
        Spacer(Modifier.height(22.dp))
        Surface(
            modifier = Modifier
                .heightIn(min = 48.dp)
                .clip(CircleShape)
                .clickable(onClick = onCtaClick)
                .testTag(ctaTestTag),
            shape = CircleShape,
            color = Color(0xFF09090B)
        ) {
            Box(
                modifier = Modifier.padding(horizontal = 26.dp, vertical = 13.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = ctaLabel,
                    style = MaterialTheme.typography.labelLarge.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.SemiBold
                    ),
                    color = WindSurfaceWhite
                )
            }
        }
    }
}

@Composable
private fun TaskClusterIllustration() {
    Box(
        modifier = Modifier
            .width(136.dp)
            .height(88.dp),
        contentAlignment = Alignment.Center
    ) {
        // Left-tilted shopping tile
        Surface(
            modifier = Modifier
                .align(Alignment.CenterStart)
                .offset(x = 8.dp, y = 4.dp)
                .rotate(-10f)
                .size(44.dp),
            shape = RoundedCornerShape(14.dp),
            color = Color(0xFFFFF4E5),
            border = BorderStroke(0.75.dp, Color(0xFFF3E2CA)),
            shadowElevation = 2.dp
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = Icons.Outlined.ShoppingBag,
                    contentDescription = null,
                    tint = Color(0xFFD97706),
                    modifier = Modifier.size(21.dp)
                )
            }
        }

        // Right-tilted document/receipt tile
        Surface(
            modifier = Modifier
                .align(Alignment.CenterEnd)
                .offset(x = (-8).dp, y = 2.dp)
                .rotate(10f)
                .size(44.dp),
            shape = RoundedCornerShape(14.dp),
            color = Color(0xFFEEF2FF),
            border = BorderStroke(0.75.dp, Color(0xFFDCE3FB)),
            shadowElevation = 2.dp
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = Icons.Outlined.Description,
                    contentDescription = null,
                    tint = Color(0xFF4F46E5),
                    modifier = Modifier.size(21.dp)
                )
            }
        }

        // Top-back receipt tile
        Surface(
            modifier = Modifier
                .align(Alignment.TopCenter)
                .offset(x = 12.dp, y = 2.dp)
                .rotate(5f)
                .size(40.dp),
            shape = RoundedCornerShape(13.dp),
            color = Color(0xFFECFDF5),
            border = BorderStroke(0.75.dp, Color(0xFFD1FAE5)),
            shadowElevation = 2.dp
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = Icons.Outlined.ReceiptLong,
                    contentDescription = null,
                    tint = Color(0xFF059669),
                    modifier = Modifier.size(19.dp)
                )
            }
        }

        // Center-front travel/booking tile
        Surface(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .offset(y = (-4).dp)
                .size(50.dp),
            shape = RoundedCornerShape(16.dp),
            color = WindSurfaceWhite,
            border = BorderStroke(0.75.dp, Color(0xFFE6E6EE)),
            shadowElevation = 4.dp
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = Icons.Outlined.Flight,
                    contentDescription = null,
                    tint = Color(0xFF0284C7),
                    modifier = Modifier.size(24.dp)
                )
            }
        }
    }
}

@Composable
private fun SingleGlyphCluster(
    icon: ImageVector,
    badgeIcon: ImageVector
) {
    Box(
        modifier = Modifier.size(72.dp),
        contentAlignment = Alignment.Center
    ) {
        Surface(
            modifier = Modifier.size(60.dp),
            shape = RoundedCornerShape(20.dp),
            color = Color(0xFFF5F5F7),
            border = BorderStroke(0.75.dp, Color(0xFFEAEAF0))
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = Color(0xFF27272A),
                    modifier = Modifier.size(26.dp)
                )
            }
        }
        Surface(
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .size(26.dp),
            shape = CircleShape,
            color = WindSurfaceWhite,
            border = BorderStroke(0.75.dp, Color(0xFFEAEAF0)),
            shadowElevation = 2.dp
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = badgeIcon,
                    contentDescription = null,
                    tint = Color(0xFF18181B),
                    modifier = Modifier.size(14.dp)
                )
            }
        }
    }
}
