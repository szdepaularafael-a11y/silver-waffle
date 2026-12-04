package com.nexus.retroid

import com.nexus.retroid.core.model.EmulatorCompatibilityMatcher
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class NexusCoreUnitTest {

    @Test
    fun emulatorCatalogContainsMajorHandheldTargets() {
        val ids = EmulatorRegistry.catalog.map { it.id }.toSet()
        assertTrue(ids.contains("retroarch"))
        assertTrue(ids.contains("ppsspp"))
        assertTrue(ids.contains("dolphin"))
        assertTrue(ids.contains("winlator"))
    }

    @Test
    fun colorMatrixBuildsWithoutNaN() {
        val preset = VisionEngine.defaultPresets.first { it.id == "retro_crt" }
        val matrix = VisionEngine.buildColorMatrixArray(preset)
        assertEquals(20, matrix.size)
        matrix.forEach { value ->
            assertFalse(value.isNaN())
            assertFalse(value.isInfinite())
        }
    }

    @Test
    fun isoExtensionMatchesExpectedEmulators() {
        val matches = EmulatorCompatibilityMatcher.findCompatibleEmulators(".iso", EmulatorRegistry.catalog)
        assertTrue(matches.any { it.id == "ppsspp" })
        assertTrue(matches.any { it.id == "dolphin" })
        assertEquals(3, matches.size)
    }
}
