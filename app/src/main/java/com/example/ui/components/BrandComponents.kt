package com.example.ui.components

import android.annotation.SuppressLint
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas as AndroidCanvas
import android.net.Uri
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import java.io.File
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.HelpOutline
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material.icons.filled.Smartphone
import androidx.compose.material.icons.filled.Train
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import coil.compose.AsyncImage
import com.example.R
import com.example.WindfaceApp
import com.example.domain.AgentStepItem
import com.example.domain.AskUserPrompt
import com.example.domain.LiveTaskCardPayload
import com.example.domain.PreferredPaymentApp
import com.example.domain.UpiPayload
import com.example.domain.WindfaceGuardrails
import com.example.ui.theme.Emerald500
import com.example.ui.theme.InterFontFamily
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.Rose600
import com.example.ui.theme.WindMintBg
import com.example.ui.theme.WindMintInk
import com.example.ui.theme.WindPink
import com.example.ui.theme.WindPinkSoft
import com.example.ui.theme.WindSurfaceWhite
import com.example.ui.theme.Zinc100
import com.example.ui.theme.Zinc200
import com.example.ui.theme.Zinc400
import com.example.ui.theme.Zinc50
import com.example.ui.theme.Zinc500
import com.example.ui.theme.Zinc700
import com.example.ui.theme.Zinc900
import com.example.ui.theme.Zinc950
import com.example.util.QrCodeGenerator
import com.example.util.UpiLauncher

val SeatAvailableColor = Color(0xFFC5CED8)
val SeatTakenColor = Color(0xFFECECEF)
val SeatSelectedPink = Color(0xFFE60067)
val AssistantBubbleGray = Color(0xFFF2F2F4)
val UserBubblePink = Color(0xFFFAD8EA)

@Composable
fun WindfaceBrandMark(
    size: Dp = 32.dp,
    circular: Boolean = true,
    modifier: Modifier = Modifier
) {
    val shape = if (circular) CircleShape else RoundedCornerShape(size * 0.28f)
    Surface(
        modifier = modifier.size(size),
        shape = shape,
        color = WindSurfaceWhite
    ) {
        Image(
            painter = painterResource(id = R.drawable.img_windface_logo),
            contentDescription = stringResource(R.string.cd_windface_logo),
            contentScale = ContentScale.Fit,
            modifier = Modifier
                .clip(shape)
                .padding(size * 0.08f)
        )
    }
}

@Composable
fun StatusPill(
    label: String,
    containerColor: Color,
    contentColor: Color,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier,
        shape = CircleShape,
        color = containerColor
    ) {
        Text(
            text = label,
            color = contentColor,
            style = MaterialTheme.typography.labelSmall,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
        )
    }
}

