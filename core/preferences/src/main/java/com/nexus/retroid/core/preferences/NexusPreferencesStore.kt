package com.nexus.retroid.core.preferences

import android.content.Context
import android.content.SharedPreferences
import com.nexus.retroid.core.model.ThemeProfile
import org.json.JSONObject

class NexusPreferencesStore(context: Context) {

    private val prefs: SharedPreferences =
        context.getSharedPreferences("nexus_retroid_x_ultra_prefs", Context.MODE_PRIVATE)

    fun savePerformanceProfile(profileId: String) {
        prefs.edit().putString(KEY_PERF_PROFILE, profileId).apply()
    }

    fun getPerformanceProfile(): String =
        prefs.getString(KEY_PERF_PROFILE, "EQUILIBRADO") ?: "EQUILIBRADO"

    fun saveVisionPresetJson(json: String) {
        prefs.edit().putString(KEY_VISION_JSON, json).apply()
    }

    fun getVisionPresetJson(): String? = prefs.getString(KEY_VISION_JSON, null)

    fun importAndPersistTheme(rawJson: String): Result<ThemeProfile> {
        val parsed = ThemeProfile.fromJsonSafe(rawJson)
        if (parsed.isSuccess) {
            prefs.edit().putString(KEY_THEME_JSON, rawJson).apply()
        }
        return parsed
    }

    fun getSavedThemeJson(): String {
        return prefs.getString(KEY_THEME_JSON, null)
            ?: JSONObject().apply {
                put("id", "retroid_dark")
                put("name", "Retroid Midnight")
                put("mode", "escuro")
                put("accentHex", "#65E61C")
                put("panelOpacity", 0.94)
                put("animationScale", 1.0)
            }.toString()
    }

    companion object {
        private const val KEY_PERF_PROFILE = "perf_profile"
        private const val KEY_VISION_JSON = "vision_x_json"
        private const val KEY_THEME_JSON = "theme_profile_json"
    }
}
