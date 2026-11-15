import React, { useMemo, useRef, useState } from 'react';
import {
  CompilerDiagnostic,
  FontStyleConfig,
  LanguageMode,
  Token,
  TokenCategory,
} from '../compiler/types';

interface CodeEditorProps {
  code: string;
  onChange: (next: string) => void;
  mode: LanguageMode;
  theme: 'light' | 'dark';
  tokens: Token[];
  diagnostics: CompilerDiagnostic[];
  fontStyle: FontStyleConfig;
  onRun?: () => void;
}

const LIGHT_COLOR_MAP: Record<string, string> = {
  '#F59E0B': '#B45309',
  '#FBBF24': '#A16207',
  '#FB923C': '#C2410C',
  '#C084FC': '#7E22CE',
  '#38BDF8': '#0369A1',
  '#34D399': '#047857',
  '#93C5FD': '#1D4ED8',
  '#E2E8F0': '#334155',
};

export function resolveThemeTokenColor(hex: string, theme: 'light' | 'dark'): string {
  if (theme === 'dark') return hex;
  return LIGHT_COLOR_MAP[hex.toUpperCase()] ?? hex;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  code,
  onChange,
  mode,
  theme,
  tokens,
  diagnostics,
  fontStyle,
  onRun,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const [cursorInfo, setCursorInfo] = useState({ line: 1, column: 1 });

  const lines = useMemo(() => code.split('\n'), [code]);

  const errorByLine = useMemo(() => {
    const map = new Map<number, CompilerDiagnostic[]>();
    for (const d of diagnostics) {
      const list = map.get(d.line) ?? [];
      list.push(d);
      map.set(d.line, list);
    }
    return map;
  }, [diagnostics]);

  const syncScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const updateCursor = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    const pos = ta.selectionStart ?? 0;
    const textBefore = code.slice(0, pos);
    const split = textBefore.split('\n');
    setCursorInfo({
      line: split.length,
      column: split[split.length - 1].length + 1,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      onRun?.();
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const lineStart = code.lastIndexOf('\n', start - 1) + 1;
      const currentLine = code.slice(lineStart, start);
      const leadingMatch = currentLine.match(/^[ \t]*/);
      const baseIndent = leadingMatch ? leadingMatch[0] : '';
      const trimmedRight = currentLine.trimEnd();
      const extraIndent = trimmedRight.endsWith(':') ? '  ' : '';
      const insertion = '\n' + baseIndent + extraIndent;
      const next = code.slice(0, start) + insertion + code.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        const pos = start + insertion.length;
        ta.selectionStart = ta.selectionEnd = pos;
        updateCursor();
      });
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const next = code.slice(0, start) + '  ' + code.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 2;
        updateCursor();
      });
    }
  };

  const getTokenStyle = (tok: Token): React.CSSProperties => {
    const base: React.CSSProperties = {};
    const isDark = theme === 'dark';

    switch (tok.category) {
      case TokenCategory.KEYWORD:
        base.color = resolveThemeTokenColor(fontStyle.keywordColor, theme);
        base.fontWeight = Number(fontStyle.keywordWeight);
        base.fontStyle = fontStyle.keywordItalic ? 'italic' : 'normal';
        break;
      case TokenCategory.BUILTIN:
        base.color = isDark ? '#C084FC' : '#7E22CE';
        base.fontWeight = 500;
        break;
      case TokenCategory.IDENTIFIER:
        base.color = resolveThemeTokenColor(fontStyle.identifierColor, theme);
        break;
      case TokenCategory.STRING:
        base.color = isDark ? '#6EE7B7' : '#047857';
        break;
      case TokenCategory.NUMBER:
      case TokenCategory.BOOLEAN:
      case TokenCategory.NULL:
        base.color = isDark ? '#FDA4AF' : '#BE123C';
        base.fontWeight = 500;
        break;
      case TokenCategory.OPERATOR:
        base.color = isDark ? '#E2E8F0' : '#334155';
        break;
      case TokenCategory.PUNCTUATION:
        base.color = isDark ? '#94A3B8' : '#64748B';
        break;
      case TokenCategory.COMMENT:
        base.color = isDark ? '#8B949E' : '#6B7280';
        base.fontStyle = 'italic';
        break;
      case TokenCategory.UNKNOWN:
        base.color = isDark ? '#F87171' : '#DC2626';
        break;
      default:
        base.color = isDark ? '#ECEFF4' : '#111827';
    }

    return base;
  };

  const isTokenError = (tok: Token): boolean => {
    if (tok.category === TokenCategory.UNKNOWN || tok.wrongMode) return true;
    const diags = errorByLine.get(tok.line);
    if (!diags) return false;
    return diags.some(
      (d) =>
        tok.category !== TokenCategory.WHITESPACE &&
        tok.category !== TokenCategory.NEWLINE &&
        tok.column >= d.column - 1 &&
        tok.column <= d.endColumn + 1
    );
  };

  const isRtl = mode === 'urdu';

  const sharedTypography: React.CSSProperties = {
    fontFamily: fontStyle.fontFamily,
    fontSize: `${fontStyle.fontSize}px`,
    lineHeight: fontStyle.lineHeight,
    letterSpacing: isRtl ? '0px' : '0.01em',
  };

  const keywordSwatchColor = resolveThemeTokenColor(fontStyle.keywordColor, theme);
  const identifierSwatchColor = resolveThemeTokenColor(fontStyle.identifierColor, theme);

  return (
    <div className="flex flex-col h-full bg-[#FFFFFF] dark:bg-[#32363C] border border-[#D1D5DB] dark:border-[#454A52] rounded-lg overflow-hidden">
      {/* Editor Header Bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#F9FAFB] dark:bg-[#2B2E33] border-b border-[#D1D5DB] dark:border-[#454A52] text-xs text-[#6B7280] dark:text-[#9CA3AF]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-medium text-[#111827] dark:text-[#ECEFF4] whitespace-nowrap">
            {mode === 'urdu' ? 'main.urdu' : 'main.roman'}
          </span>
          <span aria-hidden="true" className="text-[#9CA3AF] dark:text-[#5A606A]">·</span>
          <span className="whitespace-nowrap truncate">
            {mode === 'urdu' ? 'Pure Urdu (RTL)' : 'Roman Urdu (LTR)'}
          </span>
        </div>

        {/* Distinct Token Color Key (unboxed text swatches) */}
        <div className="hidden sm:flex items-center gap-4 shrink-0">
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block w-2 h-2 rounded-xs"
              style={{ backgroundColor: keywordSwatchColor }}
            />
            <span>Keywords</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block w-2 h-2 rounded-xs"
              style={{ backgroundColor: identifierSwatchColor }}
            />
            <span>Identifiers</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-xs bg-[#047857] dark:bg-[#6EE7B7]" />
            <span>Strings</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-xs bg-[#BE123C] dark:bg-[#FDA4AF]" />
            <span>Numbers</span>
          </span>
        </div>
      </div>

      {/* Main Editor Canvas */}
      <div className="relative flex-1 flex overflow-hidden bg-[#FFFFFF] dark:bg-[#32363C]">
        {/* Line Numbers Gutter */}
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-12 shrink-0 bg-[#F9FAFB] dark:bg-[#292C31] border-r border-[#E5E7EB] dark:border-[#454A52] py-4 px-2 select-none overflow-hidden text-right tabular-nums"
          style={{
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: `${Math.max(11, fontStyle.fontSize - 2)}px`,
            lineHeight: fontStyle.lineHeight,
          }}
        >
          {lines.map((_, idx) => {
            const lineNum = idx + 1;
            const hasErr = errorByLine.has(lineNum);
            const isCurrent = cursorInfo.line === lineNum;
            return (
              <div
                key={lineNum}
                style={{
                  height: `${fontStyle.fontSize * fontStyle.lineHeight}px`,
                  lineHeight: `${fontStyle.fontSize * fontStyle.lineHeight}px`,
                }}
                className={`pr-1 flex items-center justify-end gap-1 ${
                  hasErr
                    ? 'text-[#DC2626] dark:text-[#F87171] font-semibold'
                    : isCurrent
                    ? 'text-[#111827] dark:text-[#ECEFF4]'
                    : 'text-[#9CA3AF] dark:text-[#6B7280]'
                }`}
                title={
                  hasErr
                    ? errorByLine
                        .get(lineNum)
                        ?.map((d) => d.message)
                        .join('\n')
                    : undefined
                }
              >
                {hasErr && <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#DC2626] dark:bg-[#F87171]" />}
                <span>{lineNum}</span>
              </div>
            );
          })}
        </div>

        {/* Layered Syntax Highlight + Editable Textarea */}
        <div className="relative flex-1 overflow-hidden">
          <pre
            ref={preRef}
            aria-hidden="true"
            dir={isRtl ? 'rtl' : 'ltr'}
            className={`editor-layer absolute inset-0 m-0 p-4 overflow-auto pointer-events-none select-none ${
              isRtl ? 'text-right' : 'text-left'
            }`}
            style={sharedTypography}
          >
            {tokens.map((tok, idx) => {
              const hasErr = isTokenError(tok);
              return (
                <span
                  key={`${tok.start}-${idx}`}
                  style={getTokenStyle(tok)}
                  className={hasErr ? 'syntax-error-underline' : undefined}
                >
                  {tok.lexeme}
                </span>
              );
            })}
            {code.endsWith('\n') ? '\n' : ''}
          </pre>

          <textarea
            ref={textareaRef}
            value={code}
            onChange={(e) => {
              onChange(e.target.value);
              requestAnimationFrame(updateCursor);
            }}
            onScroll={syncScroll}
            onClick={updateCursor}
            onKeyUp={updateCursor}
            onKeyDown={handleKeyDown}
            dir={isRtl ? 'rtl' : 'ltr'}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            aria-label="SYNTAX BRIDGE source code editor"
            className={`editor-layer absolute inset-0 w-full h-full m-0 p-4 bg-transparent text-transparent caret-[#111827] dark:caret-[#ECEFF4] resize-none focus:outline-none overflow-auto ${
              isRtl ? 'text-right' : 'text-left'
            }`}
            style={sharedTypography}
          />
        </div>
      </div>

      {/* Subtle Bottom Editor Metadata Strip */}
      <div className="flex items-center justify-between px-4 py-1.5 bg-[#F9FAFB] dark:bg-[#2B2E33] border-t border-[#D1D5DB] dark:border-[#454A52] text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
        <div className="flex items-center gap-3">
          <span>
            Ln {cursorInfo.line}, Col {cursorInfo.column}
          </span>
          <span aria-hidden="true" className="text-[#9CA3AF] dark:text-[#5A606A]">·</span>
          <span>{lines.length} lines</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden md:inline">Ctrl/Cmd + Enter to run</span>
          <span aria-hidden="true" className="hidden md:inline text-[#9CA3AF] dark:text-[#5A606A]">·</span>
          <span>{isRtl ? 'RTL Urdu' : 'LTR Roman'}</span>
        </div>
      </div>
    </div>
  );
};
