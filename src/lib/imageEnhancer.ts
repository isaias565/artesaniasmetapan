export type ImageFocus = 'center' | 'top' | 'bottom';

export interface ProcessedImagePair {
  originalDataUrl: string;
  enhancedDataUrl: string;
  originalSizeKb: number;
  enhancedSizeKb: number;
  width: number;
  height: number;
}

const TARGET_SIZE = 720;

function loadImage(src: string): Promise<HTMLImageElement> {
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

function drawCroppedSquare(
  img: HTMLImageElement,
  focus: ImageFocus,
  size: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el editor de imagen en este navegador.');
  }

  ctx.fillStyle = '#F6F5F1';
  ctx.fillRect(0, 0, size, size);

  const naturalRatio = img.naturalWidth / img.naturalHeight;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (naturalRatio > 1) {
    sw = img.naturalHeight;
    sx = (img.naturalWidth - sw) / 2;
  } else if (naturalRatio < 1) {
    sh = img.naturalWidth;
    if (focus === 'top') {
      sy = Math.min(img.naturalHeight - sh, img.naturalHeight * 0.08);
    } else if (focus === 'bottom') {
      sy = Math.max(0, img.naturalHeight - sh - img.naturalHeight * 0.05);
    } else {
      sy = (img.naturalHeight - sh) / 2;
    }
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);
  return canvas;
}

function applyAutoEnhancement(sourceCanvas: HTMLCanvasElement): HTMLCanvasElement {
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

  // Build luminance histogram for gentle auto-levels stretch (1st to 99th percentile)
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

  // Blend lightly so we never blow out highlights or crush clay shadows
  const stretchRange = Math.max(80, high - low);
  const stretchStrength = 0.48;

  // Average channel luminance to nudge toward balanced soft daylight
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (let i = 0; i < data.length; i += 16) {
    sumR += data[i];
    sumG += data[i + 1];
    sumB += data[i + 2];
  }
  const avgGray = (sumR + sumG + sumB) / 3 || 1;
  const wbR = clamp(avgGray / (sumR || 1), 0.94, 1.07) * 1.015;
  const wbG = clamp(avgGray / (sumG || 1), 0.95, 1.05) * 1.005;
  const wbB = clamp(avgGray / (sumB || 1), 0.93, 1.06) * 0.99;

  // Measure brightness to gently brighten dim phone photos
  const sampleCount = pixelCount / 4;
  const meanLum = avgGray / Math.max(1, sampleCount);
  const brightnessLift = meanLum < 128 ? clamp((132 - meanLum) * 0.22, 0, 18) : 3;

  const adjusted = new Uint8ClampedArray(data.length);

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // Gentle auto-levels blend
    const sr = ((r - low) / stretchRange) * 255;
    const sg = ((g - low) / stretchRange) * 255;
    const sb = ((b - low) / stretchRange) * 255;
    r = r * (1 - stretchStrength) + sr * stretchStrength;
    g = g * (1 - stretchStrength) + sg * stretchStrength;
    b = b * (1 - stretchStrength) + sb * stretchStrength;

    // Soft daylight white balance + lift
    r = r * wbR + brightnessLift;
    g = g * wbG + brightnessLift;
    b = b * wbB + brightnessLift;

    // Subtle S-curve contrast & clean natural saturation (+11%)
    r = (r - 128) * 1.06 + 128;
    g = (g - 128) * 1.06 + 128;
    b = (b - 128) * 1.06 + 128;

    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = 1.11;
    adjusted[i] = clamp(gray + (r - gray) * sat);
    adjusted[i + 1] = clamp(gray + (g - gray) * sat);
    adjusted[i + 2] = clamp(gray + (b - gray) * sat);
    adjusted[i + 3] = 255;
  }

  // Soft unsharp mask (3x3 convolution) to bring out artisan weave, clay, and wood grain
  const sharpened = new Uint8ClampedArray(adjusted.length);
  const amount = 0.26;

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
        sharpened[idx + c] = clamp(center + (center - blur) * amount);
      }
      sharpened[idx + 3] = 255;
    }
  }

  imageData.data.set(sharpened);
  outCtx.putImageData(imageData, 0, 0);
  return outCanvas;
}

function encodeOptimized(canvas: HTMLCanvasElement, quality = 0.8): string {
  const MAX_DATA_URL_LEN = 260000;
  const qualities = [quality, 0.72, 0.62, 0.52];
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
  focus: ImageFocus = 'center'
): Promise<ProcessedImagePair> {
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
  const originalCanvas = drawCroppedSquare(img, focus, TARGET_SIZE);
  const enhancedCanvas = applyAutoEnhancement(originalCanvas);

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
