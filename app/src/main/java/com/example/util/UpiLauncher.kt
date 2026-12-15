package com.example.util

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.browser.customtabs.CustomTabsIntent

object UpiLauncher {
    fun launchUpiIntent(context: Context, targetUri: String, fallbackGenericUri: String) {
        val primary = Intent(Intent.ACTION_VIEW, Uri.parse(targetUri)).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        val launched = runCatching {
            context.startActivity(primary)
            true
        }.getOrDefault(false)

        if (!launched) {
            val fallback = Intent(Intent.ACTION_VIEW, Uri.parse(fallbackGenericUri)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            val fallbackOk = runCatching {
                context.startActivity(fallback)
                true
            }.getOrDefault(false)

            if (!fallbackOk) {
                Toast.makeText(
                    context,
                    "No UPI app found on this device. Install Google Pay, PhonePe, or Paytm to pay directly.",
                    Toast.LENGTH_SHORT
                ).show()
            }
        }
    }

    fun launchCustomTab(context: Context, url: String) {
        val ok = runCatching {
            val customTabsIntent = CustomTabsIntent.Builder()
                .setShowTitle(true)
                .build()
            customTabsIntent.intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            customTabsIntent.launchUrl(context, Uri.parse(url))
            true
        }.getOrDefault(false)

        if (!ok) {
            runCatching {
                val browserIntent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(browserIntent)
            }.onFailure {
                Toast.makeText(context, "Unable to open URL: $url", Toast.LENGTH_SHORT).show()
            }
        }
    }
}
