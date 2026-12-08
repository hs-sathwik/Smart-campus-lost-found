import { useRef, useState } from 'react';
import { ImagePlus, X, UploadCloud } from 'lucide-react';
import { validateImageFile } from '../utils/validators.js';

export default function ImageUploadField({
  previewUrl,
  onFileSelect,
  onClear,
  error,
}) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleSelectedFile = (file) => {
    if (!file) return;
    const validationErr = validateImageFile(file);
    if (validationErr) {
      setLocalError(validationErr);
      return;
    }
    setLocalError('');
    onFileSelect(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    handleSelectedFile(file);
  };

  const displayError = localError || error;

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">
        Item Photograph <span className="text-xs font-normal text-slate-400">(Optional, max 5MB)</span>
      </label>

      {previewUrl ? (
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
          <img
            src={previewUrl}
            alt="Item preview"
            className="h-56 w-full object-contain bg-slate-100"
          />
          <button
            type="button"
            onClick={() => {
              setLocalError('');
              if (inputRef.current) inputRef.current.value = '';
              onClear();
            }}
            className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-slate-900"
          >
            <X className="h-3.5 w-3.5" /> Remove
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
            dragActive
              ? 'border-campus-500 bg-campus-50'
              : 'border-slate-200 bg-slate-50/70 hover:border-campus-300 hover:bg-campus-50/30'
          }`}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-campus-600 shadow-sm">
            {dragActive ? <UploadCloud className="h-6 w-6" /> : <ImagePlus className="h-6 w-6" />}
          </div>
          <p className="text-sm font-medium text-slate-700">
            Click to upload or drag &amp; drop an image
          </p>
          <p className="mt-1 text-xs text-slate-500">JPG, PNG, WebP or GIF up to 5MB</p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => handleSelectedFile(e.target.files?.[0])}
      />

      {displayError && (
        <p className="mt-1.5 text-xs font-medium text-rose-600">{displayError}</p>
      )}
    </div>
  );
}
