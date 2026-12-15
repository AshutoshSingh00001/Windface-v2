package com.example.ui.components

import android.content.Intent
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.isImeVisible
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDrawerState
import androidx.compose.material3.windowsizeclass.WindowWidthSizeClass
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.domain.ChatAvatarSelection
import com.example.domain.ChatThreadItem
import com.example.domain.DashboardTab
import com.example.domain.WindfaceAvatarCatalog
import com.example.domain.WindfaceGuardrails
import com.example.ui.theme.InterFontFamily
import com.example.ui.theme.WindSurfaceWhite
import kotlinx.coroutines.launch

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun WindfaceAppShell(
    widthSizeClass: WindowWidthSizeClass,
    selectedTab: DashboardTab,
    threads: List<ChatThreadItem>,
    activeChatId: Long?,
    activeAvatar: ChatAvatarSelection? = null,
    avatarsByChatId: Map<Long, ChatAvatarSelection> = emptyMap(),
    voiceRepliesEnabled: Boolean,
    vaultCount: Int,
    savedLoginsCount: Int,
    nudgesCount: Int = 0,
    statusBanner: String?,
    onClearBanner: () -> Unit,
    onSelectTab: (DashboardTab) -> Unit,
    onSelectThread: (Long) -> Unit,
    onNewTask: () -> Unit,
    onOpenAvatarPicker: () -> Unit = {},
    onToggleVoiceReplies: () -> Unit,
    onRenameThread: (Long, String) -> Unit,
    onTogglePinThread: (Long) -> Unit,
    onDeleteThread: (Long) -> Unit,
    onGetRuntimeKeys: () -> Triple<String, String, String> = { Triple("", "", "") },
    onGetServerUrl: () -> String = { "https://windface.pro" },
    onSaveRuntimeKeys: (String, String, String, String) -> Unit = { _, _, _, _ -> },
    isSyncingSupabase: Boolean = false,
    onSyncSupabaseChats: () -> Unit = {},
    content: @Composable () -> Unit
) {
    val isExpanded = widthSizeClass != WindowWidthSizeClass.Compact
    val isImeVisible = WindowInsets.isImeVisible
    val activePreset = remember(activeAvatar?.avatarId) { WindfaceAvatarCatalog.presetFor(activeAvatar) }
    val drawerState = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }
    val context = LocalContext.current

    val launchInviteShare = remember(context) {
        {
            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_SUBJECT, "Join me on Windface")
                putExtra(
                    Intent.EXTRA_TEXT,
                    "Check out Windface — my AI life-ops assistant: https://windface.pro"
                )
            }
            runCatching {
                context.startActivity(Intent.createChooser(shareIntent, "Invite to Windface"))
            }
            Unit
        }
    }

    LaunchedEffect(statusBanner) {
        if (!statusBanner.isNullOrBlank()) {
            snackbarHostState.showSnackbar(statusBanner)
            onClearBanner()
        }
    }

    BackHandler(enabled = drawerState.isOpen || selectedTab != DashboardTab.CHAT) {
        if (drawerState.isOpen) {
            scope.launch { drawerState.close() }
        } else if (selectedTab != DashboardTab.CHAT) {
            onSelectTab(DashboardTab.CHAT)
        }
    }

    if (isExpanded) {
        Row(
            modifier = Modifier
                .fillMaxSize()
                .background(WindSurfaceWhite)
                .windowInsetsPadding(WindowInsets.statusBars)
                .windowInsetsPadding(WindowInsets.navigationBars)
        ) {
            NavigationRail(
                containerColor = WindSurfaceWhite
            ) {
                Spacer(Modifier.height(12.dp))
                listOf(
                    DashboardTab.CHAT,
                    DashboardTab.INTEGRATIONS,
                    DashboardTab.NUDGES,
                    DashboardTab.CONTROL
                ).forEach { tab ->
                    val isSelected = selectedTab == tab
                    NavigationRailItem(
                        selected = isSelected,
                        onClick = { onSelectTab(tab) },
                        icon = {
                            Icon(
                                imageVector = bottomTabIcon(tab, selected = isSelected),
                                contentDescription = tab.label,
                                modifier = Modifier.size(22.dp)
                            )
                        },
                        label = { Text(tab.label, maxLines = 1) },
                        colors = NavigationRailItemDefaults.colors(
                            selectedIconColor = Color(0xFF09090B),
                            selectedTextColor = Color(0xFF09090B),
                            unselectedIconColor = Color(0xFF9A9AA4),
                            unselectedTextColor = Color(0xFF9A9AA4),
                            indicatorColor = Color(0xFFF3F3F5)
                        ),
                        modifier = Modifier.testTag("rail_tab_${tab.name.lowercase()}")
                    )
                }
            }

            Surface(
                modifier = Modifier
                    .width(292.dp)
                    .fillMaxHeight(),
                color = WindSurfaceWhite,
                border = BorderStroke(1.dp, Color(0xFFF0F0F4))
            ) {
                TasksDrawerContent(
                    threads = threads,
                    activeChatId = activeChatId,
                    avatarsByChatId = avatarsByChatId,
                    selectedTab = selectedTab,
                    nudgesCount = nudgesCount,
                    onSelectTab = onSelectTab,
                    onSelectThread = onSelectThread,
                    onNewTask = onNewTask,
                    onRenameThread = onRenameThread,
                    onTogglePinThread = onTogglePinThread,
                    onDeleteThread = onDeleteThread,
                    isSyncingSupabase = isSyncingSupabase,
                    onSyncSupabaseChats = onSyncSupabaseChats
                )
            }

            Scaffold(
                containerColor = WindSurfaceWhite,
                snackbarHost = { SnackbarHost(snackbarHostState) },
                contentWindowInsets = WindowInsets(0, 0, 0, 0)
            ) { innerPadding ->
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                        .imePadding()
                ) {
                    if (selectedTab == DashboardTab.CHAT || selectedTab == DashboardTab.MEMORY) {
                        content()
                        WindfaceFloatingHeader(
                            activeAvatar = activeAvatar,
                            onOpenMenu = { },
                            onOpenAvatarPicker = onOpenAvatarPicker,
                            onInviteClick = launchInviteShare,
                            showMenuButton = false,
                            frostedOverlay = true,
                            modifier = Modifier.align(Alignment.TopCenter)
                        )
                    } else {
                        Column(modifier = Modifier.fillMaxSize()) {
                            WindfaceFloatingHeader(
                                activeAvatar = activeAvatar,
                                onOpenMenu = { },
                                onOpenAvatarPicker = onOpenAvatarPicker,
                                onInviteClick = launchInviteShare,
                                showMenuButton = false,
                                frostedOverlay = false
                            )
                            SecondarySectionHeaderBar(
                                selectedTab = selectedTab,
                                onSelectTab = onSelectTab
                            )
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .fillMaxWidth()
                            ) {
                                content()
                            }
                        }
                    }
                }
            }
        }
    } else {
        ModalNavigationDrawer(
            drawerState = drawerState,
            scrimColor = Color.Black.copy(alpha = 0.22f),
            drawerContent = {
                ModalDrawerSheet(
                    modifier = Modifier.width(316.dp),
                    drawerShape = RoundedCornerShape(topEnd = 28.dp, bottomEnd = 28.dp),
                    drawerContainerColor = WindSurfaceWhite,
                    drawerTonalElevation = 0.dp,
                    windowInsets = WindowInsets(0, 0, 0, 0)
                ) {
                    TasksDrawerContent(
                        threads = threads,
                        activeChatId = activeChatId,
                        avatarsByChatId = avatarsByChatId,
                        selectedTab = selectedTab,
                        nudgesCount = nudgesCount,
                        onSelectTab = {
                            onSelectTab(it)
                            scope.launch { drawerState.close() }
                        },
                        onSelectThread = {
                            onSelectThread(it)
                            scope.launch { drawerState.close() }
                        },
                        onNewTask = {
                            onNewTask()
                            scope.launch { drawerState.close() }
                        },
                        onRenameThread = onRenameThread,
                        onTogglePinThread = onTogglePinThread,
                        onDeleteThread = onDeleteThread,
                        isSyncingSupabase = isSyncingSupabase,
                        onSyncSupabaseChats = onSyncSupabaseChats
                    )
                }
            }
        ) {
            Scaffold(
                containerColor = WindSurfaceWhite,
                snackbarHost = { SnackbarHost(snackbarHostState) },
                contentWindowInsets = WindowInsets(0, 0, 0, 0),
                bottomBar = {
                    if (!isImeVisible) {
                        WindfaceFlatBottomBar(
                            selectedTab = selectedTab,
                            nudgesCount = nudgesCount,
                            accentColor = activePreset.accentColor,
                            onSelectTab = onSelectTab
                        )
                    }
                }
            ) { innerPadding ->
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(WindSurfaceWhite)
                        .padding(innerPadding)
                        .imePadding()
                ) {
                    if (selectedTab == DashboardTab.CHAT || selectedTab == DashboardTab.MEMORY) {
                        val fadeBase = if (selectedTab == DashboardTab.MEMORY) Color(0xFFF6F6F8) else WindSurfaceWhite
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .background(fadeBase)
                                .windowInsetsPadding(WindowInsets.statusBars)
                        ) {
                            content()
                        }
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .align(Alignment.TopCenter)
                                .background(
                                    Brush.verticalGradient(
                                        colorStops = arrayOf(
                                            0.0f to fadeBase,
                                            0.58f to fadeBase.copy(alpha = 0.94f),
                                            0.84f to fadeBase.copy(alpha = 0.65f),
                                            1.0f to Color.Transparent
                                        )
                                    )
                                )
                                .windowInsetsPadding(WindowInsets.statusBars)
                        ) {
                            WindfaceFloatingHeader(
                                activeAvatar = activeAvatar,
                                onOpenMenu = { scope.launch { drawerState.open() } },
                                onOpenAvatarPicker = onOpenAvatarPicker,
                                onInviteClick = launchInviteShare,
                                showMenuButton = true,
                                frostedOverlay = true
                            )
                        }
                    } else {
                        Column(
                            modifier = Modifier
                                .fillMaxSize()
                                .windowInsetsPadding(WindowInsets.statusBars)
                        ) {
                            WindfaceFloatingHeader(
                                activeAvatar = activeAvatar,
                                onOpenMenu = { scope.launch { drawerState.open() } },
                                onOpenAvatarPicker = onOpenAvatarPicker,
                                onInviteClick = launchInviteShare,
                                showMenuButton = true,
                                frostedOverlay = false
                            )
                            SecondarySectionHeaderBar(
                                selectedTab = selectedTab,
                                onSelectTab = onSelectTab
                            )
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .fillMaxWidth()
                            ) {
                                content()
                            }
                        }
                    }
                }
            }
        }
    }
}

