package com.example.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Reply
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Crop
import androidx.compose.material.icons.outlined.FormatListBulleted
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.domain.ChatMessageItem
import com.example.domain.ChatRole
import com.example.ui.theme.InterFontFamily
import com.example.ui.theme.WindSurfaceWhite

private val DefaultEmojiReactions = listOf("👍", "❤️", "😂", "😮", "😢", "👏", "🔥")

/**
 * Clean floating long-press context overlay inspired by modern agent chat apps:
 * - Soft neutral dimmed scrim
 * - Floating white emoji reaction pill above the message
 * - Elevated clean message preview bubble
 * - Floating monochrome action card below (Reply, Copy, Select, Share)
 */
@Composable
fun MessageContextMenuOverlay(
    message: ChatMessageItem,
    previewText: String,
    selectedEmoji: String?,
    onSelectEmoji: (String) -> Unit,
    onReply: () -> Unit,
    onCopy: () -> Unit,
    onSelectText: () -> Unit,
    onShare: () -> Unit,
    onOpenActivity: (() -> Unit)? = null,
    onDismiss: () -> Unit
) {
    val isUser = message.role == ChatRole.USER
    val entranceScale = remember { Animatable(0.92f) }
    val entranceAlpha = remember { Animatable(0f) }

    LaunchedEffect(message.id) {
        entranceAlpha.animateTo(1f, spring(stiffness = Spring.StiffnessMedium))
    }
    LaunchedEffect(message.id) {
        entranceScale.animateTo(
            targetValue = 1f,
            animationSpec = spring(
                dampingRatio = Spring.DampingRatioNoBouncy,
                stiffness = Spring.StiffnessMediumLow
            )
        )
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            decorFitsSystemWindows = false
        )
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black.copy(alpha = 0.24f * entranceAlpha.value))
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                    onClick = onDismiss
                )
                .padding(horizontal = 20.dp)
                .testTag("message_context_overlay"),
            contentAlignment = Alignment.Center
        ) {
            Column(
                modifier = Modifier
                    .widthIn(max = 360.dp)
                    .fillMaxWidth()
                    .scale(entranceScale.value)
                    .alpha(entranceAlpha.value)
                    .clickable(
                        interactionSource = remember { MutableInteractionSource() },
                        indication = null,
                        onClick = {}
                    ),
                horizontalAlignment = if (isUser) Alignment.End else Alignment.Start,
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                // 1. Floating white emoji reaction bar
                Surface(
                    modifier = Modifier.testTag("message_context_emoji_bar"),
                    shape = CircleShape,
                    color = WindSurfaceWhite,
                    shadowElevation = 12.dp,
                    border = BorderStroke(0.5.dp, Color(0xFFEAEAEF))
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        DefaultEmojiReactions.forEach { emoji ->
                            val isSelected = selectedEmoji == emoji
                            Box(
                                modifier = Modifier
                                    .size(38.dp)
                                    .clip(CircleShape)
                                    .background(if (isSelected) Color(0xFFF0F0F4) else Color.Transparent)
                                    .clickable {
                                        onSelectEmoji(emoji)
                                        onDismiss()
                                    }
                                    .testTag("message_emoji_reaction_$emoji"),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = emoji,
                                    fontSize = 21.sp
                                )
                            }
                        }
                    }
                }

                // 2. Highlighted elevated message preview bubble
                Surface(
                    modifier = Modifier.widthIn(max = 324.dp),
                    shape = RoundedCornerShape(22.dp),
                    color = WindSurfaceWhite,
                    shadowElevation = 12.dp,
                    border = BorderStroke(0.5.dp, Color(0xFFECECF1))
                ) {
                    Text(
                        text = previewText.ifBlank { "Message" },
                        style = MaterialTheme.typography.bodyLarge.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 15.5.sp,
                            lineHeight = 22.sp,
                            fontWeight = FontWeight.Normal
                        ),
                        color = Color(0xFF111113),
                        maxLines = 8,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 14.dp)
                    )
                }

                // 3. Floating clean monochrome action card (Reply, Copy, Select, Share)
                Surface(
                    modifier = Modifier
                        .width(196.dp)
                        .testTag("message_context_action_menu"),
                    shape = RoundedCornerShape(20.dp),
                    color = WindSurfaceWhite,
                    shadowElevation = 12.dp,
                    border = BorderStroke(0.5.dp, Color(0xFFEAEAEF))
                ) {
                    Column(
                        modifier = Modifier.padding(vertical = 6.dp, horizontal = 6.dp),
                        verticalArrangement = Arrangement.spacedBy(1.dp)
                    ) {
                        ContextMenuActionItem(
                            icon = Icons.AutoMirrored.Filled.Reply,
                            label = "Reply",
                            testTag = "context_action_reply",
                            onClick = {
                                onDismiss()
                                onReply()
                            }
                        )
                        if (previewText.isNotBlank()) {
                            ContextMenuActionItem(
                                icon = Icons.Outlined.ContentCopy,
                                label = "Copy",
                                testTag = "context_action_copy",
                                onClick = {
                                    onDismiss()
                                    onCopy()
                                }
                            )
                            ContextMenuActionItem(
                                icon = Icons.Outlined.Crop,
                                label = "Select",
                                testTag = "context_action_select",
                                onClick = {
                                    onDismiss()
                                    onSelectText()
                                }
                            )
                            ContextMenuActionItem(
                                icon = Icons.Outlined.Share,
                                label = "Share",
                                testTag = "context_action_share",
                                onClick = {
                                    onDismiss()
                                    onShare()
                                }
                            )
                        }
                        if (onOpenActivity != null) {
                            ContextMenuActionItem(
                                icon = Icons.Outlined.FormatListBulleted,
                                label = "Activity",
                                testTag = "context_action_activity",
                                onClick = {
                                    onDismiss()
                                    onOpenActivity()
                                }
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ContextMenuActionItem(
    icon: ImageVector,
    label: String,
    testTag: String,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 46.dp)
            .clip(RoundedCornerShape(14.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 10.dp)
            .testTag(testTag),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Icon(
            imageVector = icon,
            contentDescription = label,
            tint = Color(0xFF18181B),
            modifier = Modifier.size(19.dp)
        )
        Text(
            text = label,
            style = MaterialTheme.typography.bodyMedium.copy(
                fontFamily = InterFontFamily,
                fontSize = 15.sp,
                fontWeight = FontWeight.Normal
            ),
            color = Color(0xFF111113),
            maxLines = 1
        )
    }
}

/**
 * Clean Select Text modal sheet opened when tapping "Select" from the long-press menu.
 * Inherits the active mascot's LocalTextSelectionColors so drag handles & selection tint match the mascot.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MessageSelectTextSheet(
    text: String,
    onCopyAll: () -> Unit,
    onDismiss: () -> Unit
) {
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = WindSurfaceWhite,
        shape = RoundedCornerShape(topStart = 26.dp, topEnd = 26.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 20.dp)
                .padding(bottom = 22.dp)
                .testTag("message_select_text_sheet")
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(
                        text = "Select text",
                        style = MaterialTheme.typography.titleMedium.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 17.sp,
                            fontWeight = FontWeight.SemiBold
                        ),
                        color = Color(0xFF111113)
                    )
                    Text(
                        text = "Long-press and drag to highlight any part",
                        style = MaterialTheme.typography.bodySmall.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 12.5.sp
                        ),
                        color = Color(0xFF71717A)
                    )
                }
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Surface(
                        modifier = Modifier
                            .clip(CircleShape)
                            .clickable {
                                onCopyAll()
                                onDismiss()
                            }
                            .testTag("select_sheet_copy_all"),
                        shape = CircleShape,
                        color = Color(0xFFF2F2F4)
                    ) {
                        Text(
                            text = "Copy all",
                            style = MaterialTheme.typography.labelMedium.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Medium
                            ),
                            color = Color(0xFF111113),
                            modifier = Modifier.padding(horizontal = 13.dp, vertical = 8.dp)
                        )
                    }
                    IconButton(
                        onClick = onDismiss,
                        modifier = Modifier.size(40.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Close,
                            contentDescription = "Close text selector",
                            tint = Color(0xFF52525B),
                            modifier = Modifier.size(20.dp)
                        )
                    }
                }
            }

            Spacer(Modifier.height(14.dp))

            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 360.dp),
                shape = RoundedCornerShape(18.dp),
                color = Color(0xFFF6F6F8)
            ) {
                SelectionContainer {
                    Text(
                        text = text,
                        style = MaterialTheme.typography.bodyLarge.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 15.5.sp,
                            lineHeight = 23.sp
                        ),
                        color = Color(0xFF111113),
                        modifier = Modifier
                            .fillMaxWidth()
                            .verticalScroll(rememberScrollState())
                            .padding(16.dp)
                    )
                }
            }
        }
    }
}
