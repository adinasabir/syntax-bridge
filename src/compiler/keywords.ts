import { CanonicalBuiltin, CanonicalKeyword, LanguageMode } from './types';

export interface KeywordSpec {
  canonical: CanonicalKeyword;
  roman: string;
  urdu: string;
  pythonEquiv: string;
  description: string;
  descriptionUrdu: string;
}

export const KEYWORD_SPECS: KeywordSpec[] = [
  { canonical: 'PRINT', roman: 'likho', urdu: 'لکھو', pythonEquiv: 'print', description: 'Print output', descriptionUrdu: 'اسکرین پر لکھیں' },
  { canonical: 'INPUT', roman: 'pucho', urdu: 'پوچھو', pythonEquiv: 'input', description: 'Read user input', descriptionUrdu: 'صارف سے ان پٹ لیں' },
  { canonical: 'IF', roman: 'agar', urdu: 'اگر', pythonEquiv: 'if', description: 'Conditional branch', descriptionUrdu: 'اگر شرط درست ہو' },
  { canonical: 'ELSE', roman: 'warna', urdu: 'ورنہ', pythonEquiv: 'else / elif', description: 'Else (or warna agar)', descriptionUrdu: 'ورنہ / ورنہ اگر' },
  { canonical: 'WHILE', roman: 'jabtak', urdu: 'جبتک', pythonEquiv: 'while', description: 'While loop', descriptionUrdu: 'جبتک لوپ' },
  { canonical: 'FOR', roman: 'har', urdu: 'ہر', pythonEquiv: 'for', description: 'For-each loop (har x mein ...:)', descriptionUrdu: 'ہر عنصر کے لیے لوپ' },
  { canonical: 'IN', roman: 'mein', urdu: 'میں', pythonEquiv: 'in', description: 'Iterator / membership', descriptionUrdu: 'میں (لوپ یا تلاش)' },
  { canonical: 'FUNC', roman: 'kaam', urdu: 'کام', pythonEquiv: 'def', description: 'Define a function', descriptionUrdu: 'فنکشن بنائیں' },
  { canonical: 'RETURN', roman: 'wapas', urdu: 'واپس', pythonEquiv: 'return', description: 'Return from function', descriptionUrdu: 'نتیجہ واپس کریں' },
  { canonical: 'BREAK', roman: 'roko', urdu: 'روکو', pythonEquiv: 'break', description: 'Exit loop', descriptionUrdu: 'لوپ روک دیں' },
  { canonical: 'CONTINUE', roman: 'agay', urdu: 'آگے', pythonEquiv: 'continue', description: 'Next iteration', descriptionUrdu: 'اگلے مرحلے پر جائیں' },
  { canonical: 'PASS', roman: 'chalo', urdu: 'چلو', pythonEquiv: 'pass', description: 'Empty placeholder', descriptionUrdu: 'خالی بلاک' },
  { canonical: 'TRUE', roman: 'sach', urdu: 'سچ', pythonEquiv: 'True', description: 'Boolean true', descriptionUrdu: 'درست / سچ' },
  { canonical: 'FALSE', roman: 'jhoot', urdu: 'جھوٹ', pythonEquiv: 'False', description: 'Boolean false', descriptionUrdu: 'غلط / جھوٹ' },
  { canonical: 'NULL', roman: 'khali', urdu: 'خالی', pythonEquiv: 'None', description: 'Null / None value', descriptionUrdu: 'خالی قیمت' },
  { canonical: 'AND', roman: 'aur', urdu: 'اور', pythonEquiv: 'and', description: 'Logical AND', descriptionUrdu: 'منطقی اور' },
  { canonical: 'OR', roman: 'ya', urdu: 'یا', pythonEquiv: 'or', description: 'Logical OR', descriptionUrdu: 'منطقی یا' },
  { canonical: 'NOT', roman: 'nahi', urdu: 'نہیں', pythonEquiv: 'not', description: 'Logical NOT', descriptionUrdu: 'منطقی نفی' },
];

