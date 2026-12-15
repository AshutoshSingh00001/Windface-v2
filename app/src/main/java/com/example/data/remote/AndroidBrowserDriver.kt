package com.example.data.remote

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import com.example.data.local.WindfaceJson
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.io.File
import java.io.FileOutputStream
import java.lang.ref.WeakReference

data class BrowserDomElement(
    val id: String,
    val tag: String,
    val type: String,
    val text: String,
    val placeholder: String,
    val href: String
)

data class BrowserPageSnapshot(
    val ok: Boolean,
    val url: String,
    val title: String,
    val visibleText: String,
    val elements: List<BrowserDomElement>
) {
    fun toPromptSummary(): String = buildString {
        appendLine("URL: $url")
        appendLine("Title: $title")
        if (visibleText.isNotBlank()) {
            appendLine("--- Visible Text ---")
            appendLine(visibleText.take(2200))
        }
        if (elements.isNotEmpty()) {
            appendLine("--- Interactive Elements ---")
            elements.take(30).forEach { el ->
                val label = el.text.ifBlank { el.placeholder }.ifBlank { el.href.take(40) }.take(60)
                appendLine("[${el.id}] <${el.tag}${if (el.type.isNotBlank()) " type=${el.type}" else ""}> $label")
            }
        }
    }
}

/**
 * Playwright-compatible interactive Chromium WebView driver running natively on Android.
 * Uses the device's real Chromium WebView attached behind the Compose UI hierarchy so
 * pages render at full 1080×1520 GPU resolution with real cookies, JS hydration,
 * DOM inspection, clicking, typing, scrolling, and crisp PNG screenshot capture.
 */
@SuppressLint("SetJavaScriptEnabled")
class AndroidBrowserDriver(private val appContext: Context) {

    private val mutex = Mutex()
    private val mainHandler = Handler(Looper.getMainLooper())
    private var activityRef: WeakReference<Activity>? = null
    private var hostContainer: FrameLayout? = null
    private var liveHostContainer: FrameLayout? = null
    private var sharedWebView: WebView? = null
    private var pageLoadDeferred: CompletableDeferred<Unit>? = null
    private var lastLoadedUrl: String = ""
    @Volatile
    private var liveUrlListener: ((String) -> Unit)? = null
    @Volatile
    private var liveProgressListener: ((Int) -> Unit)? = null

    fun attachActivity(activity: Activity) {
        activityRef = WeakReference(activity)
        mainHandler.post {
            if (liveHostContainer == null) {
                ensureWebViewAttached(activity)
            }
        }
    }

    fun detachActivity(activity: Activity) {
        if (activityRef?.get() === activity) {
            mainHandler.post {
                val parent = hostContainer?.parent as? ViewGroup
                parent?.removeView(hostContainer)
                hostContainer = null
            }
            activityRef = null
        }
    }

    fun currentUrl(): String = lastLoadedUrl

    /**
     * Moves the live agent WebView directly into the Watch Live phone-mode viewport so the user
     * can control the exact browser session (cookies, login, cart, scroll) like VNC.
     */
    fun attachToLiveViewport(
        targetContainer: FrameLayout,
        fallbackUrl: String,
        onUrlChanged: (String) -> Unit,
        onProgressChanged: (Int) -> Unit
    ): WebView {
        liveHostContainer = targetContainer
        liveUrlListener = onUrlChanged
        liveProgressListener = onProgressChanged

        val wv = ensureWebViewCreated()
        wv.isClickable = true
        wv.isFocusable = true
        wv.isFocusableInTouchMode = true
        wv.settings.builtInZoomControls = true
        wv.settings.displayZoomControls = false

        if (wv.parent !== targetContainer) {
            (wv.parent as? ViewGroup)?.removeView(wv)
            targetContainer.removeAllViews()
            targetContainer.addView(
                wv,
                FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
                )
            )
        }
        wv.onResume()

        val activeUrl = wv.url?.trim().orEmpty()
        val hasActiveHttp = activeUrl.startsWith("http://", ignoreCase = true) ||
            activeUrl.startsWith("https://", ignoreCase = true)
        val desiredClean = fallbackUrl.trim()
        val desiredHost = runCatching { android.net.Uri.parse(desiredClean).host?.removePrefix("www.") }.getOrNull().orEmpty()
        val activeHost = runCatching { android.net.Uri.parse(activeUrl).host?.removePrefix("www.") }.getOrNull().orEmpty()

