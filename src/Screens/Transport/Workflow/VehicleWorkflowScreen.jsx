import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import Colors from '../../../themes/colors';
import useWorkflow, { useNow } from '../../../hooks/useWorkflow';
import { FLOWS, ROLE, ROLE_LABEL, isElevated, isOpen, isLate, ownerOf } from '../../../utils/workflow';
import { DashboardShell } from '../../../components/Workflow/Shells';
import { SectionCard, PipelineStrip, VehicleCard, InfoNote, EmptyState, PrimaryButton } from '../../../components/Workflow/WorkflowUI';
import { VehicleActionSheet, TimelineSheet, RegisterVehicleSheet } from '../../../components/Workflow/WorkflowSheets';

const FILTERS = [
  { key: 'mine', label: 'My action' },
  { key: 'open', label: 'Active' },
  { key: 'late', label: 'Overdue' },
  { key: 'closed', label: 'Exited' },
];

const VehicleWorkflowScreen = ({ navigation, route }) => {
  const { vehicles, me } = useWorkflow();
  const now = useNow();
  const [cat, setCat] = useState(route?.params?.cat || (me === ROLE.UM ? 'Inward' : 'Outward'));
  const defaultFilter = isElevated(me) || me === ROLE.GATE ? 'open' : 'mine';
  const [filter, setFilter] = useState(route?.params?.filter || defaultFilter);
  const [actionV, setActionV] = useState(null);
  const [timelineV, setTimelineV] = useState(null);
  const [register, setRegister] = useState(null);
  const canRegister = me === ROLE.GATE || isElevated(me);

  const list = useMemo(() => {
    const vs = vehicles.filter(v => v.cat === cat);
    switch (filter) {
      case 'mine':
        return vs.filter(v => isOpen(v) && (isElevated(me) || ownerOf(v) === me));
      case 'late':
        return vs.filter(v => isLate(v, now));
      case 'closed':
        return vs.filter(v => !isOpen(v));
      default:
        return vs.filter(isOpen);
    }
  }, [vehicles, cat, filter, me, now]);

  const counts = useMemo(
    () => ({
      Outward: vehicles.filter(v => v.cat === 'Outward' && isOpen(v)).length,
      Inward: vehicles.filter(v => v.cat === 'Inward' && isOpen(v)).length,
    }),
    [vehicles],
  );

  return (
    <DashboardShell navigation={navigation} active="VehicleWorkflow">
      <View style={styles.titleRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Vehicle Workflow</Text>
          <Text style={styles.sub}>{ROLE_LABEL[me]} · buttons enabled only for the responsible role</Text>
        </View>
      </View>

      {/* Category tabs */}
      <View style={styles.seg}>
        {Object.keys(FLOWS).map(k => {
          const on = k === cat;
          return (
            <TouchableOpacity key={k} activeOpacity={0.85} onPress={() => setCat(k)} style={[styles.segItem, on && styles.segOn]}>
              <MaterialCommunityIcons name={FLOWS[k].icon} size={17} color={on ? Colors.white : Colors.textSecondary} />
              <Text style={[styles.segText, on && { color: Colors.white }]}>{k}</Text>
              <View style={[styles.segBadge, on && { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
                <Text style={[styles.segBadgeText, on && { color: Colors.white }]}>{counts[k]}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <InfoNote tone={cat === 'Outward' ? 'green' : 'blue'} icon={FLOWS[cat].icon}>
        <Text style={{ fontWeight: '800' }}>{cat.toUpperCase()}</Text> – {FLOWS[cat].help}
      </InfoNote>

      <SectionCard title="Stage pipeline" icon="transit-connection-variant" tone="navy">
        <PipelineStrip cat={cat} vehicles={vehicles} now={now} />
      </SectionCard>

      {canRegister ? (
        <PrimaryButton label={`Register ${cat} vehicle`} icon="plus-circle-outline" onPress={() => setRegister(cat)} style={{ marginBottom: 12 }} />
      ) : null}

      {/* Filters */}
      <View style={styles.filters}>
        {FILTERS.map(f => {
          const on = f.key === filter;
          return (
            <TouchableOpacity key={f.key} onPress={() => setFilter(f.key)} style={[styles.filter, on && styles.filterOn]}>
              <Text style={[styles.filterText, on && { color: Colors.white }]}>{f.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <SectionCard title={`${list.length} vehicle${list.length === 1 ? '' : 's'}`} icon="truck-outline" tone="purple">
        {list.length ? (
          list.map(v => <VehicleCard key={v.id} v={v} now={now} me={me} onAction={setActionV} onTimeline={setTimelineV} />)
        ) : (
          <EmptyState text={filter === 'mine' ? 'Nothing pending with you 🎉' : 'No vehicles here'} />
        )}
      </SectionCard>

      <VehicleActionSheet vehicle={actionV} onClose={() => setActionV(null)} />
      <TimelineSheet vehicle={timelineV} onClose={() => setTimelineV(null)} />
      <RegisterVehicleSheet category={register} onClose={() => setRegister(null)} onDone={() => setFilter('open')} />
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 20, fontWeight: '800', color: Colors.TitleColor },
  sub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  seg: { flexDirection: 'row', backgroundColor: Colors.cardColor, borderRadius: 14, padding: 4, marginBottom: 12, borderWidth: 1, borderColor: Colors.neutral.border },
  segItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 11 },
  segOn: { backgroundColor: Colors.accent },
  segText: { fontSize: 13.5, fontWeight: '800', color: Colors.textSecondary },
  segBadge: { minWidth: 20, paddingHorizontal: 5, height: 20, borderRadius: 10, backgroundColor: Colors.cardColorLight, alignItems: 'center', justifyContent: 'center' },
  segBadgeText: { fontSize: 11, fontWeight: '800', color: Colors.textSecondary },
  filters: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
  filter: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 999, backgroundColor: Colors.cardColor, borderWidth: 1, borderColor: Colors.neutral.border },
  filterOn: { backgroundColor: Colors.primary2, borderColor: Colors.primary2 },
  filterText: { fontSize: 12, fontWeight: '700', color: Colors.SecondTitleColor },
});

export default VehicleWorkflowScreen;
