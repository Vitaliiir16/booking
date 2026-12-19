/**
 * A LIKE pattern that matches the text anywhere inside a value. `%`, `_` and the escape
 * character typed by the admin are escaped, so they search for themselves.
 */
export function containsPattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}
