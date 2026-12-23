// Shared bits for the Director trip reports (Expense, Monthly, Delay, Performance).
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import Colors from '../../../themes/colors';
import { TONES } from '../../../components/Workflow/WorkflowUI';

/* ── dates (IST, YYYY-MM-DD) ── */
const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const ym = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

export const RANGES = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 Days' },
  { key: 'month', label: 'This Month' },
  { key: 'last', label: 'Last Month' },
];

export const rangeParams = key => {
  const now = new Date();
  const today = ymd(now);
  if (key === 'today') return { startDate: today, endDate: today };
  if (key === '7d') {
    const s = new Date(now);
    s.setDate(s.getDate() - 6);
    return { startDate: ymd(s), endDate: today };
  }
  if (key === 'last') {
    const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const e = new Date(now.getFullYear(), now.getMonth(), 0);
    return { startDate: ymd(s), endDate: ymd(e) };
  }
  const s = new Date(now.getFullYear(), now.getMonth(), 1);
  return { startDate: ymd(s), endDate: today };
};

/* ── formatting ── */
export const rupee = n =>
  `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;

export const fmtMins = m => {
  if (m === null || m === undefined) return '-';
  const v = Math.max(0, Math.round(m));
  const h = Math.floor(v / 60);
  const min = v % 60;
  if (!h) return `${min}m`;
  return min ? `${h}h ${min}m` : `${h}h`;
};

export const fmtKm = d => {
  const v = String(d ?? '').trim();
  if (!v) return '-';
  return /^\d+(\.\d+)?$/.test(v) ? `${v} km` : v;
};

export const fmtDate = v => {
  if (!v) return '-';
  const d = new Date(v);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

export const monthLabel = m => {
  const [y, mo] = String(m).split('-').map(Number);
  return new Date(y, mo - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
};

/* ── UI ── */

// Today / 7 Days / This Month / Last Month
export const RangeChips = ({ value, onChange }) => (
  <View style={s.chips}>
    {RANGES.map(r => {
      const on = r.key === value;
      return (
        <TouchableOpacity
          key={r.key}
          activeOpacity={0.85}
          onPress={() => onChange(r.key)}
          style={[s.chip, on && s.chipOn]}
        >
          <Text style={[s.chipText, on && s.chipTextOn]}>{r.label}</Text>
        </TouchableOpacity>
      );
    })}
  </View>
);

// ‹ December 2026 ›
export const MonthStepper = ({ month, onChange }) => {
  const [y, m] = month.split('-').map(Number);
  const shift = n => onChange(ym(new Date(y, m - 1 + n, 1)));
  const isCurrent = month === ym(new Date());
  return (
    <View style={s.stepper}>
      <TouchableOpacity onPress={() => shift(-1)} style={s.stepBtn} hitSlop={8}>
        <MaterialCommunityIcons name="chevron-left" size={22} color={Colors.primary} />
      </TouchableOpacity>
      <Text style={s.stepText}>{monthLabel(month)}</Text>
      <TouchableOpacity
        onPress={() => shift(1)}
        disabled={isCurrent}
        style={[s.stepBtn, isCurrent && s.dim]}
        hitSlop={8}
      >
        <MaterialCommunityIcons name="chevron-right" size={22} color={Colors.primary} />
      </TouchableOpacity>
    </View>
  );
};

// Row of small KPI boxes
export const StatRow = ({ items }) => (
  <View style={s.stats}>
    {items.map(it => {
      const t = TONES[it.tone] || TONES.purple;
      return (
        <View key={it.label} style={[s.stat, { backgroundColor: t.bg }]}>
          <Text style={[s.statValue, { color: t.fg }]} numberOfLines={1}>
            {it.value}
          </Text>
          <Text style={s.statLabel} numberOfLines={1}>
            {it.label}
          </Text>
        </View>
      );
    })}
  </View>
);

// label : value line inside a card
export const KV = ({ label, value, danger }) => (
  <View style={s.kv}>
    <Text style={s.kvLabel}>{label}</Text>
    <Text style={[s.kvValue, danger && { color: Colors.danger }]} numberOfLines={1}>
      {value}
    </Text>
  </View>
);

export const LoadMore = ({ onPress, loading }) => (
  <TouchableOpacity style={s.more} onPress={onPress} disabled={loading} activeOpacity={0.8}>
    <Text style={s.moreText}>{loading ? 'Loading…' : 'Load more'}</Text>
  </TouchableOpacity>
);

export const reportStyles = StyleSheet.create({
  card: {
    backgroundColor: Colors.cardColor,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    padding: 12,
    marginBottom: 10,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  title: { fontSize: 15, fontWeight: '800', color: Colors.TitleColor },
  sub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.neutral.border, marginVertical: 6 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  flex: { flex: 1 },
  reason: {
    marginTop: 6,
    padding: 8,
    borderRadius: 8,
    backgroundColor: Colors.dangerBg,
    color: Colors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  note: { fontSize: 12, color: Colors.textSecondary, marginBottom: 10 },
  amount: { fontSize: 16, fontWeight: '800', color: Colors.primary },
  error: { color: Colors.danger, textAlign: 'center', marginVertical: 16 },
  loader: { paddingVertical: 30 },
});

const s = StyleSheet.create({
  chips: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  chip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.cardColor,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    alignItems: 'center',
  },
  chipOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  chipTextOn: { color: Colors.white },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.cardColor,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginBottom: 12,
  },
  stepBtn: { padding: 4 },
  dim: { opacity: 0.3 },
  stepText: { fontSize: 15, fontWeight: '800', color: Colors.TitleColor },
  stats: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  stat: { flex: 1, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 8 },
  statValue: { fontSize: 16, fontWeight: '800' },
  statLabel: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  kv: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  kvLabel: { fontSize: 12, color: Colors.textSecondary },
  kvValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.TitleColor,
    flexShrink: 1,
    textAlign: 'right',
    marginLeft: 10,
  },
  more: {
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.primaryBg,
    marginTop: 4,
  },
  moreText: { fontWeight: '800', color: Colors.primary },
});

/* ── paged loading for list reports ──
 * const r = usePagedReport(getExpenseReport, rangeKey, extraParams)
 * r: { rows, body, loading, loadingMore, error, hasMore, reload, loadMore }
 */
const PAGE_SIZE = 50;

export const usePagedReport = (fetcher, rangeKey, extra = null) => {
  const [state, setState] = React.useState({
    rows: [],
    body: null,
    page: 1,
    loading: true,
    loadingMore: false,
    error: '',
  });
  const extraKey = JSON.stringify(extra || {});
  const reqId = React.useRef(0);

  const fetchPage = React.useCallback(
    async (page, append) => {
      const id = ++reqId.current;
      setState(p => ({ ...p, [append ? 'loadingMore' : 'loading']: true, error: '' }));
      const res = await fetcher({
        ...rangeParams(rangeKey),
        ...JSON.parse(extraKey),
        page,
        limit: PAGE_SIZE,
      });
      if (id !== reqId.current) return; // a newer request replaced this one
      setState(p => ({
        rows: res.success
          ? append
            ? [...p.rows, ...(res.data || [])]
            : res.data || []
          : p.rows,
        body: res.success ? res : p.body,
        page,
        loading: false,
        loadingMore: false,
        error: res.success
          ? ''
          : res.status === 403
          ? 'Only Director / Admin can see this report.'
          : res.message,
      }));
    },
    [fetcher, rangeKey, extraKey],
  );

  React.useEffect(() => {
    fetchPage(1, false);
  }, [fetchPage]);

  const totalPages = state.body?.pagination?.totalPages || 1;
  return {
    ...state,
    hasMore: state.page < totalPages,
    reload: () => fetchPage(1, false),
    loadMore: () => fetchPage(state.page + 1, true),
  };
};
