/**
 * Format a UTC Date (e.g., Prisma @db.Date) as YYYY-MM-DD in UTC,
 * avoiding local-timezone day shifts in negative/positive UTC offsets.
 */
export function formatUtcDate(value: Date | string): string {
  const d = value instanceof Date ? value : new Date(value);
  return d.toISOString().slice(0, 10);
}
