export type ImageFocus = 'center' | 'top' | 'bottom';

export type PhotoPreset =
  | 'auto'
  | 'daylight'
  | 'studio'
  | 'portrait'
  | 'warm';

export interface PhotoEditOptions {
  focus: ImageFocus;
  preset: PhotoPreset;
  rotation: 0 | 90 | 180 | 270;
  zoom: number; // 1.0 to 2.0
  focusX: number; // 0 to 1
  focusY: number; // 0 to 1
  blurStrength: number; // 0 to 100
  focusRadius: number; // 0.2 to 0.75 (fraction of image size)
  vignette: number; // 0 to 100
  brightness: number; // -30 to 30
  contrast: number; // -30 to 30
  saturation: number; // -40 to 40
  warmth: number; // -30 to 30
  sharpness: number; // 0 to 100
}

export const DEFAULT_EDIT_OPTIONS: PhotoEditOptions = {
  focus: 'center',
  preset: 'auto',
  rotation: 0,
  zoom: 1,
  focusX: 0.5,
  focusY: 0.5,
  blurStrength: 0,
  focusRadius: 0.44,
  vignette: 0,
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  sharpness: 30,
};

export const PHOTO_PRESETS: Array<{
  id: PhotoPreset;
  label: string;
  hint: string;
  patch: Partial<PhotoEditOptions>;
}> = [
  {
    id: 'auto',
    label: 'Automática',
    hint: 'Luz, color y nitidez equilibrados',
    patch: {
      blurStrength: 0,
      focusRadius: 0.44,
      vignette: 0,
      brightness: 0,
      contrast: 0,
      saturation: 0,
      warmth: 0,
      sharpness: 30,
    },
  },
  {
    id: 'portrait',
    label: 'Enfoque producto',
    hint: 'Desenfoca orillas y destaca el producto',
    patch: {
      blurStrength: 58,
      focusRadius: 0.42,
      vignette: 26,
      brightness: 4,
      contrast: 8,
      saturation: 8,
      warmth: 3,
      sharpness: 42,
    },
  },
  {
    id: 'daylight',
    label: 'Luz natural',
    hint: 'Ilumina fotos oscuras o de interior',
    patch: {
      blurStrength: 0,
      vignette: 0,
      brightness: 12,
      contrast: 3,
      saturation: 5,
      warmth: 4,
      sharpness: 28,
    },
  },
  {
    id: 'studio',
    label: 'Vitrina nítida',
    hint: 'Contraste limpio y colores vivos',
    patch: {
      blurStrength: 18,
      focusRadius: 0.48,
      vignette: 14,
      brightness: 5,
      contrast: 14,
      saturation: 16,
      warmth: 0,
      sharpness: 55,
    },
  },
  {
    id: 'warm',
    label: 'Cálida artesanal',
    hint: 'Realza barro, madera y palma natural',
    patch: {
      blurStrength: 0,
      vignette: 16,
      brightness: 4,
      contrast: 6,
      saturation: 9,
      warmth: 16,
      sharpness: 34,
    },
  },
];

export interface ProcessedImagePair {
  originalDataUrl: string;
  enhancedDataUrl: string;
  originalSizeKb: number;
  enhancedSizeKb: number;
  width: number;
  height: number;
}

const TARGET_SIZE = 720;

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    img.src = src;
  });
}

function clamp(value: number, min = 0, max = 255): number {
  return value < min ? min : value > max ? max : value;
}

function estimateKb(dataUrl: string): number {
  const base64Length = dataUrl.length - (dataUrl.indexOf(',') + 1);
  return Math.max(1, Math.round((base64Length * 0.75) / 1024));
}

function drawRotatedBase(
  img: HTMLImageElement,
  rotation: 0 | 90 | 180 | 270
): HTMLCanvasElement {
  const swap = rotation === 90 || rotation === 270;
  const w = swap ? img.naturalHeight : img.naturalWidth;
  const h = swap ? img.naturalWidth : img.naturalHeight;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.restore();
  return canvas;
}

