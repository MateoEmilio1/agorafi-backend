// utils/number.ts
export function toInt(
  value: unknown,
  def: number,
  min?: number,
  max?: number
): number {
  const n = Number.parseInt(String(value ?? ""), 10);
  if (Number.isNaN(n)) return def;
  let out = n;
  if (typeof min === "number") out = Math.max(min, out);
  if (typeof max === "number") out = Math.min(max, out);
  return out;
}