        if (desiredClean.startsWith("http://", ignoreCase = true) || desiredClean.startsWith("https://", ignoreCase = true)) {
            if (!hasActiveHttp || (desiredHost.isNotBlank() && !activeHost.equals(desiredHost, ignoreCase = true))) {
                wv.loadUrl(desiredClean)
            } else {
                onUrlChanged(activeUrl)
                onProgressChanged(100)
            }
        } else if (hasActiveHttp) {
            onUrlChanged(activeUrl)
            onProgressChanged(100)
        }
        return wv
    }

    /**
     * Seamlessly returns the live agent WebView back behind the Compose hierarchy when Watch Live closes,
     * preserving the exact page, login session, and cookies for the agent's next step.
     */
    fun detachFromLiveViewport(targetContainer: FrameLayout) {
        if (liveHostContainer === targetContainer) {
            liveHostContainer = null
            liveUrlListener = null
            liveProgressListener = null
            val wv = sharedWebView
            if (wv != null && wv.parent === targetContainer) {
                targetContainer.removeView(wv)
                ensureWebViewAttached()
            }
        }
    }

    fun goBackInLiveViewport() {
        mainHandler.post {
            val wv = sharedWebView ?: return@post
            if (wv.canGoBack()) wv.goBack()
        }
    }

    fun reloadLiveViewport() {
        mainHandler.post {
            sharedWebView?.reload()
        }
    }

    fun captureLiveBitmapNow(): Bitmap? {
        val wv = sharedWebView ?: return null
        if (wv.width <= 0 || wv.height <= 0) return null
        return runCatching {
            val bmp = Bitmap.createBitmap(wv.width, wv.height, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bmp)
            canvas.drawColor(android.graphics.Color.WHITE)
            wv.draw(canvas)
            bmp
        }.getOrNull()
    }

    private fun ensureWebViewCreated(): WebView {
        return sharedWebView ?: WebView(appContext).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.loadsImagesAutomatically = true
            settings.loadWithOverviewMode = true
            settings.useWideViewPort = true
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            settings.userAgentString =
                "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"

            runCatching {
                CookieManager.getInstance().setAcceptCookie(true)
                CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
            }

            webChromeClient = object : WebChromeClient() {
                override fun onProgressChanged(view: WebView?, newProgress: Int) {
                    super.onProgressChanged(view, newProgress)
                    liveProgressListener?.invoke(newProgress)
                }
            }
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                    val u = request?.url?.toString().orEmpty()
                    if (u.startsWith("http://") || u.startsWith("https://")) {
                        return false
                    }
                    if (liveHostContainer != null && u.startsWith("upi://", ignoreCase = true)) {
                        com.example.util.UpiLauncher.launchUpiIntent(appContext, u, u)
                        return true
                    }
                    // Block custom deep-link redirects like intent:// or flipkart:// during navigation
                    return true
                }

                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    if (!url.isNullOrBlank() && !url.equals("about:blank", ignoreCase = true)) {
                        lastLoadedUrl = url
                        liveUrlListener?.invoke(url)
                    }
                    liveProgressListener?.invoke(100)
                    pageLoadDeferred?.complete(Unit)
                }

                override fun doUpdateVisitedHistory(view: WebView?, url: String?, isReload: Boolean) {
                    super.doUpdateVisitedHistory(view, url, isReload)
                    if (!url.isNullOrBlank() && !url.equals("about:blank", ignoreCase = true)) {
                        lastLoadedUrl = url
                        liveUrlListener?.invoke(url)
                    }
                }
            }
            sharedWebView = this
        }
    }

    private fun ensureWebViewAttached(activityOverride: Activity? = activityRef?.get()): WebView {
        val wv = ensureWebViewCreated()
        // If user is currently watching & controlling the live viewport, keep it attached there!
        if (liveHostContainer != null) {
            return wv
        }

        if (activityOverride != null && !activityOverride.isFinishing && !activityOverride.isDestroyed) {
            val contentRoot = activityOverride.findViewById<ViewGroup>(android.R.id.content)
            if (contentRoot != null) {
                val container = hostContainer ?: FrameLayout(appContext).apply {
                    isClickable = false
                    isFocusable = false
                    importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
                    hostContainer = this
                }
                if (wv.parent !== container) {
                    (wv.parent as? ViewGroup)?.removeView(wv)
                    container.addView(
                        wv,
                        FrameLayout.LayoutParams(
                            FrameLayout.LayoutParams.MATCH_PARENT,
                            FrameLayout.LayoutParams.MATCH_PARENT
                        )
                    )
                }
                if (container.parent !== contentRoot) {
                    (container.parent as? ViewGroup)?.removeView(container)
                    // Insert at index 0 behind the opaque ComposeView so it renders full GPU tiles invisibly
                    contentRoot.addView(
                        container,
                        0,
                        ViewGroup.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.MATCH_PARENT
                        )
                    )
                }
            }
        } else if (wv.width == 0 || wv.height == 0) {
            val wSpec = View.MeasureSpec.makeMeasureSpec(1080, View.MeasureSpec.EXACTLY)
            val hSpec = View.MeasureSpec.makeMeasureSpec(1520, View.MeasureSpec.EXACTLY)
            wv.measure(wSpec, hSpec)
            wv.layout(0, 0, 1080, 1520)
        }

        return wv
    }

    suspend fun navigate(url: String): BrowserPageSnapshot = mutex.withLock {
        val target = if (url.startsWith("http://") || url.startsWith("https://")) url else "https://$url"
        val loadSignal = CompletableDeferred<Unit>()
        withContext(Dispatchers.Main) {
            val wv = ensureWebViewAttached()
            pageLoadDeferred = loadSignal
            wv.onResume()
            wv.loadUrl(target)
        }
        withTimeoutOrNull(12_000L) { loadSignal.await() }
        // Allow JS frameworks & images to paint after DOM finish
        delay(1_800L)
        withContext(Dispatchers.Main) {
            val wv = ensureWebViewAttached()
            awaitVisualCommit(wv)
        }
        extractSnapshotInternal()
    }

    suspend fun getPageSnapshot(): BrowserPageSnapshot = mutex.withLock {
        extractSnapshotInternal()
    }

    suspend fun clickElement(targetIdOrText: String): BrowserPageSnapshot = mutex.withLock {
        val escaped = escapeJsString(targetIdOrText)
        val script = """
            (function() {
              var q = "$escaped";
              var el = document.querySelector('[data-wf-id="' + q + '"]');
              if (!el) {
                try { el = document.querySelector(q); } catch(e) {}
              }
              if (!el) {
                var lower = q.toLowerCase();
                var all = document.querySelectorAll('a,button,input,select,[role="button"],[role="link"]');
                for (var i = 0; i < all.length; i++) {
                  var txt = (all[i].innerText || all[i].value || all[i].getAttribute('aria-label') || '').trim().toLowerCase();
                  if (txt.indexOf(lower) !== -1) { el = all[i]; break; }
                }
              }
              if (!el) return "NOT_FOUND";
              el.scrollIntoView({block: 'center', behavior: 'instant'});
              el.click();
              return "CLICKED:" + (el.tagName || '');
            })();
        """.trimIndent()
        val loadSignal = CompletableDeferred<Unit>()
        withContext(Dispatchers.Main) {
            val wv = ensureWebViewAttached()
            pageLoadDeferred = loadSignal
            evalJsAwait(wv, script)
        }
        withTimeoutOrNull(4_500L) { loadSignal.await() }
        delay(1_200L)
        extractSnapshotInternal()
    }

    suspend fun typeText(targetIdOrSelector: String, text: String, submitEnter: Boolean = true): BrowserPageSnapshot =
        mutex.withLock {
            val escapedTarget = escapeJsString(targetIdOrSelector)
            val escapedText = escapeJsString(text)
            val script = """
                (function() {
                  var q = "$escapedTarget";
                  var val = "$escapedText";
                  var el = document.querySelector('[data-wf-id="' + q + '"]');
                  if (!el) {
                    try { el = document.querySelector(q); } catch(e) {}
                  }
                  if (!el) {
                    el = document.querySelector('input[type="search"],input[name="q"],input[placeholder*="Search" i],input[type="text"],input:not([type="hidden"])');
                  }
                  if (!el) return "INPUT_NOT_FOUND";
                  el.scrollIntoView({block: 'center', behavior: 'instant'});
                  el.focus();
                  var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
                  if (setter && setter.set) {
                    setter.set.call(el, val);
                  } else {
                    el.value = val;
                  }
                  el.dispatchEvent(new Event('input', { bubbles: true }));
                  el.dispatchEvent(new Event('change', { bubbles: true }));
                  if (${if (submitEnter) "true" else "false"}) {
                    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
                    el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
                    var form = el.closest('form');
                    if (form) {
                      var btn = form.querySelector('button[type="submit"], button');
                      if (btn) btn.click(); else form.submit();
                    }
                  }
                  return "TYPED:" + val;
                })();
            """.trimIndent()
            val loadSignal = CompletableDeferred<Unit>()
            withContext(Dispatchers.Main) {
                val wv = ensureWebViewAttached()
                pageLoadDeferred = loadSignal
                evalJsAwait(wv, script)
            }
            withTimeoutOrNull(6_000L) { loadSignal.await() }
            delay(1_500L)
            extractSnapshotInternal()
        }

    suspend fun scroll(direction: String = "down", pixels: Int = 700): BrowserPageSnapshot = mutex.withLock {
        val delta = if (direction.equals("up", ignoreCase = true)) -pixels else pixels
        withContext(Dispatchers.Main) {
            val wv = ensureWebViewAttached()
            evalJsAwait(wv, "window.scrollBy(0, $delta);")
        }
        delay(600L)
        extractSnapshotInternal()
    }

    suspend fun captureScreenshotFile(tag: String = "shot"): String = mutex.withLock {
        val safeTag = tag.replace(Regex("[^a-zA-Z0-9_-]"), "_").take(28).ifBlank { "shot" }
        val bitmap: Bitmap? = withContext(Dispatchers.Main) {
            val wv = ensureWebViewAttached()
            if (wv.width <= 0 || wv.height <= 0) {
                val wSpec = View.MeasureSpec.makeMeasureSpec(1080, View.MeasureSpec.EXACTLY)
                val hSpec = View.MeasureSpec.makeMeasureSpec(1520, View.MeasureSpec.EXACTLY)
                wv.measure(wSpec, hSpec)
                wv.layout(0, 0, 1080, 1520)
            }
            awaitVisualCommit(wv)
            val width = wv.width.coerceIn(720, 1440)
            val height = wv.height.coerceIn(960, 2200)
            runCatching {
                val rawBmp = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
                val canvas = Canvas(rawBmp)
                canvas.drawColor(android.graphics.Color.WHITE)
                wv.draw(canvas)
                if (width > 720) {
                    val scaledH = (height * (720f / width)).toInt().coerceAtLeast(400)
                    Bitmap.createScaledBitmap(rawBmp, 720, scaledH, true).also {
                        if (it !== rawBmp) rawBmp.recycle()
                    }
                } else {
                    rawBmp
                }
            }.getOrNull()
        }

        if (bitmap == null) return@withLock ""

        withContext(Dispatchers.IO) {
            val dir = File(appContext.filesDir, "screenshots").apply { mkdirs() }
            val outFile = File(dir, "${safeTag}_${System.currentTimeMillis()}.png")
            runCatching {
                FileOutputStream(outFile).use { fos ->
                    bitmap.compress(Bitmap.CompressFormat.PNG, 92, fos)
                }
                bitmap.recycle()
                android.net.Uri.fromFile(outFile).toString()
            }.getOrDefault("")
        }
    }

    private suspend fun extractSnapshotInternal(): BrowserPageSnapshot {
        val extractScript = """
            (function() {
              try {
                var nodes = document.querySelectorAll('a,button,input,select,textarea,[role="button"],[role="link"]');
                var els = [];
                var counter = 0;
                for (var i = 0; i < nodes.length && els.length < 35; i++) {
                  var n = nodes[i];
                  var rect = n.getBoundingClientRect();
                  if (rect.width < 4 || rect.height < 4) continue;
                  counter++;
                  var wfId = 'wf_' + counter;
                  n.setAttribute('data-wf-id', wfId);
                  var txt = (n.innerText || n.value || n.getAttribute('aria-label') || n.getAttribute('title') || '').replace(/\s+/g, ' ').trim();
                  var ph = (n.getAttribute('placeholder') || '').trim();
                  var href = (n.getAttribute('href') || '').trim();
                  if (!txt && !ph && n.tagName !== 'INPUT') continue;
                  els.push({
                    id: wfId,
                    tag: (n.tagName || '').toLowerCase(),
                    type: (n.getAttribute('type') || '').toLowerCase(),
                    text: txt.slice(0, 70),
                    placeholder: ph.slice(0, 50),
                    href: href.slice(0, 80)
                  });
                }
                var bodyTxt = (document.body ? document.body.innerText : '').replace(/\s+/g, ' ').trim().slice(0, 2400);
                return JSON.stringify({
                  url: window.location.href || '',
                  title: document.title || '',
                  visibleText: bodyTxt,
                  elements: els
                });
              } catch (e) {
                return JSON.stringify({ url: window.location.href || '', title: document.title || '', visibleText: '', elements: [] });
              }
            })();
        """.trimIndent()

        val rawJson = withContext(Dispatchers.Main) {
            val wv = ensureWebViewAttached()
            evalJsAwait(wv, extractScript)
        }

        val cleaned = decodeJsJsonString(rawJson)
        return runCatching {
            val obj = WindfaceJson.parseToJsonElement(cleaned).jsonObject
            val url = obj["url"]?.jsonPrimitive?.contentOrNull ?: lastLoadedUrl
            val title = obj["title"]?.jsonPrimitive?.contentOrNull.orEmpty()
            val text = obj["visibleText"]?.jsonPrimitive?.contentOrNull.orEmpty()
            val arr = obj["elements"]?.jsonArray ?: JsonArray(emptyList())
            val els = arr.mapNotNull { item ->
                val o = item.jsonObject
                BrowserDomElement(
                    id = o["id"]?.jsonPrimitive?.contentOrNull.orEmpty(),
                    tag = o["tag"]?.jsonPrimitive?.contentOrNull.orEmpty(),
                    type = o["type"]?.jsonPrimitive?.contentOrNull.orEmpty(),
                    text = o["text"]?.jsonPrimitive?.contentOrNull.orEmpty(),
                    placeholder = o["placeholder"]?.jsonPrimitive?.contentOrNull.orEmpty(),
                    href = o["href"]?.jsonPrimitive?.contentOrNull.orEmpty()
                )
            }
            BrowserPageSnapshot(ok = url.isNotBlank(), url = url, title = title, visibleText = text, elements = els)
        }.getOrElse {
            BrowserPageSnapshot(ok = false, url = lastLoadedUrl, title = "", visibleText = "", elements = emptyList())
        }
    }

    private suspend fun evalJsAwait(webView: WebView, script: String): String {
        val deferred = CompletableDeferred<String>()
        webView.evaluateJavascript(script) { value ->
            deferred.complete(value ?: "")
        }
        return withTimeoutOrNull(4_000L) { deferred.await() } ?: ""
    }

    private suspend fun awaitVisualCommit(webView: WebView) {
        val signal = CompletableDeferred<Unit>()
        runCatching {
            webView.postVisualStateCallback(System.currentTimeMillis(), object : WebView.VisualStateCallback() {
                override fun onComplete(requestId: Long) {
                    signal.complete(Unit)
                }
            })
        }.onFailure { signal.complete(Unit) }
        withTimeoutOrNull(1_500L) { signal.await() }
    }

    private fun decodeJsJsonString(raw: String): String {
        val trimmed = raw.trim()
        if (trimmed.isEmpty() || trimmed == "null") return "{}"
        if (trimmed.startsWith("\"") && trimmed.endsWith("\"")) {
            return runCatching {
                WindfaceJson.parseToJsonElement(trimmed).jsonPrimitive.contentOrNull ?: "{}"
            }.getOrDefault("{}")
        }
        return trimmed
    }

    private fun escapeJsString(input: String): String {
        return input
            .replace("\\", "\\\\")
            .replace("\"", "\\\"")
            .replace("\n", "\\n")
            .replace("\r", "")
    }
}
