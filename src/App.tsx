import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Moon, Play, SlidersHorizontal, Sun } from 'lucide-react';
import {
  analyzeSource,
  compileAndRun,
  CompileAndRunResult,
  CompilerDiagnostic,
  convertLanguageMode,
  FontStyleConfig,
  LanguageMode,
  SAMPLE_PROGRAMS,
} from './compiler';
import { ChatbotPanel } from './components/ChatbotPanel';
import { CodeEditor } from './components/CodeEditor';
import { FontStylePopover } from './components/FontStylePopover';
import { LanguageGuideModal } from './components/LanguageGuideModal';
import { ConsoleTab, OutputPanel } from './components/OutputPanel';
import { SyntaxBridgeLogo } from './components/SyntaxBridgeLogo';

export type ThemeMode = 'light' | 'dark';

function getDefaultFontForMode(mode: LanguageMode): FontStyleConfig {
  return {
    fontFamily:
      mode === 'urdu'
        ? '"Noto Naskh Arabic", sans-serif'
        : '"JetBrains Mono", monospace',
    fontSize: mode === 'urdu' ? 17 : 14,
    lineHeight: mode === 'urdu' ? 1.9 : 1.6,
    keywordWeight: '700',
    keywordItalic: false,
    keywordColor: '#F59E0B',
    identifierColor: '#38BDF8',
  };
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('syntax-bridge-theme', theme);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [theme]);

  const [mode, setMode] = useState<LanguageMode>('roman');
  const [selectedSampleId, setSelectedSampleId] = useState<string>(SAMPLE_PROGRAMS[0].id);
  const [codeByMode, setCodeByMode] = useState<Record<LanguageMode, string>>({
    roman: SAMPLE_PROGRAMS[0].romanCode,
    urdu: SAMPLE_PROGRAMS[0].urduCode,
  });

  const [fontConfigs, setFontConfigs] = useState<Record<LanguageMode, FontStyleConfig>>({
    roman: getDefaultFontForMode('roman'),
    urdu: getDefaultFontForMode('urdu'),
  });

  const [showFontPopover, setShowFontPopover] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('output');
  const [runResult, setRunResult] = useState<CompileAndRunResult | null>(null);
  const [inputQueue, setInputQueue] = useState<string[]>([]);
  const [chatPromptTrigger, setChatPromptTrigger] = useState<{
    id: number;
    prompt: string;
  } | null>(null);

  const sampleSelectRef = useRef<HTMLSelectElement>(null);

  const activeCode = codeByMode[mode];
  const activeFont = fontConfigs[mode];

  const analysis = useMemo(() => analyzeSource(activeCode, mode), [activeCode, mode]);

  const updateActiveCode = (next: string) => {
    setCodeByMode((prev) => ({ ...prev, [mode]: next }));
  };

  const handleModeSwitch = (nextMode: LanguageMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setRunResult(null);
    setInputQueue([]);
  };

  const handleConvertScript = () => {
    const targetMode: LanguageMode = mode === 'roman' ? 'urdu' : 'roman';
    const converted = convertLanguageMode(activeCode, mode, targetMode);
    setCodeByMode((prev) => ({ ...prev, [targetMode]: converted }));
    setMode(targetMode);
    setRunResult(null);
    setInputQueue([]);
  };

  const handleSampleChange = (sampleId: string) => {
    const sample = SAMPLE_PROGRAMS.find((s) => s.id === sampleId);
    if (!sample) return;
    setSelectedSampleId(sampleId);
    setCodeByMode({
      roman: sample.romanCode,
      urdu: sample.urduCode,
    });
    setRunResult(null);
    setInputQueue([]);
    setConsoleTab('output');
  };

  const executeProgram = (queue: string[]) => {
    const result = compileAndRun(activeCode, mode, queue);
    setRunResult(result);
    if (result.diagnostics.length > 0 && result.output.length === 0) {
      setConsoleTab('output');
    } else {
      setConsoleTab('output');
    }
  };

  const handleRun = () => {
    setInputQueue([]);
    executeProgram([]);
  };

  const handleSubmitInput = (value: string) => {
    const nextQueue = [...inputQueue, value];
    setInputQueue(nextQueue);
    executeProgram(nextQueue);
  };

  const handleDebugWithAI = (diags: CompilerDiagnostic[]) => {
    const summary = diags
      .map((d) => `Line ${d.line}, Col ${d.column}: ${d.message}`)
      .join('\n');
    setChatPromptTrigger({
      id: Date.now(),
      prompt: `Please debug the following compiler error(s) in my ${
        mode === 'urdu' ? 'Pure Urdu' : 'Roman Urdu'
      } code and provide a clean fixed version:\n\n${summary}`,
    });
  };

  const handleApplyCodeFromChat = (newCode: string) => {
    const hasUrdu = /[\u0600-\u06FF]/.test(newCode);
    const hasRomanKeywords = /\b(likho|kaam|agar|jabtak|har|mein|wapas)\b/.test(newCode);
    if (hasUrdu && !hasRomanKeywords && mode !== 'urdu') {
      setMode('urdu');
      setCodeByMode((prev) => ({ ...prev, urdu: newCode }));
    } else if (hasRomanKeywords && !hasUrdu && mode !== 'roman') {
      setMode('roman');
      setCodeByMode((prev) => ({ ...prev, roman: newCode }));
    } else {
      updateActiveCode(newCode);
    }
    setRunResult(null);
    setInputQueue([]);
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#F3F4F6] text-[#111827] dark:bg-[#2B2E33] dark:text-[#ECEFF4] transition-colors duration-150">
      {/* Top Bar (Strict 3-zone contract) */}
      <header className="h-14 shrink-0 px-6 bg-[#FFFFFF] dark:bg-[#26292E] border-b border-[#D1D5DB] dark:border-[#454A52] flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Logo + Wordmark */}
        <a
          href="#top"
          className="inline-flex items-center gap-3 font-display text-lg font-bold tracking-tight text-[#111827] dark:text-[#ECEFF4] whitespace-nowrap shrink-0"
        >
          <SyntaxBridgeLogo className="w-10 h-10 shrink-0" />
          <span>SYNTAX BRIDGE</span>
        </a>

        {/* Zone 2: Clean Single-line Nav Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4B5563] dark:text-[#CBD5E1]">
          <button
            type="button"
            onClick={() => sampleSelectRef.current?.focus()}
            className="hover:text-[#111827] dark:hover:text-[#ECEFF4] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Examples
          </button>
          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            className="hover:text-[#111827] dark:hover:text-[#ECEFF4] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Syntax Guide
          </button>
          <button
            type="button"
            onClick={() => setConsoleTab('diagnostics')}
            className="hover:text-[#111827] dark:hover:text-[#ECEFF4] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Diagnostics
          </button>
          <button
            type="button"
            onClick={() => setConsoleTab('ir')}
            className="hover:text-[#111827] dark:hover:text-[#ECEFF4] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Native IR
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleRun}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#F59E0B] text-[#181A1D] rounded-md hover:bg-[#FBBF24] transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Run Code</span>
          </button>
        </div>
      </header>

      {/* Workspace Control Toolbar */}
      <div className="shrink-0 px-4 sm:px-6 py-2.5 bg-[#F9FAFB] dark:bg-[#2B2E33] border-b border-[#D1D5DB] dark:border-[#454A52] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Two-Option Language Compiler Switcher */}
          <div
            role="group"
            aria-label="Compiler Language Mode"
            className="inline-flex items-center p-1 bg-[#E5E7EB] dark:bg-[#26292E] border border-[#D1D5DB] dark:border-[#454A52] rounded-lg"
          >
            <button
              type="button"
              onClick={() => handleModeSwitch('roman')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'roman'
                  ? 'bg-[#FFFFFF] text-[#111827] shadow-xs dark:shadow-none dark:bg-[#3D4249] dark:text-[#ECEFF4]'
                  : 'text-[#4B5563] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-[#ECEFF4]'
              }`}
            >
              Roman Urdu
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('urdu')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'urdu'
                  ? 'bg-[#FFFFFF] text-[#111827] shadow-xs dark:shadow-none dark:bg-[#3D4249] dark:text-[#ECEFF4]'
                  : 'text-[#4B5563] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-[#ECEFF4]'
              }`}
              style={{ fontFamily: '"Noto Naskh Arabic", sans-serif' }}
            >
              خالص اردو (Pure Urdu)
            </button>
          </div>

          {/* Convert Code Between Modes */}
          <button
            type="button"
            onClick={handleConvertScript}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FFFFFF] hover:bg-[#F3F4F6] text-[#111827] dark:bg-[#32363C] dark:hover:bg-[#3D4249] dark:text-[#ECEFF4] border border-[#D1D5DB] dark:border-[#454A52] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
            <span>{mode === 'roman' ? 'Convert to Pure Urdu' : 'Convert to Roman Urdu'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Sample Selector */}
          <select
            ref={sampleSelectRef}
            aria-label="Load sample program"
            value={selectedSampleId}
            onChange={(e) => handleSampleChange(e.target.value)}
            className="bg-[#FFFFFF] dark:bg-[#32363C] border border-[#D1D5DB] dark:border-[#454A52] rounded-md px-3 py-1.5 text-xs text-[#111827] dark:text-[#ECEFF4] focus:outline-none focus:border-[#0284C7] dark:focus:border-[#38BDF8]"
          >
            {SAMPLE_PROGRAMS.map((s) => (
              <option key={s.id} value={s.id}>
                {mode === 'urdu' ? `${s.titleUrdu} — ${s.titleRoman}` : s.titleRoman}
              </option>
            ))}
          </select>

          {/* Custom Font Styling Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowFontPopover((v) => !v)}
              aria-expanded={showFontPopover}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 ${
                showFontPopover
                  ? 'bg-[#E5E7EB] dark:bg-[#3D4249] border-[#D97706] dark:border-[#F59E0B] text-[#111827] dark:text-[#ECEFF4]'
                  : 'bg-[#FFFFFF] dark:bg-[#32363C] border-[#D1D5DB] dark:border-[#454A52] text-[#111827] dark:text-[#ECEFF4] hover:bg-[#F3F4F6] dark:hover:bg-[#3D4249]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#D97706] dark:text-[#F59E0B]" />
              <span>Font Styling</span>
            </button>

            {showFontPopover && (
              <FontStylePopover
                config={activeFont}
                mode={mode}
                theme={theme}
                onChange={(next) =>
                  setFontConfigs((prev) => ({ ...prev, [mode]: next }))
                }
                onReset={() =>
                  setFontConfigs((prev) => ({
                    ...prev,
                    [mode]: getDefaultFontForMode(mode),
                  }))
                }
                onClose={() => setShowFontPopover(false)}
              />
            )}
          </div>

          {/* Light / Dark Theme Switcher */}
          <div
            role="group"
            aria-label="Theme Mode"
            className="inline-flex items-center p-0.5 bg-[#E5E7EB] dark:bg-[#26292E] border border-[#D1D5DB] dark:border-[#454A52] rounded-md"
          >
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-pressed={theme === 'light'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                theme === 'light'
                  ? 'bg-[#FFFFFF] text-[#111827] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-[#ECEFF4]'
              }`}
            >
              <Sun className="w-3.5 h-3.5 text-[#D97706]" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                theme === 'dark'
                  ? 'bg-[#3D4249] text-[#ECEFF4]'
                  : 'text-[#4B5563] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-[#ECEFF4]'
              }`}
            >
              <Moon className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>Dark</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-Column IDE Workspace */}
      <main className="flex-1 min-h-0 p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left/Center: Code Editor + Output Console */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4 min-h-[640px] lg:min-h-0">
          <div className="flex-[1.55] min-h-[340px]">
            <CodeEditor
              code={activeCode}
              onChange={updateActiveCode}
              mode={mode}
              theme={theme}
              tokens={analysis.allTokens}
              diagnostics={
                runResult && runResult.diagnostics.length > 0
                  ? runResult.diagnostics
                  : analysis.diagnostics
              }
              fontStyle={activeFont}
              onRun={handleRun}
            />
          </div>
          <div className="flex-1 min-h-[220px]">
            <OutputPanel
              activeTab={consoleTab}
              onTabChange={setConsoleTab}
              runResult={runResult}
              liveDiagnostics={analysis.diagnostics}
              liveTokens={analysis.allTokens}
              liveIR={analysis.ir}
              mode={mode}
              theme={theme}
              fontStyle={activeFont}
              onDebugWithAI={handleDebugWithAI}
              onSubmitInput={handleSubmitInput}
              onClearOutput={() => setRunResult(null)}
            />
          </div>
        </div>

        {/* Right: Built-in Real-Time Coding & Syntax Debugging Chatbot */}
        <div className="lg:col-span-5 xl:col-span-4 min-h-[520px] lg:min-h-0">
          <ChatbotPanel
            mode={mode}
            code={activeCode}
            diagnostics={
              runResult && runResult.diagnostics.length > 0
                ? runResult.diagnostics
                : analysis.diagnostics
            }
            lastOutput={runResult?.output ?? []}
            onApplyCode={handleApplyCodeFromChat}
            externalPromptRequest={chatPromptTrigger}
          />
        </div>
      </main>

      {showGuideModal && (
        <LanguageGuideModal
          mode={mode}
          onClose={() => setShowGuideModal(false)}
          onInsertSnippet={(snippet) => {
            updateActiveCode(`${activeCode.trimEnd()}\n\n${snippet}`);
          }}
        />
      )}
    </div>
  );
}
