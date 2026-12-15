package com.example.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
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
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.domain.ChatAvatarSelection
import com.example.domain.WindfaceAvatarCatalog
import com.example.domain.WindfaceAvatarPreset
import com.example.ui.theme.InterFontFamily
import com.example.ui.theme.WindSurfaceWhite
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.absoluteValue

/**
 * Renders the user's chosen plush Windface avatar (defaulting to the Rose plush cloud).
 */
@Composable
fun WindfaceChatAvatarBadge(
    selection: ChatAvatarSelection?,
    size: Dp = 52.dp,
    bare: Boolean = false,
    modifier: Modifier = Modifier
) {
    val preset = remember(selection?.avatarId) {
        WindfaceAvatarCatalog.byId(selection?.avatarId) ?: WindfaceAvatarCatalog.presets.first()
    }
    if (bare) {
        Box(
            modifier = modifier.size(size),
            contentAlignment = Alignment.Center
        ) {
            Image(
                painter = painterResource(id = preset.drawableRes),
                contentDescription = "${selection?.customName ?: preset.defaultName} Windface avatar",
                contentScale = ContentScale.Fit,
                modifier = Modifier
                    .size(size * 0.94f)
                    .padding(bottom = 1.dp)
            )
        }
    } else {
        Box(
            modifier = modifier
                .size(size)
                .clip(CircleShape)
                .background(
                    Brush.radialGradient(
                        colors = listOf(Color.White, preset.stageTintTop.copy(alpha = 0.65f))
                    )
                ),
            contentAlignment = Alignment.Center
        ) {
            Image(
                painter = painterResource(id = preset.drawableRes),
                contentDescription = "${selection?.customName ?: preset.defaultName} Windface avatar",
                contentScale = ContentScale.Fit,
                modifier = Modifier
                    .size(size * 0.88f)
                    .padding(top = 1.dp)
            )
        }
    }
}