/**
 * Airy minimal floating top header:
 * - Left: Circular floating white button with sleek 2-line `=` menu icon
 * - Center: Circular Windface plush avatar in a crisp white ring + overlapping "Windface" white pill
 * - Right: Single floating white `Invite` pill launching native Android share
 */
@Composable
private fun WindfaceFloatingHeader(
    activeAvatar: ChatAvatarSelection?,
    onOpenMenu: () -> Unit,
    onOpenAvatarPicker: () -> Unit,
    onInviteClick: () -> Unit,
    showMenuButton: Boolean,
    frostedOverlay: Boolean,
    modifier: Modifier = Modifier
) {
    val avatarDisplayName = activeAvatar?.customName?.takeIf { it.isNotBlank() } ?: "Windface"

    Box(
        modifier = modifier
            .fillMaxWidth()
            .then(
                if (frostedOverlay) {
                    Modifier.padding(horizontal = 16.dp, vertical = 6.dp)
                } else {
                    Modifier
                        .background(WindSurfaceWhite)
                        .padding(horizontal = 16.dp, vertical = 6.dp)
                }
            )
            .height(98.dp)
    ) {
        if (showMenuButton) {
            Surface(
                modifier = Modifier
                    .align(Alignment.TopStart)
                    .padding(top = 6.dp)
                    .size(48.dp)
                    .clip(CircleShape)
                    .clickable(onClick = onOpenMenu)
                    .testTag("topbar_menu_button"),
                shape = CircleShape,
                color = WindSurfaceWhite,
                border = BorderStroke(0.75.dp, Color(0xFFF0F0F5)),
                shadowElevation = 2.dp
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = WindfaceIcons.MenuTwoLines,
                        contentDescription = stringResource(R.string.cd_open_menu),
                        tint = Color(0xFF09090B),
                        modifier = Modifier.size(21.dp)
                    )
                }
            }
        }

        Box(
            modifier = Modifier
                .align(Alignment.TopCenter)
                .clickable(onClick = onOpenAvatarPicker)
                .testTag("topbar_avatar_button"),
            contentAlignment = Alignment.TopCenter
        ) {
            Surface(
                modifier = Modifier.size(70.dp),
                shape = CircleShape,
                color = WindSurfaceWhite,
                border = BorderStroke(0.5.dp, Color(0xFFECECF2)),
                shadowElevation = 3.5.dp
            ) {
                Box(contentAlignment = Alignment.Center) {
                    WindfaceChatAvatarBadge(
                        selection = activeAvatar,
                        size = 62.dp,
                        bare = true
                    )
                }
            }

            Surface(
                modifier = Modifier.offset(y = 57.dp),
                shape = CircleShape,
                color = WindSurfaceWhite,
                border = BorderStroke(0.6.dp, Color(0xFFECECF2)),
                shadowElevation = 2.5.dp
            ) {
                Text(
                    text = avatarDisplayName,
                    style = MaterialTheme.typography.titleMedium.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 14.5.sp,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = (-0.2).sp
                    ),
                    color = Color(0xFF09090B),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.5.dp)
                )
            }
        }

        Surface(
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(top = 4.dp)
                .heightIn(min = 48.dp)
                .clip(CircleShape)
                .clickable(onClick = onInviteClick)
                .testTag("topbar_invite_button"),
            shape = CircleShape,
            color = WindSurfaceWhite,
            border = BorderStroke(0.75.dp, Color(0xFFF0F0F5)),
            shadowElevation = 2.dp
        ) {
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier.padding(horizontal = 18.dp, vertical = 10.dp)
            ) {
                Text(
                    text = "Invite",
                    style = MaterialTheme.typography.titleMedium.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.SemiBold,
                        letterSpacing = (-0.2).sp
                    ),
                    color = Color(0xFF09090B)
                )
            }
        }
    }
}

