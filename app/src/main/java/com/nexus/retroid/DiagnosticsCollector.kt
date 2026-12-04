package com.nexus.retroid

import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.Build
import org.json.JSONObject

object DiagnosticsCollector {

    fun collectJson(context: Context, activeProfile: String): String {
        val am = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        val memInfo = ActivityManager.MemoryInfo()
        am.getMemoryInfo(memInfo)

        val batteryIntent = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val level = batteryIntent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val tempTenths = batteryIntent?.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, -1) ?: -1
        val status = batteryIntent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
        val isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
            status == BatteryManager.BATTERY_STATUS_FULL

        val runtime = Runtime.getRuntime()
        val appUsedMb = (runtime.totalMemory() - runtime.freeMemory()) / (1024 * 1024)

        return JSONObject().apply {
            put("product", "NEXUS RETROID X ULTRA")
            put("model", Build.MODEL)
            put("manufacturer", Build.MANUFACTURER)
            put("androidVersion", Build.VERSION.RELEASE)
            put("apiLevel", Build.VERSION.SDK_INT)
            put("availMemMb", memInfo.availMem / (1024 * 1024))
            put("totalMemMb", memInfo.totalMem / (1024 * 1024))
            put("lowMemory", memInfo.lowMemory)
            put("appHeapUsedMb", appUsedMb)
            put("batteryPct", if (level >= 0) level else JSONObject.NULL)
            put("batteryCharging", isCharging)
            put("batteryTempC", if (tempTenths > 0) tempTenths / 10.0 else JSONObject.NULL)
            put("activeProfile", activeProfile)
            put("rootRequired", false)
        }.toString()
    }
}
