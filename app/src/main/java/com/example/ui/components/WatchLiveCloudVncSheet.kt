package com.example.ui.components

import android.annotation.SuppressLint
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import android.view.View
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.rememberTransformableState
import androidx.compose.foundation.gestures.transformable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import android.content.Intent
import androidx.core.content.FileProvider
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.automirrored.filled.Reply
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.CloudQueue
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material.icons.filled.FitScreen
import androidx.compose.material.icons.filled.Laptop
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Smartphone
import androidx.compose.material.icons.filled.ZoomIn
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Crop
import androidx.compose.material.icons.outlined.FormatListBulleted
import androidx.compose.material.icons.outlined.ReceiptLong
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil.compose.AsyncImage
import com.example.domain.AgentStepItem
import com.example.domain.CheckoutBreakdownPayload
import com.example.domain.WindfaceGuardrails
import com.example.ui.theme.Emerald500
import com.example.ui.theme.InterFontFamily
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.Rose600
import com.example.ui.theme.WindMintBg
import com.example.ui.theme.WindMintInk
import com.example.ui.theme.WindPinkSoft
import com.example.ui.theme.WindSurfaceWhite
import com.example.ui.theme.Zinc500
import com.example.ui.theme.Zinc900
import com.example.ui.theme.Zinc950
import com.example.util.UpiLauncher
import java.io.File
import kotlinx.coroutines.launch

/**
 * Window-owned E2B Cloud noVNC Watch Live Bottom Sheet.
 *
 * Uses a single-load URL guard (preventing mid-load WebSocket interrupts that caused the 1-second
 * dark screen), hardware-accelerated opaque WebView canvas compositing, a crisp single-line LIVE
 * pill, Fit/Pan scaling toggle, and a direct browser escape hatch. Never exposes raw e2b URLs.
 */
