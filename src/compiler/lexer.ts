import {
  ROMAN_BUILTINS_MAP,
  ROMAN_KEYWORDS_MAP,
  URDU_BUILTINS_MAP,
  URDU_KEYWORDS_MAP,
} from './keywords';
import {
  CanonicalBuiltin,
  CanonicalKeyword,
  CompilerDiagnostic,
  LanguageMode,
  Token,
  TokenCategory,
} from './types';

const URDU_DIGIT_MAP: Record<string, string> = {
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
};

function isAsciiDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

function isUrduDigit(ch: string): boolean {
  return ch in URDU_DIGIT_MAP;
}

function isDigit(ch: string): boolean {
  return isAsciiDigit(ch) || isUrduDigit(ch);
}

function isUrduLetter(ch: string): boolean {
  if (!ch) return false;
  if (isUrduDigit(ch)) return false;
  if (ch === '،' || ch === '؛' || ch === '؟' || ch === '۔' || ch === '“' || ch === '”') {
    return false;
  }
  const code = ch.charCodeAt(0);
  return (
    (code >= 0x0600 && code <= 0x06ff) ||
    (code >= 0x0750 && code <= 0x077f) ||
    (code >= 0x08a0 && code <= 0x08ff) ||
    (code >= 0xfb50 && code <= 0xfdff) ||
    (code >= 0xfe70 && code <= 0xfeff) ||
    code === 0x200c
  );
}

function isIdentStart(ch: string): boolean {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_' || isUrduLetter(ch);
}

function isIdentPart(ch: string): boolean {
  return isIdentStart(ch) || isDigit(ch);
}

function normalizeNumberString(raw: string): number {
  let normalized = '';
  for (const ch of raw) {
    if (ch in URDU_DIGIT_MAP) {
      normalized += URDU_DIGIT_MAP[ch];
    } else if (ch === '٫') {
      normalized += '.';
    } else {
      normalized += ch;
    }
  }
  return Number(normalized);
}

export interface LexerOutput {
  allTokens: Token[];
  parserTokens: Token[];
  diagnostics: CompilerDiagnostic[];
}

