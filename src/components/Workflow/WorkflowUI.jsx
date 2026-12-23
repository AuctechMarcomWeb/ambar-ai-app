// Shared UI kit for the Amber AI vehicle workflow (theme-aligned)
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';

import Colors from '../../themes/colors';
import {
  INPUT_HEIGHT,
  INPUT_RADIUS,
  INPUT_FONT_SIZE,
  INPUT_PADDING_H,
  INPUT_PADDING_V,
} from '../../themes/metrics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useModalMaxHeight } from '../../hooks/useKeyboardHeight';
import {
  ROLE_LABEL,
  FLOWS,
  ownerOf,
  stageOf,
  slaOf,
  actionOf,
  isOpen,
  canAct,
  minsSince,
  fmtDur,
  fmtTime,
  turnaround,
} from '../../utils/workflow';

// Sheet handle + title row height (body scroll gets the rest)
const SHEET_HEAD_H = 70;

// ---------- tones ----------
export const TONES = {
  green: {
    fg: Colors.success,
    bg: Colors.successBg,
    grad: Colors.statCards.vehicles,
  },
  blue: { fg: Colors.info, bg: Colors.infoBg, grad: Colors.statCards.trips },
  purple: {
    fg: Colors.accent,
    bg: Colors.primaryBg,
    grad: Colors.statCards.dispatch,
  },
  red: {
    fg: Colors.danger,
    bg: Colors.dangerBg,
    grad: Colors.statCards.alerts,
  },
  gold: {
    fg: Colors.warning,
    bg: Colors.warningBg,
    grad: ['#FFF7E0', '#FDEFC4'],
  },
  navy: {
    fg: Colors.primary2,
    bg: 'rgba(11,31,92,0.1)',
    grad: ['#E9ECF8', '#DDE2F4'],
  },
};

