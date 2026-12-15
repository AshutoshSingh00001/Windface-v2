package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.CalendarToday
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.MoreHoriz
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.WbSunny
import androidx.compose.material.icons.outlined.WbTwilight
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.domain.AgentNudgeItem
import com.example.domain.NudgeFrequency
import com.example.domain.NudgeStatus
import com.example.domain.NudgeType
import com.example.domain.ProactiveConfig
import com.example.domain.WindfaceGuardrails
import com.example.ui.components.WindfaceIcons
import com.example.ui.theme.InterFontFamily
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.WindSurfaceWhite
import java.time.LocalDate
import java.time.LocalTime
import java.time.format.DateTimeFormatter
import java.util.Locale

private val NudgePinkDot = Color(0xFFE60067)

private enum class NudgeMainTab {
    ROUTINES,
    SCHEDULED,
    COMPLETED
}

private enum class NudgeSubFilter(val label: String) {
    ALL("All"),
    DAILY("Daily"),
    WEEKLY("Weekly"),
    PAUSED("Paused")
}

private data class TimelineSlot(
    val timeLabel: String,
    val sortMinutes: Int,
    val title: String
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun NudgesScreen(
    nudges: List<AgentNudgeItem>,
    proactiveConfig: ProactiveConfig,
    onSaveNudge: (id: String?, title: String, instruction: String, scheduleExpression: String, category: String) -> Unit,
    onToggleStatus: (String) -> Unit,
    onDeleteNudge: (String) -> Unit,
    onRunNow: (String) -> Unit,
    onToggleProactive: () -> Unit,
    onCheckProactiveNow: () -> Unit,
    modifier: Modifier = Modifier
) {
    var mainTab by remember { mutableStateOf(NudgeMainTab.ROUTINES) }
    var subFilter by remember { mutableStateOf(NudgeSubFilter.ALL) }
    var quickRoutineInput by remember { mutableStateOf("") }
    var editingNudge by remember { mutableStateOf<AgentNudgeItem?>(null) }
    var scheduleOnceMode by remember { mutableStateOf(false) }
    var showCreateModal by remember { mutableStateOf(false) }

    val recurringNudges = remember(nudges) { nudges.filter { it.nudgeType == NudgeType.RECURRING } }
    val scheduledOnce = remember(nudges) { nudges.filter { it.nudgeType == NudgeType.ONE_TIME && it.status != NudgeStatus.COMPLETED } }
    val completedOnce = remember(nudges) { nudges.filter { it.nudgeType == NudgeType.ONE_TIME && it.status == NudgeStatus.COMPLETED } }

    val visibleNudges = remember(mainTab, subFilter, recurringNudges, scheduledOnce, completedOnce) {
        when (mainTab) {
            NudgeMainTab.ROUTINES -> when (subFilter) {
                NudgeSubFilter.ALL -> recurringNudges
                NudgeSubFilter.DAILY -> recurringNudges.filter {
                    it.frequency == NudgeFrequency.DAILY ||
                        it.frequency == NudgeFrequency.THREE_X_DAILY ||
                        it.frequency == NudgeFrequency.WEEKDAYS
                }
                NudgeSubFilter.WEEKLY -> recurringNudges.filter { it.frequency == NudgeFrequency.WEEKLY }
                NudgeSubFilter.PAUSED -> recurringNudges.filter { it.status == NudgeStatus.PAUSED }
            }
            NudgeMainTab.SCHEDULED -> scheduledOnce
            NudgeMainTab.COMPLETED -> completedOnce
        }
    }

    val todayLabel = remember {
        runCatching {
            LocalDate.now().format(DateTimeFormatter.ofPattern("EEE, dd MMM", Locale.ENGLISH))
        }.getOrDefault("Today")
    }

    val timelineSlots = remember(nudges, proactiveConfig.enabled) {
        val list = mutableListOf<TimelineSlot>()
        nudges.filter { it.status == NudgeStatus.ACTIVE }.forEach { n ->
            val rawTime = n.timesOfDay.firstOrNull() ?: "09:00"
            val mins = parseMinutes(rawTime)
            list.add(TimelineSlot(format12h(rawTime), mins, n.title))
        }
        if (proactiveConfig.enabled) {
            list.add(TimelineSlot("09:30 AM", 9 * 60 + 30, "Morning briefing"))
            list.add(TimelineSlot("02:30 PM", 14 * 60 + 30, "Afternoon pulse"))
            list.add(TimelineSlot("08:00 PM", 20 * 60, "Evening wrap-up"))
        }
        list.sortedBy { it.sortMinutes }.take(6)
    }

    val nowMinutes = remember {
        val t = LocalTime.now()
        t.hour * 60 + t.minute
    }
    val nextUpIndex = remember(timelineSlots, nowMinutes) {
        val idx = timelineSlots.indexOfFirst { it.sortMinutes >= nowMinutes }
        if (idx >= 0) idx else (timelineSlots.lastIndex.coerceAtLeast(0))
    }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .background(WindSurfaceWhite),
        contentPadding = PaddingValues(horizontal = 18.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Airy Minimal Header
        item {
            Text(
                text = "Nudges",
                style = MaterialTheme.typography.titleLarge.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = (-0.3).sp
                ),
                color = Color(0xFF09090B)
            )
        }

        // Schedule once (soft gray pill) + New nudge (ink-black pill)
        item {
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    modifier = Modifier
                        .height(44.dp)
                        .clip(CircleShape)
                        .clickable {
                            editingNudge = null
                            scheduleOnceMode = true
                            showCreateModal = true
                        }
                        .testTag("nudge_schedule_once_button"),
                    shape = CircleShape,
                    color = Color(0xFFF3F3F5)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.CalendarToday,
                            contentDescription = null,
                            tint = Color(0xFF09090B),
                            modifier = Modifier.size(15.dp)
                        )
                        Text(
                            text = "Schedule once",
                            style = MaterialTheme.typography.labelLarge.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.SemiBold
                            ),
                            color = Color(0xFF09090B)
                        )
                    }
                }

                Surface(
                    modifier = Modifier
                        .height(44.dp)
                        .clip(CircleShape)
                        .clickable {
                            editingNudge = null
                            scheduleOnceMode = false
                            showCreateModal = true
                        }
                        .testTag("nudge_add_button"),
                    shape = CircleShape,
                    color = Color(0xFF09090B)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 18.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(
                            imageVector = WindfaceIcons.SidebarPlus,
                            contentDescription = null,
                            tint = WindSurfaceWhite,
                            modifier = Modifier.size(16.dp)
                        )
                        Text(
                            text = "New nudge",
                            style = MaterialTheme.typography.labelLarge.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.SemiBold
                            ),
                            color = WindSurfaceWhite
                        )
                    }
                }
            }
        }

        // Borderless Soft-Gray Quick Routine Capsule Composer
        item {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp),
                shape = CircleShape,
                color = Color(0xFFF2F2F4)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(start = 16.dp, end = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Icon(
                        imageVector = WindfaceIcons.SidebarClock,
                        contentDescription = null,
                        tint = Color(0xFF8E8E98),
                        modifier = Modifier.size(18.dp)
                    )
                    Box(modifier = Modifier.weight(1f)) {
                        if (quickRoutineInput.isEmpty()) {
                            Text(
                                text = "Every Friday 10 AM, check IRCTC...",
                                style = MaterialTheme.typography.bodyMedium.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 14.5.sp
                                ),
                                color = Color(0xFFA1A1AA),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        BasicTextField(
                            value = quickRoutineInput,
                            onValueChange = { quickRoutineInput = it },
                            singleLine = true,
                            textStyle = MaterialTheme.typography.bodyMedium.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 14.5.sp,
                                color = Color(0xFF09090B)
                            ),
                            cursorBrush = SolidColor(NudgePinkDot),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("nudge_quick_composer_input")
                        )
                    }
                    Surface(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .clickable(enabled = quickRoutineInput.isNotBlank()) {
                                val text = quickRoutineInput.trim()
                                quickRoutineInput = ""
                                onSaveNudge(null, text.take(40), text, text, "Routine")
                            }
                            .testTag("nudge_quick_composer_send"),
                        shape = CircleShape,
                        color = Color(0xFF09090B)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = Icons.Default.ArrowUpward,
                                contentDescription = "Create routine",
                                tint = WindSurfaceWhite,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }
                }
            }
        }

        // Try slash-command chips
        item {
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                itemVerticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Try",
                    style = MaterialTheme.typography.bodySmall.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 13.sp
                    ),
                    color = Color(0xFF8E8E98),
                    modifier = Modifier.padding(end = 2.dp)
                )
                SlashPresetChip(
                    command = "/morning",
                    schedule = "08:30",
                    tag = "nudge_preset_morning",
                    onClick = {
                        onSaveNudge(
                            null,
                            "Buy Milk",
                            "Order milk from Blinkit every morning",
                            "Daily 08:30 am",
                            "Morning Delivery"
                        )
                    }
                )
                SlashPresetChip(
                    command = "/weekly-irctc",
                    schedule = "Fri 10:00",
                    tag = "nudge_preset_irctc",
                    onClick = {
                        onSaveNudge(
                            null,
                            "Weekly IRCTC Tatkal Check",
                            "Check upcoming Tatkal booking availability on IRCTC every Friday.",
                            "Every Friday 10:00 am",
                            "Travel & Tickets"
                        )
                    }
                )
                SlashPresetChip(
                    command = "/bill",
                    schedule = "Monthly",
                    tag = "nudge_preset_bill",
                    onClick = {
                        onSaveNudge(
                            null,
                            "Monthly Electricity Bill",
                            "Check electricity & broadband bills and alert if due.",
                            "Daily 09:00 am",
                            "Bills"
                        )
                    }
                )
            }
        }

        // Segmented Tabs: Routines | Scheduled | Completed
        item {
            Surface(
                shape = CircleShape,
                color = Color(0xFFF3F3F5)
            ) {
                Row(
                    modifier = Modifier.padding(4.dp),
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    NudgeTabPill(
                        label = "Routines",
                        count = recurringNudges.size,
                        selected = mainTab == NudgeMainTab.ROUTINES,
                        onClick = { mainTab = NudgeMainTab.ROUTINES }
                    )
                    NudgeTabPill(
                        label = "Scheduled",
                        count = scheduledOnce.size,
                        selected = mainTab == NudgeMainTab.SCHEDULED,
                        onClick = { mainTab = NudgeMainTab.SCHEDULED }
                    )
                    NudgeTabPill(
                        label = "Completed",
                        count = completedOnce.size,
                        selected = mainTab == NudgeMainTab.COMPLETED,
                        onClick = { mainTab = NudgeMainTab.COMPLETED }
                    )
                }
            }
        }

        // Sub-filter pills for Routines
        if (mainTab == NudgeMainTab.ROUTINES) {
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    NudgeSubFilter.entries.forEach { f ->
                        val active = subFilter == f
                        Surface(
                            modifier = Modifier
                                .height(34.dp)
                                .clip(CircleShape)
                                .clickable { subFilter = f },
                            shape = CircleShape,
                            color = if (active) Color(0xFF09090B) else Color(0xFFF3F3F5)
                        ) {
                            Box(
                                modifier = Modifier.padding(horizontal = 14.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = f.label,
                                    style = MaterialTheme.typography.labelLarge.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 13.sp,
                                        fontWeight = if (active) FontWeight.SemiBold else FontWeight.Medium
                                    ),
                                    color = if (active) WindSurfaceWhite else Color(0xFF52525B)
                                )
                            }
                        }
                    }
                }
            }
        }

        // Borderless Soft-Gray Grouped Routine List Card
        item {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(22.dp),
                color = Color(0xFFF4F4F7)
            ) {
                if (visibleNudges.isEmpty()) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(24.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(
                            imageVector = WindfaceIcons.SidebarClock,
                            contentDescription = null,
                            tint = Color(0xFF8E8E98),
                            modifier = Modifier.size(26.dp)
                        )
                        Text(
                            text = "No nudges here yet",
                            style = MaterialTheme.typography.titleMedium.copy(
                                fontFamily = InterFontFamily,
                                fontWeight = FontWeight.SemiBold
                            ),
                            color = Color(0xFF09090B)
                        )
                        Text(
                            text = "Describe a routine above or tap /morning or /weekly-irctc.",
                            style = MaterialTheme.typography.bodySmall.copy(fontFamily = InterFontFamily),
                            color = Color(0xFF8E8E98)
                        )
                    }
                } else {
                    Column(modifier = Modifier.fillMaxWidth()) {
                        visibleNudges.forEachIndexed { idx, item ->
                            NudgeRoutineRow(
                                item = item,
                                onToggle = { onToggleStatus(item.id) },
                                onRunNow = { onRunNow(item.id) },
                                onEdit = {
                                    editingNudge = item
                                    scheduleOnceMode = item.nudgeType == NudgeType.ONE_TIME
                                    showCreateModal = true
                                },
                                onDelete = { onDeleteNudge(item.id) }
                            )
                            if (idx < visibleNudges.lastIndex) {
                                HorizontalDivider(
                                    modifier = Modifier.padding(horizontal = 18.dp),
                                    color = Color(0xFFE9E9EE),
                                    thickness = 1.dp
                                )
                            }
                        }
                    }
                }
            }
        }

        // Borderless "Up next today" Vertical Timeline Card
        item {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(22.dp),
                color = Color(0xFFF4F4F7)
            ) {
                Column(
                    modifier = Modifier.padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "Up next today",
                            style = MaterialTheme.typography.titleMedium.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold
                            ),
                            color = Color(0xFF111113)
                        )
                        Text(
                            text = todayLabel,
                            style = MaterialTheme.typography.bodySmall.copy(
                                fontFamily = JetBrainsMonoFamily,
                                fontSize = 12.5.sp
                            ),
                            color = Color(0xFF8E8E98)
                        )
                    }

                    Column(verticalArrangement = Arrangement.spacedBy(0.dp)) {
                        timelineSlots.forEachIndexed { index, slot ->
                            val isNext = index == nextUpIndex
                            val isLast = index == timelineSlots.lastIndex
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.Top
                            ) {
                                Column(
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    modifier = Modifier.width(22.dp)
                                ) {
                                    Spacer(Modifier.height(4.dp))
                                    if (isNext) {
                                        Box(
                                            modifier = Modifier
                                                .size(18.dp)
                                                .clip(CircleShape)
                                                .background(Color(0xFFFCE7F3)),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Box(
                                                modifier = Modifier
                                                    .size(9.dp)
                                                    .clip(CircleShape)
                                                    .background(NudgePinkDot)
                                            )
                                        }
                                    } else {
                                        Box(
                                            modifier = Modifier
                                                .size(10.dp)
                                                .clip(CircleShape)
                                                .background(WindSurfaceWhite)
                                                .border(1.5.dp, Color(0xFFD4D4DC), CircleShape)
                                        )
                                    }
                                    if (!isLast) {
                                        Box(
                                            modifier = Modifier
                                                .width(1.5.dp)
                                                .height(34.dp)
                                                .background(Color(0xFFECECF0))
                                        )
                                    }
                                }

                                Spacer(Modifier.width(10.dp))

                                Column(
                                    modifier = Modifier
                                        .weight(1f)
                                        .padding(bottom = if (isLast) 0.dp else 12.dp),
                                    verticalArrangement = Arrangement.spacedBy(2.dp)
                                ) {
                                    Text(
                                        text = slot.timeLabel,
                                        style = MaterialTheme.typography.labelSmall.copy(
                                            fontFamily = JetBrainsMonoFamily,
                                            fontSize = 12.sp
                                        ),
                                        color = Color(0xFF8E8E98)
                                    )
                                    Text(
                                        text = slot.title,
                                        style = MaterialTheme.typography.bodyMedium.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 14.5.sp,
                                            fontWeight = if (isNext) FontWeight.Medium else FontWeight.Normal
                                        ),
                                        color = Color(0xFF18181B),
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Borderless "Proactive check-ins" Card
        item {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(22.dp),
                color = Color(0xFFF4F4F7)
            ) {
                Column(
                    modifier = Modifier.padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "Proactive check-ins",
                            style = MaterialTheme.typography.titleMedium.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold
                            ),
                            color = Color(0xFF09090B)
                        )
                        Switch(
                            checked = proactiveConfig.enabled,
                            onCheckedChange = { onToggleProactive() },
                            colors = SwitchDefaults.colors(
                                checkedThumbColor = WindSurfaceWhite,
                                checkedTrackColor = Color(0xFF09090B),
                                uncheckedThumbColor = WindSurfaceWhite,
                                uncheckedTrackColor = Color(0xFFD4D4DC),
                                uncheckedBorderColor = Color.Transparent
                            )
                        )
                    }

                    Text(
                        text = "When you're idle, Windface checks your memory, connected apps, and chats and pings you if something needs you.",
                        style = MaterialTheme.typography.bodySmall.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 13.5.sp,
                            lineHeight = 19.sp
                        ),
                        color = Color(0xFF71717A)
                    )

                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        ProactiveSlotRow(
                            icon = Icons.Outlined.WbSunny,
                            iconTint = Color(0xFFF59E0B),
                            label = "Morning",
                            time = "09:30 AM"
                        )
                        ProactiveSlotRow(
                            icon = Icons.Outlined.WbTwilight,
                            iconTint = Color(0xFF0EA5E9),
                            label = "Afternoon",
                            time = "02:30 PM"
                        )
                        ProactiveSlotRow(
                            icon = Icons.Outlined.DarkMode,
                            iconTint = Color(0xFF6366F1),
                            label = "Evening",
                            time = "08:00 PM"
                        )
                    }

                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(44.dp)
                            .clip(CircleShape)
                            .clickable(onClick = onCheckProactiveNow)
                            .testTag("nudge_proactive_check_now"),
                        shape = CircleShape,
                        color = WindSurfaceWhite
                    ) {
                        Row(
                            horizontalArrangement = Arrangement.Center,
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxSize()
                        ) {
                            Icon(
                                imageVector = Icons.Default.Bolt,
                                contentDescription = null,
                                tint = NudgePinkDot,
                                modifier = Modifier.size(17.dp)
                            )
                            Spacer(Modifier.width(6.dp))
                            Text(
                                text = "Check now",
                                style = MaterialTheme.typography.labelLarge.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.SemiBold
                                ),
                                color = Color(0xFF09090B)
                            )
                        }
                    }

                    proactiveConfig.recentLogs.firstOrNull()?.let { latest ->
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = WindSurfaceWhite
                        ) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(2.dp)
                            ) {
                                Text(
                                    text = "Latest ${latest.slot} check-in · ${latest.dateKey}",
                                    style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMonoFamily),
                                    color = Color(0xFF71717A)
                                )
                                Text(
                                    text = latest.message,
                                    style = MaterialTheme.typography.bodySmall.copy(fontFamily = InterFontFamily),
                                    color = Color(0xFF27272A)
                                )
                            }
                        }
                    }
                }
            }
        }

        item { Spacer(Modifier.height(12.dp)) }
    }

    if (showCreateModal) {
        NudgeEditorDialog(
            initial = editingNudge,
            isOneTimeDefault = scheduleOnceMode,
            onDismiss = { showCreateModal = false },
            onSave = { title, instruction, schedule, cat ->
                showCreateModal = false
                onSaveNudge(editingNudge?.id, title, instruction, schedule, cat)
            }
        )
    }
}

