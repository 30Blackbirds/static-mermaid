/** A short name for a text. The same text always gives the same name. */
export function hash(s: string): string {
  let value = 5381;
  for (let i = 0; i < s.length; i++) value = (value * 33) ^ s.charCodeAt(i);
  return (value >>> 0).toString(36);
}

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
