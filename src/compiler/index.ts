import { executeAST } from './interpreter';
import { generateIR } from './ir';
import { tokenize } from './lexer';
import { parse } from './parser';
import { CompileAndRunResult, CompilerDiagnostic, IRInstruction, LanguageMode, Token } from './types';

export interface StaticAnalysisResult {
  allTokens: Token[];
  significantTokens: Token[];
  diagnostics: CompilerDiagnostic[];
  ir: IRInstruction[];
  compileTimeMs: number;
}

export function analyzeSource(source: string, mode: LanguageMode): StaticAnalysisResult {
  const t0 = performance.now();
  const lexResult = tokenize(source, mode);
  const parseResult = parse(lexResult.parserTokens, mode);
  const diagnostics = [...lexResult.diagnostics, ...parseResult.diagnostics];
  const ir = diagnostics.length === 0 ? generateIR(parseResult.statements) : [];
  const compileTimeMs = Math.max(0.1, Number((performance.now() - t0).toFixed(2)));

  return {
    allTokens: lexResult.allTokens,
    significantTokens: lexResult.parserTokens.filter((t) => t.category !== 'EOF'),
    diagnostics,
    ir,
    compileTimeMs,
  };
}

export function compileAndRun(
  source: string,
  mode: LanguageMode,
  inputQueue: string[] = []
): CompileAndRunResult {
  const t0 = performance.now();
  const lexResult = tokenize(source, mode);
  const parseResult = parse(lexResult.parserTokens, mode);
  const compileDiagnostics = [...lexResult.diagnostics, ...parseResult.diagnostics];
  const compileTimeMs = Math.max(0.1, Number((performance.now() - t0).toFixed(2)));

  if (compileDiagnostics.length > 0) {
    return {
      success: false,
      tokens: lexResult.allTokens,
      diagnostics: compileDiagnostics,
      ir: [],
      output: [],
      compileTimeMs,
      execTimeMs: 0,
    };
  }

  const ir = generateIR(parseResult.statements);

  const t1 = performance.now();
  const execResult = executeAST(parseResult.statements, inputQueue);
  const execTimeMs = Math.max(0.1, Number((performance.now() - t1).toFixed(2)));

  return {
    success: execResult.diagnostics.length === 0 && !execResult.needsInput,
    tokens: lexResult.allTokens,
    diagnostics: execResult.diagnostics,
    ir,
    output: execResult.output,
    compileTimeMs,
    execTimeMs,
    needsInput: execResult.needsInput,
    inputPrompt: execResult.inputPrompt,
  };
}

export * from './types';
export * from './keywords';
export * from './transpiler';
export * from './samples';