@Composable
private fun SlashPresetChip(
    command: String,
    schedule: String,
    tag: String,
    onClick: () -> Unit
) {
    Surface(
        modifier = Modifier
            .height(32.dp)
            .clip(CircleShape)
            .clickable(onClick = onClick)
            .testTag(tag),
        shape = CircleShape,
        color = Color(0xFFF3F3F5)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Text(
                text = command,
                style = MaterialTheme.typography.labelMedium.copy(
                    fontFamily = JetBrainsMonoFamily,
                    fontSize = 12.5.sp,
                    fontWeight = FontWeight.Medium
                ),
                color = Color(0xFF18181B)
            )
            Text(
                text = schedule,
                style = MaterialTheme.typography.labelSmall.copy(
                    fontFamily = JetBrainsMonoFamily,
                    fontSize = 11.5.sp
                ),
                color = Color(0xFF8E8E98)
            )
        }
    }
}

@Composable
private fun NudgeTabPill(
    label: String,
    count: Int,
    selected: Boolean,
    onClick: () -> Unit
) {
    Surface(
        modifier = Modifier
            .height(36.dp)
            .clip(CircleShape)
            .clickable(onClick = onClick),
        shape = CircleShape,
        color = if (selected) WindSurfaceWhite else Color.Transparent,
        shadowElevation = if (selected) 1.dp else 0.dp
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelLarge.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 13.5.sp,
                    fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium
                ),
                color = if (selected) Color(0xFF111113) else Color(0xFF6E6E77)
            )
            Text(
                text = "$count",
                style = MaterialTheme.typography.labelSmall.copy(
                    fontFamily = JetBrainsMonoFamily,
                    fontSize = 12.sp
                ),
                color = Color(0xFF8E8E98)
            )
        }
    }
}