function drawCroppedSquare(
  source: HTMLImageElement | HTMLCanvasElement,
  options: Pick<PhotoEditOptions, 'focus' | 'zoom' | 'focusX' | 'focusY'>,
  size: number
): HTMLCanvasElement {
  const srcW = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const srcH = source instanceof HTMLImageElement ? source.naturalHeight : source.height;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el editor de imagen en este navegador.');
  }

  ctx.fillStyle = '#F6F5F1';
  ctx.fillRect(0, 0, size, size);

  const zoom = Math.max(1, Math.min(2, options.zoom || 1));
  const baseSide = Math.min(srcW, srcH);
  const side = baseSide / zoom;

  let sx = (srcW - side) / 2;
  let sy = (srcH - side) / 2;

  if (zoom > 1.01) {
    // Follow the user-selected focus point when zoomed in so hands/edges crop away
    const targetCx = options.focusX * srcW;
    const targetCy = options.focusY * srcH;
    sx = Math.max(0, Math.min(srcW - side, targetCx - side / 2));
    sy = Math.max(0, Math.min(srcH - side, targetCy - side / 2));
  } else if (srcH > srcW) {
    if (options.focus === 'top') {
      sy = Math.min(srcH - side, srcH * 0.06);
    } else if (options.focus === 'bottom') {
      sy = Math.max(0, srcH - side - srcH * 0.04);
    }
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, sx, sy, side, side, 0, 0, size, size);
  return canvas;
}

/**
 * Cross-browser silky background blur using downscale + separable box blur.
 * Works identically on iOS Safari, Android Chrome, and desktop without ctx.filter.
 */
function createBlurredCanvas(
  source: HTMLCanvasElement,
  blurStrength: number
): HTMLCanvasElement {
  const targetSize = source.width;
  const strength = Math.max(0, Math.min(100, blurStrength)) / 100;
  // Scale down proportionally for natural soft bokeh & fast mobile execution
  const scale = Math.max(0.14, 0.34 - strength * 0.19);
  const bw = Math.max(48, Math.round(targetSize * scale));
  const bh = Math.max(48, Math.round(targetSize * scale));

  const small = document.createElement('canvas');
  small.width = bw;
  small.height = bh;
  const sCtx = small.getContext('2d');
  if (!sCtx) return source;

  sCtx.imageSmoothingEnabled = true;
  sCtx.imageSmoothingQuality = 'high';
  sCtx.drawImage(source, 0, 0, bw, bh);

  const imgData = sCtx.getImageData(0, 0, bw, bh);
  const src = imgData.data;
  const tmp = new Uint8ClampedArray(src.length);
  const out = new Uint8ClampedArray(src.length);
  const radius = Math.max(2, Math.round(2 + strength * 6));
  const passes = strength > 0.45 ? 3 : 2;

  let current = src;
  for (let pass = 0; pass < passes; pass++) {
    // Horizontal pass
    for (let y = 0; y < bh; y++) {
      const rowOffset = y * bw * 4;
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let count = 0;
      for (let k = -radius; k <= radius; k++) {
        const px = Math.max(0, Math.min(bw - 1, k));
        const idx = rowOffset + px * 4;
        rSum += current[idx];
        gSum += current[idx + 1];
        bSum += current[idx + 2];
        count++;
      }
      for (let x = 0; x < bw; x++) {
        const idx = rowOffset + x * 4;
        tmp[idx] = rSum / count;
        tmp[idx + 1] = gSum / count;
        tmp[idx + 2] = bSum / count;
        tmp[idx + 3] = 255;

        const outX = Math.max(0, x - radius);
        const inX = Math.min(bw - 1, x + radius + 1);
        const outIdx = rowOffset + outX * 4;
        const inIdx = rowOffset + inX * 4;
        rSum += current[inIdx] - current[outIdx];
        gSum += current[inIdx + 1] - current[outIdx + 1];
        bSum += current[inIdx + 2] - current[outIdx + 2];
      }
    }

    // Vertical pass
    for (let x = 0; x < bw; x++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let count = 0;
      for (let k = -radius; k <= radius; k++) {
        const py = Math.max(0, Math.min(bh - 1, k));
        const idx = (py * bw + x) * 4;
        rSum += tmp[idx];
        gSum += tmp[idx + 1];
        bSum += tmp[idx + 2];
        count++;
      }
      for (let y = 0; y < bh; y++) {
        const idx = (y * bw + x) * 4;
        out[idx] = rSum / count;
        out[idx + 1] = gSum / count;
        out[idx + 2] = bSum / count;
        out[idx + 3] = 255;

        const outY = Math.max(0, y - radius);
        const inY = Math.min(bh - 1, y + radius + 1);
        const outIdx = (outY * bw + x) * 4;
        const inIdx = (inY * bw + x) * 4;
        rSum += tmp[inIdx] - tmp[outIdx];
        gSum += tmp[inIdx + 1] - tmp[outIdx + 1];
        bSum += tmp[inIdx + 2] - tmp[outIdx + 2];
      }
    }

    current = out;
  }

  imgData.data.set(out);
  sCtx.putImageData(imgData, 0, 0);

  const upscaled = document.createElement('canvas');
  upscaled.width = targetSize;
  upscaled.height = targetSize;
  const uCtx = upscaled.getContext('2d');
  if (!uCtx) return source;
  uCtx.imageSmoothingEnabled = true;
  uCtx.imageSmoothingQuality = 'high';
  uCtx.drawImage(small, 0, 0, targetSize, targetSize);
  return upscaled;
}

