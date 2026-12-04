package com.nexus.retroid.core.model

import org.json.JSONObject

enum class EmulatorRole {
    LAUNCHER,
    FRONTEND,
    EMULATOR_CORE,
    HANDHELD_UI
}

data class GameEntry(
    val id: String,
    val title: String,
    val platform: String,
    val extension: String,
    val sizeBytes: Long,
    val collection: String,
    val favorite: Boolean = false,
    val emulatorPackage: String = "",
    val lastPlayedEpochMs: Long = 0L
)

data class EmulatorDescriptor(
    val id: String,
    val displayName: String,
    val packageName: String,
    val role: EmulatorRole,
    val supportedExtensions: List<String>,
    val platforms: List<String>,
    val biosNote: String,
    val installed: Boolean = false
)

data class VisionXProfile(
    val id: String,
    val label: String,
    val saturation: Float = 1.15f,
    val contrast: Float = 1.05f,
    val brightness: Float = 1.0f,
    val gamma: Float = 1.0f,
    val colorTemp: Float = 0.0f,
    val sharpness: Float = 0.2f,
    val glow: Float = 0.35f,
    val vignette: Float = 0.1f,
    val crtEnabled: Boolean = false,
    val scanlines: Float = 0.0f,
    val pixelation: Float = 0.0f,
    val dithering: Float = 0.0f
) {
    fun clamped(): VisionXProfile = copy(
        saturation = saturation.coerceIn(0.4f, 2.0f),
        contrast = contrast.coerceIn(0.6f, 1.8f),
        brightness = brightness.coerceIn(0.6f, 1.5f),
        gamma = gamma.coerceIn(0.7f, 1.6f),
        colorTemp = colorTemp.coerceIn(-1.0f, 1.0f),
        sharpness = sharpness.coerceIn(0.0f, 1.0f),
        glow = glow.coerceIn(0.0f, 1.0f),
        vignette = vignette.coerceIn(0.0f, 0.85f),
        scanlines = scanlines.coerceIn(0.0f, 1.0f),
        pixelation = pixelation.coerceIn(0.0f, 1.0f),
        dithering = dithering.coerceIn(0.0f, 1.0f)
    )
}

data class ThemeProfile(
    val id: String,
    val name: String,
    val mode: String,
    val accentHex: String,
    val panelOpacity: Float,
    val animationScale: Float
) {
    companion object {
        fun fromJsonSafe(rawJson: String): Result<ThemeProfile> = runCatching {
            val obj = JSONObject(rawJson)
            val id = obj.getString("id").trim()
            val name = obj.getString("name").trim()
            val mode = obj.getString("mode").trim()
            val accentHex = obj.getString("accentHex").trim()
            require(id.isNotEmpty() && name.isNotEmpty()) { "Theme id/name required" }
            require(mode in listOf("escuro", "claro", "neon", "retro", "personalizado")) {
                "Unsupported theme mode: $mode"
            }
            require(Regex("^#[0-9A-Fa-f]{6}$").matches(accentHex)) {
                "Invalid accent hex color: $accentHex"
            }
            ThemeProfile(
                id = id,
                name = name,
                mode = mode,
                accentHex = accentHex,
                panelOpacity = obj.optDouble("panelOpacity", 0.92).toFloat().coerceIn(0.5f, 1.0f),
                animationScale = obj.optDouble("animationScale", 1.0).toFloat().coerceIn(0.0f, 1.5f)
            )
        }
    }
}

object EmulatorCompatibilityMatcher {
    fun findCompatibleEmulators(
        extension: String,
        registry: List<EmulatorDescriptor>
    ): List<EmulatorDescriptor> {
        val norm = extension.lowercase().let { if (it.startsWith(".")) it else ".$it" }
        return registry.filter { desc -> desc.supportedExtensions.any { it.equals(norm, ignoreCase = true) } }
    }
}