@Composable
private fun NudgeRoutineRow(
    item: AgentNudgeItem,
    onToggle: () -> Unit,
    onRunNow: () -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit
) {
    var showOverflow by remember { mutableStateOf(false) }
    val (badgeLabel, badgeBg, badgeFg) = resolveBrandTile(item.title + " " + item.instruction)
    val slug = "/" + item.title.lowercase().replace(Regex("[^a-z0-9]+"), "-").trim('-').take(20)
    val scheduleText = buildString {
        append(item.frequency.label)
        if (item.frequency == NudgeFrequency.WEEKLY && item.daysOfWeek.isNotEmpty()) {
            append(" · ${WindfaceGuardrails.formatWeeklyDaysLabel(item.daysOfWeek)}")
        }
        if (item.scheduledDateLabel != null) {
            append(" · ${item.scheduledDateLabel}")
        } else if (item.timesOfDay.isNotEmpty()) {
            append(" · ${item.timesOfDay.first()} IST")
        }
        append(" · $slug")
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(14.dp),
            verticalAlignment = Alignment.Top
        ) {
            Surface(
                modifier = Modifier.size(46.dp),
                shape = RoundedCornerShape(14.dp),
                color = WindSurfaceWhite
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(5.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(badgeBg),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = badgeLabel,
                        style = MaterialTheme.typography.labelSmall.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold
                        ),
                        color = badgeFg,
                        maxLines = 1
                    )
                }
            }

            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Text(
                    text = item.title,
                    style = MaterialTheme.typography.titleMedium.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 15.5.sp,
                        fontWeight = FontWeight.SemiBold
                    ),
                    color = Color(0xFF09090B),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(5.dp)
                ) {
                    Icon(
                        imageVector = WindfaceIcons.SidebarClock,
                        contentDescription = null,
                        tint = Color(0xFF8E8E98),
                        modifier = Modifier.size(13.dp)
                    )
                    Text(
                        text = scheduleText,
                        style = MaterialTheme.typography.bodySmall.copy(
                            fontFamily = JetBrainsMonoFamily,
                            fontSize = 11.5.sp
                        ),
                        color = Color(0xFF8E8E98),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                Text(
                    text = item.instruction,
                    style = MaterialTheme.typography.bodySmall.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 13.5.sp
                    ),
                    color = Color(0xFF6E6E77),
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }

        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Surface(
                modifier = Modifier
                    .height(36.dp)
                    .clip(CircleShape)
                    .clickable(onClick = onRunNow),
                shape = CircleShape,
                color = WindSurfaceWhite
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.PlayArrow,
                        contentDescription = null,
                        tint = Color(0xFF09090B),
                        modifier = Modifier.size(15.dp)
                    )
                    Text(
                        text = "Run",
                        style = MaterialTheme.typography.labelLarge.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 13.5.sp,
                            fontWeight = FontWeight.SemiBold
                        ),
                        color = Color(0xFF09090B)
                    )
                }
            }

            Switch(
                checked = item.status == NudgeStatus.ACTIVE,
                onCheckedChange = { onToggle() },
                colors = SwitchDefaults.colors(
                    checkedThumbColor = WindSurfaceWhite,
                    checkedTrackColor = Color(0xFF09090B),
                    uncheckedThumbColor = WindSurfaceWhite,
                    uncheckedTrackColor = Color(0xFFD4D4DC),
                    uncheckedBorderColor = Color.Transparent
                )
            )

            Box {
                IconButton(
                    onClick = { showOverflow = true },
                    modifier = Modifier.size(36.dp)
                ) {
                    Icon(
                        imageVector = WindfaceIcons.SidebarMoreDots,
                        contentDescription = "Nudge options",
                        tint = Color(0xFF71717A),
                        modifier = Modifier.size(20.dp)
                    )
                }
                DropdownMenu(
                    expanded = showOverflow,
                    onDismissRequest = { showOverflow = false },
                    containerColor = WindSurfaceWhite,
                    shape = RoundedCornerShape(18.dp)
                ) {
                    DropdownMenuItem(
                        text = { Text("Edit") },
                        leadingIcon = { Icon(WindfaceIcons.SidebarEdit, contentDescription = null, modifier = Modifier.size(17.dp)) },
                        onClick = {
                            showOverflow = false
                            onEdit()
                        }
                    )
                    DropdownMenuItem(
                        text = { Text("Delete", color = Color(0xFFE11D48)) },
                        leadingIcon = {
                            Icon(
                                WindfaceIcons.SidebarTrash,
                                contentDescription = null,
                                tint = Color(0xFFE11D48),
                                modifier = Modifier.size(17.dp)
                            )
                        },
                        onClick = {
                            showOverflow = false
                            onDelete()
                        }
                    )
                }
            }
        }
    }
}

