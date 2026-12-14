// Real trip data helpers for role dashboards (no demo/seed data).
import { getTripsByStatus } from '../api/trips';

// Fetches all trips for the given statuses (each status is a separate call).
export const fetchTripsByStatus = async statuses => {
  const result = await getTripsByStatus(statuses, { isPagination: 'false' });
  return result.success && Array.isArray(result.data) ? result.data : [];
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
