/** The current month (`YYYY-MM`) by the browser's local date, not UTC (D1323). */
export const thisMonth = (now = new Date()): string =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
