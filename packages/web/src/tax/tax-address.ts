// TAX-04: the tax period in the address (`?period=YYYY-MM`) and the dates the page derives from it.
export const periodPattern = /^\d{4}-(?:0[1-9]|1[0-2])$/u;

/** The calendar month before `today`, as YYYY-MM (the default tax period). */
export function previousMonth(today: Date): string {
  const month = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  return `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
}

/** The period the address asks for, else the default; `ignored` when the address held another value. */
export function periodFrom(params: URLSearchParams, today = new Date()) {
  const asked = params.get("period");
  const valid = asked !== null && periodPattern.test(asked);
  return { period: valid ? asked : previousMonth(today), ignored: asked !== null && !valid };
}

/** The last day of a tax period: the earliest accounting date its statement may use. */
export function lastDay(period: string): string {
  const [year, month] = period.split("-").map(Number) as [number, number];
  return `${period}-${String(new Date(year, month, 0).getDate()).padStart(2, "0")}`;
}
