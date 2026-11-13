export const MAX_QUERY_LENGTH = 200;

/** A URL search param can arrive as a string or, when repeated, an array. Keep the first value only. */
export function singleParam(raw: string | string[] | undefined, maxLength?: number): string | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string") return undefined;
  return maxLength === undefined ? value : value.slice(0, maxLength);
}