@Composable
fun KpiStatCard(
    label: String,
    value: String,
    subtitle: String,
    accentColor: Color = WindPink,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(22.dp),
        color = Color(0xFFF4F4F7)
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(8.dp)
                        .clip(CircleShape)
                        .background(accentColor)
                )
                Text(
                    text = label,
                    style = MaterialTheme.typography.labelMedium,
                    color = Zinc500,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
            Text(
                text = value,
                style = MaterialTheme.typography.headlineMedium,
                color = Zinc900,
                maxLines = 1
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = Zinc500,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

/**
 * Interactive Live App Action Card matching the ConfirmTkt / Coach C3 Seat Map & "Watch live" card
 * in the reference design.
 */
@OptIn(ExperimentalMaterial3Api::class)
@SuppressLint("SetJavaScriptEnabled")
@Composable
fun LiveTaskActionCard(
    card: LiveTaskCardPayload,
    steps: List<AgentStepItem>,
    onSelectSeat: (seatCode: String, seatNumberLabel: String) -> Unit,
    accentSoft: Color = WindPinkSoft,
    accentColor: Color = SeatSelectedPink,
    activeLiveVncUrl: String = "",
    activeSandboxId: String = "",
    onFetchCloudScreenshot: suspend (force: Boolean) -> String? = { null },
    onSetViewport: suspend (mode: String, width: Int, height: Int) -> Boolean = { _, _, _ -> false },
    onReplyMessage: (() -> Unit)? = null,
    onCopyMessage: (() -> Unit)? = null,
    onSelectMessageText: (() -> Unit)? = null,
    onOpenActivity: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    var showWatchLiveModal by remember { mutableStateOf(false) }
    var showFullscreenImage by remember { mutableStateOf(false) }
    var capturedWebViewBitmap by remember { mutableStateOf<Bitmap?>(null) }
    var liveUpdatedScreenshotUrl by remember(card.screenshotUrl) { mutableStateOf(card.screenshotUrl) }

    // Smart parsing for browser screenshot cards — strictly strips all internal e2b.app/e2b.dev URLs & labels
    val parsedBrowserMeta = remember(card.summaryLines, card.liveUrl, card.appName, card.cardType) {
        var pageTitle = ""
        var pageUrl = sanitizeBrowserUrl(card.liveUrl)
        val highlights = mutableListOf<String>()

        card.summaryLines.forEach { raw ->
            val trimmed = raw.trim()
            if (trimmed.isBlank() || WindfaceGuardrails.isInternalInfraUrl(trimmed)) {
                return@forEach
            }
            when {
                trimmed.startsWith("Title:", ignoreCase = true) -> {
                    val t = trimmed.substringAfter(":").trim()
                    if (pageTitle.isBlank() && t.isNotBlank() && !WindfaceGuardrails.isInternalInfraUrl(t)) {
                        pageTitle = t
                    }
                }
                trimmed.startsWith("URL:", ignoreCase = true) -> {
                    val extracted = sanitizeBrowserUrl(trimmed.substringAfter(":").trim())
                    if (extracted.isNotBlank()) pageUrl = extracted
                }
                trimmed.startsWith("E2B Sandbox ID:", ignoreCase = true) ||
                    trimmed.startsWith("Sandbox ID:", ignoreCase = true) -> {
                    // Never expose internal sandbox identifiers
                }
                trimmed.startsWith("http://", ignoreCase = true) || trimmed.startsWith("https://", ignoreCase = true) -> {
                    val extracted = sanitizeBrowserUrl(trimmed)
                    if (pageUrl.isBlank() && extracted.isNotBlank()) pageUrl = extracted
                }
                else -> highlights.add(trimmed)
            }
        }
        val resolvedUrl = pageUrl.ifBlank { fallbackUrlForLiveCard(card) }
        val cleanDomain = runCatching {
            val host = Uri.parse(resolvedUrl).host?.removePrefix("www.").orEmpty()
            if (WindfaceGuardrails.isInternalInfraUrl(host)) "" else host
        }.getOrNull().orEmpty()
        Triple(pageTitle, resolvedUrl, Pair(cleanDomain, highlights.take(2)))
    }

    val displayAppName = remember(card.appName, parsedBrowserMeta.third.first) {
        val raw = card.appName.trim()
        when {
            raw.isBlank() || WindfaceGuardrails.isInternalInfraUrl(raw) || raw.equals("Windface Cloud", ignoreCase = true) -> {
                parsedBrowserMeta.third.first.substringBefore(".").replaceFirstChar { it.uppercase() }
                    .ifBlank { "Page preview" }
            }
            else -> raw
        }
    }

    val displaySubtitle = remember(card.subtitle, parsedBrowserMeta.third.first) {
        val raw = card.subtitle.trim()
        when {
            raw.isBlank() || WindfaceGuardrails.isInternalInfraUrl(raw) -> {
                parsedBrowserMeta.third.first.ifBlank { "Page snapshot" }
            }
            else -> raw
        }
    }

    val canShowWatchLive = card.requiresManualAction || card.cardType == "train_seat"

    // Exact 10-column (A, B / aisle / C, D) seat availability matrix matching ConfirmTkt Coach C3 reference
    val rows = remember { listOf("A", "B", "C", "D") }
    val availableSeats = remember {
        setOf(
            "A1", "A4", "A5", "A6", "A8", "A10",
            "B3", "B6", "B7", "B9",
            "C1", "C2", "C5", "C8", "C10",
            "D2", "D3", "D4", "D7", "D8", "D9"
        )
    }

    val hasStandaloneScreenshot = card.cardType == "browser_screenshot" &&
        (capturedWebViewBitmap != null || liveUpdatedScreenshotUrl.isNotBlank())

    if (hasStandaloneScreenshot) {
        var resolvedAspectRatio by remember(liveUpdatedScreenshotUrl, capturedWebViewBitmap) {
            mutableStateOf(
                resolveLocalScreenshotAspectRatio(liveUpdatedScreenshotUrl, capturedWebViewBitmap)
            )
        }

        Column(
            modifier = modifier
                .fillMaxWidth()
                .testTag("live_task_action_card"),
            horizontalAlignment = Alignment.Start,
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            // Pure direct chat image — tightly hugs the screenshot's natural mobile/desktop aspect ratio
            // with zero surrounding white card, no letterboxing, and tap-to-zoom fullscreen preview.
            BoxWithConstraints(modifier = Modifier.fillMaxWidth()) {
                val maxW = maxWidth.coerceAtMost(316.dp)
                val ratio = resolvedAspectRatio
                val imageWidth: androidx.compose.ui.unit.Dp
                val imageHeight: androidx.compose.ui.unit.Dp
                if (ratio != null) {
                    val safeRatio = ratio.coerceIn(0.40f, 2.2f)
                    val maxH = if (safeRatio < 0.85f) 420.dp else 300.dp
                    if (maxW / maxH > safeRatio) {
                        imageHeight = maxH
                        imageWidth = (maxH * safeRatio).coerceAtLeast(130.dp)
                    } else {
                        imageWidth = maxW
                        imageHeight = (maxW / safeRatio).coerceAtLeast(130.dp)
                    }
                } else {
                    imageWidth = 204.dp.coerceAtMost(maxW)
                    imageHeight = 360.dp
                }

                Box(
                    modifier = Modifier
                        .size(width = imageWidth, height = imageHeight)
                        .clip(RoundedCornerShape(18.dp))
                        .then(
                            if (ratio == null) {
                                Modifier.background(Color(0xFFF3F4F6))
                            } else {
                                Modifier
                            }
                        )
                        .border(0.5.dp, Color(0x14000000), RoundedCornerShape(18.dp))
                        .clickable { showFullscreenImage = true }
                ) {
                    if (capturedWebViewBitmap != null) {
                        Image(
                            bitmap = capturedWebViewBitmap!!.asImageBitmap(),
                            contentDescription = "Captured screenshot",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                    } else {
                        CloudScreenshotImage(
                            source = liveUpdatedScreenshotUrl,
                            contentDescription = "Screenshot",
                            contentScale = ContentScale.Crop,
                            onAspectRatioResolved = { detected ->
                                if (detected > 0f) {
                                    resolvedAspectRatio = detected
                                }
                            },
                            modifier = Modifier
                                .fillMaxSize()
                                .testTag("playwright_screenshot_image")
                        )
                    }
                }
            }

            if (canShowWatchLive) {
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 48.dp)
                        .clip(RoundedCornerShape(18.dp))
                        .clickable { showWatchLiveModal = true }
                        .testTag("watch_live_button"),
                    shape = RoundedCornerShape(18.dp),
                    color = WindSurfaceWhite,
                    border = BorderStroke(0.75.dp, Color(0xFFE6E6EC)),
                    shadowElevation = 1.dp
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center
                    ) {
                        Box(
                            modifier = Modifier
                                .size(14.dp)
                                .clip(CircleShape)
                                .background(accentSoft),
                            contentAlignment = Alignment.Center
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(7.dp)
                                    .clip(CircleShape)
                                    .background(accentColor)
                            )
                        }
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = "Watch live",
                            style = MaterialTheme.typography.titleMedium.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 15.5.sp,
                                fontWeight = FontWeight.SemiBold
                            ),
                            color = Zinc950
                        )
                        Spacer(Modifier.width(4.dp))
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
                            contentDescription = null,
                            tint = Color(0xFF71717A),
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }
        }
    } else {
        Surface(
            modifier = modifier
                .fillMaxWidth()
                .testTag("live_task_action_card"),
            shape = RoundedCornerShape(26.dp),
            color = AssistantBubbleGray
        ) {
            Column(
                modifier = Modifier.padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                // App Header Row (for links, URLs, train seat maps, and structured cards)
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 4.dp, vertical = 2.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(11.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Surface(
                            modifier = Modifier.size(40.dp),
                            shape = RoundedCornerShape(13.dp),
                            color = if (card.cardType == "browser_screenshot") accentSoft else Color(0xFFFFEFE3)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    imageVector = when (card.cardType) {
                                        "train_seat" -> Icons.Default.Train
                                        "browser_screenshot" -> Icons.Default.Language
                                        else -> Icons.Default.ShoppingBag
                                    },
                                    contentDescription = displayAppName,
                                    tint = if (card.cardType == "browser_screenshot") accentColor else Color(0xFFE85D04),
                                    modifier = Modifier.size(19.dp)
                                )
                            }
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = displayAppName,
                                style = MaterialTheme.typography.titleLarge.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 15.5.sp,
                                    fontWeight = FontWeight.Bold
                                ),
                                color = Zinc950,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = displaySubtitle,
                                style = MaterialTheme.typography.bodyMedium.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 13.sp
                                ),
                                color = Color(0xFF8A8A93),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }

                    if (card.requiresManualAction && card.cardType != "train_seat") {
                        Surface(
                            shape = CircleShape,
                            color = Color(0xFFECFDF5)
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(5.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(6.dp)
                                        .clip(CircleShape)
                                        .background(Color(0xFF10B981))
                                )
                                Text(
                                    text = "LIVE",
                                    style = MaterialTheme.typography.labelSmall.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold,
                                        letterSpacing = 0.6.sp
                                    ),
                                    color = Color(0xFF047857),
                                    maxLines = 1,
                                    softWrap = false
                                )
                            }
                        }
                    }
                }

                // Inner White Visual Card
                Surface(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(20.dp),
                    color = WindSurfaceWhite
                ) {
                    if (card.cardType == "train_seat") {
                        Column(
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 14.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(11.dp)
                        ) {
                            if (card.depTime.isNotBlank() || card.arrTime.isNotBlank()) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Text(
                                            text = card.depTime,
                                            style = MaterialTheme.typography.titleMedium.copy(
                                                fontWeight = FontWeight.Bold,
                                                fontSize = 14.5.sp
                                            ),
                                            color = Zinc950
                                        )
                                        Text(
                                            text = card.depCode,
                                            style = MaterialTheme.typography.titleMedium.copy(
                                                fontWeight = FontWeight.Medium,
                                                fontSize = 14.5.sp
                                            ),
                                            color = Color(0xFF9A9AA3)
                                        )
                                    }

                                    Canvas(
                                        modifier = Modifier
                                            .weight(1f)
                                            .padding(horizontal = 10.dp)
                                            .height(2.dp)
                                    ) {
                                        drawLine(
                                            color = Color(0xFFDADAE0),
                                            start = Offset(0f, size.height / 2f),
                                            end = Offset(size.width, size.height / 2f),
                                            strokeWidth = 2.5f,
                                            pathEffect = PathEffect.dashPathEffect(floatArrayOf(6f, 6f), 0f)
                                        )
                                    }

                                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Text(
                                            text = card.arrTime,
                                            style = MaterialTheme.typography.titleMedium.copy(
                                                fontWeight = FontWeight.Bold,
                                                fontSize = 14.5.sp
                                            ),
                                            color = Zinc950
                                        )
                                        Text(
                                            text = card.arrCode,
                                            style = MaterialTheme.typography.titleMedium.copy(
                                                fontWeight = FontWeight.Medium,
                                                fontSize = 14.5.sp
                                            ),
                                            color = Color(0xFF9A9AA3)
                                        )
                                    }
                                }
                            }

                            Text(
                                text = card.coachLabel.uppercase(),
                                style = MaterialTheme.typography.labelSmall.copy(
                                    fontSize = 10.5.sp,
                                    letterSpacing = 2.4.sp,
                                    fontWeight = FontWeight.SemiBold
                                ),
                                color = Color(0xFF7E7E88)
                            )

                            Column(
                                modifier = Modifier.fillMaxWidth(),
                                verticalArrangement = Arrangement.spacedBy(5.dp)
                            ) {
                                rows.forEachIndexed { rowIdx, rowLetter ->
                                    if (rowIdx == 2) {
                                        Spacer(Modifier.height(9.dp))
                                    }
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Text(
                                            text = rowLetter,
                                            style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.5.sp),
                                            color = Color(0xFF8E8E98),
                                            modifier = Modifier.width(12.dp)
                                        )
                                        for (col in 1..10) {
                                            val code = "$rowLetter$col"
                                            val isSelected = card.selectedSeatCode == code
                                            val isAvailable = availableSeats.contains(code) || isSelected
                                            val seatNum = if (code == "A5") "14" else ((col - 1) * 4 + (rowIdx + 1)).toString()
                                            val bgColor = when {
                                                isSelected -> accentColor
                                                isAvailable -> SeatAvailableColor
                                                else -> SeatTakenColor
                                            }
                                            Box(
                                                modifier = Modifier
                                                    .weight(1f)
                                                    .height(17.dp)
                                                    .clip(RoundedCornerShape(5.dp))
                                                    .background(bgColor)
                                                    .clickable(enabled = isAvailable) {
                                                        onSelectSeat(code, seatNum)
                                                    }
                                                    .testTag("seat_cell_$code")
                                            )
                                        }
                                    }
                                }
                            }

                            Row(
                                modifier = Modifier.padding(top = 4.dp),
                                horizontalArrangement = Arrangement.spacedBy(16.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                SeatLegendItem(color = SeatAvailableColor, label = "Available")
                                SeatLegendItem(color = SeatTakenColor, label = "Taken")
                                SeatLegendItem(color = accentColor, label = "Your seat")
                            }
                        }
                    } else {
                        val pageTitle = parsedBrowserMeta.first
                        val pageUrl = parsedBrowserMeta.second
                        val highlights = parsedBrowserMeta.third.second

                        Column(
                            modifier = Modifier.padding(11.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            // Clean Page Title (no raw "Title:" prefix)
                            if (pageTitle.isNotBlank()) {
                                Text(
                                    text = pageTitle,
                                    style = MaterialTheme.typography.titleMedium.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 14.5.sp,
                                        lineHeight = 20.sp,
                                        fontWeight = FontWeight.SemiBold
                                    ),
                                    color = Zinc950,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis,
                                    modifier = Modifier.padding(horizontal = 3.dp)
                                )
                            }

                            // Sleek Compact Single-Line Address Bar Pill (for link/URL cards)
                            if (pageUrl.isNotBlank()) {
                                val compactUrl = remember(pageUrl) { formatCompactUrl(pageUrl) }
                                Surface(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(12.dp))
                                        .clickable {
                                            runCatching {
                                                context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(pageUrl)))
                                            }
                                        },
                                    shape = RoundedCornerShape(12.dp),
                                    color = Color(0xFFF4F4F7)
                                ) {
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .padding(horizontal = 10.dp, vertical = 8.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(7.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.Language,
                                            contentDescription = null,
                                            tint = Color(0xFF71717A),
                                            modifier = Modifier.size(14.dp)
                                        )
                                        Text(
                                            text = compactUrl,
                                            style = MaterialTheme.typography.bodySmall.copy(
                                                fontFamily = InterFontFamily,
                                                fontSize = 12.5.sp,
                                                fontWeight = FontWeight.Medium
                                            ),
                                            color = Color(0xFF52525B),
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                            modifier = Modifier.weight(1f)
                                        )
                                        Icon(
                                            imageVector = Icons.AutoMirrored.Filled.OpenInNew,
                                            contentDescription = "Open link in browser",
                                            tint = Color(0xFF71717A),
                                            modifier = Modifier.size(14.dp)
                                        )
                                    }
                                }
                            }

                            // Compact extra highlights (excluding raw Title/URL/Sandbox)
                            if (highlights.isNotEmpty()) {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(horizontal = 3.dp),
                                    verticalArrangement = Arrangement.spacedBy(5.dp)
                                ) {
                                    highlights.forEach { line ->
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(7.dp)
                                        ) {
                                            Icon(
                                                imageVector = Icons.Default.CheckCircle,
                                                contentDescription = null,
                                                tint = accentColor,
                                                modifier = Modifier.size(14.dp)
                                            )
                                            Text(
                                                text = line,
                                                style = MaterialTheme.typography.bodySmall.copy(
                                                    fontFamily = InterFontFamily,
                                                    fontSize = 13.sp,
                                                    lineHeight = 18.sp
                                                ),
                                                color = Zinc700,
                                                maxLines = 2,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                // Only show "Watch live" when manual user action is required (login, OTP, CAPTCHA, seat map)
                if (canShowWatchLive) {
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 48.dp)
                            .clip(RoundedCornerShape(18.dp))
                            .clickable { showWatchLiveModal = true }
                            .testTag("watch_live_button"),
                        shape = RoundedCornerShape(18.dp),
                        color = WindSurfaceWhite,
                        border = BorderStroke(0.75.dp, Color(0xFFE6E6EC)),
                        shadowElevation = 1.dp
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 16.dp, vertical = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.Center
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(14.dp)
                                    .clip(CircleShape)
                                    .background(accentSoft),
                                contentAlignment = Alignment.Center
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(7.dp)
                                        .clip(CircleShape)
                                        .background(accentColor)
                                )
                            }
                            Spacer(Modifier.width(8.dp))
                            Text(
                                text = "Watch live",
                                style = MaterialTheme.typography.titleMedium.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 15.5.sp,
                                    fontWeight = FontWeight.SemiBold
                                ),
                                color = Zinc950
                            )
                            Spacer(Modifier.width(4.dp))
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
                                contentDescription = null,
                                tint = Color(0xFF71717A),
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }
                }
            }
        }
    }

    if (showFullscreenImage && (capturedWebViewBitmap != null || liveUpdatedScreenshotUrl.isNotBlank())) {
        FullscreenScreenshotDialog(
            source = liveUpdatedScreenshotUrl,
            bitmap = capturedWebViewBitmap,
            title = displayAppName,
            onReply = onReplyMessage,
            onCopy = onCopyMessage,
            onSelectText = onSelectMessageText,
            onOpenActivity = onOpenActivity,
            onDismiss = { showFullscreenImage = false }
        )
    }

    if (showWatchLiveModal) {
        val resolvedLiveUrl = card.liveUrl.ifBlank { activeLiveVncUrl }
        val resolvedSandboxId = card.sandboxId.ifBlank { activeSandboxId }
        WatchLiveCloudVncSheet(
            appName = displayAppName,
            subtitle = if (card.cardType == "train_seat") {
                "Live browser · Seat ${card.seatNumberLabel} (${card.selectedSeatCode})"
            } else {
                "Live browser · Tap, scroll & pinch to zoom"
            },
            liveUrl = resolvedLiveUrl,
            sandboxId = resolvedSandboxId,
            initialScreenshotUrl = liveUpdatedScreenshotUrl,
            steps = steps,
            accentSoft = accentSoft,
            accentColor = accentColor,
            onFetchCloudScreenshot = onFetchCloudScreenshot,
            onSetViewport = onSetViewport,
            onScreenshotCaptured = { freshUrl -> liveUpdatedScreenshotUrl = freshUrl },
            onDismiss = { showWatchLiveModal = false }
        )
    }
}

