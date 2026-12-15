package com.example.ui.screens

import android.content.Intent
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.DeleteForever
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.RestartAlt
import androidx.compose.material.icons.outlined.AccountBalanceWallet
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Brush
import androidx.compose.material.icons.outlined.CardGiftcard
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.PersonOutline
import androidx.compose.material.icons.outlined.Psychology
import androidx.compose.material.icons.outlined.RecordVoiceOver
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material.icons.outlined.VerifiedUser
import androidx.compose.material.icons.outlined.VisibilityOff
import androidx.compose.material.icons.outlined.VpnKey
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import coil.request.ImageRequest
import com.example.BuildConfig
import com.example.domain.AgentMemoryState
import com.example.domain.ChatAvatarSelection
import com.example.domain.PreferredPaymentApp
import com.example.domain.WindfaceAvatarCatalog
import com.example.ui.components.GooglePayBrandIcon
import com.example.ui.components.PaytmBrandIcon
import com.example.ui.components.PhonePeBrandIcon
import com.example.ui.components.UpiLogoBrandIcon
import com.example.ui.components.WindfaceIcons
import com.example.ui.theme.InterFontFamily
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.WindSurfaceWhite

private enum class WorkspaceSubPage(val title: String) {
    OVERVIEW("Workspace"),
    TOP_UP("Top up"),
    UPGRADE("Upgrade plan"),
    MEMORY("Memory"),
    PREFERENCES("Preferences"),
    PAYMENTS("Payments"),
    DATA_CONTROLS("Data controls")
}

private data class ConnectionPreviewSite(
    val name: String,
    val domain: String,
    val isConnected: Boolean
)

private val DEFAULT_PREVIEW_SITES = listOf(
    "Blinkit" to "blinkit.com",
    "Flipkart" to "flipkart.com",
    "IRCTC" to "irctc.co.in",
    "Zomato" to "zomato.com",
    "Amazon" to "amazon.in"
)