@Composable
private fun ProactiveSlotRow(
    icon: ImageVector,
    iconTint: Color,
    label: String,
    time: String
) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = WindSurfaceWhite
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = iconTint,
                    modifier = Modifier.size(18.dp)
                )
                Text(
                    text = label,
                    style = MaterialTheme.typography.bodyMedium.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 14.5.sp,
                        fontWeight = FontWeight.Medium
                    ),
                    color = Color(0xFF18181B)
                )
            }
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text(
                    text = time,
                    style = MaterialTheme.typography.labelLarge.copy(
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 13.5.sp,
                        fontWeight = FontWeight.Medium
                    ),
                    color = Color(0xFF18181B)
                )
                Icon(
                    imageVector = Icons.Outlined.Schedule,
                    contentDescription = null,
                    tint = Color(0xFF9A9AA3),
                    modifier = Modifier.size(15.dp)
                )
            }
        }
    }
}

private fun resolveBrandTile(text: String): Triple<String, Color, Color> {
    val lower = text.lowercase()
    return when {
        lower.contains("blinkit") || lower.contains("milk") -> Triple("blinkit", Color(0xFFFACC15), Color(0xFF18181B))
        lower.contains("zepto") || lower.contains("vegetable") -> Triple("Z", Color(0xFF581C87), Color(0xFFFFFFFF))
        lower.contains("irctc") || lower.contains("train") || lower.contains("tatkal") -> Triple("IRCTC", Color(0xFF1D4ED8), Color(0xFFFFFFFF))
        lower.contains("swiggy") -> Triple("SW", Color(0xFFEA580C), Color(0xFFFFFFFF))
        lower.contains("zomato") -> Triple("ZM", Color(0xFFE11D48), Color(0xFFFFFFFF))
        lower.contains("bill") || lower.contains("electric") -> Triple("BILL", Color(0xFF16A34A), Color(0xFFFFFFFF))
        else -> Triple("WF", Color(0xFFFDF0F6), Color(0xFFE60067))
    }
}