export interface BuiltinSpec {
  canonical: CanonicalBuiltin;
  roman: string;
  urdu: string;
  pythonEquiv: string;
  signatureRoman: string;
  signatureUrdu: string;
  description: string;
}

export const BUILTIN_SPECS: BuiltinSpec[] = [
  { canonical: 'RANGE', roman: 'tak', urdu: 'تک', pythonEquiv: 'range', signatureRoman: 'tak(n) / tak(a, b)', signatureUrdu: 'تک(n) / تک(ا، ب)', description: 'Generate sequence of numbers' },
  { canonical: 'LEN', roman: 'lambai', urdu: 'لمبائی', pythonEquiv: 'len', signatureRoman: 'lambai(x)', signatureUrdu: 'لمبائی(x)', description: 'Length of string or list' },
  { canonical: 'PUSH', roman: 'jodo', urdu: 'جوڑو', pythonEquiv: 'append', signatureRoman: 'jodo(list, val)', signatureUrdu: 'جوڑو(فہرست، قیمت)', description: 'Append item to list' },
  { canonical: 'SLICE', roman: 'hissa', urdu: 'حصہ', pythonEquiv: 'slice', signatureRoman: 'hissa(x, a, b)', signatureUrdu: 'حصہ(x، ا، ب)', description: 'Slice string or list' },
  { canonical: 'NUM', roman: 'adad', urdu: 'عدد', pythonEquiv: 'float/int', signatureRoman: 'adad(val)', signatureUrdu: 'عدد(val)', description: 'Convert to number' },
  { canonical: 'STR', roman: 'lafz', urdu: 'لفظ', pythonEquiv: 'str', signatureRoman: 'lafz(val)', signatureUrdu: 'لفظ(val)', description: 'Convert to string' },
  { canonical: 'SQRT', roman: 'jazar', urdu: 'جذر', pythonEquiv: 'math.sqrt', signatureRoman: 'jazar(n)', signatureUrdu: 'جذر(n)', description: 'Square root of number' },
  { canonical: 'TYPE', roman: 'qism', urdu: 'قسم', pythonEquiv: 'type', signatureRoman: 'qism(x)', signatureUrdu: 'قسم(x)', description: 'Get data type name' },
  { canonical: 'TIME', roman: 'waqt', urdu: 'وقت', pythonEquiv: 'time', signatureRoman: 'waqt()', signatureUrdu: 'وقت()', description: 'Current timestamp (ms)' },
];

export const ROMAN_KEYWORDS_MAP = new Map<string, CanonicalKeyword>(
  KEYWORD_SPECS.map((k) => [k.roman, k.canonical])
);

export const URDU_KEYWORDS_MAP = new Map<string, CanonicalKeyword>(
  KEYWORD_SPECS.map((k) => [k.urdu, k.canonical])
);

export const ROMAN_BUILTINS_MAP = new Map<string, CanonicalBuiltin>(
  BUILTIN_SPECS.map((b) => [b.roman, b.canonical])
);

export const URDU_BUILTINS_MAP = new Map<string, CanonicalBuiltin>(
  BUILTIN_SPECS.map((b) => [b.urdu, b.canonical])
);

export function getKeywordForMode(canonical: CanonicalKeyword, mode: LanguageMode): string {
  const spec = KEYWORD_SPECS.find((k) => k.canonical === canonical);
  if (!spec) return canonical.toLowerCase();
  return mode === 'urdu' ? spec.urdu : spec.roman;
}

export function getBuiltinForMode(canonical: CanonicalBuiltin, mode: LanguageMode): string {
  const spec = BUILTIN_SPECS.find((b) => b.canonical === canonical);
  if (!spec) return canonical.toLowerCase();
  return mode === 'urdu' ? spec.urdu : spec.roman;
}