private val WorkspaceCanvasBg = Color(0xFFF6F6F8)
private val WorkspaceDividerColor = Color(0xFFF0F0F4)
private val WorkspaceChevronColor = Color(0xFFB4B4BE)
private val WorkspaceMutedText = Color(0xFF8E8E98)
private val WorkspaceLinkBlue = Color(0xFF1D6CF2)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MemoryScreen(
    memory: AgentMemoryState,
    activeAvatar: ChatAvatarSelection? = null,
    threadsCount: Int = 0,
    totalMessagesCount: Int = 0,
    vaultCount: Int = 0,
    savedLoginsCount: Int = 0,
    connectedIntegrationsCount: Int = 0,
    connectedSites: List<Pair<String, String>> = emptyList(),
    voiceRepliesEnabled: Boolean = false,
    stealthMode: Boolean = false,
    preferredPaymentApp: PreferredPaymentApp = PreferredPaymentApp.GOOGLE_PAY,
    onSelectPaymentApp: (PreferredPaymentApp) -> Unit = {},
    onToggleVoiceReplies: () -> Unit = {},
    onToggleStealthMode: () -> Unit = {},
    onOpenVault: () -> Unit = {},
    onOpenConnections: () -> Unit = {},
    onOpenIntegrations: () -> Unit = {},
    onOpenAvatarPicker: () -> Unit = {},
    cloudApiToken: String = "",
    onSaveCloudApiToken: (String) -> Unit = {},
    onSaveMemory: (String) -> Unit,
    onClearMemory: () -> Unit,
    onResetSessions: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val mascotPreset = remember(activeAvatar?.avatarId) {
        WindfaceAvatarCatalog.presetFor(activeAvatar)
    }

    var subPage by remember { mutableStateOf(WorkspaceSubPage.OVERVIEW) }
    var draft by remember { mutableStateOf(memory.content) }
    var confirmClearMemory by remember { mutableStateOf(false) }
    var confirmResetSessions by remember { mutableStateOf(false) }
    var showDataPrivacySheet by remember { mutableStateOf(false) }
    var showAccountSheet by remember { mutableStateOf(false) }
    var resetBoostsAvailable by remember { mutableIntStateOf(1) }
    var extraTokenBoostsUsed by remember { mutableIntStateOf(0) }

    LaunchedEffect(memory.content) {
        draft = memory.content
    }

    BackHandler(enabled = subPage != WorkspaceSubPage.OVERVIEW) {
        subPage = WorkspaceSubPage.OVERVIEW
    }

    val lineCount = remember(draft) {
        if (draft.isBlank()) 0 else draft.lines().count { it.isNotBlank() }
    }
    val formattedUpdated = remember(memory.updatedAt) {
        memory.updatedAt.replace("T", ", ").substringBefore(".")
    }

    // LLM token usage calculation on Free tier (scales cleanly with real messages; resets when boosted)
    val dailyTokenAllowance = 100_000 + (extraTokenBoostsUsed * 100_000)
    val estimatedTokensUsed = (totalMessagesCount * 1_650).coerceAtMost(dailyTokenAllowance)
    val usagePercent = if (dailyTokenAllowance <= 0) 0 else ((estimatedTokensUsed * 100) / dailyTokenAllowance).coerceIn(0, 100)

    // Build 5 crisp preview sites: user's actual connected logins first, padded with top Windface sites
    val previewSites = remember(connectedSites) {
        val result = mutableListOf<ConnectionPreviewSite>()
        val seenDomains = mutableSetOf<String>()
        connectedSites.forEach { (name, domain) ->
            val normalized = domain.trim().lowercase()
            if (result.size < 5 && normalized.isNotBlank() && seenDomains.add(normalized)) {
                result.add(ConnectionPreviewSite(name = name, domain = normalized, isConnected = true))
            }
        }
        DEFAULT_PREVIEW_SITES.forEach { (name, domain) ->
            if (result.size < 5 && seenDomains.add(domain)) {
                result.add(ConnectionPreviewSite(name = name, domain = domain, isConnected = false))
            }
        }
        result.toList()
    }

    val totalConnections = connectedIntegrationsCount + savedLoginsCount

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(WorkspaceCanvasBg),
        contentAlignment = Alignment.TopCenter
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 600.dp)
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(top = 118.dp, bottom = 28.dp, start = 16.dp, end = 16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            when (subPage) {
                WorkspaceSubPage.OVERVIEW -> {
                    // Clean solid page title well below floating header fade
                    Text(
                        text = "Workspace",
                        style = MaterialTheme.typography.titleLarge.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 21.sp,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = (-0.4).sp
                        ),
                        color = Color(0xFF09090B),
                        modifier = Modifier.padding(horizontal = 4.dp, vertical = 2.dp)
                    )

                    // 1. Free tier LLM Token Limit Card (Muse clean proportions + Top up & Upgrade)
                    WorkspaceGroupedCard(
                        modifier = Modifier.testTag("workspace_free_tier_card")
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 18.dp, vertical = 16.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "Free tier",
                                    style = MaterialTheme.typography.titleMedium.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 16.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        letterSpacing = (-0.2).sp
                                    ),
                                    color = Color(0xFF09090B)
                                )
                                Text(
                                    text = "$usagePercent% used",
                                    style = MaterialTheme.typography.bodySmall.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 13.5.sp,
                                        fontWeight = FontWeight.Normal
                                    ),
                                    color = WorkspaceMutedText
                                )
                            }

                            Text(
                                text = "Daily token limit resets at 4:00 AM",
                                style = MaterialTheme.typography.bodySmall.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 13.sp
                                ),
                                color = WorkspaceMutedText
                            )

                            Spacer(Modifier.height(6.dp))

                            // Clean Muse-style subtle progress bar
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(6.dp)
                                    .clip(CircleShape)
                                    .background(Color(0xFFEBEBF0))
                            ) {
                                if (usagePercent > 0) {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxWidth((usagePercent / 100f).coerceIn(0.03f, 1f))
                                            .height(6.dp)
                                            .clip(CircleShape)
                                            .background(mascotPreset.accentColor)
                                    )
                                }
                            }
                        }

                        HorizontalDivider(
                            modifier = Modifier.padding(horizontal = 18.dp),
                            color = WorkspaceDividerColor,
                            thickness = 0.75.dp
                        )

                        // Top up row (like Pickle's Reset tickets)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(min = 50.dp)
                                .clickable { subPage = WorkspaceSubPage.TOP_UP }
                                .padding(horizontal = 18.dp, vertical = 12.dp)
                                .testTag("workspace_top_up_row"),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Top up",
                                style = MaterialTheme.typography.bodyMedium.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 15.sp,
                                    fontWeight = FontWeight.Medium
                                ),
                                color = Color(0xFF09090B)
                            )
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Surface(
                                    shape = CircleShape,
                                    color = mascotPreset.accentSoft
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(3.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.Bolt,
                                            contentDescription = null,
                                            tint = mascotPreset.accentColor,
                                            modifier = Modifier.size(13.dp)
                                        )
                                        Text(
                                            text = "$resetBoostsAvailable",
                                            style = MaterialTheme.typography.labelSmall.copy(
                                                fontFamily = InterFontFamily,
                                                fontSize = 12.sp,
                                                fontWeight = FontWeight.SemiBold
                                            ),
                                            color = mascotPreset.accentColor
                                        )
                                    }
                                }
                                Icon(
                                    imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
                                    contentDescription = null,
                                    tint = WorkspaceChevronColor,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }

                        HorizontalDivider(
                            modifier = Modifier.padding(horizontal = 18.dp),
                            color = WorkspaceDividerColor,
                            thickness = 0.75.dp
                        )

                        // Upgrade row (Muse blue link CTA)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(min = 50.dp)
                                .clickable { subPage = WorkspaceSubPage.UPGRADE }
                                .padding(horizontal = 18.dp, vertical = 12.dp)
                                .testTag("workspace_upgrade_row"),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Upgrade",
                                style = MaterialTheme.typography.bodyMedium.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 15.sp,
                                    fontWeight = FontWeight.Medium
                                ),
                                color = WorkspaceLinkBlue
                            )
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
                                contentDescription = null,
                                tint = WorkspaceChevronColor,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }

                    // 2. Elevated Connections Card — 5 crisp real site brand icons + '+' button
                    WorkspaceGroupedCard(
                        modifier = Modifier
                            .clickable(onClick = onOpenConnections)
                            .testTag("workspace_connections_card")
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 18.dp, vertical = 16.dp),
                            verticalArrangement = Arrangement.spacedBy(14.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Text(
                                        text = "Connections",
                                        style = MaterialTheme.typography.titleMedium.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 15.5.sp,
                                            fontWeight = FontWeight.SemiBold,
                                            letterSpacing = (-0.2).sp
                                        ),
                                        color = Color(0xFF09090B)
                                    )
                                    Surface(
                                        shape = CircleShape,
                                        color = Color(0xFFF3F3F6)
                                    ) {
                                        Text(
                                            text = "$savedLoginsCount",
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
                                Icon(
                                    imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
                                    contentDescription = "Open Connections",
                                    tint = WorkspaceChevronColor,
                                    modifier = Modifier.size(19.dp)
                                )
                            }

                            // 5 real site icon tiles + '+' tile cleanly spaced across the row
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                previewSites.forEach { site ->
                                    ConnectionSiteMiniTile(site = site)
                                }
                                Surface(
                                    modifier = Modifier
                                        .size(42.dp)
                                        .clip(RoundedCornerShape(13.dp))
                                        .clickable(onClick = onOpenConnections),
                                    shape = RoundedCornerShape(13.dp),
                                    color = Color(0xFFF4F4F7),
                                    border = BorderStroke(0.75.dp, Color(0xFFE8E8EE))
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(
                                            imageVector = Icons.Default.Add,
                                            contentDescription = "Add connection",
                                            tint = Color(0xFF52525B),
                                            modifier = Modifier.size(19.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // 3. Core Workspace Navigation Card (pure clean click-list rows)
                    WorkspaceGroupedCard {
                        WorkspaceListRow(
                            icon = WindfaceIcons.SidebarPlug,
                            label = "Integrations",
                            testTag = "workspace_row_integrations",
                            onClick = onOpenIntegrations
                        )
                        WorkspaceRowDivider()
                        WorkspaceListRow(
                            icon = Icons.Outlined.AccountBalanceWallet,
                            label = "Payments",
                            trailingValue = preferredPaymentApp.displayName,
                            testTag = "workspace_row_payments",
                            onClick = { subPage = WorkspaceSubPage.PAYMENTS }
                        )
                        WorkspaceRowDivider()
                        WorkspaceListRow(
                            icon = Icons.Outlined.Psychology,
                            label = "Memory",
                            testTag = "workspace_row_memory",
                            onClick = { subPage = WorkspaceSubPage.MEMORY }
                        )
                        WorkspaceRowDivider()
                        WorkspaceListRow(
                            icon = Icons.Outlined.Tune,
                            label = "Preferences",
                            testTag = "workspace_row_preferences",
                            onClick = { subPage = WorkspaceSubPage.PREFERENCES }
                        )
                    }

                    // 4. App & Privacy Card (pure navigation list rows)
                    WorkspaceGroupedCard {
                        WorkspaceListRow(
                            icon = Icons.Outlined.Brush,
                            label = "Appearance",
                            testTag = "workspace_row_appearance",
                            onClick = onOpenAvatarPicker
                        )
                        WorkspaceRowDivider()
                        WorkspaceListRow(
                            icon = Icons.Outlined.Lock,
                            label = "Data controls",
                            testTag = "workspace_row_data_controls",
                            onClick = { subPage = WorkspaceSubPage.DATA_CONTROLS }
                        )
                        WorkspaceRowDivider()
                        WorkspaceListRow(
                            icon = Icons.Outlined.VerifiedUser,
                            label = "Privacy & security",
                            testTag = "workspace_row_privacy_info",
                            onClick = { showDataPrivacySheet = true }
                        )
                    }

                    // 5. Invite Row
                    WorkspaceGroupedCard {
                        WorkspaceListRow(
                            icon = Icons.Outlined.CardGiftcard,
                            label = "Invite to Windface",
                            testTag = "workspace_row_invite",
                            onClick = {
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
                            }
                        )
                    }

                    // 6. Account Section
                    Text(
                        text = "Your account",
                        style = MaterialTheme.typography.labelLarge.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 13.5.sp,
                            fontWeight = FontWeight.Medium
                        ),
                        color = WorkspaceMutedText,
                        modifier = Modifier.padding(start = 6.dp, top = 4.dp)
                    )

                    WorkspaceGroupedCard(
                        modifier = Modifier
                            .clickable { showAccountSheet = true }
                            .testTag("workspace_account_card")
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 16.dp, vertical = 14.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(14.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.PersonOutline,
                                contentDescription = null,
                                tint = Color(0xFF18181B),
                                modifier = Modifier.size(21.dp)
                            )
                            Column(
                                modifier = Modifier.weight(1f),
                                verticalArrangement = Arrangement.spacedBy(1.dp)
                            ) {
                                Text(
                                    text = "Ashutosh Singh",
                                    style = MaterialTheme.typography.titleSmall.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 15.5.sp,
                                        fontWeight = FontWeight.SemiBold
                                    ),
                                    color = Color(0xFF09090B)
                                )
                                Text(
                                    text = "My account",
                                    style = MaterialTheme.typography.bodySmall.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 13.sp
                                    ),
                                    color = WorkspaceMutedText
                                )
                            }
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
                                contentDescription = null,
                                tint = WorkspaceChevronColor,
                                modifier = Modifier.size(19.dp)
                            )
                        }
                    }

                    Text(
                        text = "App version: ${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})",
                        style = MaterialTheme.typography.bodySmall.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 12.5.sp
                        ),
                        color = Color(0xFFA1A1AA),
                        modifier = Modifier
                            .align(Alignment.CenterHorizontally)
                            .padding(top = 6.dp, bottom = 4.dp)
                    )
                }

                WorkspaceSubPage.TOP_UP -> {
                    WorkspaceSubPageHeader(
                        title = subPage.title,
                        onBack = { subPage = WorkspaceSubPage.OVERVIEW }
                    )

                    WorkspaceGroupedCard {
                        Column(
                            modifier = Modifier.padding(18.dp),
                            verticalArrangement = Arrangement.spacedBy(14.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    Text(
                                        text = "Reset boosts",
                                        style = MaterialTheme.typography.titleMedium.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 16.sp,
                                            fontWeight = FontWeight.SemiBold
                                        ),
                                        color = Color(0xFF09090B)
                                    )
                                    Text(
                                        text = "Instantly add +100K tokens to today's allowance",
                                        style = MaterialTheme.typography.bodySmall.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 13.sp
                                        ),
                                        color = WorkspaceMutedText
                                    )
                                }
                                Surface(
                                    shape = CircleShape,
                                    color = mascotPreset.accentSoft
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.Bolt,
                                            contentDescription = null,
                                            tint = mascotPreset.accentColor,
                                            modifier = Modifier.size(14.dp)
                                        )
                                        Text(
                                            text = "$resetBoostsAvailable left",
                                            style = MaterialTheme.typography.labelSmall.copy(
                                                fontFamily = InterFontFamily,
                                                fontSize = 12.sp,
                                                fontWeight = FontWeight.SemiBold
                                            ),
                                            color = mascotPreset.accentColor
                                        )
                                    }
                                }
                            }

                            Button(
                                onClick = {
                                    if (resetBoostsAvailable > 0) {
                                        resetBoostsAvailable -= 1
                                        extraTokenBoostsUsed += 1
                                    }
                                },
                                enabled = resetBoostsAvailable > 0,
                                shape = CircleShape,
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = Color(0xFF09090B),
                                    contentColor = WindSurfaceWhite
                                ),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(46.dp)
                                    .testTag("top_up_use_boost_button")
                            ) {
                                Text(
                                    text = if (resetBoostsAvailable > 0) "Use 1 Reset Boost" else "No boosts remaining"
                                )
                            }
                        }
                    }

                    WorkspaceGroupedCard {
                        Column(
                            modifier = Modifier.padding(18.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Text(
                                text = "Earn more boosts",
                                style = MaterialTheme.typography.titleMedium.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 15.5.sp,
                                    fontWeight = FontWeight.SemiBold
                                ),
                                color = Color(0xFF09090B)
                            )
                            Text(
                                text = "Invite a friend to Windface or upgrade to Pro for higher daily LLM token limits without waiting for the 4:00 AM reset.",
                                style = MaterialTheme.typography.bodySmall.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 13.5.sp,
                                    lineHeight = 19.sp
                                ),
                                color = WorkspaceMutedText
                            )
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Surface(
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(44.dp)
                                        .clip(CircleShape)
                                        .clickable {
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
                                        },
                                    shape = CircleShape,
                                    color = Color(0xFFF3F3F5)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Text(
                                            text = "Invite friend",
                                            style = MaterialTheme.typography.labelLarge.copy(
                                                fontFamily = InterFontFamily,
                                                fontWeight = FontWeight.SemiBold
                                            ),
                                            color = Color(0xFF09090B)
                                        )
                                    }
                                }
                                Surface(
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(44.dp)
                                        .clip(CircleShape)
                                        .clickable { subPage = WorkspaceSubPage.UPGRADE },
                                    shape = CircleShape,
                                    color = mascotPreset.accentColor
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Text(
                                            text = "View Pro",
                                            style = MaterialTheme.typography.labelLarge.copy(
                                                fontFamily = InterFontFamily,
                                                fontWeight = FontWeight.SemiBold
                                            ),
                                            color = WindSurfaceWhite
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                WorkspaceSubPage.UPGRADE -> {
                    WorkspaceSubPageHeader(
                        title = subPage.title,
                        onBack = { subPage = WorkspaceSubPage.OVERVIEW }
                    )

                    WorkspaceGroupedCard {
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
                                    text = "Free tier",
                                    style = MaterialTheme.typography.titleMedium.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 16.sp,
                                        fontWeight = FontWeight.Bold
                                    ),
                                    color = Color(0xFF09090B)
                                )
                                Surface(
                                    shape = CircleShape,
                                    color = Color(0xFFF3F3F5)
                                ) {
                                    Text(
                                        text = "Current",
                                        style = MaterialTheme.typography.labelSmall.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 11.5.sp,
                                            fontWeight = FontWeight.SemiBold
                                        ),
                                        color = Color(0xFF52525B),
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 3.dp)
                                    )
                                }
                            }
                            PlanFeatureLine("100K daily LLM tokens (resets at 4:00 AM)", mascotPreset.accentColor)
                            PlanFeatureLine("Standard browser automation & nudges", mascotPreset.accentColor)
                            PlanFeatureLine("Memory & saved site connections", mascotPreset.accentColor)
                        }
                    }

                    WorkspaceGroupedCard {
                        Column(
                            modifier = Modifier.padding(18.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Outlined.AutoAwesome,
                                        contentDescription = null,
                                        tint = mascotPreset.accentColor,
                                        modifier = Modifier.size(19.dp)
                                    )
                                    Text(
                                        text = "Windface Pro",
                                        style = MaterialTheme.typography.titleMedium.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 16.5.sp,
                                            fontWeight = FontWeight.Bold
                                        ),
                                        color = Color(0xFF09090B)
                                    )
                                }
                                Text(
                                    text = "₹499/mo",
                                    style = MaterialTheme.typography.titleSmall.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 15.sp,
                                        fontWeight = FontWeight.SemiBold
                                    ),
                                    color = Color(0xFF09090B)
                                )
                            }
                            PlanFeatureLine("10x daily LLM token capacity", mascotPreset.accentColor)
                            PlanFeatureLine("Priority cloud browser & fast checkout", mascotPreset.accentColor)
                            PlanFeatureLine("Unlimited scheduled nudges & connectors", mascotPreset.accentColor)
                        }
                    }
                }

                WorkspaceSubPage.MEMORY -> {
                    WorkspaceSubPageHeader(
                        title = subPage.title,
                        onBack = { subPage = WorkspaceSubPage.OVERVIEW }
                    )

                    WorkspaceGroupedCard {
                        Column(
                            modifier = Modifier.padding(18.dp),
                            verticalArrangement = Arrangement.spacedBy(14.dp)
                        ) {
                            Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Text(
                                        text = "Saved preferences",
                                        style = MaterialTheme.typography.titleMedium.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 15.5.sp,
                                            fontWeight = FontWeight.SemiBold
                                        ),
                                        color = Color(0xFF09090B)
                                    )
                                    Surface(
                                        shape = CircleShape,
                                        color = Color(0xFFDCFCE7)
                                    ) {
                                        Text(
                                            text = "Synced",
                                            style = MaterialTheme.typography.labelSmall.copy(
                                                fontFamily = InterFontFamily,
                                                fontSize = 11.5.sp,
                                                fontWeight = FontWeight.SemiBold
                                            ),
                                            color = Color(0xFF047857),
                                            modifier = Modifier.padding(horizontal = 9.dp, vertical = 2.5.dp)
                                        )
                                    }
                                }
                                Text(
                                    text = "$lineCount items · Updated $formattedUpdated",
                                    style = MaterialTheme.typography.bodySmall.copy(
                                        fontFamily = JetBrainsMonoFamily,
                                        fontSize = 11.5.sp
                                    ),
                                    color = WorkspaceMutedText
                                )
                            }

                            Surface(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .heightIn(min = 240.dp),
                                shape = RoundedCornerShape(18.dp),
                                color = Color(0xFFF6F6F8)
                            ) {
                                Box(modifier = Modifier.padding(16.dp)) {
                                    if (draft.isEmpty()) {
                                        Text(
                                            text = "- Use preferred phone number for bookings\n- Always use official IRCTC (irctc.co.in) for train bookings\n- Prefer window or lower berth seats\n- Capture a screenshot of fare breakdown before payment",
                                            style = MaterialTheme.typography.bodyMedium.copy(
                                                fontFamily = JetBrainsMonoFamily,
                                                fontSize = 13.sp,
                                                lineHeight = 21.sp
                                            ),
                                            color = Color(0xFFA1A1AA)
                                        )
                                    }
                                    BasicTextField(
                                        value = draft,
                                        onValueChange = { draft = it },
                                        textStyle = MaterialTheme.typography.bodyMedium.copy(
                                            fontFamily = JetBrainsMonoFamily,
                                            fontSize = 13.sp,
                                            lineHeight = 21.sp,
                                            color = Color(0xFF09090B)
                                        ),
                                        cursorBrush = SolidColor(mascotPreset.accentColor),
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .heightIn(min = 208.dp)
                                            .testTag("memory_editor_input")
                                    )
                                }
                            }

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Surface(
                                    modifier = Modifier
                                        .height(42.dp)
                                        .clip(CircleShape)
                                        .clickable { draft = memory.content },
                                    shape = CircleShape,
                                    color = Color(0xFFF3F3F5)
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 14.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        Icon(
                                            imageVector = WindfaceIcons.SidebarRefresh,
                                            contentDescription = "Revert",
                                            tint = Color(0xFF09090B),
                                            modifier = Modifier.size(15.dp)
                                        )
                                        Text(
                                            text = "Revert",
                                            style = MaterialTheme.typography.labelLarge.copy(
                                                fontFamily = InterFontFamily,
                                                fontSize = 13.5.sp,
                                                fontWeight = FontWeight.SemiBold
                                            ),
                                            color = Color(0xFF09090B)
                                        )
                                    }
                                }

                                Surface(
                                    modifier = Modifier
                                        .height(42.dp)
                                        .clip(CircleShape)
                                        .clickable { confirmClearMemory = true }
                                        .testTag("memory_clear_button"),
                                    shape = CircleShape,
                                    color = Color(0xFFFFE4E6)
                                ) {
                                    Box(
                                        modifier = Modifier.padding(horizontal = 14.dp),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(
                                            text = "Clear",
                                            style = MaterialTheme.typography.labelLarge.copy(
                                                fontFamily = InterFontFamily,
                                                fontSize = 13.5.sp,
                                                fontWeight = FontWeight.SemiBold
                                            ),
                                            color = Color(0xFFE11D48)
                                        )
                                    }
                                }

                                Spacer(Modifier.weight(1f))

                                Surface(
                                    modifier = Modifier
                                        .height(42.dp)
                                        .clip(CircleShape)
                                        .clickable { onSaveMemory(draft) }
                                        .testTag("memory_save_button"),
                                    shape = CircleShape,
                                    color = Color(0xFF09090B)
                                ) {
                                    Box(
                                        modifier = Modifier.padding(horizontal = 18.dp),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(
                                            text = "Save",
                                            style = MaterialTheme.typography.labelLarge.copy(
                                                fontFamily = InterFontFamily,
                                                fontSize = 13.5.sp,
                                                fontWeight = FontWeight.SemiBold
                                            ),
                                            color = WindSurfaceWhite
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                WorkspaceSubPage.PREFERENCES -> {
                    var showTokenDialog by remember { mutableStateOf(false) }
                    var tokenDraft by remember(cloudApiToken) { mutableStateOf(cloudApiToken) }

                    WorkspaceSubPageHeader(
                        title = subPage.title,
                        onBack = { subPage = WorkspaceSubPage.OVERVIEW }
                    )

                    WorkspaceGroupedCard {
                        WorkspaceSubPageToggleRow(
                            icon = Icons.Outlined.RecordVoiceOver,
                            label = "Spoken voice replies",
                            subtitle = "Read Windface responses aloud automatically",
                            checked = voiceRepliesEnabled,
                            accentColor = mascotPreset.accentColor,
                            testTag = "workspace_toggle_voice",
                            onToggle = onToggleVoiceReplies
                        )
                        WorkspaceRowDivider()
                        WorkspaceSubPageToggleRow(
                            icon = Icons.Outlined.VisibilityOff,
                            label = "Stealth mode",
                            subtitle = "Minimize telemetry and never store temporary OTPs",
                            checked = stealthMode,
                            accentColor = mascotPreset.accentColor,
                            testTag = "workspace_toggle_stealth",
                            onToggle = onToggleStealthMode
                        )
                        WorkspaceRowDivider()
                        WorkspaceListRow(
                            icon = Icons.Outlined.VpnKey,
                            label = "Cloud access token",
                            trailingValue = if (cloudApiToken.isNotBlank()) "Configured" else "Optional",
                            testTag = "workspace_preferences_api_token",
                            onClick = {
                                tokenDraft = cloudApiToken
                                showTokenDialog = true
                            }
                        )
                    }

                    if (showTokenDialog) {
                        AlertDialog(
                            onDismissRequest = { showTokenDialog = false },
                            containerColor = WindSurfaceWhite,
                            title = {
                                Text(
                                    text = "Cloud access token",
                                    style = MaterialTheme.typography.titleMedium.copy(
                                        fontFamily = InterFontFamily,
                                        fontWeight = FontWeight.Bold
                                    )
                                )
                            },
                            text = {
                                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                    Text(
                                        text = "Only needed if WINDFACE_API_TOKEN is enabled on your server. Sent via Authorization: Bearer.",
                                        style = MaterialTheme.typography.bodySmall.copy(fontFamily = InterFontFamily),
                                        color = WorkspaceMutedText
                                    )
                                    OutlinedTextField(
                                        value = tokenDraft,
                                        onValueChange = { tokenDraft = it },
                                        singleLine = true,
                                        label = { Text("Bearer token") },
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .testTag("cloud_token_input")
                                    )
                                }
                            },
                            confirmButton = {
                                TextButton(
                                    onClick = {
                                        onSaveCloudApiToken(tokenDraft.trim())
                                        showTokenDialog = false
                                    },
                                    modifier = Modifier.testTag("cloud_token_save_button")
                                ) {
                                    Text("Save")
                                }
                            },
                            dismissButton = {
                                TextButton(onClick = { showTokenDialog = false }) {
                                    Text("Cancel")
                                }
                            }
                        )
                    }
                }

                WorkspaceSubPage.PAYMENTS -> {
                    WorkspaceSubPageHeader(
                        title = subPage.title,
                        onBack = { subPage = WorkspaceSubPage.OVERVIEW }
                    )

                    Text(
                        text = "Choose your preferred UPI app for one-tap checkout in chat, or choose Show all UPI apps to display every option.",
                        style = MaterialTheme.typography.bodySmall.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 13.5.sp,
                            lineHeight = 19.sp
                        ),
                        color = WorkspaceMutedText,
                        modifier = Modifier.padding(horizontal = 6.dp)
                    )

                    WorkspaceGroupedCard(
                        modifier = Modifier.testTag("workspace_payments_card")
                    ) {
                        val paymentChoices = listOf(
                            Triple(
                                PreferredPaymentApp.GOOGLE_PAY,
                                "Google Pay",
                                "Show Google Pay as primary button"
                            ),
                            Triple(
                                PreferredPaymentApp.PAYTM,
                                "Paytm",
                                "Show Paytm as primary button"
                            ),
                            Triple(
                                PreferredPaymentApp.PHONEPE,
                                "PhonePe",
                                "Show PhonePe as primary button"
                            ),
                            Triple(
                                PreferredPaymentApp.ALL_UPI,
                                "Show all UPI apps",
                                "Show Google Pay, PhonePe & Paytm together"
                            )
                        )
                        paymentChoices.forEachIndexed { idx, (app, title, subtitle) ->
                            val selected = preferredPaymentApp == app
                            if (idx > 0) {
                                WorkspaceRowDivider()
                            }
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .heightIn(min = 66.dp)
                                    .clickable { onSelectPaymentApp(app) }
                                    .padding(horizontal = 16.dp, vertical = 12.dp)
                                    .testTag("payment_option_${app.name.lowercase()}"),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(14.dp)
                            ) {
                                Box(
                                    modifier = Modifier.width(44.dp),
                                    contentAlignment = Alignment.Center
                                ) {
                                    when (app) {
                                        PreferredPaymentApp.GOOGLE_PAY -> GooglePayBrandIcon(size = 30.dp)
                                        PreferredPaymentApp.PAYTM -> PaytmBrandIcon(height = 24.dp)
                                        PreferredPaymentApp.PHONEPE -> PhonePeBrandIcon(size = 30.dp)
                                        PreferredPaymentApp.ALL_UPI -> UpiLogoBrandIcon(height = 22.dp)
                                    }
                                }
                                Column(
                                    modifier = Modifier.weight(1f),
                                    verticalArrangement = Arrangement.spacedBy(2.dp)
                                ) {
                                    Text(
                                        text = title,
                                        style = MaterialTheme.typography.bodyLarge.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 15.5.sp,
                                            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium
                                        ),
                                        color = Color(0xFF09090B)
                                    )
                                    Text(
                                        text = subtitle,
                                        style = MaterialTheme.typography.bodySmall.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 12.5.sp
                                        ),
                                        color = WorkspaceMutedText
                                    )
                                }
                                if (selected) {
                                    Surface(
                                        modifier = Modifier.size(24.dp),
                                        shape = CircleShape,
                                        color = mascotPreset.accentColor
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(
                                                imageVector = Icons.Default.Check,
                                                contentDescription = "Selected",
                                                tint = WindSurfaceWhite,
                                                modifier = Modifier.size(15.dp)
                                            )
                                        }
                                    }
                                } else {
                                    Surface(
                                        modifier = Modifier.size(24.dp),
                                        shape = CircleShape,
                                        color = Color.Transparent,
                                        border = BorderStroke(1.5.dp, Color(0xFFD4D4DC))
                                    ) {}
                                }
                            }
                        }
                    }
                }

                WorkspaceSubPage.DATA_CONTROLS -> {
                    WorkspaceSubPageHeader(
                        title = subPage.title,
                        onBack = { subPage = WorkspaceSubPage.OVERVIEW }
                    )

                    WorkspaceGroupedCard {
                        WorkspaceDestructiveRow(
                            icon = Icons.Default.DeleteForever,
                            label = "Delete all memory",
                            subtitle = "Removes all saved preferences and memory lines",
                            testTag = "memory_clear_button",
                            onClick = { confirmClearMemory = true }
                        )
                        WorkspaceRowDivider()
                        WorkspaceDestructiveRow(
                            icon = Icons.Default.RestartAlt,
                            label = "Reset all chat sessions",
                            subtitle = "Clears all local task threads and chat history",
                            testTag = "memory_reset_sessions_button",
                            onClick = { confirmResetSessions = true }
                        )
                    }
                }
            }
        }
    }

    if (showDataPrivacySheet) {
        ModalBottomSheet(
            onDismissRequest = { showDataPrivacySheet = false },
            containerColor = WindSurfaceWhite,
            shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 22.dp)
                    .padding(bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Info,
                        contentDescription = null,
                        tint = mascotPreset.accentColor,
                        modifier = Modifier.size(22.dp)
                    )
                    Text(
                        text = "Privacy & security",
                        style = MaterialTheme.typography.titleLarge.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 19.sp,
                            fontWeight = FontWeight.Bold
                        ),
                        color = Color(0xFF09090B)
                    )
                }
                Text(
                    text = "Your memory notes and chat history are stored locally on your device. Temporary OTP codes are automatically excluded from password storage, and Stealth Mode minimizes external telemetry during tasks.",
                    style = MaterialTheme.typography.bodyMedium.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 14.5.sp,
                        lineHeight = 21.sp
                    ),
                    color = Color(0xFF52525B)
                )
            }
        }
    }

    if (showAccountSheet) {
        ModalBottomSheet(
            onDismissRequest = { showAccountSheet = false },
            containerColor = WindSurfaceWhite,
            shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 22.dp)
                    .padding(bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Surface(
                        modifier = Modifier.size(46.dp),
                        shape = CircleShape,
                        color = mascotPreset.accentSoft
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Text(
                                text = "AS",
                                style = MaterialTheme.typography.titleMedium.copy(
                                    fontFamily = InterFontFamily,
                                    fontWeight = FontWeight.Bold
                                ),
                                color = mascotPreset.accentColor
                            )
                        }
                    }
                    Column {
                        Text(
                            text = "Ashutosh Singh",
                            style = MaterialTheme.typography.titleMedium.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 17.sp,
                                fontWeight = FontWeight.Bold
                            ),
                            color = Color(0xFF09090B)
                        )
                        Text(
                            text = "Free tier · Windface",
                            style = MaterialTheme.typography.bodySmall.copy(fontFamily = InterFontFamily),
                            color = WorkspaceMutedText
                        )
                    }
                }
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color(0xFFF6F6F8)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Text(
                            text = "$threadsCount tasks · $lineCount memory items",
                            style = MaterialTheme.typography.bodyMedium.copy(fontFamily = InterFontFamily),
                            color = Color(0xFF18181B)
                        )
                        Text(
                            text = "$totalConnections connected apps & sites",
                            style = MaterialTheme.typography.bodySmall.copy(fontFamily = InterFontFamily),
                            color = WorkspaceMutedText
                        )
                    }
                }
            }
        }
    }

    if (confirmClearMemory) {
        AlertDialog(
            onDismissRequest = { confirmClearMemory = false },
            containerColor = WindSurfaceWhite,
            shape = RoundedCornerShape(24.dp),
            title = { Text("Delete All Memory?") },
            text = { Text("This removes all saved user preferences and memory lines permanently.") },
            confirmButton = {
                Button(
                    onClick = {
                        confirmClearMemory = false
                        onClearMemory()
                    },
                    shape = CircleShape,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color(0xFFDC2626),
                        contentColor = WindSurfaceWhite
                    )
                ) { Text("Delete") }
            },
            dismissButton = {
                TextButton(onClick = { confirmClearMemory = false }) {
                    Text("Cancel", color = Color(0xFF52525B))
                }
            }
        )
    }

    if (confirmResetSessions) {
        AlertDialog(
            onDismissRequest = { confirmResetSessions = false },
            containerColor = WindSurfaceWhite,
            shape = RoundedCornerShape(24.dp),
            title = { Text("Reset All Chat Sessions?") },
            text = { Text("This clears all conversation threads and message history from local storage.") },
            confirmButton = {
                Button(
                    onClick = {
                        confirmResetSessions = false
                        onResetSessions()
                    },
                    shape = CircleShape,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color(0xFFDC2626),
                        contentColor = WindSurfaceWhite
                    )
                ) { Text("Reset") }
            },
            dismissButton = {
                TextButton(onClick = { confirmResetSessions = false }) {
                    Text("Cancel", color = Color(0xFF52525B))
                }
            }
        )
    }
}