private fun parseMinutes(hhmm: String): Int {
    val parts = hhmm.trim().split(":")
    val h = parts.getOrNull(0)?.toIntOrNull() ?: 9
    val m = parts.getOrNull(1)?.toIntOrNull() ?: 0
    return h * 60 + m
}

private fun format12h(hhmm: String): String {
    val parts = hhmm.trim().split(":")
    val h24 = parts.getOrNull(0)?.toIntOrNull() ?: 9
    val m = parts.getOrNull(1)?.toIntOrNull() ?: 0
    val suffix = if (h24 >= 12) "PM" else "AM"
    val h12 = when {
        h24 == 0 -> 12
        h24 > 12 -> h24 - 12
        else -> h24
    }
    return String.format(Locale.ENGLISH, "%02d:%02d %s", h12, m, suffix)
}

@Composable
private fun NudgeEditorDialog(
    initial: AgentNudgeItem?,
    isOneTimeDefault: Boolean,
    onDismiss: () -> Unit,
    onSave: (String, String, String, String) -> Unit
) {
    var title by remember { mutableStateOf(initial?.title.orEmpty()) }
    var instruction by remember { mutableStateOf(initial?.instruction.orEmpty()) }
    var scheduleText by remember {
        mutableStateOf(
            initial?.scheduledDateLabel
                ?: if (isOneTimeDefault) "Tomorrow 09:00 am" else "Daily 09:00 am"
        )
    }
    var category by remember { mutableStateOf(initial?.category ?: "Daily Routine") }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = WindSurfaceWhite,
        shape = RoundedCornerShape(24.dp),
        title = {
            Text(
                text = when {
                    initial != null -> "Edit Nudge"
                    isOneTimeDefault -> "Schedule One-Time Nudge"
                    else -> "New Nudge"
                },
                style = MaterialTheme.typography.titleLarge.copy(fontFamily = InterFontFamily)
            )
        },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Title") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().testTag("nudge_dialog_title")
                )
                OutlinedTextField(
                    value = instruction,
                    onValueChange = { instruction = it },
                    label = { Text("What should Windface do?") },
                    minLines = 2,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().testTag("nudge_dialog_instruction")
                )
                OutlinedTextField(
                    value = scheduleText,
                    onValueChange = { scheduleText = it },
                    label = { Text("Schedule (e.g. Daily 08:30 am, Every Friday 10am)") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().testTag("nudge_dialog_schedule")
                )
                OutlinedTextField(
                    value = category,
                    onValueChange = { category = it },
                    label = { Text("Category") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            Button(
                onClick = { onSave(title, instruction, scheduleText, category) },
                enabled = instruction.isNotBlank() || title.isNotBlank(),
                shape = CircleShape,
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF111113), contentColor = WindSurfaceWhite),
                modifier = Modifier.testTag("nudge_dialog_save")
            ) { Text("Save") }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel", color = Color(0xFF52525B)) }
        }
    )
}