@Composable
private fun SecondarySectionHeaderBar(
    selectedTab: DashboardTab,
    onSelectTab: (DashboardTab) -> Unit
) {
    if (selectedTab != DashboardTab.VAULT) return

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 18.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Start
    ) {
        Surface(
            shape = CircleShape,
            color = Color(0xFFF3F3F5),
            modifier = Modifier
                .heightIn(min = 40.dp)
                .clip(CircleShape)
                .clickable { onSelectTab(DashboardTab.MEMORY) }
                .testTag("secondary_back_to_workspace")
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                    contentDescription = "Back to Workspace",
                    tint = Color(0xFF09090B),
                    modifier = Modifier.size(16.dp)
                )
                Text(
                    text = "Back to Workspace",
                    style = MaterialTheme.typography.labelLarge.copy(
                        fontFamily = InterFontFamily,
                        fontWeight = FontWeight.SemiBold
                    ),
                    color = Color(0xFF09090B)
                )
            }
        }
    }
}

/**
 * Flat, edge-to-edge pure-white 4-icon bottom navigation bar:
 * Chat · Integrations · Nudges · Connections
 * Active tab renders solid ink-black; inactive tabs render airy light-gray outline.
 */
@Composable
private fun WindfaceFlatBottomBar(
    selectedTab: DashboardTab,
    nudgesCount: Int,
    accentColor: Color,
    onSelectTab: (DashboardTab) -> Unit
) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        color = WindSurfaceWhite,
        shadowElevation = 0.dp
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .windowInsetsPadding(WindowInsets.navigationBars)
                .padding(horizontal = 12.dp, vertical = 4.dp)
                .height(54.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceEvenly
        ) {
            FlatBottomNavItem(
                selected = selectedTab == DashboardTab.CHAT,
                icon = bottomTabIcon(DashboardTab.CHAT, selected = selectedTab == DashboardTab.CHAT),
                contentDescription = "Chat",
                tag = "bottom_tab_chat",
                showBadgeDot = false,
                badgeColor = accentColor,
                onClick = { onSelectTab(DashboardTab.CHAT) },
                modifier = Modifier.weight(1f)
            )
            FlatBottomNavItem(
                selected = selectedTab == DashboardTab.INTEGRATIONS,
                icon = bottomTabIcon(DashboardTab.INTEGRATIONS, selected = selectedTab == DashboardTab.INTEGRATIONS),
                contentDescription = "Integrations",
                tag = "bottom_tab_integrations",
                showBadgeDot = false,
                badgeColor = accentColor,
                onClick = { onSelectTab(DashboardTab.INTEGRATIONS) },
                modifier = Modifier.weight(1f)
            )
            FlatBottomNavItem(
                selected = selectedTab == DashboardTab.NUDGES,
                icon = bottomTabIcon(DashboardTab.NUDGES, selected = selectedTab == DashboardTab.NUDGES),
                contentDescription = "Nudges",
                tag = "bottom_tab_nudges",
                showBadgeDot = nudgesCount > 0,
                badgeColor = accentColor,
                onClick = { onSelectTab(DashboardTab.NUDGES) },
                modifier = Modifier.weight(1f)
            )
            FlatBottomNavItem(
                selected = selectedTab == DashboardTab.CONTROL,
                icon = bottomTabIcon(DashboardTab.CONTROL, selected = selectedTab == DashboardTab.CONTROL),
                contentDescription = "Connections",
                tag = "bottom_tab_control",
                showBadgeDot = false,
                badgeColor = accentColor,
                onClick = { onSelectTab(DashboardTab.CONTROL) },
                modifier = Modifier.weight(1f)
            )
        }
    }
}

