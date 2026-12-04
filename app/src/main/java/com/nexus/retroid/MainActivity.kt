package com.nexus.retroid

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import com.nexus.retroid.core.preferences.NexusPreferencesStore
import org.json.JSONArray
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var store: NexusPreferencesStore

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        store = NexusPreferencesStore(this)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.useWideViewPort = true
            settings.loadWithOverviewMode = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.cacheMode = WebSettings.LOAD_DEFAULT
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView?,
                    request: WebResourceRequest?
                ): WebResourceResponse? {
                    val url = request?.url ?: return null
                    return assetLoader.shouldInterceptRequest(url)
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView?,
                    request: WebResourceRequest?
                ): Boolean {
                    val host = request?.url?.host ?: return true
                    return host != "appassets.androidplatform.net"
                }
            }
            addJavascriptInterface(NexusAndroidBridge(this@MainActivity, store), "NexusBridge")
            loadUrl("https://appassets.androidplatform.net/assets/index.html")
        }
        setContentView(webView)

        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    if (webView.canGoBack()) {
                        webView.goBack()
                    } else {
                        isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                    }
                }
            }
        )
    }

    inner class NexusAndroidBridge(
        private val ctx: Context,
        private val prefsStore: NexusPreferencesStore
    ) {

        @JavascriptInterface
        fun getDeviceDiagnostics(): String {
            return DiagnosticsCollector.collectJson(ctx, prefsStore.getPerformanceProfile())
        }

        @JavascriptInterface
        fun getInstalledEmulators(): String {
            return EmulatorRegistry.toJson(EmulatorRegistry.scanInstalled(ctx))
        }

        @JavascriptInterface
        fun listLaunchableApps(): String {
            val pm = ctx.packageManager
            val intent = Intent(Intent.ACTION_MAIN, null).addCategory(Intent.CATEGORY_LAUNCHER)
            val resolved = pm.queryIntentActivities(intent, PackageManager.MATCH_ALL)
            val arr = JSONArray()
            for (info in resolved) {
                arr.put(JSONObject().apply {
                    put("label", info.loadLabel(pm).toString())
                    put("packageName", info.activityInfo.packageName)
                })
            }
            return arr.toString()
        }

        @JavascriptInterface
        fun launchApp(packageName: String): Boolean {
            return EmulatorRegistry.launchPackage(ctx, packageName)
        }

        @JavascriptInterface
        fun savePerformanceProfile(profileId: String) {
            prefsStore.savePerformanceProfile(profileId)
        }

        @JavascriptInterface
        fun importThemeJson(rawJson: String): Boolean {
            return prefsStore.importAndPersistTheme(rawJson).isSuccess
        }

        @JavascriptInterface
        fun getSavedThemeJson(): String {
            return prefsStore.getSavedThemeJson()
        }

        @JavascriptInterface
        fun triggerHapticTick() {
            val vibrator = ctx.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createOneShot(18L, VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(18L)
            }
        }

        @JavascriptInterface
        fun openSystemSettings(panel: String): Boolean {
            val action = when (panel) {
                "display" -> Settings.ACTION_DISPLAY_SETTINGS
                "battery" -> Settings.ACTION_BATTERY_SAVER_SETTINGS
                "wifi" -> Settings.ACTION_WIFI_SETTINGS
                "home" -> Settings.ACTION_HOME_SETTINGS
                "apps" -> Settings.ACTION_APPLICATION_SETTINGS
                else -> Settings.ACTION_SETTINGS
            }
            ctx.startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            return true
        }
    }
}
