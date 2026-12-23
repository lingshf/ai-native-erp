/**
 * The current month (`YYYY-MM`) by the browser's local date, not UTC (D1323): the Swedish locale
 * writes local dates as `YYYY-MM-DD`.
 */
export const thisMonth = (now = new Date()): string => now.toLocaleDateString("sv-SE").slice(0, 7);