@Composable
private fun ConnectionSiteMiniTile(site: ConnectionPreviewSite) {
    val context = LocalContext.current
    val faviconUrl = remember(site.domain) {
        "https://www.google.com/s2/favicons?domain=${site.domain}&sz=128"
    }
    var loaded by remember(faviconUrl) { mutableStateOf(false) }

    Box(modifier = Modifier.size(42.dp)) {
        Surface(
            modifier = Modifier.fillMaxSize(),
            shape = RoundedCornerShape(13.dp),
            color = WindSurfaceWhite,
            border = BorderStroke(
                width = 0.75.dp,
                color = if (site.isConnected) Color(0xFFE2E2EA) else Color(0xFFEEEEF3)
            ),
            shadowElevation = if (site.isConnected) 1.dp else 0.dp
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .alpha(if (site.isConnected) 1f else 0.72f),
                contentAlignment = Alignment.Center
            ) {
                if (!loaded) {
                    Text(
                        text = site.name.trim().take(1).uppercase().ifBlank { "W" },
                        style = MaterialTheme.typography.labelLarge.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold
                        ),
                        color = Color(0xFF52525B)
                    )
                }
                AsyncImage(
                    model = ImageRequest.Builder(context)
                        .data(faviconUrl)
                        .crossfade(true)
                        .build(),
                    contentDescription = site.name,
                    contentScale = ContentScale.Fit,
                    onSuccess = { loaded = true },
                    modifier = Modifier
                        .size(22.dp)
                        .clip(RoundedCornerShape(6.dp))
                )
            }
        }
        if (site.isConnected) {
            Box(
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(2.dp)
                    .size(8.dp)
                    .clip(CircleShape)
                    .background(WindSurfaceWhite)
                    .padding(1.2.dp)
                    .clip(CircleShape)
                    .background(Color(0xFF10B981))
            )
        }
    }
}

