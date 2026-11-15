import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, CornerDownLeft, Terminal, Wrench } from 'lucide-react';
import {
  CompileAndRunResult,
  CompilerDiagnostic,
  FontStyleConfig,
  IRInstruction,
  LanguageMode,
  Token,
  TokenCategory,
} from '../compiler/types';
import { resolveThemeTokenColor } from './CodeEditor';

export type ConsoleTab = 'output' | 'diagnostics' | 'ir';

interface OutputPanelProps {
  activeTab: ConsoleTab;
  onTabChange: (tab: ConsoleTab) => void;
  runResult: CompileAndRunResult | null;
  liveDiagnostics: CompilerDiagnostic[];
  liveTokens: Token[];
  liveIR: IRInstruction[];
  mode: LanguageMode;
  theme: 'light' | 'dark';
  fontStyle: FontStyleConfig;
  onDebugWithAI: (diagnostics: CompilerDiagnostic[]) => void;
  onSubmitInput: (value: string) => void;
  onClearOutput: () => void;
}

export const OutputPanel: React.FC<OutputPanelProps> = ({
  activeTab,
  onTabChange,
  runResult,
  liveDiagnostics,
  liveTokens,
  liveIR,
  mode,
  theme,
  fontStyle,
  onDebugWithAI,
  onSubmitInput,
  onClearOutput,
}) => {
  const [inputDraft, setInputDraft] = useState('');

  const diagnostics =
    runResult && runResult.diagnostics.length > 0 ? runResult.diagnostics : liveDiagnostics;

  const significantTokens = liveTokens.filter(
    (t) =>
      t.category !== TokenCategory.WHITESPACE &&
      t.category !== TokenCategory.NEWLINE &&
      t.category !== TokenCategory.EOF
  );

  const handleInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitInput(inputDraft);
    setInputDraft('');
  };

  const isDark = theme === 'dark';

  return (
    <div className="flex flex-col h-full bg-[#FFFFFF] dark:bg-[#26292E] border border-[#D1D5DB] dark:border-[#454A52] rounded-lg overflow-hidden">
      {/* Console Tab Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-[#F9FAFB] dark:bg-[#2B2E33] border-b border-[#D1D5DB] dark:border-[#454A52]">
        <div className="flex items-center gap-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'output'}
            onClick={() => onTabChange('output')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'output'
                ? 'bg-[#E5E7EB] text-[#111827] dark:bg-[#3A3F47] dark:text-[#ECEFF4]'
                : 'text-[#6B7280] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-[#ECEFF4]'
            }`}
          >
            Output
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'diagnostics'}
            onClick={() => onTabChange('diagnostics')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'diagnostics'
                ? 'bg-[#E5E7EB] text-[#111827] dark:bg-[#3A3F47] dark:text-[#ECEFF4]'
                : 'text-[#6B7280] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-[#ECEFF4]'
            }`}
          >
            <span>Diagnostics</span>
            {diagnostics.length > 0 && (
              <span className="tabular-nums text-[#DC2626] dark:text-[#F87171] font-semibold">
                ({diagnostics.length})
              </span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ir'}
            onClick={() => onTabChange('ir')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'ir'
                ? 'bg-[#E5E7EB] text-[#111827] dark:bg-[#3A3F47] dark:text-[#ECEFF4]'
                : 'text-[#6B7280] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-[#ECEFF4]'
            }`}
          >
            Tokens &amp; Native IR
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
          {runResult && (
            <>
              {runResult.diagnostics.length === 0 && !runResult.needsInput ? (
                <span className="hidden sm:inline-flex items-center gap-1 text-[#047857] dark:text-[#6EE7B7]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Compiled</span>
                </span>
              ) : runResult.diagnostics.length > 0 ? (
                <span className="hidden sm:inline-flex items-center gap-1 text-[#DC2626] dark:text-[#F87171]">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Error</span>
                </span>
              ) : null}
              <span className="hidden md:inline">
                {runResult.compileTimeMs}ms compile · {runResult.execTimeMs}ms run
              </span>
              <button
                type="button"
                onClick={onClearOutput}
                className="text-xs text-[#6B7280] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-[#ECEFF4] transition-colors whitespace-nowrap shrink-0"
              >
                Clear
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-auto p-4">
        {activeTab === 'output' && (
          <div className="space-y-3">
            {!runResult ? (
              <div className="flex items-center gap-2.5 text-sm text-[#6B7280] dark:text-[#9CA3AF] py-4">
                <Terminal className="w-4 h-4 text-[#9CA3AF] dark:text-[#6B7280]" />
                <span>
                  Click <strong className="text-[#111827] dark:text-[#ECEFF4] font-medium">Run Code</strong> or press{' '}
                  <kbd className="px-1.5 py-0.5 text-xs bg-[#F3F4F6] dark:bg-[#32363C] border border-[#D1D5DB] dark:border-[#454A52] rounded text-[#111827] dark:text-[#ECEFF4]">
                    Ctrl+Enter
                  </kbd>{' '}
                  to compile and execute your program.
                </span>
              </div>
            ) : (
              <>
                {runResult.output.length > 0 && (
                  <div
                    dir={mode === 'urdu' ? 'rtl' : 'ltr'}
                    className={`space-y-1 font-mono text-sm leading-relaxed ${
                      mode === 'urdu' ? 'text-right' : 'text-left'
                    }`}
                    style={{
                      fontFamily:
                        mode === 'urdu'
                          ? '"Noto Naskh Arabic", "JetBrains Mono", monospace'
                          : '"JetBrains Mono", monospace',
                    }}
                  >
                    {runResult.output.map((line, i) => (
                      <div key={i} className="text-[#111827] dark:text-[#ECEFF4] whitespace-pre-wrap break-words">
                        <span className="text-[#9CA3AF] dark:text-[#6B7280] select-none mr-2">›</span>
                        {line}
                      </div>
                    ))}
                  </div>
                )}

                {runResult.needsInput && (
                  <form
                    onSubmit={handleInputSubmit}
                    className="mt-3 p-3 bg-[#F9FAFB] dark:bg-[#32363C] border border-[#D1D5DB] dark:border-[#454A52] rounded-md space-y-2"
                  >
                    <label
                      htmlFor="zaban-stdin"
                      dir={mode === 'urdu' ? 'rtl' : 'ltr'}
                      className="block text-xs font-medium text-[#B45309] dark:text-[#F59E0B]"
                    >
                      Input requested ({mode === 'urdu' ? 'پوچھو' : 'pucho'}): {runResult.inputPrompt}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="zaban-stdin"
                        type="text"
                        autoFocus
                        value={inputDraft}
                        onChange={(e) => setInputDraft(e.target.value)}
                        placeholder={mode === 'urdu' ? 'جواب لکھیں...' : 'Type input value...'}
                        dir={mode === 'urdu' ? 'rtl' : 'ltr'}
                        className="flex-1 bg-[#FFFFFF] dark:bg-[#26292E] border border-[#D1D5DB] dark:border-[#454A52] rounded-md px-3 py-1.5 text-sm text-[#111827] dark:text-[#ECEFF4] focus:outline-none focus:border-[#0284C7] dark:focus:border-[#38BDF8]"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F59E0B] text-[#181A1D] text-xs font-semibold rounded-md hover:bg-[#FBBF24] transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>Submit</span>
                        <CornerDownLeft className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </form>
                )}

                {runResult.diagnostics.length > 0 && (
                  <div className="mt-2 p-3 bg-[#FEF2F2] dark:bg-[#32292B] border border-[#FECACA] dark:border-[#7F3D42] rounded-md space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DC2626] dark:text-[#F87171]">
                        <AlertCircle className="w-4 h-4" />
                        <span>
                          {runResult.diagnostics.length} Compiler Error
                          {runResult.diagnostics.length > 1 ? 's' : ''}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onDebugWithAI(runResult.diagnostics)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#FFFFFF] hover:bg-[#F3F4F6] text-[#111827] border-[#D1D5DB] dark:bg-[#3D4249] dark:hover:bg-[#4B515A] dark:text-[#ECEFF4] border dark:border-[#5A606A] rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        <Wrench className="w-3.5 h-3.5 text-[#D97706] dark:text-[#F59E0B]" />
                        <span>Debug with AI</span>
                      </button>
                    </div>
                    {runResult.diagnostics.map((d, i) => (
                      <div key={i} className="text-xs text-[#991B1B] dark:text-[#FCA5A5] space-y-0.5">
                        <div className="tabular-nums font-medium">
                          Line {d.line}, Col {d.column}: {d.message}
                        </div>
                        <div dir="rtl" className="text-[#B91C1C] dark:text-[#FECACA] text-right font-sans">
                          {d.messageUrdu}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {runResult.success &&
                  runResult.output.length === 0 &&
                  !runResult.needsInput && (
                    <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      Program finished with exit code 0 (no output printed).
                    </div>
                  )}
              </>
            )}
          </div>
        )}

        {activeTab === 'diagnostics' && (
          <div className="space-y-2">
            {diagnostics.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-[#047857] dark:text-[#6EE7B7] py-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>No syntax or semantic errors detected in current buffer.</span>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between pb-2 border-b border-[#E5E7EB] dark:border-[#3A3F47]">
                  <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    Found {diagnostics.length} issue{diagnostics.length > 1 ? 's' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDebugWithAI(diagnostics)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#F59E0B] text-[#181A1D] rounded-md hover:bg-[#FBBF24] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Fix All with AI Debugger</span>
                  </button>
                </div>
                <div className="divide-y divide-[#E5E7EB] dark:divide-[#3A3F47]">
                  {diagnostics.map((d, idx) => (
                    <div key={idx} className="py-2.5 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs font-medium text-[#DC2626] dark:text-[#F87171]">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span className="tabular-nums">
                            Ln {d.line}, Col {d.column}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#111827] dark:text-[#ECEFF4] font-normal">{d.message}</span>
                        </div>
                        <div
                          dir="rtl"
                          className="text-xs text-[#4B5563] dark:text-[#CBD5E1] text-right pr-5"
                          style={{ fontFamily: '"Noto Naskh Arabic", sans-serif' }}
                        >
                          {d.messageUrdu}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'ir' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Lexer Tokens */}
            <div>
              <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] mb-2">
                Lexer Tokens ({significantTokens.length})
              </h4>
              <div className="max-h-48 overflow-auto border border-[#E5E7EB] dark:border-[#3A3F47] rounded-md bg-[#F9FAFB] dark:bg-[#2B2E33]">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F3F4F6] dark:bg-[#32363C] text-[#6B7280] dark:text-[#9CA3AF] sticky top-0">
                    <tr>
                      <th className="px-2.5 py-1.5 font-medium">Pos</th>
                      <th className="px-2.5 py-1.5 font-medium">Type</th>
                      <th className="px-2.5 py-1.5 font-medium">Lexeme</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#3A3F47] font-mono tabular-nums">
                    {significantTokens.slice(0, 120).map((t, idx) => {
                      let color = isDark ? '#ECEFF4' : '#111827';
                      if (t.category === TokenCategory.KEYWORD)
                        color = resolveThemeTokenColor(fontStyle.keywordColor, theme);
                      else if (t.category === TokenCategory.IDENTIFIER)
                        color = resolveThemeTokenColor(fontStyle.identifierColor, theme);
                      else if (t.category === TokenCategory.BUILTIN)
                        color = isDark ? '#C084FC' : '#7E22CE';
                      else if (t.category === TokenCategory.STRING)
                        color = isDark ? '#6EE7B7' : '#047857';
                      else if (t.category === TokenCategory.NUMBER || t.category === TokenCategory.BOOLEAN)
                        color = isDark ? '#FDA4AF' : '#BE123C';
                      return (
                        <tr key={idx} className="hover:bg-[#F3F4F6] dark:hover:bg-[#32363C]">
                          <td className="px-2.5 py-1 text-[#6B7280] dark:text-[#9CA3AF]">
                            {t.line}:{t.column}
                          </td>
                          <td className="px-2.5 py-1 text-[#374151] dark:text-[#CBD5E1]">{t.category}</td>
                          <td className="px-2.5 py-1 font-medium" style={{ color }}>
                            {t.lexeme}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Native Bytecode IR */}
            <div>
              <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] mb-2">
                Compiled Native IR ({liveIR.length} instructions)
              </h4>
              <div className="max-h-48 overflow-auto border border-[#E5E7EB] dark:border-[#3A3F47] rounded-md bg-[#F9FAFB] dark:bg-[#2B2E33] p-2.5 font-mono text-xs tabular-nums space-y-0.5">
                {liveIR.length === 0 ? (
                  <div className="text-[#6B7280] dark:text-[#9CA3AF]">
                    Resolve syntax errors to emit native IR instructions.
                  </div>
                ) : (
                  liveIR.map((inst) => (
                    <div key={inst.address} className="flex items-center gap-3">
                      <span className="text-[#9CA3AF] dark:text-[#6B7280] w-7 text-right">
                        {String(inst.address).padStart(3, '0')}
                      </span>
                      <span className="text-[#B45309] dark:text-[#F59E0B] font-medium w-32 shrink-0">
                        {inst.op}
                      </span>
                      {inst.arg !== undefined && (
                        <span className="text-[#0369A1] dark:text-[#38BDF8] truncate">{inst.arg}</span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