@Composable
private fun FlatBottomNavItem(
    selected: Boolean,
    icon: ImageVector,
    contentDescription: String,
    tag: String,
    showBadgeDot: Boolean,
    badgeColor: Color,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .height(52.dp)
            .clip(RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .testTag(tag),
        contentAlignment = Alignment.Center
    ) {
        Box(contentAlignment = Alignment.TopEnd) {
            Icon(
                imageVector = icon,
                contentDescription = contentDescription,
                tint = if (selected) Color(0xFF09090B) else Color(0xFFA1A1AA),
                modifier = Modifier.size(24.dp)
            )
            if (showBadgeDot && !selected) {
                Box(
                    modifier = Modifier
                        .offset(x = 3.dp, y = (-2).dp)
                        .size(7.dp)
                        .clip(CircleShape)
                        .background(badgeColor)
                )
            }
        }
    }
}

private fun bottomTabIcon(tab: DashboardTab, selected: Boolean): ImageVector = when (tab) {
    DashboardTab.CHAT -> if (selected) WindfaceIcons.ChatBubbleOvalSolid else WindfaceIcons.SidebarChat
    DashboardTab.INTEGRATIONS -> if (selected) WindfaceIcons.PlugSolid else WindfaceIcons.SidebarPlug
    DashboardTab.NUDGES -> if (selected) WindfaceIcons.ClockSolid else WindfaceIcons.SidebarClock
    DashboardTab.CONTROL -> if (selected) WindfaceIcons.LinkBold else WindfaceIcons.SidebarLink
    DashboardTab.VAULT -> WindfaceIcons.PadlockSolid
    DashboardTab.MEMORY -> WindfaceIcons.SidebarSettings
}