@Composable
private fun PlanFeatureLine(
    text: String,
    accentColor: Color
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Icon(
            imageVector = Icons.Default.Check,
            contentDescription = null,
            tint = accentColor,
            modifier = Modifier.size(16.dp)
        )
        Text(
            text = text,
            style = MaterialTheme.typography.bodyMedium.copy(
                fontFamily = InterFontFamily,
                fontSize = 14.sp
            ),
            color = Color(0xFF3F3F46)
        )
    }
}

@Composable
private fun WorkspaceSubPageHeader(
    title: String,
    onBack: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .padding(bottom = 4.dp)
    ) {
        Surface(
            modifier = Modifier
                .align(Alignment.CenterStart)
                .size(44.dp)
                .clip(CircleShape)
                .clickable(onClick = onBack)
                .testTag("workspace_subpage_back"),
            shape = CircleShape,
            color = WindSurfaceWhite,
            border = BorderStroke(0.5.dp, Color(0xFFECECF2)),
            shadowElevation = 1.dp
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = Icons.AutoMirrored.Filled.KeyboardArrowLeft,
                    contentDescription = "Back",
                    tint = Color(0xFF09090B),
                    modifier = Modifier.size(22.dp)
                )
            }
        }
        Text(
            text = title,
            style = MaterialTheme.typography.titleMedium.copy(
                fontFamily = InterFontFamily,
                fontSize = 17.sp,
                fontWeight = FontWeight.SemiBold,
                letterSpacing = (-0.2).sp
            ),
            color = Color(0xFF09090B),
            modifier = Modifier.align(Alignment.Center)
        )
    }
}

