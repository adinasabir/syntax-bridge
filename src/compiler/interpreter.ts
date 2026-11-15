import {
  CanonicalBuiltin,
  CompilerDiagnostic,
  Expr,
  Stmt,
} from './types';

type ZabanValue = string | number | boolean | null | ZabanValue[] | ZabanFunction;

interface ZabanFunction {
  kind: 'function';
  name: string;
  params: string[];
  body: Stmt;
  closure: Environment;
}

class ReturnSignal {
  value: ZabanValue;
  constructor(value: ZabanValue) {
    this.value = value;
  }
}

class BreakSignal {}
class ContinueSignal {}

class NeedsInputSignal {
  prompt: string;
  constructor(prompt: string) {
    this.prompt = prompt;
  }
}

class RuntimeError extends Error {
  line: number;
  col: number;
  messageUrdu: string;

  constructor(line: number, col: number, message: string, messageUrdu: string) {
    super(message);
    this.line = line;
    this.col = col;
    this.messageUrdu = messageUrdu;
  }
}

class Environment {
  private values = new Map<string, ZabanValue>();
  parent: Environment | null;

  constructor(parent: Environment | null = null) {
    this.parent = parent;
  }

  setLocal(name: string, value: ZabanValue) {
    this.values.set(name, value);
  }

  get(name: string, line: number, col: number): ZabanValue {
    if (this.values.has(name)) {
      return this.values.get(name)!;
    }
    if (this.parent) {
      return this.parent.get(name, line, col);
    }
    throw new RuntimeError(
      line,
      col,
      `NameError: '${name}' is not defined.`,
      `متغیر '${name}' کی تعریف نہیں کی گئی۔`
    );
  }
}

function formatValue(val: ZabanValue): string {
  if (val === null) return 'khali';
  if (typeof val === 'boolean') return val ? 'sach' : 'jhoot';
  if (Array.isArray(val)) return `[${val.map(formatValue).join(', ')}]`;
  if (typeof val === 'object' && val !== null && val.kind === 'function') {
    return `<kaam ${val.name}>`;
  }
  return String(val);
}

function isTruthy(val: ZabanValue): boolean {
  if (Array.isArray(val)) return val.length > 0;
  return Boolean(val);
}

const URDU_DIGITS: Record<string, string> = {
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '٫': '.',
};

function parseLocalizedNumber(val: ZabanValue): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (typeof val === 'string') {
    const normalized = val.replace(/[۰-۹٠-٩٫]/g, (ch) => URDU_DIGITS[ch] ?? ch).trim();
    if (normalized === '') return Number.NaN;
    return Number(normalized);
  }
  return Number.NaN;
}

export interface ExecuteResult {
  output: string[];
  diagnostics: CompilerDiagnostic[];
  needsInput?: boolean;
  inputPrompt?: string;
}

