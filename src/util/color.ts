/** Lighten a hex color by `amount` (0–255). Other colors, such as `var(--brand)`, are left as they are. */
export function lighten(color: string, amount: number): string {
  return adjustChannels(color, amount);
}

/** Darken a hex color by `amount` (0–255). Other colors, such as `var(--brand)`, are left as they are. */
export function darken(color: string, amount: number): string {
  return adjustChannels(color, -amount);
}

function adjustChannels(color: string, delta: number): string {
  if (!/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(color)) return color;
  const hex = color.length < 7 ? color.slice(1).replace(/./g, '$&$&') : color.slice(1);
  const channels = [0, 2, 4].map((i) => clamp(parseInt(hex.slice(i, i + 2), 16) + delta).toString(16).padStart(2, '0'));
  return `#${channels.join('')}${hex.slice(6)}`;
}

function clamp(v: number): number {
  return Math.min(255, Math.max(0, Math.round(v)));
}
