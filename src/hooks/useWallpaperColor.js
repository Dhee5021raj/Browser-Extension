import { useEffect } from "react";

/**
 * Loads the wallpaper image onto a hidden canvas, samples pixels,
 * picks the most "vibrant" color, then sets --text-color-primary on :root.
 * Falls back to white if anything goes wrong.
 */
export const useWallpaperColor = (imageUrl) => {
  useEffect(() => {
    if (!imageUrl) return;

    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const SIZE = 50;
        const canvas = document.createElement("canvas");
        canvas.width = SIZE;
        canvas.height = SIZE;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, SIZE, SIZE);

        const { data } = ctx.getImageData(0, 0, SIZE, SIZE);

        const colorBuckets = {};

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 128) continue;

          const [h, s, l] = rgbToHsl(r, g, b);

          // Skip near-black, near-white, and desaturated pixels
          if (s < 0.2 || l < 0.1 || l > 0.9) continue;

          // Quantize hue into 36 buckets (10 degrees each)
          const hBucket = Math.floor(h / 10) * 10;
          if (!colorBuckets[hBucket]) {
            colorBuckets[hBucket] = { count: 0, r: 0, g: 0, b: 0, score: 0 };
          }
          const vibrancy = s * (1 - Math.abs(l - 0.5) * 2);
          colorBuckets[hBucket].count++;
          colorBuckets[hBucket].r += r;
          colorBuckets[hBucket].g += g;
          colorBuckets[hBucket].b += b;
          colorBuckets[hBucket].score += vibrancy;
        }

        const buckets = Object.values(colorBuckets);

        if (buckets.length === 0) {
          document.documentElement.style.setProperty("--text-color-primary", "#ffffff");
          return;
        }

        const best = buckets.reduce((a, b) => (a.score > b.score ? a : b));
        const avgR = Math.round(best.r / best.count);
        const avgG = Math.round(best.g / best.count);
        const avgB = Math.round(best.b / best.count);

        const [h, s, l] = rgbToHsl(avgR, avgG, avgB);

        // Bias towards light, saturated text so it's readable on any image
        const targetL = l < 0.5 ? Math.min(l + 0.45, 0.92) : Math.max(l - 0.35, 0.65);
        const targetS = Math.min(s + 0.2, 1.0);

        const [fr, fg, fb] = hslToRgb(h, targetS, targetL);
        const hex = rgbToHex(fr, fg, fb);

        document.documentElement.style.setProperty("--text-color-primary", hex);
      } catch (e) {
        document.documentElement.style.setProperty("--text-color-primary", "#ffffff");
      }
    };

    img.onerror = () => {
      document.documentElement.style.setProperty("--text-color-primary", "#ffffff");
    };

    img.src = imageUrl;
  }, [imageUrl]);
};

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s;
  const l = (max + min) / 2;
  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      default: h = ((r - g) / d + 4) / 6;
    }
    h *= 360;
  }
  return [h, s, l];
}

function hslToRgb(h, s, l) {
  h /= 360;
  let r, g, b;
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function rgbToHex(r, g, b) {
  return "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("");
}