@OptIn(ExperimentalMaterial3Api::class)
@SuppressLint("SetJavaScriptEnabled")
@Composable
fun WatchLiveCloudVncSheet(
    appName: String,
    subtitle: String,
    liveUrl: String,
    sandboxId: String,
    initialScreenshotUrl: String = "",
    steps: List<AgentStepItem> = emptyList(),
    accentSoft: Color = WindPinkSoft,
    accentColor: Color = SeatSelectedPink,
    onFetchCloudScreenshot: suspend (force: Boolean) -> String? = { null },
    onSetViewport: suspend (mode: String, width: Int, height: Int) -> Boolean = { _, _, _ -> false },
    onScreenshotCaptured: (String) -> Unit = {},
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)

    var fitMode by remember { mutableStateOf(true) } // true = resize=scale (fit phone), false = pan/zoom
    var isMobileViewport by remember { mutableStateOf(true) }
    var isSwitchingViewport by remember { mutableStateOf(false) }
    var loadProgress by remember { mutableIntStateOf(0) }
    var vncLoaded by remember { mutableStateOf(false) }
    var vncError by remember { mutableStateOf(false) }
    var logsExpanded by remember { mutableStateOf(false) }
    var isSnapping by remember { mutableStateOf(false) }
    var previewScreenshotUrl by remember(initialScreenshotUrl) { mutableStateOf(initialScreenshotUrl) }
    var webViewRef by remember { mutableStateOf<WebView?>(null) }
    var lastLoadedUrl by remember { mutableStateOf("") }

    val resolvedVncUrl = remember(liveUrl, sandboxId, fitMode) {
        val base = WindfaceGuardrails.normalizeE2bVncUrl(liveUrl, sandboxId)
        if (base.isBlank()) {
            ""
        } else {
            runCatching {
                val uri = Uri.parse(base)
                val resizeValue = if (fitMode) "scale" else "off"
                val builder = uri.buildUpon().clearQuery()
                for (key in uri.queryParameterNames) {
                    if (key != "resize") {
                        uri.getQueryParameter(key)?.let { builder.appendQueryParameter(key, it) }
                    }
                }
                builder.appendQueryParameter("resize", resizeValue)
                if (uri.getQueryParameter("autoconnect") == null) {
                    builder.appendQueryParameter("autoconnect", "true")
                }
                if (uri.getQueryParameter("reconnect") == null) {
                    builder.appendQueryParameter("reconnect", "true")
                }
                builder.build().toString()
            }.getOrElse { base }
        }
    }

    val safeHeaderTitle = remember(appName) {
        val cleaned = appName.substringBefore("·").trim()
        if (cleaned.isBlank() || WindfaceGuardrails.isInternalInfraUrl(cleaned)) {
            "Live Session"
        } else {
            cleaned
        }
    }

    val safeSubtitle = remember(subtitle) {
        if (subtitle.isBlank() || WindfaceGuardrails.isInternalInfraUrl(subtitle)) {
            "Live browser · Tap, scroll & pinch to zoom"
        } else {
            subtitle.replace("E2B Cloud browser", "Live browser", ignoreCase = true)
        }
    }

    // Ensure cloud browser sizes cleanly to mobile (430x900) and fetch fallback snapshot if idle
    LaunchedEffect(Unit) {
        runCatching { onSetViewport("mobile", 430, 900) }
        if (previewScreenshotUrl.isBlank()) {
            val fetched = runCatching { onFetchCloudScreenshot(false) }.getOrNull()
            if (!fetched.isNullOrBlank()) {
                previewScreenshotUrl = fetched
            }
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            runCatching {
                webViewRef?.stopLoading()
                webViewRef?.destroy()
            }
            webViewRef = null
        }
    }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp),
        containerColor = WindSurfaceWhite,
        scrimColor = Color.Black.copy(alpha = 0.28f),
        dragHandle = {
            Box(
                modifier = Modifier
                    .padding(top = 12.dp, bottom = 8.dp)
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
                .fillMaxHeight(0.90f)
                .navigationBarsPadding()
                .padding(horizontal = 16.dp)
                .padding(bottom = 14.dp)
                .testTag("watch_live_bottom_sheet"),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            // Clean Single-Line Header (never wraps LIVE badge, never leaks e2b URLs)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    modifier = Modifier
                        .weight(1f)
                        .padding(end = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Surface(
                        modifier = Modifier.size(38.dp),
                        shape = RoundedCornerShape(12.dp),
                        color = accentSoft
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = Icons.Default.Smartphone,
                                contentDescription = null,
                                tint = accentColor,
                                modifier = Modifier.size(19.dp)
                            )
                        }
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Text(
                                text = safeHeaderTitle,
                                style = MaterialTheme.typography.titleMedium.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 15.5.sp,
                                    fontWeight = FontWeight.Bold
                                ),
                                color = Zinc950,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.weight(1f, fill = false)
                            )
                            Surface(
                                shape = CircleShape,
                                color = accentSoft
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.5.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(5.5.dp)
                                            .clip(CircleShape)
                                            .background(accentColor)
                                    )
                                    Text(
                                        text = "LIVE",
                                        style = MaterialTheme.typography.labelSmall.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 9.5.sp,
                                            fontWeight = FontWeight.Bold,
                                            letterSpacing = 0.5.sp
                                        ),
                                        color = accentColor,
                                        maxLines = 1,
                                        softWrap = false
                                    )
                                }
                            }
                        }
                        Text(
                            text = safeSubtitle,
                            style = MaterialTheme.typography.bodySmall.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 12.sp
                            ),
                            color = Zinc500,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }

                // Touch controls: Mobile/Desktop Viewport, Fit/Pan, Reload VNC, Snapshot, Open External
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Surface(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .clickable(enabled = !isSwitchingViewport) {
                                val nextMobile = !isMobileViewport
                                isMobileViewport = nextMobile
                                isSwitchingViewport = true
                                scope.launch {
                                    val w = if (nextMobile) 430 else 1280
                                    val h = if (nextMobile) 900 else 800
                                    val ok = runCatching {
                                        onSetViewport(if (nextMobile) "mobile" else "desktop", w, h)
                                    }.getOrDefault(false)
                                    isSwitchingViewport = false
                                    if (ok) {
                                        Toast.makeText(
                                            context,
                                            if (nextMobile) "Mobile view (${w}×$h)" else "Desktop view (${w}×$h)",
                                            Toast.LENGTH_SHORT
                                        ).show()
                                    }
                                }
                            }
                            .testTag("watch_live_viewport_toggle"),
                        shape = CircleShape,
                        color = if (isMobileViewport) accentSoft else Color(0xFFF3F3F5)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            if (isSwitchingViewport) {
                                CircularProgressIndicator(
                                    modifier = Modifier.size(15.dp),
                                    strokeWidth = 2.dp,
                                    color = accentColor
                                )
                            } else {
                                Icon(
                                    imageVector = if (isMobileViewport) Icons.Default.Smartphone else Icons.Default.Laptop,
                                    contentDescription = if (isMobileViewport) "Switch to desktop viewport" else "Switch to mobile viewport",
                                    tint = if (isMobileViewport) accentColor else Zinc900,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                    }

                    Surface(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .clickable {
                                fitMode = !fitMode
                                vncLoaded = false
                                vncError = false
                            }
                            .testTag("watch_live_fit_toggle"),
                        shape = CircleShape,
                        color = if (fitMode) Color(0xFFF3F3F5) else accentSoft
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = if (fitMode) Icons.Default.ZoomIn else Icons.Default.FitScreen,
                                contentDescription = if (fitMode) "Switch to zoom & pan" else "Fit desktop to screen",
                                tint = if (fitMode) Zinc900 else accentColor,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }

                    Surface(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .clickable {
                                vncError = false
                                vncLoaded = false
                                if (resolvedVncUrl.isNotBlank()) {
                                    lastLoadedUrl = resolvedVncUrl
                                    webViewRef?.loadUrl(resolvedVncUrl)
                                }
                            }
                            .testTag("watch_live_reload_button"),
                        shape = CircleShape,
                        color = Color(0xFFF3F3F5)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = Icons.Default.Refresh,
                                contentDescription = "Reconnect live view",
                                tint = Zinc900,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }

                    Surface(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .clickable(enabled = !isSnapping) {
                                isSnapping = true
                                scope.launch {
                                    val fresh = runCatching { onFetchCloudScreenshot(true) }.getOrNull()
                                    isSnapping = false
                                    if (!fresh.isNullOrBlank()) {
                                        previewScreenshotUrl = fresh
                                        onScreenshotCaptured(fresh)
                                        Toast.makeText(context, "Snapshot updated", Toast.LENGTH_SHORT).show()
                                    } else {
                                        Toast.makeText(context, "Browser is idle", Toast.LENGTH_SHORT).show()
                                    }
                                }
                            }
                            .testTag("watch_live_snap_button"),
                        shape = CircleShape,
                        color = Color(0xFFF3F3F5)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            if (isSnapping) {
                                CircularProgressIndicator(
                                    modifier = Modifier.size(15.dp),
                                    strokeWidth = 2.dp,
                                    color = accentColor
                                )
                            } else {
                                Icon(
                                    imageVector = Icons.Default.CameraAlt,
                                    contentDescription = "Capture screenshot",
                                    tint = Zinc900,
                                    modifier = Modifier.size(17.dp)
                                )
                            }
                        }
                    }

                    if (resolvedVncUrl.isNotBlank()) {
                        Surface(
                            modifier = Modifier
                                .size(40.dp)
                                .clip(CircleShape)
                                .clickable {
                                    UpiLauncher.launchCustomTab(context, resolvedVncUrl)
                                }
                                .testTag("watch_live_open_external_button"),
                            shape = CircleShape,
                            color = Color(0xFFF3F3F5)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    imageVector = Icons.AutoMirrored.Filled.OpenInNew,
                                    contentDescription = "Open full screen in browser",
                                    tint = Zinc900,
                                    modifier = Modifier.size(17.dp)
                                )
                            }
                        }
                    }
                }
            }

            // Live E2B Cloud Desktop Viewport
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                shape = RoundedCornerShape(24.dp),
                color = Color(0xFF141418),
                border = BorderStroke(1.dp, Color(0xFFE4E4EC)),
                shadowElevation = 2.dp
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .clip(RoundedCornerShape(23.dp))
                        .background(Color(0xFF141418))
                ) {
                    if (resolvedVncUrl.isNotBlank() && !vncError) {
                        AndroidView(
                            modifier = Modifier
                                .fillMaxSize()
                                .testTag("watch_live_vnc_webview"),
                            factory = { ctx ->
                                WebView(ctx).apply {
                                    setLayerType(View.LAYER_TYPE_HARDWARE, null)
                                    setBackgroundColor(android.graphics.Color.parseColor("#141418"))
                                    settings.apply {
                                        javaScriptEnabled = true
                                        domStorageEnabled = true
                                        databaseEnabled = true
                                        loadWithOverviewMode = true
                                        useWideViewPort = true
                                        builtInZoomControls = true
                                        displayZoomControls = false
                                        setSupportZoom(true)
                                        mediaPlaybackRequiresUserGesture = false
                                        mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
                                    }
                                    runCatching {
                                        CookieManager.getInstance().setAcceptCookie(true)
                                        CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
                                    }
                                    webChromeClient = object : WebChromeClient() {
                                        override fun onProgressChanged(view: WebView?, newProgress: Int) {
                                            loadProgress = newProgress
                                            if (newProgress >= 90) vncLoaded = true
                                        }
                                    }
                                    webViewClient = object : WebViewClient() {
                                        override fun onPageFinished(view: WebView?, url: String?) {
                                            vncLoaded = true
                                            // Only hide noVNC side control handle; never alter canvas/body background
                                            view?.evaluateJavascript(
                                                """
                                                (function(){
                                                  try {
                                                    var bar = document.getElementById('noVNC_control_bar_anchor');
                                                    if (bar) bar.style.display = 'none';
                                                  } catch(e) {}
                                                })();
                                                """.trimIndent(),
                                                null
                                            )
                                        }

                                        override fun onReceivedError(
                                            view: WebView?,
                                            request: WebResourceRequest?,
                                            error: WebResourceError?
                                        ) {
                                            if (request?.isForMainFrame == true) {
                                                vncError = true
                                            }
                                        }

                                        override fun shouldOverrideUrlLoading(
                                            view: WebView?,
                                            request: WebResourceRequest?
                                        ): Boolean {
                                            val u = request?.url?.toString().orEmpty()
                                            if (u.startsWith("upi://", ignoreCase = true)) {
                                                UpiLauncher.launchUpiIntent(ctx, u, u)
                                                return true
                                            }
                                            return !(u.startsWith("http://") || u.startsWith("https://"))
                                        }
                                    }
                                    lastLoadedUrl = resolvedVncUrl
                                    loadUrl(resolvedVncUrl)
                                    webViewRef = this
                                }
                            },
                            update = { wv ->
                                webViewRef = wv
                                // Only reload when resolvedVncUrl genuinely changes (e.g. Fit/Zoom toggle),
                                // NEVER compare against wv.url which triggers mid-load WebSocket interrupts!
                                if (resolvedVncUrl.isNotBlank() && resolvedVncUrl != lastLoadedUrl) {
                                    lastLoadedUrl = resolvedVncUrl
                                    wv.loadUrl(resolvedVncUrl)
                                }
                            }
                        )
                    } else if (previewScreenshotUrl.isNotBlank()) {
                        CloudScreenshotImage(
                            source = previewScreenshotUrl,
                            contentDescription = "Latest browser snapshot",
                            contentScale = ContentScale.Fit,
                            modifier = Modifier
                                .fillMaxSize()
                                .background(Color(0xFFF8F8FA))
                        )
                    } else {
                        Column(
                            modifier = Modifier
                                .fillMaxSize()
                                .background(Color(0xFFF8F8FA))
                                .padding(24.dp),
                            verticalArrangement = Arrangement.Center,
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Surface(
                                modifier = Modifier.size(52.dp),
                                shape = CircleShape,
                                color = accentSoft
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        imageVector = Icons.Default.CloudQueue,
                                        contentDescription = null,
                                        tint = accentColor,
                                        modifier = Modifier.size(26.dp)
                                    )
                                }
                            }
                            Spacer(Modifier.height(14.dp))
                            Text(
                                text = if (vncError) "Live stream paused" else "Browser session is idle",
                                style = MaterialTheme.typography.titleMedium.copy(
                                    fontFamily = InterFontFamily,
                                    fontWeight = FontWeight.SemiBold
                                ),
                                color = Zinc950
                            )
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = "Tap Refresh to reconnect, or open the session in your browser.",
                                style = MaterialTheme.typography.bodySmall.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 13.sp,
                                    lineHeight = 18.sp
                                ),
                                color = Zinc500
                            )
                        }
                    }

                    // Subtle connecting indicator pill while noVNC initializes
                    if (resolvedVncUrl.isNotBlank() && !vncLoaded && !vncError) {
                        Surface(
                            modifier = Modifier
                                .align(Alignment.TopCenter)
                                .padding(top = 12.dp),
                            shape = CircleShape,
                            color = Color(0xE6111114),
                            shadowElevation = 3.dp
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                CircularProgressIndicator(
                                    modifier = Modifier.size(12.dp),
                                    strokeWidth = 1.8.dp,
                                    color = WindSurfaceWhite
                                )
                                Text(
                                    text = "Connecting to live stream...",
                                    style = MaterialTheme.typography.labelSmall.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 11.5.sp,
                                        fontWeight = FontWeight.Medium
                                    ),
                                    color = WindSurfaceWhite
                                )
                            }
                        }
                    }

                    if (loadProgress in 1..99) {
                        LinearProgressIndicator(
                            progress = { loadProgress / 100f },
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(2.5.dp)
                                .align(Alignment.TopCenter),
                            color = accentColor,
                            trackColor = Color.Transparent
                        )
                    }
                }
            }

            // Compact Collapsible Activity Footer
            if (steps.isNotEmpty()) {
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .clickable { logsExpanded = !logsExpanded },
                    shape = RoundedCornerShape(16.dp),
                    color = Color(0xFFF4F4F7)
                ) {
                    Column(modifier = Modifier.padding(horizontal = 13.dp, vertical = 9.dp)) {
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
                                    tint = accentColor,
                                    modifier = Modifier.size(15.dp)
                                )
                                Text(
                                    text = "Activity · ${steps.size} steps",
                                    style = MaterialTheme.typography.labelLarge.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.SemiBold
                                    ),
                                    color = Zinc900
                                )
                            }
                            Icon(
                                imageVector = if (logsExpanded) Icons.Default.ExpandLess else Icons.Default.ExpandMore,
                                contentDescription = if (logsExpanded) "Hide log" else "Show log",
                                tint = Zinc500,
                                modifier = Modifier.size(18.dp)
                            )
                        }

                        AnimatedVisibility(visible = logsExpanded) {
                            Column(
                                modifier = Modifier.padding(top = 8.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                steps.takeLast(5).forEach { st ->
                                    Row(
                                        verticalAlignment = Alignment.Top,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.CheckCircle,
                                            contentDescription = null,
                                            tint = accentColor,
                                            modifier = Modifier
                                                .padding(top = 2.dp)
                                                .size(13.dp)
                                        )
                                        Text(
                                            text = st.title,
                                            style = MaterialTheme.typography.labelMedium.copy(
                                                fontFamily = InterFontFamily,
                                                fontSize = 12.5.sp
                                            ),
                                            color = Zinc900,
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
        }
    }
}

/**
 * Minimal swipe-down Task Activity Modal Bottom Sheet.
 * Opened by tapping the 3-dot loading pill while a task is running, or by tapping the
 * tiny subtle steps icon beneath a completed assistant message.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TaskStepsActivitySheet(
    steps: List<AgentStepItem>,
    isRunning: Boolean,
    latestStatus: String = "",
    accentSoft: Color = WindPinkSoft,
    accentColor: Color = SeatSelectedPink,
    onDismiss: () -> Unit
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val infinite = rememberInfiniteTransition(label = "step_pulse")
    val pulseAlpha by infinite.animateFloat(
        initialValue = 0.30f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 680, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "pulse_alpha"
    )

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp),
        containerColor = WindSurfaceWhite,
        scrimColor = Color.Black.copy(alpha = 0.24f),
        dragHandle = {
            Box(
                modifier = Modifier
                    .padding(top = 12.dp, bottom = 6.dp)
                    .width(36.dp)
                    .height(4.dp)
                    .clip(CircleShape)
                    .background(Color(0xFFDCDCE2))
            )
        },
        contentWindowInsets = { WindowInsets(0, 0, 0, 0) }
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 190.dp, max = 520.dp)
                .navigationBarsPadding()
                .padding(horizontal = 22.dp)
                .padding(bottom = 22.dp)
                .testTag("task_steps_activity_sheet")
        ) {
            // Minimal airy header: Title + subtle status dot + clean close icon
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 2.dp, bottom = 14.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = "Activity",
                        style = MaterialTheme.typography.titleMedium.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 17.sp,
                            fontWeight = FontWeight.SemiBold,
                            letterSpacing = (-0.25).sp
                        ),
                        color = Zinc950
                    )
                    if (isRunning) {
                        Box(
                            modifier = Modifier
                                .size(7.dp)
                                .alpha(pulseAlpha)
                                .clip(CircleShape)
                                .background(accentColor)
                        )
                        Text(
                            text = "Working",
                            style = MaterialTheme.typography.bodySmall.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Medium
                            ),
                            color = accentColor
                        )
                    } else if (steps.isNotEmpty()) {
                        Text(
                            text = "· ${steps.size} ${if (steps.size == 1) "step" else "steps"}",
                            style = MaterialTheme.typography.bodySmall.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 13.sp
                            ),
                            color = Zinc500
                        )
                    }
                }

                Box(
                    modifier = Modifier
                        .size(36.dp)
                        .clip(CircleShape)
                        .clickable(onClick = onDismiss)
                        .testTag("task_steps_sheet_close"),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = Icons.Default.Close,
                        contentDescription = "Close activity",
                        tint = Color(0xFF71717A),
                        modifier = Modifier.size(18.dp)
                    )
                }
            }

            HorizontalDivider(color = Color(0xFFF2F2F6), thickness = 0.75.dp)

            Spacer(Modifier.height(14.dp))

            if (steps.isEmpty()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(18.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        if (isRunning) {
                            Box(
                                modifier = Modifier
                                    .size(9.dp)
                                    .alpha(pulseAlpha)
                                    .clip(CircleShape)
                                    .background(accentColor)
                            )
                        } else {
                            Icon(
                                imageVector = Icons.Default.CheckCircle,
                                contentDescription = null,
                                tint = Emerald500,
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    }
                    Text(
                        text = if (isRunning) {
                            latestStatus.ifBlank { "Thinking..." }
                        } else {
                            "Completed"
                        },
                        style = MaterialTheme.typography.bodyMedium.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Medium
                        ),
                        color = Zinc900
                    )
                }
            } else {
                LazyColumn(
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f, fill = false),
                    contentPadding = PaddingValues(bottom = 6.dp)
                ) {
                    itemsIndexed(steps, key = { idx, st -> "${st.id}_$idx" }) { idx, step ->
                        val isStepActive = isRunning && (step.status == "running" || idx == steps.lastIndex)
                        val isError = step.status == "error"
                        val isLast = idx == steps.lastIndex
                        val safeDetail = step.detail.takeIf {
                            it.isNotBlank() && !WindfaceGuardrails.isInternalInfraUrl(it)
                        }.orEmpty()

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.Top,
                            horizontalArrangement = Arrangement.spacedBy(13.dp)
                        ) {
                            // Vertical timeline rail + clean status node
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                modifier = Modifier.width(18.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .padding(top = 2.dp)
                                        .size(18.dp),
                                    contentAlignment = Alignment.Center
                                ) {
                                    when {
                                        isError -> Icon(
                                            imageVector = Icons.Default.ErrorOutline,
                                            contentDescription = "Failed",
                                            tint = Rose600,
                                            modifier = Modifier.size(16.dp)
                                        )
                                        isStepActive -> Box(
                                            modifier = Modifier
                                                .size(16.dp)
                                                .clip(CircleShape)
                                                .background(accentSoft),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Box(
                                                modifier = Modifier
                                                    .size(7.5.dp)
                                                    .alpha(pulseAlpha)
                                                    .clip(CircleShape)
                                                    .background(accentColor)
                                            )
                                        }
                                        else -> Icon(
                                            imageVector = Icons.Default.CheckCircle,
                                            contentDescription = "Completed",
                                            tint = Emerald500,
                                            modifier = Modifier.size(15.dp)
                                        )
                                    }
                                }
                                if (!isLast) {
                                    Box(
                                        modifier = Modifier
                                            .padding(vertical = 3.dp)
                                            .width(1.5.dp)
                                            .height(if (safeDetail.isNotBlank()) 32.dp else 18.dp)
                                            .background(Color(0xFFECECF2))
                                    )
                                }
                            }

                            // Clean typography directly on white — zero nested cards or redundant badges
                            Column(
                                modifier = Modifier
                                    .weight(1f)
                                    .padding(bottom = if (isLast) 4.dp else 14.dp),
                                verticalArrangement = Arrangement.spacedBy(2.dp)
                            ) {
                                Text(
                                    text = step.title,
                                    style = MaterialTheme.typography.bodyMedium.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 14.sp,
                                        fontWeight = if (isStepActive) FontWeight.SemiBold else FontWeight.Medium,
                                        lineHeight = 19.sp
                                    ),
                                    color = if (isStepActive) Zinc950 else Color(0xFF27272A)
                                )
                                if (safeDetail.isNotBlank()) {
                                    Text(
                                        text = safeDetail,
                                        style = MaterialTheme.typography.bodySmall.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 12.5.sp,
                                            lineHeight = 17.sp
                                        ),
                                        color = Zinc500,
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
    }
}

/**
 * Fullscreen pinch-to-zoom screenshot lightbox so Blinkit & Jio page captures can be
 * viewed at full resolution just like the web dashboard.
 */
@Composable
fun FullscreenScreenshotDialog(
    source: String,
    bitmap: Bitmap? = null,
    title: String = "",
    onReply: (() -> Unit)? = null,
    onCopy: (() -> Unit)? = null,
    onSelectText: (() -> Unit)? = null,
    onOpenActivity: (() -> Unit)? = null,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    var scale by remember { mutableFloatStateOf(1f) }
    var offset by remember { mutableStateOf(Offset.Zero) }
    var showOverflowMenu by remember { mutableStateOf(false) }

    val transformState = rememberTransformableState { zoomChange, panChange, _ ->
        val nextScale = (scale * zoomChange).coerceIn(1f, 4f)
        scale = nextScale
        offset = if (nextScale > 1.01f) {
            offset + panChange
        } else {
            Offset.Zero
        }
    }

    fun shareScreenshotImage() {
        runCatching {
            val capturesDir = File(context.cacheDir, "captures").apply { mkdirs() }
            val outFile = File(capturesDir, "windface_screenshot_${System.currentTimeMillis()}.png")
            var wroteImage = false

            if (bitmap != null) {
                outFile.outputStream().use { fos ->
                    wroteImage = bitmap.compress(Bitmap.CompressFormat.PNG, 100, fos)
                }
            } else if (source.startsWith("data:image/", ignoreCase = true)) {
                val base64Part = source.substringAfter("base64,", "").trim()
                if (base64Part.isNotBlank()) {
                    val bytes = Base64.decode(base64Part, Base64.DEFAULT)
                    if (bytes.isNotEmpty()) {
                        outFile.writeBytes(bytes)
                        wroteImage = true
                    }
                }
            } else if (source.startsWith("file://")) {
                val path = Uri.parse(source).path
                if (!path.isNullOrBlank()) {
                    val srcFile = File(path)
                    if (srcFile.exists()) {
                        srcFile.copyTo(outFile, overwrite = true)
                        wroteImage = true
                    }
                }
            }

            if (wroteImage && outFile.exists()) {
                val contentUri = FileProvider.getUriForFile(
                    context,
                    "${context.packageName}.fileprovider",
                    outFile
                )
                val shareIntent = Intent(Intent.ACTION_SEND).apply {
                    type = "image/png"
                    putExtra(Intent.EXTRA_STREAM, contentUri)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                context.startActivity(Intent.createChooser(shareIntent, "Share image"))
            } else if (source.startsWith("http://") || source.startsWith("https://")) {
                val shareIntent = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_TEXT, source)
                }
                context.startActivity(Intent.createChooser(shareIntent, "Share image"))
            } else {
                Toast.makeText(context, "Unable to share image", Toast.LENGTH_SHORT).show()
            }
        }.onFailure {
            Toast.makeText(context, "Unable to share image", Toast.LENGTH_SHORT).show()
        }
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
                .background(Color(0xFFF8F8FA))
                .pointerInput(Unit) {
                    detectTapGestures(
                        onDoubleTap = {
                            if (scale > 1.2f) {
                                scale = 1f
                                offset = Offset.Zero
                            } else {
                                scale = 2.2f
                            }
                        }
                    )
                }
                .transformable(state = transformState)
                .testTag("fullscreen_screenshot_dialog")
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .graphicsLayer(
                        scaleX = scale,
                        scaleY = scale,
                        translationX = offset.x,
                        translationY = offset.y
                    ),
                contentAlignment = Alignment.Center
            ) {
                if (bitmap != null) {
                    Image(
                        bitmap = bitmap.asImageBitmap(),
                        contentDescription = "Fullscreen screenshot",
                        contentScale = ContentScale.Fit,
                        modifier = Modifier.fillMaxSize()
                    )
                } else {
                    CloudScreenshotImage(
                        source = source,
                        contentDescription = "Fullscreen screenshot",
                        contentScale = ContentScale.Fit,
                        modifier = Modifier.fillMaxSize()
                    )
                }
            }

            // Light Top Bar: Close on Top-Left, Three-Dot Menu + Share on Top-Right
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .statusBarsPadding()
                    .padding(horizontal = 16.dp, vertical = 14.dp)
                    .align(Alignment.TopCenter),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    modifier = Modifier
                        .size(48.dp)
                        .clip(CircleShape)
                        .clickable(onClick = onDismiss)
                        .testTag("fullscreen_screenshot_close"),
                    shape = CircleShape,
                    color = WindSurfaceWhite,
                    border = BorderStroke(0.75.dp, Color(0xFFE6E6EC)),
                    shadowElevation = 2.dp
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = Icons.Default.Close,
                            contentDescription = "Close fullscreen preview",
                            tint = Zinc900,
                            modifier = Modifier.size(20.dp)
                        )
                    }
                }

                Row(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box {
                        Surface(
                            modifier = Modifier
                                .size(48.dp)
                                .clip(CircleShape)
                                .clickable { showOverflowMenu = true }
                                .testTag("fullscreen_screenshot_more"),
                        shape = CircleShape,
                        color = WindSurfaceWhite,
                        border = BorderStroke(0.75.dp, Color(0xFFE6E6EC)),
                        shadowElevation = 2.dp
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = Icons.Default.MoreVert,
                                contentDescription = "More options",
                                tint = Zinc900,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                    }

                    DropdownMenu(
                        expanded = showOverflowMenu,
                        onDismissRequest = { showOverflowMenu = false },
                        containerColor = WindSurfaceWhite,
                        shape = RoundedCornerShape(20.dp),
                        shadowElevation = 10.dp,
                        border = BorderStroke(0.5.dp, Color(0xFFEAEAEF)),
                        modifier = Modifier
                            .widthIn(min = 180.dp)
                            .testTag("fullscreen_screenshot_menu")
                    ) {
                        if (onReply != null) {
                            DropdownMenuItem(
                                text = {
                                    Text(
                                        text = "Reply",
                                        style = MaterialTheme.typography.bodyMedium.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 15.sp
                                        ),
                                        color = Color(0xFF111113)
                                    )
                                },
                                leadingIcon = {
                                    Icon(
                                        imageVector = Icons.AutoMirrored.Filled.Reply,
                                        contentDescription = null,
                                        tint = Color(0xFF18181B),
                                        modifier = Modifier.size(19.dp)
                                    )
                                },
                                onClick = {
                                    showOverflowMenu = false
                                    onDismiss()
                                    onReply()
                                },
                                modifier = Modifier.testTag("fullscreen_menu_reply")
                            )
                        }
                        if (onCopy != null) {
                            DropdownMenuItem(
                                text = {
                                    Text(
                                        text = "Copy",
                                        style = MaterialTheme.typography.bodyMedium.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 15.sp
                                        ),
                                        color = Color(0xFF111113)
                                    )
                                },
                                leadingIcon = {
                                    Icon(
                                        imageVector = Icons.Outlined.ContentCopy,
                                        contentDescription = null,
                                        tint = Color(0xFF18181B),
                                        modifier = Modifier.size(19.dp)
                                    )
                                },
                                onClick = {
                                    showOverflowMenu = false
                                    onCopy()
                                },
                                modifier = Modifier.testTag("fullscreen_menu_copy")
                            )
                        }
                        if (onSelectText != null) {
                            DropdownMenuItem(
                                text = {
                                    Text(
                                        text = "Select",
                                        style = MaterialTheme.typography.bodyMedium.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 15.sp
                                        ),
                                        color = Color(0xFF111113)
                                    )
                                },
                                leadingIcon = {
                                    Icon(
                                        imageVector = Icons.Outlined.Crop,
                                        contentDescription = null,
                                        tint = Color(0xFF18181B),
                                        modifier = Modifier.size(19.dp)
                                    )
                                },
                                onClick = {
                                    showOverflowMenu = false
                                    onDismiss()
                                    onSelectText()
                                },
                                modifier = Modifier.testTag("fullscreen_menu_select")
                            )
                        }
                        DropdownMenuItem(
                            text = {
                                Text(
                                    text = "Share",
                                    style = MaterialTheme.typography.bodyMedium.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 15.sp
                                    ),
                                    color = Color(0xFF111113)
                                )
                            },
                            leadingIcon = {
                                Icon(
                                    imageVector = Icons.Outlined.Share,
                                    contentDescription = null,
                                    tint = Color(0xFF18181B),
                                    modifier = Modifier.size(19.dp)
                                )
                            },
                            onClick = {
                                showOverflowMenu = false
                                shareScreenshotImage()
                            },
                            modifier = Modifier.testTag("fullscreen_menu_share")
                        )
                        if (onOpenActivity != null) {
                            DropdownMenuItem(
                                text = {
                                    Text(
                                        text = "Activity",
                                        style = MaterialTheme.typography.bodyMedium.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 15.sp
                                        ),
                                        color = Color(0xFF111113)
                                    )
                                },
                                leadingIcon = {
                                    Icon(
                                        imageVector = Icons.Outlined.FormatListBulleted,
                                        contentDescription = null,
                                        tint = Color(0xFF18181B),
                                        modifier = Modifier.size(19.dp)
                                    )
                                },
                                onClick = {
                                    showOverflowMenu = false
                                    onDismiss()
                                    onOpenActivity()
                                },
                                modifier = Modifier.testTag("fullscreen_menu_activity")
                            )
                        }
                    }
                    }

                    Surface(
                        modifier = Modifier
                            .size(48.dp)
                            .clip(CircleShape)
                            .clickable { shareScreenshotImage() }
                            .testTag("fullscreen_screenshot_share"),
                        shape = CircleShape,
                        color = WindSurfaceWhite,
                        border = BorderStroke(0.75.dp, Color(0xFFE6E6EC)),
                        shadowElevation = 2.dp
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = Icons.Outlined.Share,
                                contentDescription = "Share image",
                                tint = Zinc900,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                    }
                }
            }

            // Light Bottom Bar: Subtle Zoom Hint Centered
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .align(Alignment.BottomCenter)
                    .navigationBarsPadding()
                    .padding(horizontal = 16.dp, vertical = 18.dp)
            ) {
                Surface(
                    modifier = Modifier.align(Alignment.Center),
                    shape = CircleShape,
                    color = WindSurfaceWhite.copy(alpha = 0.94f),
                    border = BorderStroke(0.75.dp, Color(0xFFE6E6EC)),
                    shadowElevation = 1.dp
                ) {
                    Text(
                        text = if (scale > 1.05f) "Double-tap to reset zoom" else "Pinch or double-tap to zoom",
                        style = MaterialTheme.typography.labelSmall.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 11.5.sp
                        ),
                        color = Zinc500,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    )
                }
            }
        }
    }
}

