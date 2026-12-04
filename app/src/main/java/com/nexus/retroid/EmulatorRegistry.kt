package com.nexus.retroid

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import com.nexus.retroid.core.model.EmulatorDescriptor
import com.nexus.retroid.core.model.EmulatorRole
import org.json.JSONArray
import org.json.JSONObject

object EmulatorRegistry {

    val catalog: List<EmulatorDescriptor> = listOf(
        EmulatorDescriptor(
            id = "retroarch",
            displayName = "RetroArch (Multi-Core Frontend)",
            packageName = "com.retroarch",
            role = EmulatorRole.FRONTEND,
            supportedExtensions = listOf(".sfc", ".smc", ".gba", ".gbc", ".gb", ".nes", ".md", ".gen", ".n64", ".z64", ".zip"),
            platforms = listOf("SNES", "GBA", "NES", "Mega Drive", "N64", "Arcade"),
            biosNote = "Depende do core libretro selecionado; SNES/GBA funcionam sem BIOS na maioria dos cores."
        ),
        EmulatorDescriptor(
            id = "ppsspp",
            displayName = "PPSSPP (PSP Emulator)",
            packageName = "org.ppsspp.ppsspp",
            role = EmulatorRole.EMULATOR_CORE,
            supportedExtensions = listOf(".iso", ".cso", ".pbp"),
            platforms = listOf("PSP"),
            biosNote = "Não requer BIOS externa; aceita Vulkan e OpenGL ES."
        ),
        EmulatorDescriptor(
            id = "dolphin",
            displayName = "Dolphin Emulator (GC / Wii)",
            packageName = "org.dolphinemu.dolphinemu",
            role = EmulatorRole.EMULATOR_CORE,
            supportedExtensions = listOf(".iso", ".rvz", ".gcz", ".wbfs"),
            platforms = listOf("GameCube", "Wii"),
            biosNote = "IPL opcional; exige GPU/SoC intermediário ou superior para Wii."
        ),
        EmulatorDescriptor(
            id = "duckstation",
            displayName = "DuckStation (PS1)",
            packageName = "com.github.stenzek.duckstation",
            role = EmulatorRole.EMULATOR_CORE,
            supportedExtensions = listOf(".chd", ".cue", ".bin", ".pbp"),
            platforms = listOf("PlayStation 1"),
            biosNote = "Requer arquivo de BIOS PS1 fornecido pelo próprio usuário."
        ),
        EmulatorDescriptor(
            id = "aethersx2",
            displayName = "AetherSX2 / NetherSX2 (PS2)",
            packageName = "xyz.aethersx2.android",
            role = EmulatorRole.EMULATOR_CORE,
            supportedExtensions = listOf(".iso", ".chd", ".cso"),
            platforms = listOf("PlayStation 2"),
            biosNote = "Requer BIOS PS2 do usuário e dispositivo ARM64 compatível."
        ),
        EmulatorDescriptor(
            id = "lime3ds",
            displayName = "Lime3DS / Citra (3DS)",
            packageName = "io.github.lime3ds.android",
            role = EmulatorRole.EMULATOR_CORE,
            supportedExtensions = listOf(".3ds", ".cci", ".cia"),
            platforms = listOf("Nintendo 3DS"),
            biosNote = "Jogos descriptografados não exigem arquivos de sistema."
        ),
        EmulatorDescriptor(
            id = "winlator",
            displayName = "Winlator (Wine / Box64 Container)",
            packageName = "com.winlator",
            role = EmulatorRole.EMULATOR_CORE,
            supportedExtensions = listOf(".exe", ".msi"),
            platforms = listOf("PC Windows x86/x64"),
            biosNote = "Camada de compatibilidade Wine + Box64/Turnip; desempenho varia por GPU Adreno/Mali."
        )
    )

    fun scanInstalled(context: Context): List<EmulatorDescriptor> {
        val pm = context.packageManager
        return catalog.map { item ->
            val installed = isPackageInstalled(pm, item.packageName)
            item.copy(installed = installed)
        }
    }

    fun isPackageInstalled(pm: PackageManager, packageName: String): Boolean {
        return try {
            pm.getLaunchIntentForPackage(packageName) != null
        } catch (_: Exception) {
            false
        }
    }

    fun launchPackage(context: Context, packageName: String): Boolean {
        if (!packageName.matches(Regex("^[a-zA-Z0-9_.]+$"))) return false
        val intent = context.packageManager.getLaunchIntentForPackage(packageName) ?: return false
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
        return true
    }

    fun toJson(list: List<EmulatorDescriptor>): String {
        val arr = JSONArray()
        list.forEach { item ->
            arr.put(JSONObject().apply {
                put("id", item.id)
                put("displayName", item.displayName)
                put("packageName", item.packageName)
                put("role", item.role.name)
                put("installed", item.installed)
                put("biosNote", item.biosNote)
            })
        }
        return arr.toString()
    }
}
