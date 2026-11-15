import { getBuiltinForMode, getKeywordForMode } from './keywords';
import { tokenize } from './lexer';
import { CanonicalBuiltin, CanonicalKeyword, LanguageMode, TokenCategory } from './types';

/**
 * Losslessly converts Python-style Zaban source code between Roman Urdu and Pure Urdu
 * while preserving indentation, newlines, comments, strings, and user identifiers.
 */
export function convertLanguageMode(
  source: string,
  fromMode: LanguageMode,
  toMode: LanguageMode
): string {
  if (fromMode === toMode) return source;
  const { allTokens } = tokenize(source, fromMode);

  return allTokens
    .map((tok) => {
      if (
        (tok.category === TokenCategory.KEYWORD ||
          tok.category === TokenCategory.BOOLEAN ||
          tok.category === TokenCategory.NULL) &&
        tok.canonical
      ) {
        return getKeywordForMode(tok.canonical as CanonicalKeyword, toMode);
      }
      if (tok.category === TokenCategory.BUILTIN && tok.canonical) {
        return getBuiltinForMode(tok.canonical as CanonicalBuiltin, toMode);
      }
      if (tok.category === TokenCategory.PUNCTUATION) {
        if (toMode === 'urdu') {
          if (tok.lexeme === ',') return '،';
        } else {
          if (tok.lexeme === '،') return ',';
        }
      }
      return tok.lexeme;
    })
    .join('');
}