export const Pill = ({ label, tone = 'purple', icon, style }) => {
  const t = TONES[tone] || TONES.purple;
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }, style]}>
      {icon ? (
        <MaterialCommunityIcons name={icon} size={11} color={t.fg} />
      ) : null}
      <Text style={[styles.pillText, { color: t.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
};

export const SectionCard = ({
  title,
  icon,
  tone = 'purple',
  actionLabel,
  onAction,
  children,
  style,
  accent,
}) => {
  const t = TONES[tone] || TONES.purple;
  return (
    <View
      style={[
        styles.card,
        accent && { borderLeftWidth: 4, borderLeftColor: accent },
        style,
      ]}
    >
      {title ? (
        <View style={styles.cardHead}>
          {icon ? (
            <View style={[styles.cardIcon, { backgroundColor: t.bg }]}>
              <MaterialCommunityIcons name={icon} size={17} color={t.fg} />
            </View>
          ) : null}
          <Text style={styles.cardTitle} numberOfLines={1} maxFontSizeMultiplier={1.25}>
            {title}
          </Text>
          {actionLabel ? (
            <TouchableOpacity onPress={onAction} activeOpacity={0.7}>
              <Text style={styles.cardLink} maxFontSizeMultiplier={1.25}>{actionLabel} →</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
};

export const HeroCard = ({
  title,
  subtitle,
  icon = 'shield-account-outline',
  chips = [],
}) => (
  <LinearGradient
    colors={Colors.gradients.purple}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={styles.hero}
  >
    <View style={styles.heroGlow} />
    <View style={styles.heroRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.heroTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.heroSub} numberOfLines={2}>
          {subtitle}
        </Text>
      </View>
      <View style={styles.heroIcon}>
        <MaterialCommunityIcons name={icon} size={26} color={Colors.white} />
      </View>
    </View>
    {chips.length ? (
      <View style={styles.heroChips}>
        {chips.map(c => (
          <View key={c} style={styles.heroChip}>
            <Text style={styles.heroChipText}>{c}</Text>
          </View>
        ))}
      </View>
    ) : null}
  </LinearGradient>
);

export const StatGrid = ({ items }) => (
  <View style={styles.statGrid}>
    {items.map(s => {
      const t = TONES[s.tone] || TONES.purple;
      return (
        <TouchableOpacity
          key={s.label}
          activeOpacity={s.onPress ? 0.85 : 1}
          onPress={s.onPress}
          style={styles.statTouch}
        >
          <LinearGradient
            colors={t.grad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.stat}
          >
            <View style={[styles.statIcon, { backgroundColor: Colors.white }]}>
              <MaterialCommunityIcons name={s.icon} size={18} color={t.fg} />
            </View>
            <Text
              style={[
                styles.statValue,
                {
                  color:
                    s.tone === 'red' && +s.value > 0
                      ? Colors.danger
                      : Colors.TitleColor,
                },
              ]}
            >
              {s.value}
            </Text>
            <Text style={styles.statLabel} numberOfLines={2}>
              {s.label}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      );
    })}
  </View>
);

export const InfoNote = ({
  children,
  icon = 'information-outline',
  tone = 'purple',
}) => {
  const t = TONES[tone];
  return (
    <View style={[styles.note, { backgroundColor: t.bg }]}>
      <MaterialCommunityIcons name={icon} size={16} color={t.fg} />
      <Text style={styles.noteText}>{children}</Text>
    </View>
  );
};

export const SlaBar = ({ elapsed, limit }) => {
  const late = elapsed > limit;
  const pct = Math.min(100, (elapsed / limit) * 100);
  const warn = !late && pct >= 80;
  const color = late ? Colors.danger : warn ? Colors.warning : Colors.success;
  return (
    <View>
      <View style={styles.slaRow}>
        <MaterialCommunityIcons
          name={late ? 'clock-alert-outline' : 'timer-outline'}
          size={13}
          color={color}
        />
        <Text style={[styles.slaText, { color }]}>
          {late ? 'OVERDUE · ' : warn ? 'Due soon · ' : ''}
          {fmtDur(elapsed)} / {fmtDur(limit)}
        </Text>
      </View>
      <View style={styles.track}>
        <View
          style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]}
        />
      </View>
    </View>
  );
};

export const PrimaryButton = ({
  label,
  icon,
  onPress,
  disabled,
  tone = 'green',
  style,
  small,
}) => {
  const colors =
    tone === 'red'
      ? [Colors.danger, '#C62828']
      : tone === 'purple'
      ? Colors.gradients.purple
      : tone === 'navy'
      ? Colors.gradients.navy
      : Colors.gradients.green;
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={disabled}
      style={[styles.btnWrap, disabled && { opacity: 0.45 }, style]}
    >
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.btn, small && styles.btnSmall]}
      >
        {icon ? (
          <MaterialCommunityIcons
            name={icon}
            size={small ? 15 : 18}
            color={Colors.white}
          />
        ) : null}
        <Text
          style={[styles.btnText, small && { fontSize: 12 }]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </LinearGradient>
    </TouchableOpacity>
  );
};

export const GhostButton = ({ label, icon, onPress, style }) => (
  <TouchableOpacity
    activeOpacity={0.75}
    onPress={onPress}
    style={[styles.ghost, style]}
  >
    {icon ? (
      <MaterialCommunityIcons name={icon} size={15} color={Colors.accent} />
    ) : null}
    <Text style={styles.ghostText}>{label}</Text>
  </TouchableOpacity>
);

export const EmptyState = ({ icon = 'check-decagram-outline', text }) => (
  <View style={styles.empty}>
    <MaterialCommunityIcons name={icon} size={26} color={Colors.textMuted} />
    <Text style={styles.emptyText}>{text}</Text>
  </View>
);

// ---------- vehicle card ----------
export const VehicleCard = ({ v, now, me, onAction, onTimeline }) => {
  const f = FLOWS[v.cat];
  const open = isOpen(v);
  const allowed = canAct(v, me);
  return (
    <View style={styles.vCard}>
      <View style={styles.vTop}>
        <View
          style={[
            styles.vIcon,
            {
              backgroundColor:
                v.cat === 'Outward' ? Colors.successBg : Colors.infoBg,
            },
          ]}
        >
          <MaterialCommunityIcons name={f.icon} size={20} color={f.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.vNo}>{v.no}</Text>
          <Text style={styles.vMeta} numberOfLines={1}>
            {v.id} · {v.tr} · {v.co}
          </Text>
        </View>
        <Pill label={stageOf(v)} tone={open ? 'blue' : 'green'} />
      </View>

      <View style={styles.vInfoRow}>
        <View style={styles.vInfo}>
          <MaterialCommunityIcons
            name="map-marker-outline"
            size={13}
            color={Colors.textSecondary}
          />
          <Text style={styles.vInfoText} numberOfLines={1}>
            {v.cat === 'Outward' ? 'To ' : 'From '}
            {v.dest}
          </Text>
        </View>
        <View style={styles.vInfo}>
          <MaterialCommunityIcons
            name="account-outline"
            size={13}
            color={Colors.textSecondary}
          />
          <Text style={styles.vInfoText} numberOfLines={1}>
            {v.cu ? `${v.cu} · ` : ''}
            {v.as !== '-' ? v.as : 'Unassigned'}
          </Text>
        </View>
      </View>

      {open ? (
        <>
          <SlaBar elapsed={minsSince(v.ts, now)} limit={slaOf(v)} />
          <Text style={styles.ownerText}>
            Owner:{' '}
            <Text style={{ fontWeight: '800', color: Colors.TitleColor }}>
              {ROLE_LABEL[ownerOf(v)]}
            </Text>
          </Text>
        </>
      ) : (
        <Text style={styles.ownerText}>
          Turnaround {fmtDur(turnaround(v))} · Exited {fmtTime(v.ts)}
        </Text>
      )}

      <View style={styles.vActions}>
        {open ? (
          <PrimaryButton
            small
            style={{ flex: 1 }}
            icon={allowed ? f.icons[v.st] : 'lock-outline'}
            label={allowed ? actionOf(v) : `Only ${ROLE_LABEL[ownerOf(v)]}`}
            disabled={!allowed}
            onPress={() => onAction?.(v)}
          />
        ) : null}
        <GhostButton
          label="Timeline"
          icon="timeline-clock-outline"
          onPress={() => onTimeline?.(v)}
        />
      </View>
    </View>
  );
};

// ---------- pipeline strip ----------
export const PipelineStrip = ({ cat, vehicles, now }) => {
  const f = FLOWS[cat];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
    >
      {f.stages.map((s, i) => {
        const list = vehicles.filter(v => v.cat === cat && v.st === i);
        const late = list.filter(
          v => isOpen(v) && minsSince(v.ts, now) > f.sla[i],
        ).length;
        const closed = i === f.stages.length - 1;
        return (
          <View
            key={s}
            style={[
              styles.pipe,
              closed && { backgroundColor: Colors.successBg },
            ]}
          >
            <Text style={styles.pipeCount}>{list.length}</Text>
            <Text style={styles.pipeStage} numberOfLines={2}>
              {s}
            </Text>
            <Text style={styles.pipeOwner} numberOfLines={1}>
              {closed ? 'Closed' : `${ROLE_LABEL[f.owners[i]]} · ${f.sla[i]}m`}
            </Text>
            {late ? (
              <Pill
                label={`${late} late`}
                tone="red"
                style={{ marginTop: 4 }}
              />
            ) : null}
          </View>
        );
      })}
    </ScrollView>
  );
};

// ---------- mini bar chart ----------
export const MiniBars = ({
  data,
  labels,
  color = Colors.accent,
  suffix = '',
}) => {
  const max = Math.max(...data, 1);
  return (
    <View style={styles.bars}>
      {data.map((d, i) => (
        <View key={labels[i]} style={styles.barCol}>
          <Text style={styles.barVal}>
            {d}
            {suffix}
          </Text>
          <View style={styles.barTrack}>
            <View
              style={[
                styles.barFill,
                { height: `${(d / max) * 100}%`, backgroundColor: color },
              ]}
            />
          </View>
          <Text style={styles.barLbl} numberOfLines={1}>
            {labels[i]}
          </Text>
        </View>
      ))}
    </View>
  );
};

// ---------- split bar (category share) ----------
export const ShareBar = ({ items }) => {
  const total = items.reduce((a, b) => a + b.value, 0) || 1;
  return (
    <View>
      <View style={styles.share}>
        {items.map(it =>
          it.value ? (
            <View
              key={it.label}
              style={{ flex: it.value / total, backgroundColor: it.color }}
            />
          ) : null,
        )}
      </View>
      <View style={styles.legend}>
        {items.map(it => (
          <View key={it.label} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: it.color }]} />
            <Text style={styles.legendText}>
              {it.label}{' '}
              <Text style={{ fontWeight: '800', color: Colors.TitleColor }}>
                {it.value}
              </Text>
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

// ---------- timeline ----------
export const Timeline = ({ items }) => (
  <View style={{ marginTop: 4 }}>
    {items.length ? (
      items.map(([label, at], i) => (
        <View key={`${label}-${at}-${i}`} style={styles.tlRow}>
          <View style={styles.tlCol}>
            <View
              style={[
                styles.tlDot,
                i === items.length - 1 && { backgroundColor: Colors.primary },
              ]}
            />
            {i !== items.length - 1 ? <View style={styles.tlLine} /> : null}
          </View>
          <View style={{ flex: 1, paddingBottom: 12 }}>
            <Text style={styles.tlTitle}>{label}</Text>
            <Text style={styles.tlTime}>{fmtTime(at)}</Text>
          </View>
        </View>
      ))
    ) : (
      <Text style={styles.emptyText}>No updates yet</Text>
    )}
  </View>
);

// ---------- bottom sheet ----------
// Bottom sheet: whole body scrolls, and it shrinks above the keyboard so
// inputs are never hidden.
export const Sheet = ({ visible, onClose, title, subtitle, children }) => {
  const maxH = useModalMaxHeight(0.88);
  // Keep the last row clear of the Android nav bar / home indicator
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.sheetBg}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          style={{ flex: 1 }}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={[styles.sheet, { maxHeight: maxH }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHead}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sheetTitle}>{title}</Text>
              {subtitle ? (
                <Text style={styles.sheetSub}>{subtitle}</Text>
              ) : null}
            </View>
            <TouchableOpacity onPress={onClose} style={styles.sheetClose}>
              <MaterialCommunityIcons
                name="close"
                size={18}
                color={Colors.textSecondary}
              />
            </TouchableOpacity>
          </View>
          <ScrollView
            style={[styles.sheetScroll, { maxHeight: maxH - SHEET_HEAD_H }]}
            contentContainerStyle={styles.sheetScrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="none"
            nestedScrollEnabled
            showsVerticalScrollIndicator
          >
            {children}
            <View style={{ height: 18 + bottom }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export const Field = ({ label, required, ...props }) => (
  <View style={{ marginTop: 10 }}>
    <Text style={styles.label}>
      {label}
      {required ? (
        <Text style={{ color: Colors.requiredColor }}> *</Text>
      ) : null}
    </Text>
    <TextInput
      placeholderTextColor={Colors.placeHolderColor}
      cursorColor={Colors.cursorColor}
      style={styles.input}
      {...props}
    />
  </View>
);

export const ChipSelect = ({ label, options, value, onChange, required }) => (
  <View style={{ marginTop: 10 }}>
    {label ? (
      <Text style={styles.label}>
        {label}
        {required ? (
          <Text style={{ color: Colors.requiredColor }}> *</Text>
        ) : null}
      </Text>
    ) : null}
    <View style={styles.chips}>
      {options.map(o => {
        const on = o === value;
        return (
          <TouchableOpacity
            key={o}
            activeOpacity={0.8}
            onPress={() => onChange(o)}
            style={[styles.chip, on && styles.chipOn]}
          >
            {on ? (
              <MaterialCommunityIcons
                name="check"
                size={13}
                color={Colors.white}
              />
            ) : null}
            <Text style={[styles.chipText, on && { color: Colors.white }]}>
              {o}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  </View>
);

const shadow = {
  elevation: 2,
  shadowColor: Colors.black,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.06,
  shadowRadius: 5,
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  pillText: { fontSize: 10.5, fontWeight: '800' },

  card: {
    backgroundColor: Colors.cardColor,
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    ...shadow,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  cardIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '800',
    color: Colors.TitleColor,
  },
  cardLink: { fontSize: 11.5, fontWeight: '800', color: Colors.accent },

  hero: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    overflow: 'hidden',
    ...shadow,
    shadowColor: Colors.accent,
    shadowOpacity: 0.25,
  },
  heroGlow: {
    position: 'absolute',
    right: -30,
    top: -30,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroTitle: { fontSize: 19, fontWeight: '800', color: Colors.white },
  heroSub: { fontSize: 12.5, color: 'rgba(255,255,255,0.85)', marginTop: 3 },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  heroChip: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroChipText: { fontSize: 11, fontWeight: '700', color: Colors.white },

  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  statTouch: {
    width: '48.5%',
    marginBottom: 10,
    borderRadius: 16,
    overflow: 'hidden',
    ...shadow,
  },
  stat: { padding: 12, minHeight: 104 },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: { fontSize: 24, fontWeight: '800', marginTop: 6 },
  statLabel: { fontSize: 11.5, fontWeight: '600', color: Colors.textSecondary },

  note: {
    flexDirection: 'row',
    gap: 8,
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    color: Colors.SecondTitleColor,
    lineHeight: 17,
  },

  slaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  slaText: { fontSize: 11.5, fontWeight: '800' },
  track: {
    height: 6,
    borderRadius: 99,
    backgroundColor: Colors.neutral.border,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 99 },

  btnWrap: { borderRadius: 12, overflow: 'hidden' },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    paddingHorizontal: 14,
  },
  btnSmall: { paddingVertical: 9, paddingHorizontal: 10 },
  btnText: { fontSize: 14, fontWeight: '800', color: Colors.white },
  ghost: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    backgroundColor: Colors.cardColorLight,
  },
  ghostText: { fontSize: 12, fontWeight: '700', color: Colors.accent },

  empty: { alignItems: 'center', paddingVertical: 14, gap: 4 },
  emptyText: { fontSize: 12.5, color: Colors.textMuted },

  vCard: {
    backgroundColor: Colors.cardColorLight,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  vTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  vIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vNo: { fontSize: 15, fontWeight: '800', color: Colors.TitleColor },
  vMeta: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  vInfoRow: { flexDirection: 'row', gap: 10, marginBottom: 9 },
  vInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  vInfoText: {
    flex: 1,
    fontSize: 11.5,
    color: Colors.SecondTitleColor,
    fontWeight: '600',
  },
  ownerText: { fontSize: 11, color: Colors.textSecondary, marginTop: 5 },
  vActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    alignItems: 'center',
  },

  pipe: {
    width: 112,
    backgroundColor: Colors.cardColorLight,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  pipeCount: { fontSize: 20, fontWeight: '800', color: Colors.TitleColor },
  pipeStage: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.SecondTitleColor,
    minHeight: 30,
  },
  pipeOwner: { fontSize: 9.5, color: Colors.textMuted, marginTop: 2 },

  bars: { flexDirection: 'row', alignItems: 'flex-end', height: 130, gap: 6 },
  barCol: { flex: 1, alignItems: 'center' },
  barVal: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.TitleColor,
    marginBottom: 3,
  },
  barTrack: {
    width: 20,
    height: 86,
    borderRadius: 7,
    backgroundColor: Colors.cardColorLight,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', borderRadius: 7 },
  barLbl: { fontSize: 10, color: Colors.textSecondary, marginTop: 4 },

  share: {
    flexDirection: 'row',
    height: 14,
    borderRadius: 99,
    overflow: 'hidden',
    backgroundColor: Colors.neutral.border,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  legendText: { fontSize: 12, color: Colors.textSecondary },

  tlRow: { flexDirection: 'row' },
  tlCol: { width: 18, alignItems: 'center' },
  tlDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.accent,
    marginTop: 4,
  },
  tlLine: {
    flex: 1,
    width: 2,
    backgroundColor: Colors.neutral.border,
    marginTop: 2,
  },
  tlTitle: { fontSize: 13, fontWeight: '700', color: Colors.TitleColor },
  tlTime: { fontSize: 11, color: Colors.textMuted, marginTop: 1 },

  sheetBg: {
    flex: 1,
    backgroundColor: 'rgba(7,20,71,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.cardColor,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  // Fixed pixel limit so the body scrolls on Android too (header ≈ 70px)
  sheetScroll: { flexGrow: 0 },
  sheetScrollContent: { paddingBottom: 8 },
  sheetHandle: {
    alignSelf: 'center',
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.neutral.border,
    marginBottom: 8,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: Colors.TitleColor },
  sheetSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  sheetClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.cardColorLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.labelColor,
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: INPUT_RADIUS,
    paddingHorizontal: INPUT_PADDING_H,
    paddingVertical: INPUT_PADDING_V,
    // Same height as the dropdown (SelectField) on every screen.
    // minHeight (not height) so multiline remarks can still grow.
    minHeight: INPUT_HEIGHT,
    fontSize: INPUT_FONT_SIZE,
    color: Colors.TitleColor,
    backgroundColor: Colors.inputBg,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    backgroundColor: Colors.white,
  },
  chipOn: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  chipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.SecondTitleColor,
  },
});