/**
 * Synchronously determines the natural width/height aspect ratio for an in-memory [Bitmap],
 * `data:image/...` base64 URI, or `file://` screenshot without allocating full pixel memory.
 */
fun resolveLocalScreenshotAspectRatio(source: String, bitmap: Bitmap? = null): Float? {
    if (bitmap != null && bitmap.width > 0 && bitmap.height > 0) {
        return bitmap.width.toFloat() / bitmap.height.toFloat()
    }
    return runCatching {
        when {
            source.startsWith("data:image/", ignoreCase = true) -> {
                val base64Part = source.substringAfter("base64,", "").trim()
                if (base64Part.isBlank()) return@runCatching null
                val bytes = Base64.decode(base64Part, Base64.DEFAULT)
                val opts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                BitmapFactory.decodeByteArray(bytes, 0, bytes.size, opts)
                if (opts.outWidth > 0 && opts.outHeight > 0) {
                    opts.outWidth.toFloat() / opts.outHeight.toFloat()
                } else null
            }
            source.startsWith("file://") -> {
                val path = Uri.parse(source).path ?: return@runCatching null
                val opts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                BitmapFactory.decodeFile(path, opts)
                if (opts.outWidth > 0 && opts.outHeight > 0) {
                    opts.outWidth.toFloat() / opts.outHeight.toFloat()
                } else null
            }
            else -> null
        }
    }.getOrNull()
}