export function executeAST(statements: Stmt[], inputQueue: string[] = []): ExecuteResult {
  const globalEnv = new Environment(null);
  const output: string[] = [];
  const diagnostics: CompilerDiagnostic[] = [];
  let inputIdx = 0;
  let steps = 0;
  const MAX_STEPS = 50000;

  const tick = (line: number, col: number) => {
    steps++;
    if (steps > MAX_STEPS) {
      throw new RuntimeError(
        line,
        col,
        'Execution limit exceeded (50,000 steps). Check for an infinite loop.',
        'کوڈ چلانے کی حد (50,000 مراحل) مکمل ہو گئی۔ لامحدود لوپ چیک کریں۔'
      );
    }
  };

  const callBuiltin = (
    builtin: CanonicalBuiltin,
    args: ZabanValue[],
    line: number,
    col: number
  ): ZabanValue => {
    switch (builtin) {
      case 'RANGE': {
        let start = 0;
        let stop = 0;
        let step = 1;
        if (args.length === 1) {
          stop = Number(args[0]);
        } else if (args.length === 2) {
          start = Number(args[0]);
          stop = Number(args[1]);
        } else if (args.length >= 3) {
          start = Number(args[0]);
          stop = Number(args[1]);
          step = Number(args[2]);
        } else {
          throw new RuntimeError(line, col, 'tak/تک expects at least 1 argument.', 'تک() میں کم از کم ایک عدد دیں۔');
        }
        if (Number.isNaN(start) || Number.isNaN(stop) || Number.isNaN(step) || step === 0) {
          throw new RuntimeError(line, col, 'Invalid arguments to tak/تک.', 'تک() کے اعداد درست نہیں۔');
        }
        const result: number[] = [];
        if (step > 0) {
          for (let v = start; v < stop && result.length < 10000; v += step) result.push(v);
        } else {
          for (let v = start; v > stop && result.length < 10000; v += step) result.push(v);
        }
        return result;
      }
      case 'LEN': {
        const target = args[0];
        if (typeof target === 'string' || Array.isArray(target)) return target.length;
        throw new RuntimeError(line, col, 'lambai/لمبائی expects a string or list.', 'لمبائی صرف سٹرنگ یا فہرست پر کام کرتی ہے۔');
      }
      case 'PUSH': {
        const arr = args[0];
        if (!Array.isArray(arr)) {
          throw new RuntimeError(line, col, 'jodo/جوڑو expects a list as first argument.', 'جوڑو کے لیے پہلی دلیل فہرست ہونی چاہیے۔');
        }
        arr.push(args[1] ?? null);
        return arr.length;
      }
      case 'SLICE': {
        const target = args[0];
        const start = Number(args[1] ?? 0);
        const end = args[2] !== undefined ? Number(args[2]) : undefined;
        if (typeof target === 'string' || Array.isArray(target)) {
          return target.slice(start, end);
        }
        throw new RuntimeError(line, col, 'hissa/حصہ expects a string or list.', 'حصہ صرف سٹرنگ یا فہرست پر کام کرتا ہے۔');
      }
      case 'NUM': {
        const n = parseLocalizedNumber(args[0] ?? null);
        if (Number.isNaN(n)) {
          throw new RuntimeError(line, col, `Cannot convert '${formatValue(args[0])}' to number.`, 'عدد میں تبدیل نہیں ہو سکا۔');
        }
        return n;
      }
      case 'STR':
        return formatValue(args[0] ?? null);
      case 'SQRT': {
        const n = Number(args[0]);
        if (Number.isNaN(n) || n < 0) {
          throw new RuntimeError(line, col, 'jazar/جذر requires a non-negative number.', 'جذر کے لیے مثبت عدد درکار ہے۔');
        }
        return Math.sqrt(n);
      }
      case 'TYPE': {
        const v = args[0];
        if (v === null) return 'khali';
        if (Array.isArray(v)) return 'list';
        if (typeof v === 'object' && v.kind === 'function') return 'kaam';
        if (typeof v === 'number') return 'adad';
        if (typeof v === 'string') return 'lafz';
        if (typeof v === 'boolean') return 'mantiqi';
        return typeof v;
      }
      case 'TIME':
        return Date.now();
    }
  };

  const evalExpr = (expr: Expr, env: Environment): ZabanValue => {
    tick(expr.line, expr.col);
    switch (expr.type) {
      case 'Literal':
        return expr.value;
      case 'Identifier':
        return env.get(expr.name, expr.line, expr.col);
      case 'ArrayLiteral':
        return expr.elements.map((el) => evalExpr(el, env));
      case 'AssignExpr': {
        const val = evalExpr(expr.value, env);
        env.setLocal(expr.name, val);
        return val;
      }
      case 'IndexExpr': {
        const obj = evalExpr(expr.object, env);
        const idx = evalExpr(expr.index, env);
        if (typeof idx !== 'number' || !Number.isInteger(idx)) {
          throw new RuntimeError(expr.line, expr.col, 'List index must be an integer.', 'فہرست کا انڈیکس مکمل عدد ہونا چاہیے۔');
        }
        if (Array.isArray(obj) || typeof obj === 'string') {
          const resolved = idx < 0 ? obj.length + idx : idx;
          if (resolved < 0 || resolved >= obj.length) {
            throw new RuntimeError(expr.line, expr.col, `Index ${idx} out of bounds.`, `انڈیکس ${idx} حد سے باہر ہے۔`);
          }
          return obj[resolved];
        }
        throw new RuntimeError(expr.line, expr.col, 'Indexing is only supported on lists and strings.', 'انڈیکس صرف فہرست یا سٹرنگ پر لگتا ہے۔');
      }
      case 'IndexAssignExpr': {
        const obj = evalExpr(expr.object, env);
        const idx = evalExpr(expr.index, env);
        const val = evalExpr(expr.value, env);
        if (!Array.isArray(obj)) {
          throw new RuntimeError(expr.line, expr.col, 'Index assignment requires a list.', 'انڈیکس تبدیلی صرف فہرست پر ممکن ہے۔');
        }
        if (typeof idx !== 'number' || !Number.isInteger(idx)) {
          throw new RuntimeError(expr.line, expr.col, `Invalid list index ${String(idx)}.`, 'غلط انڈیکس۔');
        }
        const resolved = idx < 0 ? obj.length + idx : idx;
        if (resolved < 0 || resolved >= obj.length) {
          throw new RuntimeError(expr.line, expr.col, `Index ${idx} out of bounds.`, `انڈیکس ${idx} حد سے باہر ہے۔`);
        }
        obj[resolved] = val;
        return val;
      }
      case 'UnaryExpr': {
        const right = evalExpr(expr.right, env);
        if (expr.operator === '!') return !isTruthy(right);
        if (expr.operator === '-') {
          if (typeof right !== 'number') {
            throw new RuntimeError(expr.line, expr.col, "Unary '-' expects a number.", "منفی علامت '-' صرف عدد پر لگتی ہے۔");
          }
          return -right;
        }
        return right;
      }
      case 'LogicalExpr': {
        const left = evalExpr(expr.left, env);
        if (expr.operator === 'OR') {
          if (isTruthy(left)) return left;
        } else {
          if (!isTruthy(left)) return left;
        }
        return evalExpr(expr.right, env);
      }
      case 'BinaryExpr': {
        const left = evalExpr(expr.left, env);
        const right = evalExpr(expr.right, env);
        switch (expr.operator) {
          case '+':
            if (typeof left === 'string' && typeof right === 'string') {
              return left + right;
            }
            if (Array.isArray(left) && Array.isArray(right)) {
              return [...left, ...right];
            }
            if (typeof left === 'number' && typeof right === 'number') return left + right;
            throw new RuntimeError(expr.line, expr.col, "Operator '+' requires matching numbers, strings, or lists.", "'+' کے لیے یکساں اعداد، الفاظ یا فہرستیں درکار ہیں۔");
          case '-':
            if (typeof left === 'number' && typeof right === 'number') return left - right;
            throw new RuntimeError(expr.line, expr.col, "Operator '-' requires numbers.", "'-' کے لیے اعداد درکار ہیں۔");
          case '*':
            if (typeof left === 'number' && typeof right === 'number') return left * right;
            if (typeof left === 'string' && typeof right === 'number') return left.repeat(Math.max(0, Math.floor(right)));
            throw new RuntimeError(expr.line, expr.col, "Operator '*' requires numbers.", "'*' کے لیے اعداد درکار ہیں۔");
          case '**':
            if (typeof left === 'number' && typeof right === 'number') return left ** right;
            throw new RuntimeError(expr.line, expr.col, "Operator '**' requires numbers.", "'**' کے لیے اعداد درکار ہیں۔");
          case '/':
            if (typeof left === 'number' && typeof right === 'number') {
              if (right === 0) {
                throw new RuntimeError(expr.line, expr.col, 'ZeroDivisionError: Division by zero.', 'صفر (0) سے تقسیم ممکن نہیں۔');
              }
              return left / right;
            }
            throw new RuntimeError(expr.line, expr.col, "Operator '/' requires numbers.", "'/' کے لیے اعداد درکار ہیں۔");
          case '%':
            if (typeof left === 'number' && typeof right === 'number') {
              if (right === 0) throw new RuntimeError(expr.line, expr.col, 'Modulo by zero.', 'صفر سے باقی ممکن نہیں۔');
              return left % right;
            }
            throw new RuntimeError(expr.line, expr.col, "Operator '%' requires numbers.", "'%' کے لیے اعداد درکار ہیں۔");
          case '==':
            return left === right;
          case '!=':
            return left !== right;
          case '<':
            return (left as number) < (right as number);
          case '<=':
            return (left as number) <= (right as number);
          case '>':
            return (left as number) > (right as number);
          case '>=':
            return (left as number) >= (right as number);
          case 'IN':
            if (Array.isArray(right)) return right.includes(left);
            if (typeof right === 'string') return right.includes(formatValue(left));
            throw new RuntimeError(expr.line, expr.col, "'mein/میں' requires a list or string on the right side.", "'میں' کے دائیں جانب فہرست یا سٹرنگ ہونی چاہیے۔");
          default:
            return null;
        }
      }
      case 'CallExpr': {
        const args = expr.args.map((a) => evalExpr(a, env));
        if (expr.isInput) {
          const promptText = args.length > 0 ? formatValue(args[0]) : 'Enter input:';
          if (inputIdx < inputQueue.length) {
            const raw = inputQueue[inputIdx++];
            const num = parseLocalizedNumber(raw);
            return raw.trim() !== '' && !Number.isNaN(num) ? num : raw;
          }
          throw new NeedsInputSignal(promptText);
        }
        if (expr.canonicalBuiltin) {
          return callBuiltin(expr.canonicalBuiltin, args, expr.line, expr.col);
        }
        const callee = env.get(expr.callee, expr.line, expr.col);
        if (!callee || typeof callee !== 'object' || Array.isArray(callee) || callee.kind !== 'function') {
          throw new RuntimeError(
            expr.line,
            expr.col,
            `TypeError: '${expr.callee}' is not callable.`,
            `'${expr.callee}' فنکشن نہیں ہے۔`
          );
        }
        if (args.length !== callee.params.length) {
          throw new RuntimeError(
            expr.line,
            expr.col,
            `Function '${callee.name}' expects ${callee.params.length} argument(s), got ${args.length}.`,
            `فنکشن '${callee.name}' کو ${callee.params.length} دلائل درکار ہیں، ${args.length} دیے گئے۔`
          );
        }
        const fnEnv = new Environment(callee.closure);
        for (let idx = 0; idx < callee.params.length; idx++) {
          fnEnv.setLocal(callee.params[idx], args[idx]);
        }
        try {
          execStmt(callee.body, fnEnv);
        } catch (sig) {
          if (sig instanceof ReturnSignal) {
            return sig.value;
          }
          throw sig;
        }
        return null;
      }
    }
  };

  const execStmt = (stmt: Stmt, env: Environment) => {
    tick(stmt.line, stmt.col);
    switch (stmt.type) {
      case 'PrintStmt': {
        const parts = stmt.exprs.map((e) => formatValue(evalExpr(e, env)));
        output.push(parts.join(' '));
        break;
      }
      case 'ExprStmt':
        evalExpr(stmt.expr, env);
        break;
      case 'BlockStmt': {
        // Python-style: control-flow blocks share the enclosing function/module scope
        for (const s of stmt.body) {
          execStmt(s, env);
        }
        break;
      }
      case 'IfStmt': {
        if (isTruthy(evalExpr(stmt.test, env))) {
          execStmt(stmt.consequent, env);
        } else if (stmt.alternate) {
          execStmt(stmt.alternate, env);
        }
        break;
      }
      case 'WhileStmt': {
        while (isTruthy(evalExpr(stmt.test, env))) {
          try {
            execStmt(stmt.body, env);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        break;
      }
      case 'ForInStmt': {
        const iterable = evalExpr(stmt.iterable, env);
        let items: ZabanValue[];
        if (Array.isArray(iterable)) {
          items = iterable;
        } else if (typeof iterable === 'string') {
          items = iterable.split('');
        } else {
          throw new RuntimeError(
            stmt.line,
            stmt.col,
            'TypeError: Loop target must be a list, string, or tak(...) sequence.',
            'لوپ کے لیے فہرست، سٹرنگ یا تک() کا سلسلہ درکار ہے۔'
          );
        }

        for (const item of items) {
          env.setLocal(stmt.varName, item);
          try {
            execStmt(stmt.body, env);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        break;
      }
      case 'FuncDecl': {
        const fn: ZabanFunction = {
          kind: 'function',
          name: stmt.name,
          params: stmt.params,
          body: stmt.body,
          closure: env,
        };
        env.setLocal(stmt.name, fn);
        break;
      }
      case 'ReturnStmt': {
        const val = stmt.value ? evalExpr(stmt.value, env) : null;
        throw new ReturnSignal(val);
      }
      case 'BreakStmt':
        throw new BreakSignal();
      case 'ContinueStmt':
        throw new ContinueSignal();
      case 'PassStmt':
        break;
    }
  };

  try {
    for (const stmt of statements) {
      execStmt(stmt, globalEnv);
    }
  } catch (err) {
    if (err instanceof NeedsInputSignal) {
      return {
        output,
        diagnostics,
        needsInput: true,
        inputPrompt: err.prompt,
      };
    }
    if (err instanceof RuntimeError) {
      diagnostics.push({
        line: err.line,
        column: err.col,
        endColumn: err.col + 4,
        severity: 'error',
        message: err.message,
        messageUrdu: err.messageUrdu,
      });
    } else {
      diagnostics.push({
        line: 1,
        column: 1,
        endColumn: 2,
        severity: 'error',
        message: err instanceof Error ? err.message : 'Unknown runtime error.',
        messageUrdu: 'کوڈ چلاتے وقت غیر متوقع خرابی پیش آئی۔',
      });
    }
  }

  return { output, diagnostics };
}