@Composable
private fun BrowserModeChip(
    label: String,
    selected: Boolean,
    onClick: () -> Unit
) {
    Surface(
        modifier = Modifier
            .height(34.dp)
            .clip(CircleShape)
            .clickable(onClick = onClick),
        shape = CircleShape,
        color = if (selected) WindSurfaceWhite else Color.Transparent,
        shadowElevation = if (selected) 1.dp else 0.dp
    ) {
        Box(
            modifier = Modifier.padding(horizontal = 11.dp),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelMedium.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 12.sp,
                    fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium
                ),
                color = if (selected) Zinc950 else Color(0xFF71717A)
            )
        }
    }
}

private fun sanitizeBrowserUrl(raw: String): String {
    val trimmed = raw.trim()
    if (trimmed.isBlank()) return ""
    if (trimmed.equals("about:blank", ignoreCase = true)) return ""
    if (WindfaceGuardrails.isInternalInfraUrl(trimmed)) return ""
    if (trimmed.startsWith("http://", ignoreCase = true) || trimmed.startsWith("https://", ignoreCase = true)) {
        return trimmed
    }
    return ""
}

private fun fallbackUrlForLiveCard(card: LiveTaskCardPayload): String {
    val app = card.appName.lowercase()
    return when {
        card.cardType == "train_seat" || app.contains("confirmtkt") -> "https://www.confirmtkt.com/"
        app.contains("irctc") -> "https://www.irctc.co.in/"
        app.contains("flipkart") -> "https://www.flipkart.com/"
        app.contains("amazon") -> "https://www.amazon.in/"
        app.contains("blinkit") -> "https://blinkit.com/"
        app.contains("zepto") -> "https://www.zeptonow.com/"
        app.contains("swiggy") -> "https://www.swiggy.com/"
        app.contains("zomato") -> "https://www.zomato.com/"
        app.contains("domino") -> "https://pizzaonline.dominos.co.in/"
        app.contains("redbus") -> "https://www.redbus.in/"
        app.contains("makemytrip") -> "https://www.makemytrip.com/"
        app.contains("youtube") -> "https://m.youtube.com/"
        app.contains("jio") -> "https://www.jio.com/"
        app.contains("airtel") -> "https://www.airtel.in/"
        else -> ""
    }
}

