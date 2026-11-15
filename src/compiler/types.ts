export type LanguageMode = 'roman' | 'urdu';

export enum TokenCategory {
  KEYWORD = 'KEYWORD',
  BUILTIN = 'BUILTIN',
  IDENTIFIER = 'IDENTIFIER',
  NUMBER = 'NUMBER',
  STRING = 'STRING',
  BOOLEAN = 'BOOLEAN',
  NULL = 'NULL',
  OPERATOR = 'OPERATOR',
  PUNCTUATION = 'PUNCTUATION',
  COMMENT = 'COMMENT',
  WHITESPACE = 'WHITESPACE',
  NEWLINE = 'NEWLINE',
  INDENT = 'INDENT',
  DEDENT = 'DEDENT',
  UNKNOWN = 'UNKNOWN',
  EOF = 'EOF',
}

export type CanonicalKeyword =
  | 'PRINT'
  | 'INPUT'
  | 'IF'
  | 'ELSE'
  | 'WHILE'
  | 'FOR'
  | 'IN'
  | 'FUNC'
  | 'RETURN'
  | 'BREAK'
  | 'CONTINUE'
  | 'PASS'
  | 'TRUE'
  | 'FALSE'
  | 'NULL'
  | 'AND'
  | 'OR'
  | 'NOT';

export type CanonicalBuiltin =
  | 'LEN'
  | 'RANGE'
  | 'PUSH'
  | 'SLICE'
  | 'NUM'
  | 'STR'
  | 'SQRT'
  | 'TYPE'
  | 'TIME';

export interface Token {
  category: TokenCategory;
  lexeme: string;
  canonical?: CanonicalKeyword | CanonicalBuiltin;
  literal?: string | number | boolean | null;
  line: number;
  column: number;
  start: number;
  end: number;
  /** True if lexeme belongs to the opposite language mode than the active one */
  wrongMode?: boolean;
}

export interface CompilerDiagnostic {
  line: number;
  column: number;
  endColumn: number;
  severity: 'error' | 'warning';
  message: string;
  messageUrdu: string;
  codeSnippet?: string;
}

export interface IRInstruction {
  address: number;
  op: string;
  arg?: string;
  comment?: string;
}

export interface CompileAndRunResult {
  success: boolean;
  tokens: Token[];
  diagnostics: CompilerDiagnostic[];
  ir: IRInstruction[];
  output: string[];
  compileTimeMs: number;
  execTimeMs: number;
  needsInput?: boolean;
  inputPrompt?: string;
}

export interface FontStyleConfig {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  keywordWeight: '600' | '700' | '500';
  keywordItalic: boolean;
  keywordColor: string;
  identifierColor: string;
}

// AST Node Definitions (Python-like statements and expressions)
export type Stmt =
  | { type: 'PrintStmt'; exprs: Expr[]; line: number; col: number }
  | { type: 'BlockStmt'; body: Stmt[]; line: number; col: number }
  | { type: 'IfStmt'; test: Expr; consequent: Stmt; alternate: Stmt | null; line: number; col: number }
  | { type: 'WhileStmt'; test: Expr; body: Stmt; line: number; col: number }
  | { type: 'ForInStmt'; varName: string; iterable: Expr; body: Stmt; line: number; col: number }
  | { type: 'FuncDecl'; name: string; params: string[]; body: Stmt; line: number; col: number }
  | { type: 'ReturnStmt'; value: Expr | null; line: number; col: number }
  | { type: 'BreakStmt'; line: number; col: number }
  | { type: 'ContinueStmt'; line: number; col: number }
  | { type: 'PassStmt'; line: number; col: number }
  | { type: 'ExprStmt'; expr: Expr; line: number; col: number };

export type Expr =
  | { type: 'Literal'; value: string | number | boolean | null; line: number; col: number }
  | { type: 'Identifier'; name: string; line: number; col: number }
  | { type: 'ArrayLiteral'; elements: Expr[]; line: number; col: number }
  | { type: 'AssignExpr'; name: string; value: Expr; line: number; col: number }
  | { type: 'IndexAssignExpr'; object: Expr; index: Expr; value: Expr; line: number; col: number }
  | { type: 'IndexExpr'; object: Expr; index: Expr; line: number; col: number }
  | { type: 'UnaryExpr'; operator: string; right: Expr; line: number; col: number }
  | { type: 'BinaryExpr'; left: Expr; operator: string; right: Expr; line: number; col: number }
  | { type: 'LogicalExpr'; left: Expr; operator: 'AND' | 'OR'; right: Expr; line: number; col: number }
  | { type: 'CallExpr'; callee: string; canonicalBuiltin?: CanonicalBuiltin; isInput?: boolean; args: Expr[]; line: number; col: number };
