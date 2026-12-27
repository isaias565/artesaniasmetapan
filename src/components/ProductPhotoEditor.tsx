import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Focus,
  ImagePlus,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import {
  DEFAULT_EDIT_OPTIONS,
  PHOTO_PRESETS,
  processProductImage,
  type ImageFocus,
  type PhotoEditOptions,
  type PhotoPreset,
  type ProcessedImagePair,
} from '../lib/imageEnhancer';
import { ArtisanImage, resolveAssetUrl } from './ArtisanImage';

interface ProductPhotoEditorProps {
  imageUrl: string;
  imageFocus: ImageFocus;
  productName: string;
  productPrice: string;
  onChange: (next: { imageUrl: string; imageFocus: ImageFocus }) => void;
}

export function ProductPhotoEditor({
  imageUrl,
  imageFocus,
  productName,
  productPrice,
  onChange,
}: ProductPhotoEditorProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<number | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const [rawSource, setRawSource] = useState<string | null>(null);
  const [pair, setPair] = useState<ProcessedImagePair | null>(null);
  const [choice, setChoice] = useState<'original' | 'enhanced'>('enhanced');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [showFineControls, setShowFineControls] = useState(false);
  const [options, setOptions] = useState<PhotoEditOptions>({
    ...DEFAULT_EDIT_OPTIONS,
    focus: imageFocus,
  });

  const runProcessor = async (
    source: string,
    nextOptions: PhotoEditOptions,
    preferredChoice: 'original' | 'enhanced' = 'enhanced'
  ) => {
    setProcessing(true);
    setError('');
    try {
      const processed = await processProductImage(source, nextOptions);
      setPair(processed);
      setChoice(preferredChoice);
      onChangeRef.current({
        imageUrl:
          preferredChoice === 'enhanced'
            ? processed.enhancedDataUrl
            : processed.originalDataUrl,
        imageFocus: nextOptions.focus,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos procesar la foto. Intenta con otra imagen.'
      );
    } finally {
      setProcessing(false);
    }
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const scheduleProcess = (
    source: string,
    nextOptions: PhotoEditOptions,
    preferredChoice: 'original' | 'enhanced' = 'enhanced',
    delayMs = 90
  ) => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
    }
    debounceRef.current = window.setTimeout(() => {
      void runProcessor(source, nextOptions, preferredChoice);
    }, delayMs);
  };

  const updateOption = (
    patch: Partial<PhotoEditOptions>,
    preferredChoice: 'original' | 'enhanced' = 'enhanced',
    immediate = false
  ) => {
    setOptions((prev) => {
      const next = { ...prev, ...patch };
      if (rawSource) {
        if (immediate) {
          void runProcessor(rawSource, next, preferredChoice);
        } else {
          scheduleProcess(rawSource, next, preferredChoice, 100);
        }
      } else if (patch.focus) {
        onChangeRef.current({ imageUrl, imageFocus: patch.focus });
      }
      return next;
    });
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Selecciona un archivo de imagen (JPG, PNG o WebP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const freshOptions: PhotoEditOptions = {
        ...DEFAULT_EDIT_OPTIONS,
        focus: imageFocus,
      };
      setRawSource(dataUrl);
      setOptions(freshOptions);
      void runProcessor(dataUrl, freshOptions, 'enhanced');
    };
    reader.onerror = () => setError('No se pudo leer el archivo seleccionado.');
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleEditExistingPhoto = () => {
    if (!imageUrl) return;
    const resolved = resolveAssetUrl(imageUrl);
    const freshOptions: PhotoEditOptions = {
      ...DEFAULT_EDIT_OPTIONS,
      focus: imageFocus,
    };
    setRawSource(resolved);
    setOptions(freshOptions);
    void runProcessor(resolved, freshOptions, 'enhanced');
  };

  const handleSelectPreset = (presetId: PhotoPreset) => {
    const found = PHOTO_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    updateOption({ preset: presetId, ...found.patch }, 'enhanced', true);
  };

  const handleSelectChoice = (next: 'original' | 'enhanced') => {
    if (!pair) return;
    setChoice(next);
    onChangeRef.current({
      imageUrl: next === 'enhanced' ? pair.enhancedDataUrl : pair.originalDataUrl,
      imageFocus: options.focus,
    });
  };

  const handleRotate = () => {
    const nextRotation = ((options.rotation + 90) % 360) as 0 | 90 | 180 | 270;
    updateOption({ rotation: nextRotation }, choice, true);
  };

  const handleReset = () => {
    const resetOptions: PhotoEditOptions = {
      ...DEFAULT_EDIT_OPTIONS,
      focus: options.focus,
    };
    setOptions(resetOptions);
    if (rawSource) {
      void runProcessor(rawSource, resetOptions, 'enhanced');
    }
  };

  const handleTapFocus = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!rawSource) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const fx = Math.max(0.12, Math.min(0.88, (event.clientX - rect.left) / rect.width));
    const fy = Math.max(0.12, Math.min(0.88, (event.clientY - rect.top) / rect.height));
    const nextBlur = options.blurStrength < 10 ? 52 : options.blurStrength;
    updateOption(
      { focusX: fx, focusY: fy, blurStrength: nextBlur, preset: 'portrait' },
      'enhanced',
      true
    );
  };

  const numericPrice = Number.parseFloat(productPrice);
  const priceLabel = Number.isFinite(numericPrice) ? `$${numericPrice.toFixed(2)}` : '$0.00';

  return (
    <div className="space-y-4 rounded-xl border border-[#E4E2DC] bg-[#F6F5F1] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#2A2B28]">Estudio de foto gratuito</p>
          <p className="text-xs text-[#66645E]">
            Mejora luz, color y nitidez, recorta manos con zoom o desenfoca las orillas al instante.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {imageUrl && !rawSource && (
            <button
              type="button"
              onClick={handleEditExistingPhoto}
              disabled={processing}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[#D8D5CD] bg-[#FBFAF7] px-3 text-xs font-medium text-[#2A2B28] transition-colors hover:border-[#53685A] hover:text-[#53685A] disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mejorar foto actual</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={processing}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-[#53685A] bg-[#FBFAF7] px-3.5 text-xs font-medium text-[#53685A] transition-colors hover:bg-[#EAEEE9] disabled:opacity-60"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span>{processing ? 'Procesando...' : imageUrl ? 'Subir otra foto' : 'Subir foto'}</span>
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {error && (
        <p className="rounded-lg border border-[#D9B8B0] bg-[#FBF1EE] px-3 py-2 text-xs text-[#7D3A2D]">
          {error}
        </p>
      )}

      {/* Framing alignment + Rotate + Reset */}
      {(pair || imageUrl) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E2DC] pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#66645E]">Encuadre:</span>
            <div className="inline-flex gap-1 rounded-lg bg-[#ECEAE3] p-1">
              {(
                [
                  { value: 'top', label: 'Arriba' },
                  { value: 'center', label: 'Centro' },
                  { value: 'bottom', label: 'Abajo' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateOption({ focus: opt.value }, choice, true)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    options.focus === opt.value
                      ? 'bg-[#FBFAF7] text-[#2A2B28] shadow-sm'
                      : 'text-[#66645E] hover:text-[#2A2B28]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {rawSource && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRotate}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D8D5CD] bg-[#FBFAF7] px-2.5 text-xs font-medium text-[#2A2B28] hover:border-[#53685A]"
                aria-label="Rotar foto 90 grados"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rotar</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D8D5CD] bg-[#FBFAF7] px-2.5 text-xs font-medium text-[#66645E] hover:border-[#53685A] hover:text-[#2A2B28]"
                aria-label="Restablecer ajustes"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reiniciar</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* One-click free studio presets */}
      {rawSource && (
        <div className="space-y-2 border-t border-[#E4E2DC] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#2A2B28]">Estilos rápidos (gratis):</span>
            <button
              type="button"
              onClick={() => setShowFineControls((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#53685A] hover:underline"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showFineControls ? 'Ocultar ajustes finos' : 'Ajustes de luz y color'}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PHOTO_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                title={preset.hint}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  options.preset === preset.id
                    ? 'border-[#53685A] bg-[#53685A] text-[#FBFAF7]'
                    : 'border-[#D8D5CD] bg-[#FBFAF7] text-[#2A2B28] hover:border-[#53685A]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Product focus / bokeh blur & zoom controls (to soften or crop out hands!) */}
      {rawSource && (
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E4E2DC] bg-[#FBFAF7] p-3.5 sm:grid-cols-2">
          <label className="block text-xs">
            <div className="mb-1 flex items-center justify-between text-[#2A2B28]">
              <span className="font-medium">Desenfoque de fondo / orillas</span>
              <span className="tabular-nums text-[#66645E]">{options.blurStrength}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="2"
              value={options.blurStrength}
              onChange={(e) =>
                updateOption({ blurStrength: Number(e.target.value) }, 'enhanced')
              }
              className="w-full accent-[#53685A]"
            />
          </label>

          <label className="block text-xs">
            <div className="mb-1 flex items-center justify-between text-[#2A2B28]">
              <span className="font-medium">Zoom (recortar manos/orillas)</span>
              <span className="tabular-nums text-[#66645E]">{options.zoom.toFixed(2)}×</span>
            </div>
            <input
              type="range"
              min="1"
              max="2"
              step="0.05"
              value={options.zoom}
              onChange={(e) => updateOption({ zoom: Number(e.target.value) }, 'enhanced')}
              className="w-full accent-[#53685A]"
            />
          </label>

          <label className="block text-xs">
            <div className="mb-1 flex items-center justify-between text-[#2A2B28]">
              <span className="font-medium">Tamaño de zona nítida</span>
              <span className="tabular-nums text-[#66645E]">
                {Math.round(options.focusRadius * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.22"
              max="0.72"
              step="0.02"
              value={options.focusRadius}
              onChange={(e) =>
                updateOption({ focusRadius: Number(e.target.value) }, 'enhanced')
              }
              className="w-full accent-[#53685A]"
            />
          </label>

          <label className="block text-xs">
            <div className="mb-1 flex items-center justify-between text-[#2A2B28]">
              <span className="font-medium">Suavizar orillas (viñeta)</span>
              <span className="tabular-nums text-[#66645E]">{options.vignette}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="2"
              value={options.vignette}
              onChange={(e) =>
                updateOption({ vignette: Number(e.target.value) }, 'enhanced')
              }
              className="w-full accent-[#53685A]"
            />
          </label>
        </div>
      )}

      {/* Expandable fine lighting & color adjustments */}
      {rawSource && showFineControls && (
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E4E2DC] bg-[#FBFAF7] p-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block text-xs">
            <div className="mb-1 flex items-center justify-between text-[#2A2B28]">
              <span className="font-medium">Luz / Brillo</span>
              <span className="tabular-nums text-[#66645E]">
                {options.brightness > 0 ? `+${options.brightness}` : options.brightness}
              </span>
            </div>
            <input
              type="range"
              min="-30"
              max="30"
              step="1"
              value={options.brightness}
              onChange={(e) =>
                updateOption({ brightness: Number(e.target.value) }, 'enhanced')
              }
              className="w-full accent-[#53685A]"
            />
          </label>

          <label className="block text-xs">
            <div className="mb-1 flex items-center justify-between text-[#2A2B28]">
              <span className="font-medium">Contraste</span>
              <span className="tabular-nums text-[#66645E]">
                {options.contrast > 0 ? `+${options.contrast}` : options.contrast}
              </span>
            </div>
            <input
              type="range"
              min="-30"
              max="30"
              step="1"
              value={options.contrast}
              onChange={(e) =>
                updateOption({ contrast: Number(e.target.value) }, 'enhanced')
              }
              className="w-full accent-[#53685A]"
            />
          </label>

          <label className="block text-xs">
            <div className="mb-1 flex items-center justify-between text-[#2A2B28]">
              <span className="font-medium">Color (saturación)</span>
              <span className="tabular-nums text-[#66645E]">
                {options.saturation > 0 ? `+${options.saturation}` : options.saturation}
              </span>
            </div>
            <input
              type="range"
              min="-40"
              max="40"
              step="1"
              value={options.saturation}
              onChange={(e) =>
                updateOption({ saturation: Number(e.target.value) }, 'enhanced')
              }
              className="w-full accent-[#53685A]"
            />
          </label>

          <label className="block text-xs">
            <div className="mb-1 flex items-center justify-between text-[#2A2B28]">
              <span className="font-medium">Temperatura</span>
              <span className="tabular-nums text-[#66645E]">
                {options.warmth > 0 ? `Cálida +${options.warmth}` : options.warmth < 0 ? `Fría ${options.warmth}` : 'Neutra'}
              </span>
            </div>
            <input
              type="range"
              min="-30"
              max="30"
              step="1"
              value={options.warmth}
              onChange={(e) => updateOption({ warmth: Number(e.target.value) }, 'enhanced')}
              className="w-full accent-[#53685A]"
            />
          </label>

          <label className="block text-xs sm:col-span-2 lg:col-span-2">
            <div className="mb-1 flex items-center justify-between text-[#2A2B28]">
              <span className="font-medium">Nitidez (textura de barro, madera y tejido)</span>
              <span className="tabular-nums text-[#66645E]">{options.sharpness}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="2"
              value={options.sharpness}
              onChange={(e) =>
                updateOption({ sharpness: Number(e.target.value) }, 'enhanced')
              }
              className="w-full accent-[#53685A]"
            />
          </label>
        </div>
      )}

      {/* Side-by-side Original vs Enhanced picker with tap-to-focus */}
      {pair && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleSelectChoice('original')}
            className={`flex flex-col overflow-hidden rounded-xl border text-left transition-colors ${
              choice === 'original'
                ? 'border-[#53685A] bg-[#FBFAF7] ring-1 ring-[#53685A]'
                : 'border-[#E4E2DC] bg-[#FBFAF7] hover:border-[#C8C5BC]'
            }`}
          >
            <div className="aspect-square w-full overflow-hidden bg-[#ECEAE3]">
              <img
                src={pair.originalDataUrl}
                alt="Versión original ajustada"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex items-center justify-between p-3 text-xs">
              <div>
                <p className="font-medium text-[#2A2B28]">Original ajustada</p>
                <p className="tabular-nums text-[#66645E]">
                  720×720 · {pair.originalSizeKb} KB
                </p>
              </div>
              {choice === 'original' && (
                <Check className="h-4 w-4 shrink-0 text-[#53685A]" aria-hidden="true" />
              )}
            </div>
          </button>

          <div
            className={`flex flex-col overflow-hidden rounded-xl border text-left transition-colors ${
              choice === 'enhanced'
                ? 'border-[#53685A] bg-[#FBFAF7] ring-1 ring-[#53685A]'
                : 'border-[#E4E2DC] bg-[#FBFAF7] hover:border-[#C8C5BC]'
            }`}
          >
            <div
              onClick={handleTapFocus}
              className="relative aspect-square w-full cursor-crosshair overflow-hidden bg-[#ECEAE3]"
              title="Toca el producto para mover el punto de enfoque"
            >
              <img
                src={pair.enhancedDataUrl}
                alt="Versión mejorada automáticamente"
                className="h-full w-full object-cover"
              />
              {options.blurStrength > 1 && options.zoom <= 1.01 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#FBFAF7] shadow-sm"
                  style={{
                    left: `${options.focusX * 100}%`,
                    top: `${options.focusY * 100}%`,
                  }}
                />
              )}
              <span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-[#2A2B28]/70 px-2 py-1 text-[10px] font-medium text-[#FBFAF7]">
                <Focus className="h-3 w-3" aria-hidden="true" />
                <span>Toca el producto para enfocar</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleSelectChoice('enhanced')}
              className="flex w-full items-center justify-between p-3 text-left text-xs"
            >
              <div>
                <p className="font-medium text-[#2A2B28]">
                  Mejorada ({PHOTO_PRESETS.find((p) => p.id === options.preset)?.label ?? 'Auto'})
                </p>
                <p className="tabular-nums text-[#66645E]">
                  Optimizada · {pair.enhancedSizeKb} KB
                </p>
              </div>
              {choice === 'enhanced' && (
                <Check className="h-4 w-4 shrink-0 text-[#53685A]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Live mobile card preview */}
      {imageUrl && (
        <div className="flex items-center gap-4 border-t border-[#E4E2DC] pt-3">
          <div className="w-24 shrink-0 overflow-hidden rounded-lg border border-[#E4E2DC] bg-[#FBFAF7]">
            <div className="aspect-square w-full bg-[#ECEAE3]">
              <ArtisanImage
                src={imageUrl}
                alt="Vista previa en celular"
                focus={options.focus}
                fallbackTitle="Vista previa"
              />
            </div>
            <div className="p-1.5">
              <p className="truncate text-[10px] font-medium text-[#2A2B28]">
                {productName || 'Nombre del producto'}
              </p>
              <p className="tabular-nums text-[10px] text-[#53685A]">{priceLabel}</p>
            </div>
          </div>

          <div className="text-xs leading-relaxed text-[#66645E]">
            <p className="flex items-center gap-1.5 font-medium text-[#2A2B28]">
              <Smartphone className="h-3.5 w-3.5 text-[#53685A]" aria-hidden="true" />
              <span>Vista previa en celular</span>
            </p>
            <p className="mt-1">
              Todo se procesa gratis en tu teléfono o computadora. Toca la foto mejorada para
              marcar dónde está la artesanía o usa <em>Zoom</em> si aparecen manos en las orillas.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