function applyEnhancementsAndFocus(
  sourceCanvas: HTMLCanvasElement,
  options: PhotoEditOptions
): HTMLCanvasElement {
  const width = sourceCanvas.width;
  const height = sourceCanvas.height;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const outCtx = outCanvas.getContext('2d');
  const srcCtx = sourceCanvas.getContext('2d');
  if (!outCtx || !srcCtx) {
    return sourceCanvas;
  }

  const imageData = srcCtx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const pixelCount = width * height;

  // Luminance histogram for gentle auto-levels stretch (1.5% to 98.5%)
  const hist = new Uint32Array(256);
  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    hist[lum] += 1;
  }

  let low = 0;
  let high = 255;
  let acc = 0;
  const lowTarget = pixelCount * 0.015;
  const highTarget = pixelCount * 0.985;

  for (let i = 0; i < 256; i++) {
    acc += hist[i];
    if (acc >= lowTarget) {
      low = i;
      break;
    }
  }
  acc = 0;
  for (let i = 0; i < 256; i++) {
    acc += hist[i];
    if (acc >= highTarget) {
      high = i;
      break;
    }
  }

  const stretchRange = Math.max(80, high - low);
  const stretchStrength = 0.48;

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (let i = 0; i < data.length; i += 16) {
    sumR += data[i];
    sumG += data[i + 1];
    sumB += data[i + 2];
  }
  const avgGray = (sumR + sumG + sumB) / 3 || 1;
  const warmthShift = options.warmth * 0.65;
  const wbR = clamp(avgGray / (sumR || 1), 0.94, 1.07) * 1.015;
  const wbG = clamp(avgGray / (sumG || 1), 0.95, 1.05) * 1.005;
  const wbB = clamp(avgGray / (sumB || 1), 0.93, 1.06) * 0.99;

  const sampleCount = pixelCount / 4;
  const meanLum = avgGray / Math.max(1, sampleCount);
  const autoLift = meanLum < 128 ? clamp((132 - meanLum) * 0.22, 0, 18) : 3;
  const totalLift = autoLift + options.brightness * 1.25;
  const contrastFactor = 1.06 + options.contrast * 0.012;
  const satFactor = Math.max(0.2, 1.1 + options.saturation * 0.014);

  const adjusted = new Uint8ClampedArray(data.length);

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    const sr = ((r - low) / stretchRange) * 255;
    const sg = ((g - low) / stretchRange) * 255;
    const sb = ((b - low) / stretchRange) * 255;
    r = r * (1 - stretchStrength) + sr * stretchStrength;
    g = g * (1 - stretchStrength) + sg * stretchStrength;
    b = b * (1 - stretchStrength) + sb * stretchStrength;

    r = r * wbR + totalLift + warmthShift;
    g = g * wbG + totalLift + warmthShift * 0.2;
    b = b * wbB + totalLift - warmthShift * 0.85;

    r = (r - 128) * contrastFactor + 128;
    g = (g - 128) * contrastFactor + 128;
    b = (b - 128) * contrastFactor + 128;

    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    adjusted[i] = clamp(gray + (r - gray) * satFactor);
    adjusted[i + 1] = clamp(gray + (g - gray) * satFactor);
    adjusted[i + 2] = clamp(gray + (b - gray) * satFactor);
    adjusted[i + 3] = 255;
  }

  // Unsharp mask convolution for crisp clay, wood, and woven textures
  const sharpAmount = Math.max(0, Math.min(100, options.sharpness)) / 100 * 0.72;
  const sharpened = new Uint8ClampedArray(adjusted.length);

  if (sharpAmount > 0.01) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
          sharpened[idx] = adjusted[idx];
          sharpened[idx + 1] = adjusted[idx + 1];
          sharpened[idx + 2] = adjusted[idx + 2];
          sharpened[idx + 3] = 255;
          continue;
        }
        const up = ((y - 1) * width + x) * 4;
        const down = ((y + 1) * width + x) * 4;
        const left = (y * width + (x - 1)) * 4;
        const right = (y * width + (x + 1)) * 4;

        for (let c = 0; c < 3; c++) {
          const center = adjusted[idx + c];
          const blur =
            (adjusted[up + c] + adjusted[down + c] + adjusted[left + c] + adjusted[right + c]) / 4;
          sharpened[idx + c] = clamp(center + (center - blur) * sharpAmount);
        }
        sharpened[idx + 3] = 255;
      }
    }
    imageData.data.set(sharpened);
  } else {
    imageData.data.set(adjusted);
  }

  outCtx.putImageData(imageData, 0, 0);

  // Soft portrait / product-focus radial blur around tap target
  if (options.blurStrength > 1) {
    const blurred = createBlurredCanvas(outCanvas, options.blurStrength);
    const fx = (options.zoom > 1.01 ? 0.5 : options.focusX) * width;
    const fy = (options.zoom > 1.01 ? 0.5 : options.focusY) * height;
    const innerR = Math.max(width * 0.14, options.focusRadius * width * 0.62);
    const outerR = Math.max(innerR + width * 0.18, options.focusRadius * width * 1.18);

    // Mask canvas: opaque at edges (blurred), transparent at center (sharp product)
    const blurMaskCanvas = document.createElement('canvas');
    blurMaskCanvas.width = width;
    blurMaskCanvas.height = height;
    const mCtx = blurMaskCanvas.getContext('2d');
    if (mCtx) {
      mCtx.drawImage(blurred, 0, 0);
      mCtx.globalCompositeOperation = 'destination-in';
      const grad = mCtx.createRadialGradient(fx, fy, innerR, fx, fy, outerR);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.62)');
      grad.addColorStop(1, 'rgba(0,0,0,1)');
      mCtx.fillStyle = grad;
      mCtx.fillRect(0, 0, width, height);
      outCtx.drawImage(blurMaskCanvas, 0, 0);
    }
  }

  // Optional gentle studio edge vignette to draw eyes straight to the artisan piece
  if (options.vignette > 1) {
    const vStrength = (options.vignette / 100) * 0.42;
    const fx = (options.zoom > 1.01 ? 0.5 : options.focusX) * width;
    const fy = (options.zoom > 1.01 ? 0.5 : options.focusY) * height;
    const grad = outCtx.createRadialGradient(
      fx,
      fy,
      width * 0.24,
      fx,
      fy,
      width * 0.72
    );
    grad.addColorStop(0, 'rgba(34, 33, 30, 0)');
    grad.addColorStop(1, `rgba(34, 33, 30, ${vStrength.toFixed(3)})`);
    outCtx.fillStyle = grad;
    outCtx.fillRect(0, 0, width, height);
  }

  return outCanvas;
}