/**
 * Minimal, airy auto-saving avatar picker sheet:
 * - Zero top header clutter, zero close button, zero Save button
 * - Swipeable plush cloud stage with subtle "← Swipe →" cue
 * - Inline editable mascot name pill directly beneath the cloud
 * - Auto-saves live on every swipe, swatch tap, or inline name edit
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun WindfaceAvatarPickerSheet(
    currentSelection: ChatAvatarSelection?,
    onDismiss: () -> Unit,
    onSaveAvatar: (avatarId: String, customName: String) -> Unit
) {
    val presets = WindfaceAvatarCatalog.presets
    val initialIndex = remember {
        WindfaceAvatarCatalog.indexOf(currentSelection?.avatarId)
    }
    val pagerState = rememberPagerState(initialPage = initialIndex) { presets.size }
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    val focusManager = LocalFocusManager.current

    val activePreset = presets[pagerState.currentPage]

    var nameDraft by remember {
        mutableStateOf(currentSelection?.customName?.takeIf { it.isNotBlank() } ?: activePreset.defaultName)
    }
    var userEditedCustomName by remember {
        mutableStateOf(
            currentSelection != null &&
                presets.none { it.defaultName.equals(currentSelection.customName, ignoreCase = true) }
        )
    }
    var hasInitializedPager by remember { mutableStateOf(false) }
    var squishTrigger by remember { mutableStateOf(false) }

    // Auto-save live whenever user swipes or taps a different mascot color
    LaunchedEffect(pagerState.currentPage) {
        val preset = presets[pagerState.currentPage]
        if (!hasInitializedPager) {
            hasInitializedPager = true
            return@LaunchedEffect
        }
        val nextName = if (!userEditedCustomName) {
            preset.defaultName
        } else {
            nameDraft.trim().ifBlank { preset.defaultName }
        }
        if (!userEditedCustomName) {
            nameDraft = preset.defaultName
        }
        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
        onSaveAvatar(preset.id, nextName)
    }

    LaunchedEffect(squishTrigger) {
        if (squishTrigger) {
            delay(150)
            squishTrigger = false
        }
    }

    val stageTopColor by animateColorAsState(
        targetValue = activePreset.stageTintTop,
        animationSpec = tween(durationMillis = 300, easing = FastOutSlowInEasing),
        label = "stage_tint_top"
    )
    val stageBorderColor by animateColorAsState(
        targetValue = activePreset.stageBorderTint,
        animationSpec = tween(durationMillis = 300, easing = FastOutSlowInEasing),
        label = "stage_border_tint"
    )
    val accentColor by animateColorAsState(
        targetValue = activePreset.accentColor,
        animationSpec = tween(durationMillis = 260, easing = FastOutSlowInEasing),
        label = "stage_accent"
    )

    val infiniteFloat = rememberInfiniteTransition(label = "plush_float")
    val floatOffsetDp by infiniteFloat.animateFloat(
        initialValue = -3.5f,
        targetValue = 3.5f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 2200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "plush_float_y"
    )

    val tapScale by animateFloatAsState(
        targetValue = if (squishTrigger) 0.90f else 1f,
        animationSpec = spring(
            dampingRatio = Spring.DampingRatioMediumBouncy,
            stiffness = Spring.StiffnessMedium
        ),
        label = "plush_squish"
    )

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        shape = RoundedCornerShape(topStart = 32.dp, topEnd = 32.dp),
        containerColor = WindSurfaceWhite,
        scrimColor = Color.Black.copy(alpha = 0.28f),
        dragHandle = {
            Box(
                modifier = Modifier
                    .padding(top = 12.dp, bottom = 10.dp)
                    .width(40.dp)
                    .height(4.dp)
                    .clip(CircleShape)
                    .background(Color(0xFFDADAE0))
            )
        },
        contentWindowInsets = { WindowInsets(0, 0, 0, 0) }
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .imePadding()
                .padding(horizontal = 18.dp)
                .padding(top = 2.dp, bottom = 22.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Soft Pastel Hero Stage Card with Swipeable Cloud, Inline Editable Name & Swatches
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(28.dp),
                color = Color.Transparent,
                border = BorderStroke(1.dp, stageBorderColor)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(
                            Brush.verticalGradient(
                                colors = listOf(stageTopColor, Color(0xFFFCFCFD))
                            )
                        )
                        .padding(top = 20.dp, bottom = 18.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    // Swipeable Plush Cloud Pager
                    HorizontalPager(
                        state = pagerState,
                        contentPadding = PaddingValues(horizontal = 64.dp),
                        pageSpacing = 12.dp,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(176.dp)
                            .testTag("avatar_pager")
                    ) { page ->
                        val preset = presets[page]
                        val pageOffset = ((pagerState.currentPage - page) + pagerState.currentPageOffsetFraction).absoluteValue
                        val scale = (1f - (pageOffset * 0.24f)).coerceIn(0.76f, 1f)
                        val alpha = (1f - (pageOffset * 0.55f)).coerceIn(0.45f, 1f)

                        Box(
                            modifier = Modifier.fillMaxSize(),
                            contentAlignment = Alignment.Center
                        ) {
                            Surface(
                                modifier = Modifier
                                    .size(158.dp)
                                    .graphicsLayer {
                                        val finalScale = if (page == pagerState.currentPage) scale * tapScale else scale
                                        scaleX = finalScale
                                        scaleY = finalScale
                                        this.alpha = alpha
                                        translationY = if (page == pagerState.currentPage) floatOffsetDp else 0f
                                    }
                                    .shadow(
                                        elevation = if (page == pagerState.currentPage) 14.dp else 4.dp,
                                        shape = CircleShape,
                                        ambientColor = preset.swatchColor.copy(alpha = 0.28f),
                                        spotColor = preset.swatchColor.copy(alpha = 0.24f)
                                    )
                                    .clip(CircleShape)
                                    .clickable(
                                        interactionSource = remember { MutableInteractionSource() },
                                        indication = null
                                    ) {
                                        if (page == pagerState.currentPage) {
                                            squishTrigger = true
                                            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                                        } else {
                                            scope.launch { pagerState.animateScrollToPage(page) }
                                        }
                                    },
                                shape = CircleShape,
                                color = WindSurfaceWhite
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Image(
                                        painter = painterResource(id = preset.drawableRes),
                                        contentDescription = "${preset.defaultName} Windface cloud",
                                        contentScale = ContentScale.Fit,
                                        modifier = Modifier
                                            .size(122.dp)
                                            .padding(top = 4.dp)
                                    )
                                }
                            }
                        }
                    }

                    Spacer(Modifier.height(10.dp))

                    // Inline Editable Mascot Name Pill directly under the cloud (auto-saves live!)
                    Surface(
                        modifier = Modifier
                            .widthIn(min = 136.dp, max = 230.dp)
                            .heightIn(min = 44.dp),
                        shape = CircleShape,
                        color = WindSurfaceWhite,
                        border = BorderStroke(1.dp, stageBorderColor.copy(alpha = 0.9f)),
                        shadowElevation = 1.dp
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 16.dp, vertical = 9.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.Center
                        ) {
                            Box(
                                modifier = Modifier.weight(1f, fill = false),
                                contentAlignment = Alignment.Center
                            ) {
                                if (nameDraft.isEmpty()) {
                                    Text(
                                        text = activePreset.defaultName,
                                        style = MaterialTheme.typography.titleLarge.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 19.sp,
                                            fontWeight = FontWeight.Bold,
                                            letterSpacing = (-0.3).sp
                                        ),
                                        color = Color(0xFFA1A1AA),
                                        textAlign = TextAlign.Center
                                    )
                                }
                                BasicTextField(
                                    value = nameDraft,
                                    onValueChange = { updated ->
                                        val clean = updated.take(24)
                                        nameDraft = clean
                                        userEditedCustomName = clean.isNotBlank() &&
                                            !clean.equals(activePreset.defaultName, ignoreCase = true)
                                        onSaveAvatar(
                                            activePreset.id,
                                            clean.trim().ifBlank { activePreset.defaultName }
                                        )
                                    },
                                    singleLine = true,
                                    textStyle = MaterialTheme.typography.titleLarge.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 19.sp,
                                        fontWeight = FontWeight.Bold,
                                        letterSpacing = (-0.3).sp,
                                        color = Color(0xFF111113),
                                        textAlign = TextAlign.Center
                                    ),
                                    cursorBrush = SolidColor(accentColor),
                                    keyboardOptions = KeyboardOptions(
                                        capitalization = KeyboardCapitalization.Words,
                                        imeAction = ImeAction.Done
                                    ),
                                    keyboardActions = KeyboardActions(
                                        onDone = {
                                            focusManager.clearFocus()
                                            onSaveAvatar(
                                                activePreset.id,
                                                nameDraft.trim().ifBlank { activePreset.defaultName }
                                            )
                                        }
                                    ),
                                    modifier = Modifier
                                        .widthIn(min = 68.dp, max = 166.dp)
                                        .testTag("avatar_name_input")
                                )
                            }
                            Spacer(Modifier.width(6.dp))
                            Icon(
                                imageVector = Icons.Outlined.Edit,
                                contentDescription = "Edit mascot name",
                                tint = Color(0xFF9A9AA3),
                                modifier = Modifier.size(15.dp)
                            )
                        }
                    }

                    Spacer(Modifier.height(6.dp))

                    // Subtle tagline + Swipe cue
                    Text(
                        text = activePreset.tagline,
                        style = MaterialTheme.typography.bodySmall.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 13.sp
                        ),
                        color = Color(0xFF71717A),
                        textAlign = TextAlign.Center
                    )

                    Spacer(Modifier.height(8.dp))

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(3.dp)
                    ) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.KeyboardArrowLeft,
                            contentDescription = null,
                            tint = Color(0xFFB4B4BD),
                            modifier = Modifier.size(14.dp)
                        )
                        Text(
                            text = "Swipe",
                            style = MaterialTheme.typography.labelSmall.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 11.5.sp,
                                fontWeight = FontWeight.Medium,
                                letterSpacing = 0.3.sp
                            ),
                            color = Color(0xFFA1A1AA)
                        )
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
                            contentDescription = null,
                            tint = Color(0xFFB4B4BD),
                            modifier = Modifier.size(14.dp)
                        )
                    }

                    Spacer(Modifier.height(14.dp))

                    // 9-Colour Tactile Swatch Row
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        presets.forEachIndexed { index, preset ->
                            val isSelected = index == pagerState.currentPage
                            AvatarColorSwatch(
                                preset = preset,
                                selected = isSelected,
                                onClick = {
                                    scope.launch { pagerState.animateScrollToPage(index) }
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
private fun AvatarColorSwatch(
    preset: WindfaceAvatarPreset,
    selected: Boolean,
    onClick: () -> Unit
) {
    val outerSize by animateDpAsState(
        targetValue = if (selected) 34.dp else 28.dp,
        animationSpec = spring(
            dampingRatio = Spring.DampingRatioMediumBouncy,
            stiffness = Spring.StiffnessMediumLow
        ),
        label = "swatch_size"
    )
    val innerSize by animateDpAsState(
        targetValue = if (selected) 25.dp else 26.dp,
        animationSpec = spring(
            dampingRatio = Spring.DampingRatioMediumBouncy,
            stiffness = Spring.StiffnessMediumLow
        ),
        label = "swatch_inner_size"
    )

    Box(
        modifier = Modifier
            .height(44.dp)
            .width(34.dp)
            .clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = null,
                onClick = onClick
            )
            .testTag("avatar_swatch_${preset.id}"),
        contentAlignment = Alignment.Center
    ) {
        Box(
            modifier = Modifier
                .size(outerSize)
                .clip(CircleShape)
                .then(
                    if (selected) {
                        Modifier
                            .border(2.dp, preset.swatchColor, CircleShape)
                            .background(WindSurfaceWhite, CircleShape)
                    } else {
                        Modifier
                    }
                ),
            contentAlignment = Alignment.Center
        ) {
            Box(
                modifier = Modifier
                    .size(innerSize)
                    .clip(CircleShape)
                    .background(preset.swatchColor)
            )
        }
    }
}