@Composable
private fun WorkspaceGroupedCard(
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit
) {
    Surface(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(22.dp)),
        shape = RoundedCornerShape(22.dp),
        color = WindSurfaceWhite,
        shadowElevation = 0.dp
    ) {
        Column(modifier = Modifier.fillMaxWidth(), content = content)
    }
}

@Composable
private fun WorkspaceRowDivider() {
    HorizontalDivider(
        modifier = Modifier.padding(start = 52.dp, end = 16.dp),
        color = WorkspaceDividerColor,
        thickness = 0.75.dp
    )
}

@Composable
private fun WorkspaceListRow(
    icon: ImageVector,
    label: String,
    testTag: String,
    trailingValue: String? = null,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 54.dp)
            .clickable(onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 13.dp)
            .testTag(testTag),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = Color(0xFF18181B),
            modifier = Modifier.size(20.dp)
        )
        Text(
            text = label,
            style = MaterialTheme.typography.bodyLarge.copy(
                fontFamily = InterFontFamily,
                fontSize = 15.5.sp,
                fontWeight = FontWeight.Normal,
                letterSpacing = (-0.15).sp
            ),
            color = Color(0xFF09090B),
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f)
        )
        if (!trailingValue.isNullOrBlank()) {
            Text(
                text = trailingValue,
                style = MaterialTheme.typography.bodySmall.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 13.5.sp,
                    fontWeight = FontWeight.Medium
                ),
                color = WorkspaceMutedText,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
        Icon(
            imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
            contentDescription = null,
            tint = WorkspaceChevronColor,
            modifier = Modifier.size(19.dp)
        )
    }
}