function encodeOptimized(canvas: HTMLCanvasElement, quality = 0.82): string {
  const MAX_DATA_URL_LEN = 260000;
  const qualities = [quality, 0.74, 0.64, 0.54];
  for (const q of qualities) {
    const webp = canvas.toDataURL('image/webp', q);
    const candidate = webp.startsWith('data:image/webp')
      ? webp
      : canvas.toDataURL('image/jpeg', q);
    if (candidate.length <= MAX_DATA_URL_LEN) {
      return candidate;
    }
  }
  return canvas.toDataURL('image/jpeg', 0.45);
}

export async function processProductImage(
  fileOrDataUrl: File | string,
  optionsOrFocus: ImageFocus | Partial<PhotoEditOptions> = 'center'
): Promise<ProcessedImagePair> {
  const options: PhotoEditOptions =
    typeof optionsOrFocus === 'string'
      ? { ...DEFAULT_EDIT_OPTIONS, focus: optionsOrFocus }
      : { ...DEFAULT_EDIT_OPTIONS, ...optionsOrFocus };

  const sourceUrl =
    typeof fileOrDataUrl === 'string'
      ? fileOrDataUrl
      : await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('No se pudo cargar el archivo de imagen.'));
          reader.readAsDataURL(fileOrDataUrl);
        });

  const img = await loadImage(sourceUrl);
  const rotated = options.rotation === 0 ? img : drawRotatedBase(img, options.rotation);
  const originalCanvas = drawCroppedSquare(rotated, options, TARGET_SIZE);
  const enhancedCanvas = applyEnhancementsAndFocus(originalCanvas, options);

  const originalDataUrl = encodeOptimized(originalCanvas, 0.8);
  const enhancedDataUrl = encodeOptimized(enhancedCanvas, 0.82);

  return {
    originalDataUrl,
    enhancedDataUrl,
    originalSizeKb: estimateKb(originalDataUrl),
    enhancedSizeKb: estimateKb(enhancedDataUrl),
    width: TARGET_SIZE,
    height: TARGET_SIZE,
  };
}
