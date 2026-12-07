// Live trips – updates from the Driver App (gate arrival, reached customer, unloading, return)
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import Colors from '../../../themes/colors';
import useWorkflow, { useNow } from '../../../hooks/useWorkflow';
import { DRIVER_STATES, DETENTION_LIMIT, fmtDur, fmtTime, minsSince } from '../../../utils/workflow';
import { DashboardShell } from '../../../components/Workflow/Shells';
import { SectionCard, InfoNote, Pill, Sheet, Timeline, EmptyState } from '../../../components/Workflow/WorkflowUI';

export const TripRow = ({ t, now, onPress }) => {
  const det = t.rt ? ((t.ut || now) - t.rt) / 60000 : null;
  const done = t.st === 6;
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={() => onPress?.(t)} style={styles.trip}>
      <View style={styles.top}>
        <View style={[styles.icon, { backgroundColor: done ? Colors.successBg : Colors.infoBg }]}>
          <MaterialCommunityIcons name={done ? 'flag-checkered' : 'truck-fast-outline'} size={19} color={done ? Colors.success : Colors.info} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.no}>{t.no}</Text>
          <Text style={styles.meta} numberOfLines={1}>
            {t.id} · {t.drv} · {t.cat} · {t.dest}
          </Text>
        </View>
        <Pill label={DRIVER_STATES[t.st]} tone={done ? 'green' : t.st === 1 ? 'red' : 'blue'} />
      </View>
      <View style={styles.progress}>
        <View style={[styles.progressFill, { width: `${(t.st / 6) * 100}%` }]} />
      </View>
      <View style={styles.facts}>
        <Text style={styles.fact}>Reached: {t.rt ? fmtTime(t.rt) : '–'}</Text>
        <Text style={styles.fact}>Unloaded: {t.ut ? fmtTime(t.ut) : '–'}</Text>
        {det !== null ? <Pill label={`Detention ${fmtDur(det)}`} tone={det > DETENTION_LIMIT ? 'red' : 'green'} /> : null}
        {t.st === 1 && t.gt ? <Pill label={`Gate wait ${fmtDur(minsSince(t.gt, now))}`} tone={t.esc ? 'red' : 'gold'} /> : null}
      </View>
    </TouchableOpacity>
  );
};

const LiveTripsScreen = ({ navigation }) => {
  const { trips } = useWorkflow();
  const now = useNow();
  const [sel, setSel] = useState(null);
  const active = trips.filter(t => t.st < 6);
  const done = trips.filter(t => t.st === 6);

  return (
    <DashboardShell navigation={navigation} active="LiveTrips">
      <Text style={styles.title}>Live Trips</Text>
      <Text style={styles.sub}>{active.length} on road · {done.length} completed</Text>
      <InfoNote icon="map-marker-path" tone="blue">
        Live updates from the Driver App. Detention = reached customer → unloading done (flag after {DETENTION_LIMIT} min).
      </InfoNote>
      <SectionCard title="Active trips" icon="truck-fast-outline" tone="blue">
        {active.length ? active.map(t => <TripRow key={t.id} t={t} now={now} onPress={setSel} />) : <EmptyState text="No active trips" />}
      </SectionCard>
      {done.length ? (
        <SectionCard title="Completed" icon="flag-checkered" tone="green">
          {done.map(t => (
            <TripRow key={t.id} t={t} now={now} onPress={setSel} />
          ))}
        </SectionCard>
      ) : null}
      <Sheet visible={!!sel} onClose={() => setSel(null)} title={sel ? `${sel.no} – Trip log` : ''} subtitle={sel ? `${sel.drv} · ${sel.mob}` : ''}>
        {sel ? <Timeline items={sel.log} /> : null}
      </Sheet>
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '800', color: Colors.TitleColor },
  sub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2, marginBottom: 12 },
  trip: { backgroundColor: Colors.cardColorLight, borderRadius: 14, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: Colors.neutral.border },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  no: { fontSize: 14.5, fontWeight: '800', color: Colors.TitleColor },
  meta: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  progress: { height: 6, borderRadius: 99, backgroundColor: Colors.neutral.border, overflow: 'hidden', marginTop: 10 },
  progressFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 99 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 8 },
  fact: { fontSize: 11.5, color: Colors.SecondTitleColor, fontWeight: '600' },
});

export default LiveTripsScreen;
