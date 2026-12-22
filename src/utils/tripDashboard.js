// Real trip data helpers for role dashboards (no demo/seed data).
import { getTrips } from '../api/trips';

const rowsOf = result =>
  result.success && Array.isArray(result.data) ? result.data : [];

// All trips in the given statuses (one call, backend accepts "A,B,C").
export const fetchTripsByStatus = async statuses => {
  const status = [...new Set(statuses.filter(Boolean))].join(',');
  return rowsOf(await getTrips({ isPagination: 'false', status }));
};

// Inward trips skip LOADING_COMPLETE (unloading → BILL_GENERATED, ready for
// exit), so Accounts still has to record the supplier invoice for them.
export const isInwardInvoicePending = t =>
  t?.movementCategory === 'INLOADING' &&
  ['BILL_GENERATED', 'TRIP_COMPLETE'].includes(t?.status) &&
  !t?.billNumber;

// Accounts "bill pending": outward loaded (LOADING_COMPLETE) + inward without invoice
export const fetchBillPendingTrips = async () => {
  const [loaded, inward] = await Promise.all([
    fetchTripsByStatus(['LOADING_COMPLETE']),
    rowsOf(
      await getTrips({
        isPagination: 'false',
        status: 'BILL_GENERATED,TRIP_COMPLETE',
        movementCategory: 'INLOADING',
      }),
    ),
  ]);
  return [...loaded, ...inward.filter(isInwardInvoicePending)];
};

// Trips in the given statuses whose `dateField` (e.g. billGeneratedAt) is today.
// Backend filters by dateField; the local filter keeps it correct either way.
export const fetchTripsToday = async (statuses, dateField) => {
  const from = startOfDayMs();
  const status = [...new Set(statuses.filter(Boolean))].join(',');
  const rows = rowsOf(
    await getTrips({
      isPagination: 'false',
      status,
      dateField,
      startDate: new Date(from).toISOString(),
    }),
  );
  return rows.filter(t => tripTime(t[dateField]) >= from);
};

export const tripTime = value => {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
};

export const minsSinceTrip = value => {
  const time = tripTime(value);
  if (!time) return 0;
  return Math.max(0, Math.round((Date.now() - time) / 60000));
};

export const sortByTimeDesc = (rows, getValue) =>
  [...rows].sort((a, b) => tripTime(getValue(b)) - tripTime(getValue(a)));

export const sortByTimeAsc = (rows, getValue) =>
  [...rows].sort((a, b) => tripTime(getValue(a)) - tripTime(getValue(b)));

// Local midnight (ms) – for "today" filters.
export const startOfDayMs = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

// Status groups. A trip keeps moving forward, so "billed today" / "loaded today"
// must include every later status too (then filter by the event time).
export const EXITED_STATUSES = [
  'GATE_OUT_COMPLETE',
  'IN_TRANSIT',
  'ARRIVED_AT_CUSTOMER',
  'UNLOADING_COMPLETE',
  'RETURN_TO_FACTORY',
  'TRIP_COMPLETE',
];
export const BILLED_STATUSES = ['BILL_GENERATED', ...EXITED_STATUSES];
export const LOADED_STATUSES = ['LOADING_COMPLETE', ...BILLED_STATUSES];
