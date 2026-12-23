/**
 * Today (`YYYY-MM-DD`) by the browser's local date, not UTC (D1329), for every default "today" on
 * a page: the Swedish locale writes local dates as `YYYY-MM-DD`.
 */
export const localToday = (now = new Date()): string => now.toLocaleDateString("sv-SE");

/** The current month (`YYYY-MM`) by the browser's local date, not UTC (D1323). */
export const thisMonth = (now = new Date()): string => localToday(now).slice(0, 7);
