/**
 * Philippine non-working holidays for 2027, from Proclamation No. 1427 (s. 2026),
 * signed Sept 8, 2026. These dates are skipped by the projected-finish calculation.
 *
 * Not included:
 * - Feb 25 (EDSA Anniversary): a special *working* day.
 * - Eid'l Fitr and Eid'l Adha: regular holidays, but dated by separate proclamations.
 *   Add them once announced.
 */
export const HOLIDAYS_2027 = [
  // Regular holidays
  { date: "2027-01-01", name: "New Year's Day" },
  { date: "2027-03-25", name: "Maundy Thursday" },
  { date: "2027-03-26", name: "Good Friday" },
  { date: "2027-04-09", name: "Araw ng Kagitingan" },
  { date: "2027-05-01", name: "Labor Day" },
  { date: "2027-06-12", name: "Independence Day" },
  { date: "2027-08-30", name: "National Heroes Day" },
  { date: "2027-11-30", name: "Bonifacio Day" },
  { date: "2027-12-25", name: "Christmas Day" },
  { date: "2027-12-30", name: "Rizal Day" },
  // Special non-working days
  { date: "2027-08-21", name: "Ninoy Aquino Day" },
  { date: "2027-11-01", name: "All Saints' Day" },
  { date: "2027-12-08", name: "Feast of the Immaculate Conception of Mary" },
  { date: "2027-12-31", name: "Last Day of the Year" },
  // Additional special non-working days
  { date: "2027-02-06", name: "Chinese New Year" },
  { date: "2027-03-27", name: "Black Saturday" },
  { date: "2027-11-02", name: "All Souls' Day" },
  { date: "2027-12-24", name: "Christmas Eve" },
] as const;
