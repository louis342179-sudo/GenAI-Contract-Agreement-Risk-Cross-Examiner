import React, { useRef, useState } from 'react';
import {
  Shield,
  Upload,
  X,
  Eye,
  EyeOff,
  SearchCheck,
  Loader2,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import type { MaskingResult, PresetContract } from '../types/contract.ts';
import { splitMaskedSegments } from '../logic/piiMasker.ts';

interface InputWorkspaceProps {
  presets: PresetContract[];
  activePresetId: string | null;
  rawText: string;
  onSelectPreset: (preset: PresetContract) => void;
  onChangeText: (text: string) => void;
  imagePreviewUrl: string | null;
  imageError: string | null;
  onUploadImage: (file: File) => void;
  onRemoveImage: () => void;
  maskingResult: MaskingResult;
  onRunAudit: () => void;
  isAuditing: boolean;
  apiError: string | null;
}

export function InputWorkspace({
  presets,
  activePresetId,
  rawText,
  onSelectPreset,
  onChangeText,
  imagePreviewUrl,
  imageError,
  onUploadImage,
  onRemoveImage,
  maskingResult,
  onRunAudit,
  isAuditing,
  apiError,
}: InputWorkspaceProps) {
  const [showMaskedPayload, setShowMaskedPayload] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadImage(file);
    }
    e.target.value = '';
  };

  const segments = splitMaskedSegments(maskingResult.maskedText);
  const canSubmit = (rawText.trim().length > 0 || Boolean(imagePreviewUrl)) && !isAuditing;

  return (
    <section
      aria-labelledby="zone-1-heading"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col gap-5 no-print"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id="zone-1-heading" className="text-base font-bold text-slate-900">
            1. Contract Input & Local Privacy Shield
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Load a sample case or paste your agreement. Personal IDs are masked in your browser first.
          </p>
        </div>
      </div>

      {/* 3 One-Click Sample Presets */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-slate-700">Sample Contracts (1-Click Load)</span>
        <div className="grid grid-cols-1 gap-2">
          {presets.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                aria-pressed={isActive}
                className={`min-w-0 text-left px-3 py-2.5 rounded-lg border transition-colors ${
                  isActive
                    ? 'bg-emerald-50/70 border-emerald-700 text-slate-900'
                    : 'bg-slate-50/60 border-slate-200 text-slate-800 hover:bg-slate-100/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <span className="text-xs font-bold text-slate-900 truncate">{preset.shortLabel}</span>
                  {isActive && (
                    <span className="text-[11px] font-semibold text-emerald-800 shrink-0">Active</span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5 truncate">{preset.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Textarea */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="contract-input" className="text-xs font-semibold text-slate-700">
            Contract or Offer Letter Text
          </label>
          {rawText.length > 0 && (
            <button
              type="button"
              onClick={() => onChangeText('')}
              aria-label="Clear contract text"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>
        <textarea
          id="contract-input"
          aria-label="Contract or offer letter text"
          rows={8}
          value={rawText}
          onChange={(e) => onChangeText(e.target.value)}
          placeholder="Paste rental lease, employment bond, or internship offer clauses here..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs leading-relaxed text-slate-900 placeholder:text-slate-600 focus:border-emerald-700 focus:outline-hidden resize-y"
        />
      </div>

      {/* Optional Photo Upload */}
      <div className="flex flex-col gap-2 pt-3 border-t border-slate-100">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="clause-photo-upload" className="text-xs font-semibold text-slate-700">
            Optional Clause Photo (Max 2 MB)
          </label>
          <button
            type="button"
            aria-label="Attach cropped clause photo"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Attach Photo
          </button>
          <input
            ref={fileInputRef}
            id="clause-photo-upload"
            aria-label="Upload cropped clause photo"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="sr-only"
          />
        </div>
        <p className="text-[11px] text-amber-800 bg-amber-50/70 border border-amber-200 rounded-md px-2.5 py-1.5">
          Upload cropped clause photos only; personal details inside images are not masked
          automatically.
        </p>

        {imageError && (
          <div
            role="alert"
            className="flex items-center gap-1.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-2.5 py-1.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{imageError}</span>
          </div>
        )}

        {imagePreviewUrl && (
          <div className="relative flex items-center gap-3 p-2 border border-slate-200 rounded-lg bg-slate-50">
            <img
              src={imagePreviewUrl}
              alt="Uploaded contract clause preview"
              className="w-14 h-14 object-cover rounded border border-slate-200 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-slate-800">Clause image attached</p>
              <p className="text-[11px] text-slate-600">Will be sent with masked text</p>
            </div>
            <button
              type="button"
              onClick={onRemoveImage}
              aria-label="Remove attached clause image"
              className="p-1.5 text-slate-600 hover:text-red-700 rounded-md hover:bg-white transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Zero-Leak Privacy Shield */}
      <div className="flex flex-col gap-2.5 pt-3 border-t border-slate-100">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span className="text-xs font-bold text-slate-900">Zero-Leak Privacy Shield</span>
          </div>
          <span
            aria-live="polite"
            className="text-xs font-mono font-semibold tabular-nums text-emerald-800"
          >
            {maskingResult.redactionCount} masked locally
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1 text-center border border-slate-200 rounded-lg py-2 px-1 bg-slate-50/70">
          <div>
            <div className="text-[11px] text-slate-600">Phone</div>
            <div className="text-xs font-mono font-semibold tabular-nums text-slate-900">
              {maskingResult.countsByType.PHONE}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-600">PAN</div>
            <div className="text-xs font-mono font-semibold tabular-nums text-slate-900">
              {maskingResult.countsByType.PAN}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-600">Aadhaar</div>
            <div className="text-xs font-mono font-semibold tabular-nums text-slate-900">
              {maskingResult.countsByType.AADHAAR}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-600">UPI</div>
            <div className="text-xs font-mono font-semibold tabular-nums text-slate-900">
              {maskingResult.countsByType.UPI}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-600">Email</div>
            <div className="text-xs font-mono font-semibold tabular-nums text-slate-900">
              {maskingResult.countsByType.EMAIL}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowMaskedPayload((prev) => !prev)}
          aria-expanded={showMaskedPayload}
          aria-controls="masked-payload-preview"
          className="inline-flex items-center justify-between w-full px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
        >
          <span>Inspect Masked Payload Sent to Server</span>
          {showMaskedPayload ? (
            <EyeOff className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
          ) : (
            <Eye className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
          )}
        </button>

        {showMaskedPayload && (
          <div
            id="masked-payload-preview"
            aria-label="Sanitized contract payload preview"
            className="max-h-44 overflow-y-auto rounded-lg border border-slate-200 bg-slate-900 text-slate-100 p-3 text-[11px] font-mono leading-relaxed whitespace-pre-wrap break-words"
          >
            {segments.length === 0 ? (
              <span className="text-slate-400">No text entered yet.</span>
            ) : (
              segments.map((seg, idx) =>
                seg.isToken ? (
                  <mark
                    key={idx}
                    className="bg-emerald-400/20 text-emerald-300 font-semibold px-1 rounded"
                  >
                    {seg.text}
                  </mark>
                ) : (
                  <span key={idx}>{seg.text}</span>
                )
              )
            )}
          </div>
        )}
      </div>

      {apiError && (
        <div
          role="status"
          aria-live="polite"
          className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
        >
          {apiError}
        </div>
      )}

      {/* Primary CTA */}
      <button
        type="button"
        onClick={onRunAudit}
        disabled={!canSubmit}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-emerald-800 hover:bg-emerald-900 disabled:bg-slate-200 disabled:text-slate-600 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
      >
        {isAuditing ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Cross-Examining Contract...</span>
          </>
        ) : (
          <>
            <SearchCheck className="w-4 h-4" aria-hidden="true" />
            <span>Cross-Examine Contract</span>
          </>
        )}
      </button>
    </section>
  );
}