/**
 * Logo-free airy minimal sidebar drawer:
 * - Header: Bold "Windface" wordmark on left (NO logo) + large Search magnifying glass on right
 * - Muted "Tabs" label + borderless soft-gray (#F3F3F5) rounded capsule nav rows
 * - Muted circular-plus "New task" row
 * - Ultra-clean hairline divider
 * - Muted "Tasks" header with right-aligned Sync trigger + clean conversation rows
 * - Minimalist Ashutosh Singh bottom footer row
 */
@Composable
private fun TasksDrawerContent(
    threads: List<ChatThreadItem>,
    activeChatId: Long?,
    avatarsByChatId: Map<Long, ChatAvatarSelection>,
    selectedTab: DashboardTab,
    nudgesCount: Int,
    onSelectTab: (DashboardTab) -> Unit,
    onSelectThread: (Long) -> Unit,
    onNewTask: () -> Unit,
    onRenameThread: (Long, String) -> Unit,
    onTogglePinThread: (Long) -> Unit,
    onDeleteThread: (Long) -> Unit,
    isSyncingSupabase: Boolean = false,
    onSyncSupabaseChats: () -> Unit = {}
) {
    var search by remember { mutableStateOf("") }
    var isSearchExpanded by remember { mutableStateOf(false) }
    var renamingThread by remember { mutableStateOf<ChatThreadItem?>(null) }

    val filtered = remember(threads, search) {
        val q = search.trim().lowercase()
        if (q.isBlank()) threads else threads.filter {
            it.title.lowercase().contains(q) || it.preview.lowercase().contains(q)
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(WindSurfaceWhite)
            .windowInsetsPadding(WindowInsets.statusBars)
            .windowInsetsPadding(WindowInsets.navigationBars)
            .padding(horizontal = 16.dp, vertical = 14.dp)
    ) {
        // Logo-free Top Header: Bold "Windface" wordmark + Search magnifying glass
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = 10.dp, end = 2.dp, bottom = 14.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "Windface",
                style = MaterialTheme.typography.headlineSmall.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 26.sp,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = (-0.6).sp
                ),
                color = Color(0xFF09090B),
                modifier = Modifier
                    .clip(RoundedCornerShape(10.dp))
                    .clickable { onSelectTab(DashboardTab.CHAT) }
                    .padding(vertical = 4.dp)
            )

            Box(
                modifier = Modifier
                    .size(48.dp)
                    .clip(CircleShape)
                    .clickable {
                        if (isSearchExpanded) {
                            search = ""
                            isSearchExpanded = false
                        } else {
                            isSearchExpanded = true
                        }
                    }
                    .testTag("drawer_search_toggle"),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = if (isSearchExpanded) WindfaceIcons.SidebarClose else WindfaceIcons.SidebarSearch,
                    contentDescription = if (isSearchExpanded) "Close search" else "Search tasks",
                    tint = Color(0xFF27272A),
                    modifier = Modifier.size(23.dp)
                )
            }
        }

        // Collapsible borderless soft-gray capsule search bar
        AnimatedVisibility(visible = isSearchExpanded) {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 14.dp)
                    .height(44.dp),
                shape = CircleShape,
                color = Color(0xFFF3F3F5)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(horizontal = 15.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Icon(
                        imageVector = WindfaceIcons.SidebarSearch,
                        contentDescription = null,
                        tint = Color(0xFF8E8E98),
                        modifier = Modifier.size(16.dp)
                    )
                    Box(modifier = Modifier.weight(1f)) {
                        if (search.isEmpty()) {
                            Text(
                                text = "Search tasks...",
                                style = MaterialTheme.typography.bodyMedium.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 15.sp
                                ),
                                color = Color(0xFF9A9AA3)
                            )
                        }
                        BasicTextField(
                            value = search,
                            onValueChange = { search = it },
                            singleLine = true,
                            textStyle = MaterialTheme.typography.bodyMedium.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 15.sp,
                                color = Color(0xFF09090B)
                            ),
                            cursorBrush = SolidColor(SeatSelectedPink),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("drawer_search_input")
                        )
                    }
                    if (search.isNotEmpty()) {
                        Icon(
                            imageVector = WindfaceIcons.SidebarClose,
                            contentDescription = "Clear search",
                            tint = Color(0xFF8E8E98),
                            modifier = Modifier
                                .size(16.dp)
                                .clickable { search = "" }
                        )
                    }
                }
            }
        }

        // Clean minimal primary navigation list (Chat & Workspace only)
        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            DrawerSidebarNavRow(
                icon = WindfaceIcons.SidebarChat,
                label = "Chat",
                selected = selectedTab == DashboardTab.CHAT,
                tag = "drawer_menu_chat",
                onClick = { onSelectTab(DashboardTab.CHAT) }
            )
            DrawerSidebarNavRow(
                icon = WindfaceIcons.SidebarUser,
                label = "Workspace",
                selected = selectedTab == DashboardTab.MEMORY || selectedTab == DashboardTab.VAULT,
                tag = "drawer_menu_workspace",
                onClick = { onSelectTab(DashboardTab.MEMORY) }
            )
        }

        Spacer(Modifier.height(6.dp))

        // Muted "+ New task" row matching the reference's airy "+ Make a new mini app" row
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 48.dp)
                .clip(RoundedCornerShape(18.dp))
                .clickable(onClick = onNewTask)
                .padding(horizontal = 12.dp, vertical = 10.dp)
                .testTag("drawer_new_task_button"),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Icon(
                imageVector = WindfaceIcons.PlusCircleOutline,
                contentDescription = "New task",
                tint = Color(0xFFA1A1AA),
                modifier = Modifier.size(22.dp)
            )
            Text(
                text = "New task",
                style = MaterialTheme.typography.bodyLarge.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 17.sp,
                    fontWeight = FontWeight.Normal,
                    letterSpacing = (-0.2).sp
                ),
                color = Color(0xFFA1A1AA)
            )
        }

        HorizontalDivider(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 14.dp),
            color = Color(0xFFF0F0F4),
            thickness = 1.dp
        )

        // Muted "Tasks" header with right-aligned Sync icon button
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = 12.dp, end = 4.dp, bottom = 6.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = if (threads.isNotEmpty()) "Tasks · ${threads.size}" else "Tasks",
                style = MaterialTheme.typography.labelLarge.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Medium
                ),
                color = Color(0xFF9A9AA3)
            )

            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(CircleShape)
                    .clickable(enabled = !isSyncingSupabase, onClick = onSyncSupabaseChats)
                    .testTag("drawer_sync_supabase_button"),
                contentAlignment = Alignment.Center
            ) {
                if (isSyncingSupabase) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(16.dp),
                        strokeWidth = 2.dp,
                        color = Color(0xFF09090B)
                    )
                } else {
                    Icon(
                        imageVector = WindfaceIcons.SidebarRefresh,
                        contentDescription = "Sync chats from Supabase",
                        tint = Color(0xFF9A9AA3),
                        modifier = Modifier.size(18.dp)
                    )
                }
            }
        }

        // Tasks / Conversations list or airy muted helper state
        if (filtered.isEmpty()) {
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                contentAlignment = Alignment.TopStart
            ) {
                Text(
                    text = if (search.isNotBlank()) {
                        "No tasks match \"$search\"."
                    } else {
                        "When Windface runs tasks or syncs your chats from Supabase, they'll show up here."
                    },
                    style = MaterialTheme.typography.bodyMedium.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 14.sp,
                        lineHeight = 20.sp
                    ),
                    color = Color(0xFFB0B0B8)
                )
            }
        } else {
            LazyColumn(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(3.dp),
                contentPadding = PaddingValues(top = 4.dp, bottom = 16.dp)
            ) {
                items(filtered, key = { "task_${it.chatId}" }) { thread ->
                    val isSelected = thread.chatId == activeChatId && selectedTab == DashboardTab.CHAT
                    val rowAvatar = avatarsByChatId[thread.chatId] ?: avatarsByChatId[-1L]
                    DrawerTaskRow(
                        thread = thread,
                        avatar = rowAvatar,
                        isSelected = isSelected,
                        onSelect = { onSelectThread(thread.chatId) },
                        onTogglePin = { onTogglePinThread(thread.chatId) },
                        onEdit = { renamingThread = thread },
                        onDelete = { onDeleteThread(thread.chatId) }
                    )
                }
            }
        }
    }

    renamingThread?.let { t ->
        var newTitle by remember(t.chatId) {
            mutableStateOf(WindfaceGuardrails.formatShortTaskTitle(t.title))
        }
        AlertDialog(
            onDismissRequest = { renamingThread = null },
            containerColor = WindSurfaceWhite,
            shape = RoundedCornerShape(24.dp),
            title = { Text("Rename Task") },
            text = {
                OutlinedTextField(
                    value = newTitle,
                    onValueChange = { input ->
                        if (input.length <= WindfaceGuardrails.MAX_TASK_TITLE_LENGTH) {
                            newTitle = input
                        }
                    },
                    singleLine = true,
                    supportingText = {
                        Text(
                            text = "${newTitle.length}/${WindfaceGuardrails.MAX_TASK_TITLE_LENGTH}",
                            style = MaterialTheme.typography.labelSmall,
                            color = Color(0xFF9A9AA3)
                        )
                    },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        onRenameThread(t.chatId, WindfaceGuardrails.formatShortTaskTitle(newTitle, fallback = t.title))
                        renamingThread = null
                    }
                ) { Text("Save", color = SeatSelectedPink) }
            },
            dismissButton = {
                TextButton(onClick = { renamingThread = null }) {
                    Text("Cancel", color = Color(0xFF52525B))
                }
            }
        )
    }
}

