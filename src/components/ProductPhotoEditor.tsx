import { useRef, useState } from 'react';
import { Check, ImagePlus, Smartphone } from 'lucide-react';
import {
  processProductImage,
  type ImageFocus,
  type ProcessedImagePair,
} from '../lib/imageEnhancer';
import { ArtisanImage } from './ArtisanImage';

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
  const [rawSource, setRawSource] = useState<string | null>(null);
  const [pair, setPair] = useState<ProcessedImagePair | null>(null);
  const [choice, setChoice] = useState<'original' | 'enhanced'>('enhanced');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const runProcessor = async (
    source: File | string,
    focus: ImageFocus,
    preferredChoice: 'original' | 'enhanced' = 'enhanced'
  ) => {
    setProcessing(true);
    setError('');
    try {
      const processed = await processProductImage(source, focus);
      setPair(processed);
      setChoice(preferredChoice);
      onChange({
        imageUrl:
          preferredChoice === 'enhanced'
            ? processed.enhancedDataUrl
            : processed.originalDataUrl,
        imageFocus: focus,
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

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Selecciona un archivo de imagen (JPG, PNG o WebP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      setRawSource(dataUrl);
      void runProcessor(dataUrl, imageFocus, 'enhanced');
    };
    reader.onerror = () => setError('No se pudo leer el archivo seleccionado.');
    reader.readAsDataURL(file);
  };

  const handleSelectChoice = (next: 'original' | 'enhanced') => {
    if (!pair) return;
    setChoice(next);
    onChange({
      imageUrl: next === 'enhanced' ? pair.enhancedDataUrl : pair.originalDataUrl,
      imageFocus,
    });
  };

  const handleFocusChange = (focus: ImageFocus) => {
    if (rawSource) {
      void runProcessor(rawSource, focus, choice);
    } else {
      onChange({ imageUrl, imageFocus: focus });
    }
  };

  const numericPrice = Number.parseFloat(productPrice);
  const priceLabel = Number.isFinite(numericPrice) ? `$${numericPrice.toFixed(2)}` : '$0.00';

  return (
    <div className="space-y-4 rounded-xl border border-[#E4E2DC] bg-[#F6F5F1] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#2A2B28]">Foto del producto (móvil)</p>
          <p className="text-xs text-[#66645E]">
            Se recorta y optimiza automáticamente gratis; puedes elegir entre original o mejorada.
          </p>
        </div>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={processing}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-[#53685A] bg-[#FBFAF7] px-3.5 text-xs font-medium text-[#53685A] transition-colors hover:bg-[#EAEEE9] disabled:opacity-60"
        >
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          <span>{processing ? 'Procesando...' : imageUrl ? 'Subir otra foto' : 'Subir foto'}</span>
        </button>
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

      {/* Framing alignment control */}
      {(pair || imageUrl) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E2DC] pt-3">
          <span className="text-xs text-[#66645E]">Encuadre en celular:</span>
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
                onClick={() => handleFocusChange(opt.value)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  imageFocus === opt.value
                    ? 'bg-[#FBFAF7] text-[#2A2B28] shadow-sm'
                    : 'text-[#66645E] hover:text-[#2A2B28]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Side-by-side Original vs Enhanced picker */}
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

          <button
            type="button"
            onClick={() => handleSelectChoice('enhanced')}
            className={`flex flex-col overflow-hidden rounded-xl border text-left transition-colors ${
              choice === 'enhanced'
                ? 'border-[#53685A] bg-[#FBFAF7] ring-1 ring-[#53685A]'
                : 'border-[#E4E2DC] bg-[#FBFAF7] hover:border-[#C8C5BC]'
            }`}
          >
            <div className="aspect-square w-full overflow-hidden bg-[#ECEAE3]">
              <img
                src={pair.enhancedDataUrl}
                alt="Versión mejorada automáticamente"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex items-center justify-between p-3 text-xs">
              <div>
                <p className="font-medium text-[#2A2B28]">Mejorada automática</p>
                <p className="tabular-nums text-[#66645E]">
                  Luz, color y nitidez · {pair.enhancedSizeKb} KB
                </p>
              </div>
              {choice === 'enhanced' && (
                <Check className="h-4 w-4 shrink-0 text-[#53685A]" aria-hidden="true" />
              )}
            </div>
          </button>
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
                focus={imageFocus}
                fallbackTitle="Vista previa"
              />
            </div>
            <div className="p-1.5">
              <p className="truncate text-[10px] font-medium text-[#2A2B28]">
                {productName || 'Nombre de pieza'}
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
              Así se verá centrada tu pieza en el catálogo móvil. Si elegiste una foto recién
              subida, puedes alternar entre <em>Original ajustada</em> y{' '}
              <em>Mejorada automática</em> antes de guardar.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
