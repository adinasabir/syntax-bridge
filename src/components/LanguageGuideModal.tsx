import React from 'react';
import { X } from 'lucide-react';
import { BUILTIN_SPECS, KEYWORD_SPECS } from '../compiler/keywords';
import { LanguageMode } from '../compiler/types';

interface LanguageGuideModalProps {
  mode: LanguageMode;
  onClose: () => void;
  onInsertSnippet: (snippet: string) => void;
}

export const LanguageGuideModal: React.FC<LanguageGuideModalProps> = ({
  mode,
  onClose,
  onInsertSnippet,
}) => {
  const quickSnippets = [
    {
      label: 'Variable & Print',
      roman: 'naam = "Zaban"\nlikho("Salam", naam)',
      urdu: 'نام = "زبان"\nلکھو("سلام", نام)',
    },
    {
      label: 'If / Elif / Else',
      roman: 'agar x > 10:\n  likho("Bada")\nwarna agar x == 10:\n  likho("Barabar")\nwarna:\n  likho("Chota")',
      urdu: 'اگر x > ۱۰:\n  لکھو("بڑا")\nورنہ اگر x == ۱۰:\n  لکھو("برابر")\nورنہ:\n  لکھو("چھوٹا")',
    },
    {
      label: 'For Loop (tak / range)',
      roman: 'har i mein tak(1, 6):\n  likho(i)',
      urdu: 'ہر شمار میں تک(۱، ۶):\n  لکھو(شمار)',
    },
    {
      label: 'Function (kaam / def)',
      roman: 'kaam jama(a, b):\n  wapas a + b',
      urdu: 'کام جمع(ا، ب):\n  واپس ا + ب',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="SYNTAX BRIDGE Language Syntax Reference"
      className="fixed inset-0 z-50 bg-black/50 dark:bg-black/60 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-4xl max-h-[88vh] bg-[#FFFFFF] dark:bg-[#2B2E33] border border-[#D1D5DB] dark:border-[#454A52] rounded-lg flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 bg-[#F9FAFB] dark:bg-[#26292E] border-b border-[#D1D5DB] dark:border-[#454A52]">
          <div>
            <h2 className="font-display font-semibold text-base text-[#111827] dark:text-[#ECEFF4]">
              SYNTAX BRIDGE — Python-Style Syntax Reference
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Easy indentation-based syntax using colons (:) with Roman Urdu and Pure Urdu keywords.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reference"
            className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-[#E5E7EB] dark:text-[#9CA3AF] dark:hover:text-[#ECEFF4] dark:hover:bg-[#32363C] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Quick Snippets */}
          <section>
            <h3 className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] mb-3">
              Insertable Snippets ({mode === 'urdu' ? 'Pure Urdu' : 'Roman Urdu'})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {quickSnippets.map((s) => {
                const snippet = mode === 'urdu' ? s.urdu : s.roman;
                return (
                  <div
                    key={s.label}
                    className="p-3 bg-[#F9FAFB] dark:bg-[#32363C] border border-[#D1D5DB] dark:border-[#454A52] rounded-md flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#111827] dark:text-[#ECEFF4]">{s.label}</span>
                      <button
                        type="button"
                        onClick={() => {
                          onInsertSnippet(snippet);
                          onClose();
                        }}
                        className="px-2.5 py-1 text-xs font-medium bg-[#E5E7EB] hover:bg-[#D1D5DB] text-[#B45309] dark:bg-[#3D4249] dark:hover:bg-[#4B515A] dark:text-[#F59E0B] rounded transition-colors"
                      >
                        Insert
                      </button>
                    </div>
                    <pre
                      dir={mode === 'urdu' ? 'rtl' : 'ltr'}
                      className={`text-xs text-[#374151] dark:text-[#CBD5E1] overflow-x-auto ${
                        mode === 'urdu' ? 'text-right' : 'text-left'
                      }`}
                      style={{
                        fontFamily:
                          mode === 'urdu'
                            ? '"Noto Naskh Arabic", monospace'
                            : '"JetBrains Mono", monospace',
                      }}
                    >
                      {snippet}
                    </pre>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Keyword Mapping Table */}
          <section>
            <h3 className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] mb-3">
              Easy Python-Like Keywords
            </h3>
            <div className="border border-[#D1D5DB] dark:border-[#454A52] rounded-md overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F9FAFB] dark:bg-[#26292E] text-[#6B7280] dark:text-[#9CA3AF]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Roman Urdu</th>
                    <th className="px-4 py-2.5 font-medium">Python Equivalent</th>
                    <th className="px-4 py-2.5 font-medium text-right">Pure Urdu (اردو)</th>
                    <th className="px-4 py-2.5 font-medium">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#3A3F47] bg-[#FFFFFF] dark:bg-[#32363C]">
                  {KEYWORD_SPECS.map((k) => (
                    <tr key={k.canonical} className="hover:bg-[#F3F4F6] dark:hover:bg-[#383D44]">
                      <td className="px-4 py-2 font-mono font-semibold text-[#B45309] dark:text-[#F59E0B]">
                        {k.roman}
                      </td>
                      <td className="px-4 py-2 font-mono text-[#6B7280] dark:text-[#9CA3AF]">
                        {k.pythonEquiv}
                      </td>
                      <td
                        dir="rtl"
                        className="px-4 py-2 font-semibold text-[#B45309] dark:text-[#F59E0B] text-right"
                        style={{ fontFamily: '"Noto Naskh Arabic", sans-serif' }}
                      >
                        {k.urdu}
                      </td>
                      <td className="px-4 py-2 text-[#374151] dark:text-[#CBD5E1]">
                        {k.description} · <span className="text-[#6B7280] dark:text-[#9CA3AF]">{k.descriptionUrdu}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Builtins Table */}
          <section>
            <h3 className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] mb-3">
              Built-in Functions
            </h3>
            <div className="border border-[#D1D5DB] dark:border-[#454A52] rounded-md overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F9FAFB] dark:bg-[#26292E] text-[#6B7280] dark:text-[#9CA3AF]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Roman Urdu</th>
                    <th className="px-4 py-2.5 font-medium">Python Equivalent</th>
                    <th className="px-4 py-2.5 font-medium text-right">Pure Urdu (اردو)</th>
                    <th className="px-4 py-2.5 font-medium">Behavior</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#3A3F47] bg-[#FFFFFF] dark:bg-[#32363C]">
                  {BUILTIN_SPECS.map((b) => (
                    <tr key={b.canonical} className="hover:bg-[#F3F4F6] dark:hover:bg-[#383D44]">
                      <td className="px-4 py-2 font-mono text-[#7E22CE] dark:text-[#C084FC]">{b.signatureRoman}</td>
                      <td className="px-4 py-2 font-mono text-[#6B7280] dark:text-[#9CA3AF]">{b.pythonEquiv}</td>
                      <td
                        dir="rtl"
                        className="px-4 py-2 text-[#7E22CE] dark:text-[#C084FC] text-right"
                        style={{ fontFamily: '"Noto Naskh Arabic", sans-serif' }}
                      >
                        {b.signatureUrdu}
                      </td>
                      <td className="px-4 py-2 text-[#374151] dark:text-[#CBD5E1]">{b.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
