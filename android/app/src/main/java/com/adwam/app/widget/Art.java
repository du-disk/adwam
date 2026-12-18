package com.adwam.app.widget;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.DashPathEffect;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;

/** Pictures the widgets draw themselves: the sky, the rings, the little sun or moon. */
final class Art {
    private Art() {}

    private static Paint fill(int color) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setStyle(Paint.Style.FILL);
        p.setColor(color);
        return p;
    }

    private static Paint stroke(int color, float width) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(width);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setColor(color);
        return p;
    }

    /**
     * The sky card behind the big widget. Design units: 358 wide, y in dp from the top.
     * s = pixels per dp.
     */
    static Bitmap sky(WidgetState st, int w, int h, float s, boolean sparkles) {
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        float r = 26 * s;
        Path clip = new Path();
        clip.addRoundRect(new RectF(0, 0, w, h), r, r, Path.Direction.CW);
        c.clipPath(clip);
        Paint g = new Paint();
        g.setShader(new LinearGradient(0, 0, w * 0.17f, h, st.sky, new float[] { 0f, 0.6f, 1f }, Shader.TileMode.CLAMP));
        c.drawRect(0, 0, w, h, g);

        float kx = w / 358f;
        // stars
        float[][] stars = { { 210, 22, 1.2f }, { 250, 40, 0.9f }, { 300, 18, 1.4f }, { 330, 52, 0.8f }, { 270, 70, 1f }, { 180, 48, 0.7f } };
        Paint sp = fill(0xFFFFFFFF);
        sp.setAlpha(Math.round(255 * st.stars));
        if (st.stars > 0.01f) for (float[] a : stars) c.drawCircle(a[0] * kx, a[1] * s, a[2] * s, sp);

        // the sun's path
        Path arc = new Path();
        arc.moveTo(170 * kx, 76 * s);
        arc.quadTo(257 * kx, -16 * s, 344 * kx, 76 * s);
        Paint ap = stroke(0x47FFFFFF, 1.5f * s);
        ap.setPathEffect(new DashPathEffect(new float[] { 3 * s, 5 * s }, 0));
        c.drawPath(arc, ap);

        float tt = st.bodyT, q0 = (1 - tt) * (1 - tt), q1 = 2 * (1 - tt) * tt, q2 = tt * tt;
        float bx = (q0 * 170 + q1 * 257 + q2 * 344) * kx, by = (q0 * 76 + q1 * -16 + q2 * 76) * s;
        Paint glow = fill(st.sunCol);
        glow.setAlpha(Math.round(56 * st.bodyAlpha));
        c.drawCircle(bx, by, 22 * s, glow);
        Paint core = fill(st.sunCol);
        core.setAlpha(Math.round(255 * st.bodyAlpha));
        if (st.moon) c.drawPath(crescent(bx, by, 11 * s), core);
        else c.drawCircle(bx, by, 11 * s, core);

        if (sparkles) {
            float[][] sk = { { 0.60f, 0.16f, 7 }, { 0.90f, 0.12f, 5 }, { 0.74f, 0.36f, 4 } };
            Paint gp = fill(0xFFE3CD9A);
            for (float[] a : sk) c.drawPath(sparkle(a[0] * w, a[1] * h, a[2] * s), gp);
        }
        return b;
    }

    /** Just the sky colours, for the mini widget. */
    static Bitmap gradient(WidgetState st, int w, int h, float s) {
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        Path clip = new Path();
        clip.addRoundRect(new RectF(0, 0, w, h), 26 * s, 26 * s, Path.Direction.CW);
        c.clipPath(clip);
        Paint g = new Paint();
        g.setShader(new LinearGradient(0, 0, w * 0.17f, h, st.sky, new float[] { 0f, 0.6f, 1f }, Shader.TileMode.CLAMP));
        c.drawRect(0, 0, w, h, g);
        return b;
    }

    static Path crescent(float x, float y, float r) {
        Path full = new Path();
        full.addCircle(x, y, r, Path.Direction.CW);
        Path cut = new Path();
        cut.addCircle(x + r * 0.45f, y - r * 0.36f, r * 0.9f, Path.Direction.CW);
        full.op(cut, Path.Op.DIFFERENCE);
        return full;
    }

    static Path sparkle(float x, float y, float r) {
        Path p = new Path();
        float k = r * 0.28f;
        p.moveTo(x, y - r);
        p.lineTo(x + k, y - k);
        p.lineTo(x + r, y);
        p.lineTo(x + k, y + k);
        p.lineTo(x, y + r);
        p.lineTo(x - k, y + k);
        p.lineTo(x - r, y);
        p.lineTo(x - k, y - k);
        p.close();
        return p;
    }

    /** Small sun or moon sitting on the horizon, for the mini widget. */
    static Bitmap horizon(WidgetState st, int size, float s) {
        Bitmap b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        float u = size / 30f, line = 21 * u;
        c.save();
        c.clipRect(0, 0, size, line);
        Paint p = fill(st.sunCol);
        float cy = st.moon ? 13 * u : 19 * u;
        if (st.moon) c.drawPath(crescent(15 * u, cy, 7 * u), p);
        else c.drawCircle(15 * u, cy, 7 * u, p);
        c.restore();
        c.drawLine(3 * u, line, 27 * u, line, stroke(0x80FFFFFF, 1.5f * u));
        return b;
    }

    /** One ring: pct of the current prayer window. */
    static Bitmap ring(int size, float s, float pct, int track, int color) {
        Bitmap b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        float sw = size * 9 / 104f, r = size / 2f - sw / 2f - size * 0.02f;
        RectF o = new RectF(size / 2f - r, size / 2f - r, size / 2f + r, size / 2f + r);
        c.drawArc(o, 0, 360, false, stroke(track, sw));
        if (pct > 0.005f) c.drawArc(o, -90, 360 * pct, false, stroke(color, sw));
        return b;
    }

    /** Three nested rings: sholat, ayat, belajar. */
    static Bitmap rings(int size, float[] pct, int[] tracks, int[] colors) {
        Bitmap b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        float u = size / 76f, cx = size / 2f;
        float[] rs = { 33, 23, 13 };
        for (int i = 0; i < 3; i++) {
            float r = rs[i] * u;
            RectF o = new RectF(cx - r, cx - r, cx + r, cx + r);
            c.drawArc(o, 0, 360, false, stroke(tracks[i], 7 * u));
            float p = WidgetState.clamp(pct[i]);
            if (p > 0.005f) c.drawArc(o, -90, 360 * p, false, stroke(colors[i], 7 * u));
        }
        return b;
    }
}