export function tokenize(source: string, mode: LanguageMode): LexerOutput {
  const allTokens: Token[] = [];
  const rawCodeTokens: Token[] = [];
  const diagnostics: CompilerDiagnostic[] = [];

  let i = 0;
  let line = 1;
  let column = 1;
  const len = source.length;

  const pushToken = (tok: Token, isCode = true) => {
    allTokens.push(tok);
    if (isCode) {
      rawCodeTokens.push(tok);
    }
  };

  while (i < len) {
    const start = i;
    const startLine = line;
    const startCol = column;
    const ch = source[i];

    // Newline
    if (ch === '\n') {
      i++;
      line++;
      column = 1;
      const nlTok: Token = {
        category: TokenCategory.NEWLINE,
        lexeme: '\n',
        line: startLine,
        column: startCol,
        start,
        end: i,
      };
      allTokens.push(nlTok);
      rawCodeTokens.push(nlTok);
      continue;
    }

    if (ch === '\r') {
      i++;
      if (source[i] === '\n') i++;
      line++;
      column = 1;
      const nlTok: Token = {
        category: TokenCategory.NEWLINE,
        lexeme: source.slice(start, i),
        line: startLine,
        column: startCol,
        start,
        end: i,
      };
      allTokens.push(nlTok);
      rawCodeTokens.push(nlTok);
      continue;
    }

    // Horizontal whitespace
    if (ch === ' ' || ch === '\t') {
      while (i < len && (source[i] === ' ' || source[i] === '\t')) {
        i++;
        column++;
      }
      pushToken(
        {
          category: TokenCategory.WHITESPACE,
          lexeme: source.slice(start, i),
          line: startLine,
          column: startCol,
          start,
          end: i,
        },
        false
      );
      continue;
    }

    // Comments: # or //
    if (ch === '#' || (ch === '/' && source[i + 1] === '/')) {
      while (i < len && source[i] !== '\n' && source[i] !== '\r') {
        i++;
        column++;
      }
      pushToken(
        {
          category: TokenCategory.COMMENT,
          lexeme: source.slice(start, i),
          line: startLine,
          column: startCol,
          start,
          end: i,
        },
        false
      );
      continue;
    }

    // String literals ("...", '...', “...”)
    if (ch === '"' || ch === "'" || ch === '“') {
      const closingQuote = ch === '“' ? '”' : ch;
      i++;
      column++;
      let value = '';
      let closed = false;

      while (i < len) {
        const cur = source[i];
        if (cur === closingQuote) {
          i++;
          column++;
          closed = true;
          break;
        }
        if (cur === '\n' || cur === '\r') {
          break;
        }
        if (cur === '\\' && i + 1 < len) {
          const next = source[i + 1];
          if (next === 'n') value += '\n';
          else if (next === 't') value += '\t';
          else if (next === '\\') value += '\\';
          else value += next;
          i += 2;
          column += 2;
          continue;
        }
        value += cur;
        i++;
        column++;
      }

      if (!closed) {
        diagnostics.push({
          line: startLine,
          column: startCol,
          endColumn: column,
          severity: 'error',
          message: `Unterminated string literal. Expected closing ${closingQuote}.`,
          messageUrdu: `جملہ (String) بند نہیں ہوا۔ اختتامی ${closingQuote} لگائیں۔`,
        });
      }

      pushToken({
        category: TokenCategory.STRING,
        lexeme: source.slice(start, i),
        literal: value,
        line: startLine,
        column: startCol,
        start,
        end: i,
      });
      continue;
    }

    // Numbers
    if (isDigit(ch)) {
      while (i < len && isDigit(source[i])) {
        i++;
        column++;
      }
      if ((source[i] === '.' || source[i] === '٫') && i + 1 < len && isDigit(source[i + 1])) {
        i++;
        column++;
        while (i < len && isDigit(source[i])) {
          i++;
          column++;
        }
      }
      const lexeme = source.slice(start, i);
      pushToken({
        category: TokenCategory.NUMBER,
        lexeme,
        literal: normalizeNumberString(lexeme),
        line: startLine,
        column: startCol,
        start,
        end: i,
      });
      continue;
    }

    // Identifiers, Keywords & Builtins
    if (isIdentStart(ch)) {
      while (i < len && isIdentPart(source[i])) {
        i++;
        column++;
      }
      const lexeme = source.slice(start, i);

      const activeKeywords = mode === 'roman' ? ROMAN_KEYWORDS_MAP : URDU_KEYWORDS_MAP;
      const otherKeywords = mode === 'roman' ? URDU_KEYWORDS_MAP : ROMAN_KEYWORDS_MAP;
      const activeBuiltins = mode === 'roman' ? ROMAN_BUILTINS_MAP : URDU_BUILTINS_MAP;
      const otherBuiltins = mode === 'roman' ? URDU_BUILTINS_MAP : ROMAN_BUILTINS_MAP;

      let category = TokenCategory.IDENTIFIER;
      let canonical: CanonicalKeyword | CanonicalBuiltin | undefined;
      let literal: boolean | null | undefined;
      let wrongMode = false;

      if (activeKeywords.has(lexeme)) {
        canonical = activeKeywords.get(lexeme)!;
        if (canonical === 'TRUE' || canonical === 'FALSE') {
          category = TokenCategory.BOOLEAN;
          literal = canonical === 'TRUE';
        } else if (canonical === 'NULL') {
          category = TokenCategory.NULL;
          literal = null;
        } else {
          category = TokenCategory.KEYWORD;
        }
      } else if (activeBuiltins.has(lexeme)) {
        canonical = activeBuiltins.get(lexeme)!;
        category = TokenCategory.BUILTIN;
      } else if (otherKeywords.has(lexeme)) {
        const otherCanon = otherKeywords.get(lexeme)!;
        wrongMode = true;
        canonical = otherCanon;
        category =
          otherCanon === 'TRUE' || otherCanon === 'FALSE'
            ? TokenCategory.BOOLEAN
            : otherCanon === 'NULL'
            ? TokenCategory.NULL
            : TokenCategory.KEYWORD;
        if (otherCanon === 'TRUE' || otherCanon === 'FALSE') {
          literal = otherCanon === 'TRUE';
        } else if (otherCanon === 'NULL') {
          literal = null;
        }
        diagnostics.push({
          line: startLine,
          column: startCol,
          endColumn: column,
          severity: 'error',
          message:
            mode === 'roman'
              ? `Pure Urdu keyword '${lexeme}' used while in Roman Urdu mode. Switch mode or convert code.`
              : `Roman Urdu keyword '${lexeme}' used while in Pure Urdu mode. Switch mode or convert code.`,
          messageUrdu:
            mode === 'roman'
              ? `رومن اردو موڈ میں خالص اردو لفظ '${lexeme}' استعمال ہوا ہے۔ موڈ تبدیل کریں یا کوڈ کنورٹ کریں۔`
              : `خالص اردو موڈ میں رومن اردو لفظ '${lexeme}' استعمال ہوا ہے۔ موڈ تبدیل کریں یا کوڈ کنورٹ کریں۔`,
        });
      } else if (otherBuiltins.has(lexeme)) {
        canonical = otherBuiltins.get(lexeme)!;
        category = TokenCategory.BUILTIN;
        wrongMode = true;
        diagnostics.push({
          line: startLine,
          column: startCol,
          endColumn: column,
          severity: 'error',
          message:
            mode === 'roman'
              ? `Pure Urdu built-in '${lexeme}' used while in Roman Urdu mode.`
              : `Roman Urdu built-in '${lexeme}' used while in Pure Urdu mode.`,
          messageUrdu:
            mode === 'roman'
              ? `رومن اردو موڈ میں خالص اردو فنکشن '${lexeme}' استعمال ہوا ہے۔`
              : `خالص اردو موڈ میں رومن اردو فنکشن '${lexeme}' استعمال ہوا ہے۔`,
        });
      }

      pushToken({
        category,
        lexeme,
        canonical,
        literal,
        line: startLine,
        column: startCol,
        start,
        end: i,
        wrongMode,
      });
      continue;
    }

    // Two-char operators
    const twoChar = source.slice(i, i + 2);
    if (
      twoChar === '==' ||
      twoChar === '!=' ||
      twoChar === '<=' ||
      twoChar === '>=' ||
      twoChar === '**'
    ) {
      i += 2;
      column += 2;
      pushToken({
        category: TokenCategory.OPERATOR,
        lexeme: twoChar,
        line: startLine,
        column: startCol,
        start,
        end: i,
      });
      continue;
    }

    // Single-char operators
    if ('=+-*/%<>!'.includes(ch)) {
      i++;
      column++;
      pushToken({
        category: TokenCategory.OPERATOR,
        lexeme: ch,
        line: startLine,
        column: startCol,
        start,
        end: i,
      });
      continue;
    }

    // Punctuation (Python colon, parens, brackets, commas, etc.)
    if ('()[],:;.،؛'.includes(ch)) {
      i++;
      column++;
      pushToken({
        category: TokenCategory.PUNCTUATION,
        lexeme: ch,
        line: startLine,
        column: startCol,
        start,
        end: i,
      });
      continue;
    }

    // Unknown character
    i++;
    column++;
    diagnostics.push({
      line: startLine,
      column: startCol,
      endColumn: column,
      severity: 'error',
      message: `Unexpected character '${ch}'.`,
      messageUrdu: `غیر متوقع علامت '${ch}' ملی ہے۔`,
    });
    pushToken({
      category: TokenCategory.UNKNOWN,
      lexeme: ch,
      line: startLine,
      column: startCol,
      start,
      end: i,
    });
  }

  // Transform rawCodeTokens into Python-style parserTokens with INDENT / DEDENT / NEWLINE
  const parserTokens: Token[] = [];
  const indentStack: number[] = [0];
  let bracketDepth = 0;

  // Group rawCodeTokens by line
  const linesOfTokens: Token[][] = [];
  let currentLineTokens: Token[] = [];
  for (const tok of rawCodeTokens) {
    if (tok.category === TokenCategory.NEWLINE) {
      linesOfTokens.push(currentLineTokens);
      currentLineTokens = [];
    } else {
      currentLineTokens.push(tok);
    }
  }
  if (currentLineTokens.length > 0) {
    linesOfTokens.push(currentLineTokens);
  }

  // Compute raw leading indent width for each line in source
  const sourceLines = source.split(/\r\n|\n|\r/);
  const getLineIndent = (lineNumber: number): number => {
    const rawLine = sourceLines[lineNumber - 1] ?? '';
    let spaces = 0;
    for (const c of rawLine) {
      if (c === ' ') spaces += 1;
      else if (c === '\t') spaces += 2;
      else break;
    }
    return spaces;
  };

  for (const lineToks of linesOfTokens) {
    if (lineToks.length === 0) continue; // skip blank or comment-only lines

    const firstTok = lineToks[0];
    if (bracketDepth === 0) {
      const indent = getLineIndent(firstTok.line);
      const top = indentStack[indentStack.length - 1];

      if (indent > top) {
        indentStack.push(indent);
        parserTokens.push({
          category: TokenCategory.INDENT,
          lexeme: '<INDENT>',
          line: firstTok.line,
          column: 1,
          start: firstTok.start,
          end: firstTok.start,
        });
      } else if (indent < top) {
        while (indentStack.length > 1 && indent < indentStack[indentStack.length - 1]) {
          indentStack.pop();
          parserTokens.push({
            category: TokenCategory.DEDENT,
            lexeme: '<DEDENT>',
            line: firstTok.line,
            column: 1,
            start: firstTok.start,
            end: firstTok.start,
          });
        }
        if (indent !== indentStack[indentStack.length - 1]) {
          diagnostics.push({
            line: firstTok.line,
            column: 1,
            endColumn: indent + 1,
            severity: 'error',
            message: `IndentationError: unindent does not match any outer indentation level (got ${indent} spaces).`,
            messageUrdu: `انڈینٹیشن کی غلطی: لائن ${firstTok.line} پر فاصلہ (indentation) پچھلی سطروں سے میل نہیں کھاتا۔`,
          });
        }
      }
    }

    for (const tok of lineToks) {
      if (tok.lexeme === '(' || tok.lexeme === '[') bracketDepth++;
      else if (tok.lexeme === ')' || tok.lexeme === ']') bracketDepth = Math.max(0, bracketDepth - 1);
      parserTokens.push(tok);
    }

    if (bracketDepth === 0) {
      const lastTok = lineToks[lineToks.length - 1];
      parserTokens.push({
        category: TokenCategory.NEWLINE,
        lexeme: '\n',
        line: lastTok.line,
        column: lastTok.column + lastTok.lexeme.length,
        start: lastTok.end,
        end: lastTok.end,
      });
    }
  }

  const finalLine = sourceLines.length;
  while (indentStack.length > 1) {
    indentStack.pop();
    parserTokens.push({
      category: TokenCategory.DEDENT,
      lexeme: '<DEDENT>',
      line: finalLine,
      column: 1,
      start: len,
      end: len,
    });
  }

  parserTokens.push({
    category: TokenCategory.EOF,
    lexeme: '',
    line: finalLine,
    column: 1,
    start: len,
    end: len,
  });

  return { allTokens, parserTokens, diagnostics };
}