@Composable
private fun DrawerSidebarNavRow(
    icon: ImageVector,
    label: String,
    selected: Boolean,
    badgeCount: Int = 0,
    tag: String,
    onClick: () -> Unit
) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 50.dp)
            .clip(RoundedCornerShape(18.dp))
            .clickable(onClick = onClick)
            .testTag(tag),
        shape = RoundedCornerShape(18.dp),
        color = if (selected) Color(0xFFF3F3F5) else Color.Transparent
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 11.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = label,
                    tint = Color(0xFF09090B),
                    modifier = Modifier.size(22.dp)
                )
                Text(
                    text = label,
                    style = MaterialTheme.typography.bodyLarge.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 17.sp,
                        fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
                        letterSpacing = (-0.2).sp
                    ),
                    color = Color(0xFF09090B)
                )
            }

            if (badgeCount > 0) {
                Surface(
                    shape = CircleShape,
                    color = Color(0xFFFCE7F3)
                ) {
                    Text(
                        text = badgeCount.toString(),
                        style = MaterialTheme.typography.labelSmall.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold
                        ),
                        color = SeatSelectedPink,
                        modifier = Modifier.padding(horizontal = 9.dp, vertical = 2.5.dp)
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun DrawerTaskRow(
    thread: ChatThreadItem,
    avatar: ChatAvatarSelection?,
    isSelected: Boolean,
    onSelect: () -> Unit,
    onTogglePin: () -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit
) {
    var showActionMenu by remember { mutableStateOf(false) }
    val haptic = LocalHapticFeedback.current

    Box(modifier = Modifier.fillMaxWidth()) {
        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 44.dp)
                .clip(RoundedCornerShape(14.dp))
                .combinedClickable(
                    onClick = onSelect,
                    onLongClick = {
                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        showActionMenu = true
                    }
                )
                .testTag("drawer_chat_row_${thread.chatId}"),
            shape = RoundedCornerShape(14.dp),
            color = when {
                showActionMenu -> Color(0xFFF3F3F5)
                isSelected -> Color(0xFFF3F3F5)
                else -> Color.Transparent
            }
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(start = 12.dp, end = 6.dp, top = 10.dp, bottom = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                val displayTitle = remember(thread.title) {
                    WindfaceGuardrails.formatShortTaskTitle(thread.title)
                }
                Text(
                    text = displayTitle,
                    style = MaterialTheme.typography.bodyLarge.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 15.5.sp,
                        fontWeight = if (isSelected) FontWeight.SemiBold else FontWeight.Normal,
                        letterSpacing = (-0.15).sp
                    ),
                    color = if (isSelected) Color(0xFF09090B) else Color(0xFF3F3F46),
                    maxLines = 1,
                    softWrap = false,
                    overflow = TextOverflow.Clip,
                    modifier = Modifier
                        .weight(1f)
                        .padding(end = 6.dp)
                )

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(2.dp)
                ) {
                    if (thread.pinned) {
                        Icon(
                            imageVector = WindfaceIcons.SidebarPin,
                            contentDescription = "Pinned",
                            tint = Color(0xFF8E8E98),
                            modifier = Modifier
                                .size(13.dp)
                                .rotate(36f)
                        )
                    }
                    if (isSelected) {
                        Box(
                            modifier = Modifier
                                .size(32.dp)
                                .clip(CircleShape)
                                .clickable { showActionMenu = true },
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = WindfaceIcons.SidebarMoreDots,
                                contentDescription = "Task options",
                                tint = Color(0xFF27272A),
                                modifier = Modifier.size(17.dp)
                            )
                        }
                    }
                }
            }
        }

        DropdownMenu(
            expanded = showActionMenu,
            onDismissRequest = { showActionMenu = false },
            modifier = Modifier.width(184.dp),
            containerColor = WindSurfaceWhite,
            shape = RoundedCornerShape(20.dp),
            shadowElevation = 8.dp
        ) {
            DropdownMenuItem(
                text = {
                    Text(
                        text = if (thread.pinned) "Unpin" else "Pin",
                        style = MaterialTheme.typography.bodyLarge.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 15.sp
                        ),
                        color = Color(0xFF18181B)
                    )
                },
                leadingIcon = {
                    Icon(
                        imageVector = WindfaceIcons.SidebarPin,
                        contentDescription = null,
                        tint = Color(0xFF3A3A40),
                        modifier = Modifier
                            .size(17.dp)
                            .rotate(36f)
                    )
                },
                onClick = {
                    showActionMenu = false
                    onTogglePin()
                }
            )
            DropdownMenuItem(
                text = {
                    Text(
                        text = "Rename",
                        style = MaterialTheme.typography.bodyLarge.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 15.sp
                        ),
                        color = Color(0xFF18181B)
                    )
                },
                leadingIcon = {
                    Icon(
                        imageVector = WindfaceIcons.SidebarEdit,
                        contentDescription = null,
                        tint = Color(0xFF3A3A40),
                        modifier = Modifier.size(17.dp)
                    )
                },
                onClick = {
                    showActionMenu = false
                    onEdit()
                }
            )
            DropdownMenuItem(
                text = {
                    Text(
                        text = "Delete",
                        style = MaterialTheme.typography.bodyLarge.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 15.sp
                        ),
                        color = Color(0xFFE11D48)
                    )
                },
                leadingIcon = {
                    Icon(
                        imageVector = WindfaceIcons.SidebarTrash,
                        contentDescription = null,
                        tint = Color(0xFFE11D48),
                        modifier = Modifier.size(17.dp)
                    )
                },
                onClick = {
                    showActionMenu = false
                    onDelete()
                }
            )
        }
    }
}
