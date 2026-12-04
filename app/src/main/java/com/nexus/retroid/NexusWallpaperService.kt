package com.nexus.retroid

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.os.Handler
import android.os.Looper
import android.service.wallpaper.WallpaperService
import android.view.SurfaceHolder
import kotlin.math.sin

class NexusWallpaperService : WallpaperService() {

    override fun onCreateEngine(): Engine = RetroidVoxelEngine()

    inner class RetroidVoxelEngine : Engine() {
        private val handler = Handler(Looper.getMainLooper())
        private var visible = false
        private var phase = 0f
        private val paint = Paint(Paint.ANTI_ALIAS_FLAG)

        private val drawRunner = object : Runnable {
            override fun run() {
                drawFrame()
                if (visible) {
                    handler.postDelayed(this, 33L)
                }
            }
        }

        override fun onVisibilityChanged(visible: Boolean) {
            this.visible = visible
            if (visible) {
                handler.post(drawRunner)
            } else {
                handler.removeCallbacks(drawRunner)
            }
        }

        override fun onDestroy() {
            super.onDestroy()
            handler.removeCallbacks(drawRunner)
        }

        private fun drawFrame() {
            val holder: SurfaceHolder = surfaceHolder
            var canvas: Canvas? = null
            try {
                canvas = holder.lockCanvas()
                if (canvas != null) {
                    canvas.drawColor(Color.rgb(7, 17, 36))
                    phase += 0.04f
                    val cols = 6
                    val tileW = canvas.width / cols.toFloat()
                    for (x in 0 until cols) {
                        val yShift = sin(phase + x * 0.7f) * 26f
                        paint.color = if (x % 2 == 0) Color.rgb(0, 229, 255) else Color.rgb(101, 230, 28)
                        paint.alpha = 44
                        val top = canvas.height * 0.65f + yShift
                        canvas.drawRect(x * tileW + 8f, top, (x + 1) * tileW - 8f, top + tileW * 0.75f, paint)
                    }
                }
            } catch (_: Exception) {
                // Surface detached during frame draw
            } finally {
                if (canvas != null) {
                    try {
                        holder.unlockCanvasAndPost(canvas)
                    } catch (_: Exception) {
                        // Ignore post failure after surface destroy
                    }
                }
            }
        }
    }
}