@Composable
private fun SeatLegendItem(color: Color, label: String) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        Box(
            modifier = Modifier
                .size(10.dp)
                .clip(RoundedCornerShape(3.dp))
                .background(color)
        )
        Text(
            text = label,
            style = MaterialTheme.typography.bodySmall.copy(fontSize = 12.sp),
            color = Color(0xFF8A8A93)
        )
    }
}

/**
 * Lightweight inline quick-reply pills shown only when the agent offers verified choices.
 * No separate modal or extra input card—users can always reply directly in the normal chat bar.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AskUserQuickPills(
    prompt: AskUserPrompt,
    onSubmitAnswer: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    if (prompt.answered || prompt.options.isEmpty()) return

    FlowRow(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.End),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        prompt.options.forEachIndexed { idx, option ->
            val isPrimary = (idx == prompt.options.lastIndex && prompt.options.size > 1) ||
                option.startsWith("Pay", ignoreCase = true) ||
                option.startsWith("Confirm", ignoreCase = true) ||
                option.startsWith("Yes", ignoreCase = true)

            if (isPrimary) {
                Surface(
                    modifier = Modifier
                        .heightIn(min = 48.dp)
                        .clip(CircleShape)
                        .clickable { onSubmitAnswer(option) }
                        .testTag("ask_user_option_$idx"),
                    shape = CircleShape,
                    color = Color(0xFF0F0F12)
                ) {
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier.padding(horizontal = 20.dp, vertical = 11.dp)
                    ) {
                        Text(
                            text = option,
                            style = MaterialTheme.typography.titleSmall.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 15.sp,
                                fontWeight = FontWeight.SemiBold
                            ),
                            color = WindSurfaceWhite
                        )
                    }
                }
            } else {
                Surface(
                    modifier = Modifier
                        .heightIn(min = 48.dp)
                        .clip(CircleShape)
                        .clickable { onSubmitAnswer(option) }
                        .testTag("ask_user_option_$idx"),
                    shape = CircleShape,
                    color = WindSurfaceWhite,
                    border = BorderStroke(1.dp, Color(0xFFE4E4E9))
                ) {
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier.padding(horizontal = 20.dp, vertical = 11.dp)
                    ) {
                        Text(
                            text = option,
                            style = MaterialTheme.typography.titleSmall.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 15.sp,
                                fontWeight = FontWeight.Medium
                            ),
                            color = Zinc950
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun CollapsibleStepsPill(
    steps: List<AgentStepItem>,
    isRunning: Boolean = false,
    accentColor: Color = SeatSelectedPink,
    modifier: Modifier = Modifier
) {
    if (steps.isEmpty() && !isRunning) return
    var expanded by remember { mutableStateOf(isRunning) }

    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(18.dp),
        color = Color(0xFFF4F4F7)
    ) {
        Column {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 48.dp)
                    .clickable { expanded = !expanded }
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    if (isRunning) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(16.dp),
                            strokeWidth = 2.dp,
                            color = accentColor
                        )
                    } else {
                        Icon(
                            imageVector = Icons.Outlined.AutoAwesome,
                            contentDescription = null,
                            tint = accentColor,
                            modifier = Modifier.size(16.dp)
                        )
                    }
                    Text(
                        text = if (isRunning) "Agent working (${steps.size} steps)..." else "Actions taken (${steps.size})",
                        style = MaterialTheme.typography.labelLarge,
                        color = Zinc900
                    )
                }
                Icon(
                    imageVector = if (expanded) Icons.Default.ExpandLess else Icons.Default.ExpandMore,
                    contentDescription = if (expanded) "Collapse steps" else "Expand steps",
                    tint = Zinc500
                )
            }

            AnimatedVisibility(visible = expanded) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(start = 12.dp, end = 12.dp, bottom = 12.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    steps.forEach { step ->
                        Row(
                            verticalAlignment = Alignment.Top,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(
                                imageVector = if (step.status == "error") Icons.Default.ErrorOutline else Icons.Default.CheckCircle,
                                contentDescription = null,
                                tint = if (step.status == "error") Rose600 else Emerald500,
                                modifier = Modifier
                                    .padding(top = 2.dp)
                                    .size(14.dp)
                            )
                            Column {
                                Text(
                                    text = step.title,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = Zinc900
                                )
                                if (step.detail.isNotBlank()) {
                                    Text(
                                        text = step.detail,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = Zinc500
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

/**
 * Clean mobile-native UPI Express Checkout action button(s) rendered directly in chat
 * with no surrounding recipient/amount card.
 * - Single preferred app (Google Pay / Paytm / PhonePe): renders ONLY that single pay button.
 * - ALL_UPI: renders Google Pay hero button, PhonePe & Paytm secondary row, plus "Other UPI apps".
 */