/**
 * Universal screenshot renderer supporting base64 `data:image/...` URIs (which Coil does not
 * decode natively), `file://` local captures, and `http(s)://` URLs.
 */
@Composable
fun CloudScreenshotImage(
    source: String,
    contentDescription: String,
    contentScale: ContentScale = ContentScale.Fit,
    modifier: Modifier = Modifier,
    onAspectRatioResolved: ((Float) -> Unit)? = null
) {
    if (source.startsWith("data:image/", ignoreCase = true)) {
        val decoded: Bitmap? = remember(source) {
            runCatching {
                val base64Part = source.substringAfter("base64,", "").trim()
                if (base64Part.isBlank()) return@runCatching null
                val bytes = Base64.decode(base64Part, Base64.DEFAULT)
                BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
            }.getOrNull()
        }
        LaunchedEffect(decoded) {
            if (decoded != null && decoded.width > 0 && decoded.height > 0) {
                onAspectRatioResolved?.invoke(decoded.width.toFloat() / decoded.height.toFloat())
            }
        }
        if (decoded != null) {
            Image(
                bitmap = decoded.asImageBitmap(),
                contentDescription = contentDescription,
                contentScale = contentScale,
                modifier = modifier
            )
        }
    } else {
        val imageModel: Any = remember(source) {
            if (source.startsWith("file://")) {
                Uri.parse(source).path?.let { File(it) } ?: source
            } else {
                source
            }
        }
        AsyncImage(
            model = imageModel,
            contentDescription = contentDescription,
            contentScale = contentScale,
            onSuccess = { success ->
                val drawable = success.result.drawable
                if (drawable.intrinsicWidth > 0 && drawable.intrinsicHeight > 0) {
                    onAspectRatioResolved?.invoke(
                        drawable.intrinsicWidth.toFloat() / drawable.intrinsicHeight.toFloat()
                    )
                }
            },
            modifier = modifier
        )
    }
}