@Composable
private fun WorkspaceSubPageToggleRow(
    icon: ImageVector,
    label: String,
    subtitle: String,
    checked: Boolean,
    accentColor: Color,
    testTag: String,
    onToggle: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 64.dp)
            .clickable(onClick = onToggle)
            .padding(start = 16.dp, end = 12.dp, top = 10.dp, bottom = 10.dp)
            .testTag(testTag),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = Color(0xFF18181B),
            modifier = Modifier.size(20.dp)
        )
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            Text(
                text = label,
                style = MaterialTheme.typography.bodyLarge.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 15.5.sp,
                    fontWeight = FontWeight.Medium
                ),
                color = Color(0xFF09090B)
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 12.5.sp
                ),
                color = WorkspaceMutedText
            )
        }
        Switch(
            checked = checked,
            onCheckedChange = { onToggle() },
            colors = SwitchDefaults.colors(
                checkedThumbColor = WindSurfaceWhite,
                checkedTrackColor = accentColor,
                uncheckedThumbColor = WindSurfaceWhite,
                uncheckedTrackColor = Color(0xFFDCDCE4),
                uncheckedBorderColor = Color.Transparent
            )
        )
    }
}

@Composable
private fun WorkspaceDestructiveRow(
    icon: ImageVector,
    label: String,
    subtitle: String,
    testTag: String,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 60.dp)
            .clickable(onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 13.dp)
            .testTag(testTag),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = Color(0xFFE11D48),
            modifier = Modifier.size(20.dp)
        )
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            Text(
                text = label,
                style = MaterialTheme.typography.bodyLarge.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 15.5.sp,
                    fontWeight = FontWeight.Medium
                ),
                color = Color(0xFFE11D48)
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 12.5.sp
                ),
                color = WorkspaceMutedText
            )
        }
    }
}