@Composable
fun UpiQrCheckoutCard(
    payload: UpiPayload,
    preferredPaymentApp: PreferredPaymentApp = PreferredPaymentApp.GOOGLE_PAY,
    accentSoft: Color = WindPinkSoft,
    accentColor: Color = SeatSelectedPink,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val links = remember(payload.upiUri) {
        WindfaceGuardrails.buildUpiDeepLinkUris(payload.upiUri)
    }
    val cleanButtonAmount = remember(payload.amount) {
        payload.amount.trim().removeSuffix(".00").removeSuffix(".0")
    }
    val amountSuffix = if (cleanButtonAmount.isNotBlank()) "₹$cleanButtonAmount " else ""

    Column(
        modifier = modifier
            .fillMaxWidth()
            .testTag("upi_checkout_card"),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        when (preferredPaymentApp) {
            PreferredPaymentApp.PAYTM -> {
                PrimaryUpiHeroButton(
                    label = "Pay ${amountSuffix}with Paytm",
                    icon = { PaytmBrandIcon(height = 26.dp) },
                    testTag = "upi_paytm_button",
                    onClick = { UpiLauncher.launchUpiIntent(context, links.paytmUri, links.genericUpi) }
                )
            }
            PreferredPaymentApp.PHONEPE -> {
                PrimaryUpiHeroButton(
                    label = "Pay ${amountSuffix}with PhonePe",
                    icon = { PhonePeBrandIcon(size = 30.dp) },
                    testTag = "upi_phonepe_button",
                    onClick = { UpiLauncher.launchUpiIntent(context, links.phonepeUri, links.genericUpi) }
                )
            }
            PreferredPaymentApp.GOOGLE_PAY -> {
                PrimaryUpiHeroButton(
                    label = "Pay ${amountSuffix}with Google Pay",
                    icon = { GooglePayBrandIcon(size = 30.dp) },
                    testTag = "upi_gpay_button",
                    onClick = { UpiLauncher.launchUpiIntent(context, links.gpayUri, links.genericUpi) }
                )
            }
            PreferredPaymentApp.ALL_UPI -> {
                PrimaryUpiHeroButton(
                    label = "Pay ${amountSuffix}with Google Pay",
                    icon = { GooglePayBrandIcon(size = 30.dp) },
                    testTag = "upi_gpay_button",
                    onClick = { UpiLauncher.launchUpiIntent(context, links.gpayUri, links.genericUpi) }
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(9.dp)
                ) {
                    UpiAppTileButton(
                        label = "PhonePe",
                        icon = { PhonePeBrandIcon(size = 28.dp) },
                        onClick = { UpiLauncher.launchUpiIntent(context, links.phonepeUri, links.genericUpi) },
                        modifier = Modifier
                            .weight(1f)
                            .testTag("upi_phonepe_button")
                    )

                    UpiAppTileButton(
                        label = "Paytm",
                        icon = { PaytmBrandIcon(height = 24.dp) },
                        onClick = { UpiLauncher.launchUpiIntent(context, links.paytmUri, links.genericUpi) },
                        modifier = Modifier
                            .weight(1f)
                            .testTag("upi_paytm_button")
                    )
                }

                // Show Other UPI apps ONLY when user selected "Show all UPI apps"
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 48.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .clickable { UpiLauncher.launchUpiIntent(context, links.genericUpi, links.genericUpi) }
                        .testTag("upi_any_app_button"),
                    shape = RoundedCornerShape(14.dp),
                    color = Color(0xFFF6F6F9)
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 14.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            UpiLogoBrandIcon(height = 20.dp)
                            Text(
                                text = "Other UPI apps",
                                style = MaterialTheme.typography.labelLarge.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 13.5.sp,
                                    fontWeight = FontWeight.Medium
                                ),
                                color = Color(0xFF3F3F46),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
                            contentDescription = null,
                            tint = Color(0xFF9A9AA4),
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun PrimaryUpiHeroButton(
    label: String,
    icon: @Composable () -> Unit,
    testTag: String,
    onClick: () -> Unit
) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 56.dp)
            .clip(RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .testTag(testTag),
        shape = RoundedCornerShape(16.dp),
        color = Color(0xFF111114),
        shadowElevation = 1.5.dp
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(11.dp),
                modifier = Modifier.weight(1f)
            ) {
                icon()
                Text(
                    text = label,
                    style = MaterialTheme.typography.titleMedium.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 14.5.sp,
                        fontWeight = FontWeight.SemiBold,
                        letterSpacing = (-0.2).sp
                    ),
                    color = WindSurfaceWhite,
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
}

@Composable
private fun UpiAppTileButton(
    label: String,
    icon: @Composable () -> Unit,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier
            .heightIn(min = 52.dp)
            .clip(RoundedCornerShape(16.dp))
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(16.dp),
        color = WindSurfaceWhite,
        border = BorderStroke(1.dp, Color(0xFFE5E5EC)),
        shadowElevation = 1.5.dp
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 11.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(9.dp),
                modifier = Modifier.weight(1f)
            ) {
                icon()
                Text(
                    text = label,
                    style = MaterialTheme.typography.titleSmall.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 14.5.sp,
                        fontWeight = FontWeight.SemiBold
                    ),
                    color = Zinc950,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
            Icon(
                imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
                contentDescription = null,
                tint = Color(0xFFA1A1AA),
                modifier = Modifier.size(17.dp)
            )
        }
    }
}