/**
 * Windface-styled minimalist Checkout Fee Breakdown Card.
 * Displays itemized checkout fees, soft-mint savings badges for removed unsolicited extras,
 * and a bold tabular Total Payable row matching Windface's airy white surface language.
 */
@Composable
fun CheckoutBreakdownCard(
    breakdown: CheckoutBreakdownPayload,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier
            .fillMaxWidth()
            .testTag("checkout_breakdown_card"),
        shape = RoundedCornerShape(22.dp),
        color = WindSurfaceWhite,
        border = BorderStroke(0.75.dp, Color(0xFFECECF2)),
        shadowElevation = 0.5.dp
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 15.dp, vertical = 14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            // Header row: Checkout summary + Merchant pill
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(7.dp)
                ) {
                    Icon(
                        imageVector = Icons.Outlined.ReceiptLong,
                        contentDescription = null,
                        tint = Zinc900,
                        modifier = Modifier.size(16.dp)
                    )
                    Text(
                        text = "Checkout summary",
                        style = MaterialTheme.typography.titleSmall.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.SemiBold,
                            letterSpacing = (-0.15).sp
                        ),
                        color = Zinc950
                    )
                }
                if (breakdown.merchantName.isNotBlank()) {
                    Surface(
                        shape = CircleShape,
                        color = Color(0xFFF3F3F6)
                    ) {
                        Text(
                            text = breakdown.merchantName,
                            style = MaterialTheme.typography.labelSmall.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Medium
                            ),
                            color = Zinc500,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.padding(horizontal = 9.dp, vertical = 3.dp)
                        )
                    }
                }
            }

            // Soft-mint highlight badge for removed unsolicited extras / savings
            if (breakdown.removedExtras.isNotEmpty() || breakdown.totalSavings.isNotBlank()) {
                val savingsText = buildString {
                    if (breakdown.removedExtras.isNotEmpty()) {
                        append("Removed ")
                        append(breakdown.removedExtras.take(2).joinToString(" & "))
                    } else {
                        append("Extra charges saved")
                    }
                    if (breakdown.totalSavings.isNotBlank()) {
                        append(" · Saved ₹")
                        append(breakdown.totalSavings)
                    }
                }
                Surface(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                    color = WindMintBg
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(7.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.CheckCircle,
                            contentDescription = null,
                            tint = WindMintInk,
                            modifier = Modifier.size(14.dp)
                        )
                        Text(
                            text = savingsText,
                            style = MaterialTheme.typography.labelMedium.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold
                            ),
                            color = WindMintInk,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }

            // Itemized fee rows
            if (breakdown.lines.isNotEmpty()) {
                Column(verticalArrangement = Arrangement.spacedBy(7.dp)) {
                    breakdown.lines.forEach { line ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = line.label,
                                style = MaterialTheme.typography.bodySmall.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 13.5.sp
                                ),
                                color = if (line.isDiscount) WindMintInk else Zinc500,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier
                                    .weight(1f)
                                    .padding(end = 12.dp)
                            )
                            Text(
                                text = line.amount,
                                style = MaterialTheme.typography.bodySmall.copy(
                                    fontFamily = JetBrainsMonoFamily,
                                    fontSize = 13.sp,
                                    fontWeight = if (line.isDiscount) FontWeight.SemiBold else FontWeight.Medium
                                ),
                                color = if (line.isDiscount || line.amount.equals("FREE", ignoreCase = true)) WindMintInk else Zinc900
                            )
                        }
                    }
                }
            }

            // Bold Final Total Payable Row
            if (breakdown.totalPayable.isNotBlank()) {
                HorizontalDivider(
                    color = Color(0xFFF0F0F5),
                    thickness = 0.75.dp
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Total payable",
                        style = MaterialTheme.typography.titleSmall.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 14.5.sp,
                            fontWeight = FontWeight.Bold
                        ),
                        color = Zinc950
                    )
                    Text(
                        text = "₹${breakdown.totalPayable}",
                        style = MaterialTheme.typography.titleMedium.copy(
                            fontFamily = JetBrainsMonoFamily,
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold
                        ),
                        color = Zinc950
                    )
                }
            }
        }
    }
}
