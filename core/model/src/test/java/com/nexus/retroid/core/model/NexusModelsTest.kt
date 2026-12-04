package com.nexus.retroid.core.model

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class NexusModelsTest {

    @Test
    fun clampVisionProfileBoundsValuesSafely() {
        val raw = VisionXProfile(
            id = "custom",
            label = "Custom",
            saturation = 5.0f,
            contrast = 0.1f,
            vignette = 2.0f,
            scanlines = -1.0f
        )
        val clamped = raw.clamped()
        assertEquals(2.0f, clamped.saturation, 0.001f)
        assertEquals(0.6f, clamped.contrast, 0.001f)
        assertEquals(0.85f, clamped.vignette, 0.001f)
        assertEquals(0.0f, clamped.scanlines, 0.001f)
    }

    @Test
    fun themeJsonRejectsInvalidHexColor() {
        val badJson = """{"id":"t1","name":"Bad","mode":"neon","accentHex":"not-a-color"}"""
        val result = ThemeProfile.fromJsonSafe(badJson)
        assertTrue(result.isFailure)
    }

    @Test
    fun themeJsonAcceptsValidRetroidTheme() {
        val validJson = """{"id":"retroid_neon","name":"Retroid Neon","mode":"neon","accentHex":"#00E5FF","panelOpacity":0.9,"animationScale":1.0}"""
        val result = ThemeProfile.fromJsonSafe(validJson)
        assertTrue(result.isSuccess)
        assertEquals("#00E5FF", result.getOrThrow().accentHex)
    }

    @Test
    fun matchesCompatibleEmulatorByExtension() {
        val registry = listOf(
            EmulatorDescriptor("ppsspp", "PPSSPP", "org.ppsspp.ppsspp", EmulatorRole.EMULATOR_CORE, listOf(".iso", ".cso"), listOf("PSP"), "No BIOS needed"),
            EmulatorDescriptor("retroarch", "RetroArch", "com.retroarch", EmulatorRole.FRONTEND, listOf(".sfc", ".gba", ".nes"), listOf("SNES", "GBA", "NES"), "Depends on core")
        )
        val pspMatches = EmulatorCompatibilityMatcher.findCompatibleEmulators("cso", registry)
        assertEquals(1, pspMatches.size)
        assertEquals("org.ppsspp.ppsspp", pspMatches[0].packageName)
    }
}
