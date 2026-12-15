package com.example

import android.app.Application
import android.webkit.WebView
import com.example.data.repository.WindfaceRepository

class WindfaceApp : Application() {
    override fun onCreate() {
        super.onCreate()
        runCatching {
            WebView.enableSlowWholeDocumentDraw()
        }
    }

    val repository: WindfaceRepository by lazy {
        WindfaceRepository(this)
    }
}
