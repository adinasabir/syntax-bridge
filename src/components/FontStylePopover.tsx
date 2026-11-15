import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import { FontStyleConfig, LanguageMode } from '../compiler/types';
import { resolveThemeTokenColor } from './CodeEditor';

interface FontStylePopoverProps {
  config: FontStyleConfig;
  mode: LanguageMode;
  theme: 'light' | 'dark';
  onChange: (next: FontStyleConfig) => void;
  onReset: () => void;
  onClose: () => void;
}

const FONT_OPTIONS = [
  { label: 'JetBrains Mono (Code)', value: '"JetBrains Mono", monospace', group: 'Roman / Code' },
  { label: 'Fira Code (Ligature)', value: '"Fira Code", monospace', group: 'Roman / Code' },
  { label: 'IBM Plex Mono (Technical)', value: '"IBM Plex Mono", monospace', group: 'Roman / Code' },
  { label: 'Noto Naskh Arabic (Urdu Crisp)', value: '"Noto Naskh Arabic", sans-serif', group: 'Pure Urdu' },
  { label: 'Noto Nastaliq Urdu (Calligraphic)', value: '"Noto Nastaliq Urdu", serif', group: 'Pure Urdu' },
  { label: 'Amiri (Literary Urdu)', value: '"Amiri", serif', group: 'Pure Urdu' },
];

const KEYWORD_COLORS = [
  { label: 'Amber Gold', hex: '#F59E0B' },
  { label: 'Warm Saffron', hex: '#FBBF24' },
  { label: 'Coral Orange', hex: '#FB923C' },
  { label: 'Soft Violet', hex: '#C084FC' },
];

const IDENTIFIER_COLORS = [
  { label: 'Sky Cyan', hex: '#38BDF8' },
  { label: 'Mint Aqua', hex: '#34D399' },
  { label: 'Periwinkle', hex: '#93C5FD' },
  { label: 'Crisp Silver', hex: '#E2E8F0' },
];

export const FontStylePopover: React.FC<FontStylePopoverProps> = ({
  config,
  mode,
  theme,
  onChange,
  onReset,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-label="Custom Font Styling"
      className="absolute right-0 top-full mt-2 w-80 bg-[#FFFFFF] dark:bg-[#2B2E33] border border-[#D1D5DB] dark:border-[#454A52] rounded-lg shadow-xl z-40 p-4 text-sm text-[#111827] dark:text-[#ECEFF4]"
    >
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E5E7EB] dark:border-[#454A52]">
        <h3 className="font-display font-semibold text-sm text-[#111827] dark:text-[#ECEFF4]">
          Font &amp; Syntax Styling
        </h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onReset}
            className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] dark:text-[#9CA3AF] dark:hover:text-[#ECEFF4] dark:hover:bg-[#383D44] transition-colors"
            title={`Reset to ${mode === 'urdu' ? 'Urdu' : 'Roman'} defaults`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] dark:text-[#9CA3AF] dark:hover:text-[#ECEFF4] dark:hover:bg-[#383D44] transition-colors"
            aria-label="Close font settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {/* Font Family */}
        <div>
          <label
            htmlFor="font-family-select"
            className="block text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1.5"
          >
            Font Family
          </label>
          <select
            id="font-family-select"
            value={config.fontFamily}
            onChange={(e) => onChange({ ...config, fontFamily: e.target.value })}
            className="w-full bg-[#F9FAFB] dark:bg-[#32363C] border border-[#D1D5DB] dark:border-[#454A52] rounded-md px-2.5 py-2 text-xs text-[#111827] dark:text-[#ECEFF4] focus:outline-none focus:border-[#0284C7] dark:focus:border-[#38BDF8]"
          >
            {FONT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Font Size & Line Height */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#9CA3AF] mb-1">
              <span>Size</span>
              <span className="tabular-nums text-[#111827] dark:text-[#ECEFF4]">{config.fontSize}px</span>
            </div>
            <input
              type="range"
              min={13}
              max={22}
              step={1}
              value={config.fontSize}
              onChange={(e) => onChange({ ...config, fontSize: Number(e.target.value) })}
              className="w-full accent-[#F59E0B]"
            />
          </div>
          <div>
            <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#9CA3AF] mb-1">
              <span>Line Height</span>
              <span className="tabular-nums text-[#111827] dark:text-[#ECEFF4]">{config.lineHeight.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={1.4}
              max={2.4}
              step={0.1}
              value={config.lineHeight}
              onChange={(e) => onChange({ ...config, lineHeight: Number(e.target.value) })}
              className="w-full accent-[#F59E0B]"
            />
          </div>
        </div>

        {/* Keyword Weight & Style */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">Keyword Style</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...config,
                  keywordWeight: config.keywordWeight === '700' ? '500' : '700',
                })
              }
              className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                config.keywordWeight === '700'
                  ? 'bg-[#E5E7EB] border-[#D97706] text-[#111827] dark:bg-[#3D4249] dark:border-[#F59E0B] dark:text-[#ECEFF4] font-bold'
                  : 'bg-[#F9FAFB] border-[#D1D5DB] text-[#6B7280] dark:bg-[#32363C] dark:border-[#454A52] dark:text-[#9CA3AF]'
              }`}
            >
              Bold
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...config, keywordItalic: !config.keywordItalic })}
              className={`px-2.5 py-1 text-xs rounded-md border italic transition-colors ${
                config.keywordItalic
                  ? 'bg-[#E5E7EB] border-[#D97706] text-[#111827] dark:bg-[#3D4249] dark:border-[#F59E0B] dark:text-[#ECEFF4]'
                  : 'bg-[#F9FAFB] border-[#D1D5DB] text-[#6B7280] dark:bg-[#32363C] dark:border-[#454A52] dark:text-[#9CA3AF]'
              }`}
            >
              Italic
            </button>
          </div>
        </div>

        {/* Keyword Color Swatches */}
        <div>
          <span className="block text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1.5">
            Keyword Color
          </span>
          <div className="grid grid-cols-4 gap-2">
            {KEYWORD_COLORS.map((c) => {
              const active = config.keywordColor === c.hex;
              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => onChange({ ...config, keywordColor: c.hex })}
                  title={c.label}
                  className={`h-7 rounded-md border flex items-center justify-center transition-colors ${
                    active
                      ? 'border-[#111827] bg-[#E5E7EB] dark:border-[#ECEFF4] dark:bg-[#3D4249]'
                      : 'border-[#D1D5DB] bg-[#F9FAFB] dark:border-[#454A52] dark:bg-[#32363C]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-xs"
                    style={{ backgroundColor: resolveThemeTokenColor(c.hex, theme) }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Identifier Color Swatches */}
        <div>
          <span className="block text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1.5">
            Identifier Color
          </span>
          <div className="grid grid-cols-4 gap-2">
            {IDENTIFIER_COLORS.map((c) => {
              const active = config.identifierColor === c.hex;
              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => onChange({ ...config, identifierColor: c.hex })}
                  title={c.label}
                  className={`h-7 rounded-md border flex items-center justify-center transition-colors ${
                    active
                      ? 'border-[#111827] bg-[#E5E7EB] dark:border-[#ECEFF4] dark:bg-[#3D4249]'
                      : 'border-[#D1D5DB] bg-[#F9FAFB] dark:border-[#454A52] dark:bg-[#32363C]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-xs"
                    style={{ backgroundColor: resolveThemeTokenColor(c.hex, theme) }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
