import {
  CanonicalBuiltin,
  CanonicalKeyword,
  CompilerDiagnostic,
  Expr,
  LanguageMode,
  Stmt,
  Token,
  TokenCategory,
} from './types';

class ParseError extends Error {
  token: Token;
  messageUrdu: string;

  constructor(token: Token, message: string, messageUrdu: string) {
    super(message);
    this.token = token;
    this.messageUrdu = messageUrdu;
  }
}

export interface ParseResult {
  statements: Stmt[];
  diagnostics: CompilerDiagnostic[];
}

export function parse(tokens: Token[], mode: LanguageMode): ParseResult {
  let current = 0;
  const diagnostics: CompilerDiagnostic[] = [];
  const statements: Stmt[] = [];

  const peek = (): Token => tokens[current] ?? tokens[tokens.length - 1];
  const previous = (): Token => tokens[Math.max(0, current - 1)];
  const isAtEnd = (): boolean => peek().category === TokenCategory.EOF;

  const advance = (): Token => {
    if (!isAtEnd()) current++;
    return previous();
  };

  const checkCategory = (cat: TokenCategory): boolean => peek().category === cat;
  const matchCategory = (cat: TokenCategory): boolean => {
    if (checkCategory(cat)) {
      advance();
      return true;
    }
    return false;
  };

  const checkKeyword = (kw: CanonicalKeyword): boolean => {
    if (isAtEnd()) return false;
    return peek().canonical === kw;
  };

  const matchKeyword = (...kws: CanonicalKeyword[]): boolean => {
    for (const kw of kws) {
      if (checkKeyword(kw)) {
        advance();
        return true;
      }
    }
    return false;
  };

  const checkLexeme = (...lexemes: string[]): boolean => {
    if (isAtEnd()) return false;
    return lexemes.includes(peek().lexeme);
  };

  const matchLexeme = (...lexemes: string[]): boolean => {
    if (checkLexeme(...lexemes)) {
      advance();
      return true;
    }
    return false;
  };

  const matchComma = (): boolean => matchLexeme(',', '،');

  const consumeEndOfStatement = (contextEn: string, contextUrdu: string) => {
    // Allow optional trailing ; or ؛ before newline
    matchLexeme(';', '؛');
    if (matchCategory(TokenCategory.NEWLINE) || isAtEnd() || checkCategory(TokenCategory.DEDENT)) {
      return;
    }
    const tok = peek();
    throw new ParseError(
      tok,
      `SyntaxError: Unexpected '${tok.lexeme}' after ${contextEn}. Expected a new line.`,
      `${contextUrdu} کے بعد غیر متوقع '${tok.lexeme}'۔ نئی سطر شروع کریں۔`
    );
  };

  const consumeColon = (contextEn: string, contextUrdu: string) => {
    if (matchLexeme(':')) return;
    throw new ParseError(
      peek(),
      `SyntaxError: Expected ':' after ${contextEn}.`,
      `${contextUrdu} کے آخر میں ':' لگانا ضروری ہے۔`
    );
  };

  const consumeLexeme = (lexeme: string, errEn: string, errUrdu: string): Token => {
    if (checkLexeme(lexeme)) return advance();
    throw new ParseError(peek(), errEn, errUrdu);
  };

  const synchronize = () => {
    while (!isAtEnd()) {
      if (matchCategory(TokenCategory.NEWLINE) || checkCategory(TokenCategory.DEDENT)) {
        return;
      }
      advance();
    }
  };

  const parseSuite = (): Stmt => {
    const colonTok = previous();
    if (matchCategory(TokenCategory.NEWLINE)) {
      if (!matchCategory(TokenCategory.INDENT)) {
        throw new ParseError(
          peek(),
          `IndentationError: Expected an indented block after ':' on line ${colonTok.line}.`,
          `انڈینٹیشن کی غلطی: سطر ${colonTok.line} پر ':' کے بعد اگلی سطر میں فاصلہ (spaces) دیں۔`
        );
      }
      const body: Stmt[] = [];
      while (!checkCategory(TokenCategory.DEDENT) && !isAtEnd()) {
        while (matchCategory(TokenCategory.NEWLINE)) {
          // skip extra newlines
        }
        if (checkCategory(TokenCategory.DEDENT) || isAtEnd()) break;
        const stmt = topStatement();
        if (stmt) body.push(stmt);
      }
      matchCategory(TokenCategory.DEDENT);
      return { type: 'BlockStmt', body, line: colonTok.line, col: colonTok.column };
    }

    // Single-line inline suite (e.g., `agar n <= 1: wapas n`)
    const inlineStmt = simpleStatement();
    return {
      type: 'BlockStmt',
      body: [inlineStmt],
      line: colonTok.line,
      col: colonTok.column,
    };
  };

  const topStatement = (): Stmt | null => {
    try {
      while (matchCategory(TokenCategory.NEWLINE)) {
        // skip empty newlines
      }
      if (isAtEnd() || checkCategory(TokenCategory.DEDENT)) return null;

      if (matchKeyword('FUNC')) return funcDeclaration();
      if (matchKeyword('IF')) return ifStatement();
      if (matchKeyword('WHILE')) return whileStatement();
      if (matchKeyword('FOR')) return forInStatement();
      return simpleStatement();
    } catch (err) {
      if (err instanceof ParseError) {
        diagnostics.push({
          line: err.token.line,
          column: err.token.column,
          endColumn: err.token.column + Math.max(1, err.token.lexeme.length),
          severity: 'error',
          message: err.message,
          messageUrdu: err.messageUrdu,
        });
        synchronize();
        return null;
      }
      throw err;
    }
  };

  const simpleStatement = (): Stmt => {
    if (matchKeyword('PRINT')) return printStatement();
    if (matchKeyword('RETURN')) return returnStatement();
    if (matchKeyword('BREAK')) {
      const tok = previous();
      consumeEndOfStatement(tok.lexeme, tok.lexeme);
      return { type: 'BreakStmt', line: tok.line, col: tok.column };
    }
    if (matchKeyword('CONTINUE')) {
      const tok = previous();
      consumeEndOfStatement(tok.lexeme, tok.lexeme);
      return { type: 'ContinueStmt', line: tok.line, col: tok.column };
    }
    if (matchKeyword('PASS')) {
      const tok = previous();
      consumeEndOfStatement(tok.lexeme, tok.lexeme);
      return { type: 'PassStmt', line: tok.line, col: tok.column };
    }

    const startTok = peek();
    const expr = expression();
    consumeEndOfStatement('expression', 'سطر');
    return { type: 'ExprStmt', expr, line: startTok.line, col: startTok.column };
  };

  const funcDeclaration = (): Stmt => {
    const kwTok = previous();
    const nameTok = peek();
    if (nameTok.category !== TokenCategory.IDENTIFIER) {
      throw new ParseError(
        nameTok,
        `SyntaxError: Expected function name after '${kwTok.lexeme}'.`,
        `'${kwTok.lexeme}' کے بعد فنکشن کا نام لکھیں۔`
      );
    }
    advance();

    consumeLexeme('(', "Expected '(' after function name.", "فنکشن کے نام کے بعد '(' لگائیں۔");
    const params: string[] = [];
    if (!checkLexeme(')')) {
      do {
        const paramTok = peek();
        if (paramTok.category !== TokenCategory.IDENTIFIER) {
          throw new ParseError(
            paramTok,
            'Expected parameter name inside function definition.',
            'فنکشن کے پیرامیٹر میں درست نام لکھیں۔'
          );
        }
        advance();
        params.push(paramTok.lexeme);
      } while (matchComma());
    }
    consumeLexeme(')', "Expected ')' after function parameters.", "پیرامیٹرز کے بعد ')' لگائیں۔");
    consumeColon(`function '${nameTok.lexeme}'`, `فنکشن '${nameTok.lexeme}'`);

    const body = parseSuite();
    return {
      type: 'FuncDecl',
      name: nameTok.lexeme,
      params,
      body,
      line: kwTok.line,
      col: kwTok.column,
    };
  };

  const printStatement = (): Stmt => {
    const kwTok = previous();
    const exprs: Expr[] = [];
    if (matchLexeme('(')) {
      if (!checkLexeme(')')) {
        do {
          exprs.push(expression());
        } while (matchComma());
      }
      consumeLexeme(')', "Expected ')' after arguments.", "دلائل کے بعد ')' لگائیں۔");
    } else if (
      !checkCategory(TokenCategory.NEWLINE) &&
      !isAtEnd() &&
      !checkCategory(TokenCategory.DEDENT)
    ) {
      do {
        exprs.push(expression());
      } while (matchComma());
    }
    consumeEndOfStatement(kwTok.lexeme, kwTok.lexeme);
    return { type: 'PrintStmt', exprs, line: kwTok.line, col: kwTok.column };
  };

  const ifStatement = (): Stmt => {
    const kwTok = previous();
    const test = expression();
    consumeColon(`'${kwTok.lexeme}' condition`, `'${kwTok.lexeme}' کی شرط`);
    const consequent = parseSuite();

    let alternate: Stmt | null = null;
    if (matchKeyword('ELSE')) {
      if (matchKeyword('IF')) {
        alternate = ifStatement();
      } else {
        const elseTok = previous();
        consumeColon(`'${elseTok.lexeme}'`, `'${elseTok.lexeme}'`);
        alternate = parseSuite();
      }
    }

    return { type: 'IfStmt', test, consequent, alternate, line: kwTok.line, col: kwTok.column };
  };

  const whileStatement = (): Stmt => {
    const kwTok = previous();
    const test = expression();
    consumeColon(`'${kwTok.lexeme}' condition`, `'${kwTok.lexeme}' کی شرط`);
    const body = parseSuite();
    return { type: 'WhileStmt', test, body, line: kwTok.line, col: kwTok.column };
  };

  const forInStatement = (): Stmt => {
    const kwTok = previous();
    const varTok = peek();
    if (varTok.category !== TokenCategory.IDENTIFIER) {
      throw new ParseError(
        varTok,
        `SyntaxError: Expected loop variable name after '${kwTok.lexeme}'.`,
        `'${kwTok.lexeme}' کے بعد لوپ متغیر کا نام لکھیں۔`
      );
    }
    advance();

    if (!matchKeyword('IN')) {
      const expectedIn = mode === 'urdu' ? 'میں' : 'mein';
      throw new ParseError(
        peek(),
        `SyntaxError: Expected '${expectedIn}' after loop variable '${varTok.lexeme}'.`,
        `لوپ متغیر '${varTok.lexeme}' کے بعد 'میں' یا 'mein' لکھیں۔`
      );
    }

    const iterable = expression();
    consumeColon('loop header', 'لوپ');
    const body = parseSuite();

    return {
      type: 'ForInStmt',
      varName: varTok.lexeme,
      iterable,
      body,
      line: kwTok.line,
      col: kwTok.column,
    };
  };

  const returnStatement = (): Stmt => {
    const kwTok = previous();
    let value: Expr | null = null;
    if (
      !checkCategory(TokenCategory.NEWLINE) &&
      !isAtEnd() &&
      !checkCategory(TokenCategory.DEDENT) &&
      !checkLexeme(';', '؛')
    ) {
      value = expression();
    }
    consumeEndOfStatement(kwTok.lexeme, kwTok.lexeme);
    return { type: 'ReturnStmt', value, line: kwTok.line, col: kwTok.column };
  };

  const expression = (): Expr => assignment();

  const assignment = (): Expr => {
    const expr = logicOr();
    if (matchLexeme('=')) {
      const eqTok = previous();
      const value = assignment();
      if (expr.type === 'Identifier') {
        return { type: 'AssignExpr', name: expr.name, value, line: eqTok.line, col: eqTok.column };
      }
      if (expr.type === 'IndexExpr') {
        return {
          type: 'IndexAssignExpr',
          object: expr.object,
          index: expr.index,
          value,
          line: eqTok.line,
          col: eqTok.column,
        };
      }
      throw new ParseError(
        eqTok,
        'SyntaxError: Invalid assignment target.',
        "غلط جگہ پر '=' لگایا گیا ہے۔"
      );
    }
    return expr;
  };

  const logicOr = (): Expr => {
    let expr = logicAnd();
    while (matchKeyword('OR')) {
      const tok = previous();
      const right = logicAnd();
      expr = { type: 'LogicalExpr', left: expr, operator: 'OR', right, line: tok.line, col: tok.column };
    }
    return expr;
  };

  const logicAnd = (): Expr => {
    let expr = logicNot();
    while (matchKeyword('AND')) {
      const tok = previous();
      const right = logicNot();
      expr = { type: 'LogicalExpr', left: expr, operator: 'AND', right, line: tok.line, col: tok.column };
    }
    return expr;
  };

  const logicNot = (): Expr => {
    if (matchKeyword('NOT') || matchLexeme('!')) {
      const op = previous();
      const right = logicNot();
      return { type: 'UnaryExpr', operator: '!', right, line: op.line, col: op.column };
    }
    return comparison();
  };

  const comparison = (): Expr => {
    let expr = term();
    while (matchLexeme('==', '!=', '<', '<=', '>', '>=') || matchKeyword('IN')) {
      const op = previous();
      const operator = op.canonical === 'IN' ? 'IN' : op.lexeme;
      const right = term();
      expr = { type: 'BinaryExpr', left: expr, operator, right, line: op.line, col: op.column };
    }
    return expr;
  };

  const term = (): Expr => {
    let expr = factor();
    while (matchLexeme('+', '-')) {
      const op = previous();
      const right = factor();
      expr = { type: 'BinaryExpr', left: expr, operator: op.lexeme, right, line: op.line, col: op.column };
    }
    return expr;
  };

  const factor = (): Expr => {
    let expr = unary();
    while (matchLexeme('*', '/', '%')) {
      const op = previous();
      const right = unary();
      expr = { type: 'BinaryExpr', left: expr, operator: op.lexeme, right, line: op.line, col: op.column };
    }
    return expr;
  };

  const unary = (): Expr => {
    if (matchLexeme('-')) {
      const op = previous();
      const right = unary();
      return { type: 'UnaryExpr', operator: '-', right, line: op.line, col: op.column };
    }
    return power();
  };

  const power = (): Expr => {
    const expr = callOrIndex();
    if (matchLexeme('**')) {
      const op = previous();
      const right = unary();
      return { type: 'BinaryExpr', left: expr, operator: '**', right, line: op.line, col: op.column };
    }
    return expr;
  };

  const callOrIndex = (): Expr => {
    let expr = primary();
    while (true) {
      if (matchLexeme('(')) {
        const openTok = previous();
        const args: Expr[] = [];
        if (!checkLexeme(')')) {
          do {
            args.push(expression());
          } while (matchComma());
        }
        consumeLexeme(')', "Expected ')' after function arguments.", "فنکشن کے دلائل کے بعد ')' لگائیں۔");
        if (expr.type === 'Identifier') {
          expr = {
            type: 'CallExpr',
            callee: expr.name,
            args,
            line: openTok.line,
            col: openTok.column,
          };
        } else {
          throw new ParseError(
            openTok,
            'Only named functions or built-ins can be called.',
            'صرف فنکشن یا بلٹ ان کمانڈ کو کال کیا جا سکتا ہے۔'
          );
        }
      } else if (matchLexeme('[')) {
        const bracketTok = previous();
        const index = expression();
        consumeLexeme(']', "Expected ']' after list index.", "انڈیکس کے بعد ']' لگائیں۔");
        expr = { type: 'IndexExpr', object: expr, index, line: bracketTok.line, col: bracketTok.column };
      } else {
        break;
      }
    }
    return expr;
  };

  const primary = (): Expr => {
    const tok = peek();
    if (tok.category === TokenCategory.NUMBER || tok.category === TokenCategory.STRING) {
      advance();
      return { type: 'Literal', value: tok.literal ?? tok.lexeme, line: tok.line, col: tok.column };
    }
    if (tok.category === TokenCategory.BOOLEAN) {
      advance();
      return { type: 'Literal', value: Boolean(tok.literal), line: tok.line, col: tok.column };
    }
    if (tok.category === TokenCategory.NULL) {
      advance();
      return { type: 'Literal', value: null, line: tok.line, col: tok.column };
    }
    if (tok.category === TokenCategory.BUILTIN) {
      advance();
      consumeLexeme('(', `Expected '(' after built-in '${tok.lexeme}'.`, `'${tok.lexeme}' کے بعد '(' لگائیں۔`);
      const args: Expr[] = [];
      if (!checkLexeme(')')) {
        do {
          args.push(expression());
        } while (matchComma());
      }
      consumeLexeme(')', "Expected ')' after arguments.", "دلائل کے بعد ')' لگائیں۔");
      return {
        type: 'CallExpr',
        callee: tok.lexeme,
        canonicalBuiltin: tok.canonical as CanonicalBuiltin,
        args,
        line: tok.line,
        col: tok.column,
      };
    }
    if (tok.canonical === 'INPUT') {
      advance();
      consumeLexeme('(', `Expected '(' after '${tok.lexeme}'.`, `'${tok.lexeme}' کے بعد '(' لگائیں۔`);
      const args: Expr[] = [];
      if (!checkLexeme(')')) {
        args.push(expression());
      }
      consumeLexeme(')', "Expected ')' after input prompt.", "ان پٹ پیغام کے بعد ')' لگائیں۔");
      return {
        type: 'CallExpr',
        callee: tok.lexeme,
        isInput: true,
        args,
        line: tok.line,
        col: tok.column,
      };
    }
    if (tok.category === TokenCategory.IDENTIFIER) {
      advance();
      return { type: 'Identifier', name: tok.lexeme, line: tok.line, col: tok.column };
    }
    if (matchLexeme('[')) {
      const bracketTok = previous();
      const elements: Expr[] = [];
      if (!checkLexeme(']')) {
        do {
          elements.push(expression());
        } while (matchComma());
      }
      consumeLexeme(']', "Expected ']' to close list.", "فہرست بند کرنے کے لیے ']' لگائیں۔");
      return { type: 'ArrayLiteral', elements, line: bracketTok.line, col: bracketTok.column };
    }
    if (matchLexeme('(')) {
      const expr = expression();
      consumeLexeme(')', "Expected ')' after expression.", "ایکسپریشن کے بعد ')' لگائیں۔");
      return expr;
    }

    throw new ParseError(
      tok,
      tok.category === TokenCategory.EOF
        ? 'SyntaxError: Unexpected end of file.'
        : `SyntaxError: Unexpected '${tok.lexeme}'.`,
      tok.category === TokenCategory.EOF
        ? 'کوڈ اچانک ختم ہو گیا۔'
        : `غیر متوقع لفظ یا علامت '${tok.lexeme}'۔`
    );
  };

  while (!isAtEnd()) {
    if (matchCategory(TokenCategory.DEDENT) || matchCategory(TokenCategory.INDENT)) {
      continue;
    }
    const stmt = topStatement();
    if (stmt) statements.push(stmt);
  }

  return { statements, diagnostics };
}
