// Others / Visitor log – entry & exit only, no SLA workflow
import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch } from 'react-redux';

import Colors from '../../../../themes/colors';
import useWorkflow from '../../../../hooks/useWorkflow';
import { visitorExit } from '../../../../redux/slice/workflowSlice';
import { ROLE, fmtTime, isElevated, toast } from '../../../../utils/workflow';
import { DashboardShell } from '../../../../components/Workflow/Shells';
import { SectionCard, InfoNote, PrimaryButton, Pill, EmptyState } from '../../../../components/Workflow/WorkflowUI';
import { RegisterVisitorSheet } from '../../../../components/Workflow/WorkflowSheets';

const TYPE_ICON = { Car: 'car-side', Bike: 'motorbike', Scooter: 'moped', Tempo: 'van-utility' };

const VisitorLogScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { visitors, me, userName } = useWorkflow();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('inside');
  const can = me === ROLE.GATE || isElevated(me);

  const list = useMemo(() => (tab === 'inside' ? visitors.filter(x => !x.ex) : visitors), [visitors, tab]);

  return (
    <DashboardShell navigation={navigation} active="VisitorLog">
      <Text style={styles.title}>Visitor & Other Vehicles</Text>
      <Text style={styles.sub}>Director / company cars, visitor cars, bikes, scooters</Text>

      <InfoNote icon="car-side">
        <Text style={{ fontWeight: '800' }}>OTHERS</Text> = vehicles that do not load or unload. Only a security log with entry & exit time – no SLA workflow.
      </InfoNote>

      {can ? <PrimaryButton label="Register entry" icon="plus-circle-outline" tone="purple" onPress={() => setOpen(true)} style={{ marginBottom: 12 }} /> : null}

      <View style={styles.tabs}>
        {[
          ['inside', `Inside (${visitors.filter(x => !x.ex).length})`],
          ['all', `All (${visitors.length})`],
        ].map(([k, l]) => (
          <TouchableOpacity key={k} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.tabOn]}>
            <Text style={[styles.tabText, tab === k && { color: Colors.white }]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <SectionCard title="Visitor log" icon="clipboard-text-clock-outline" tone="purple">
        {list.length ? (
          list.map(x => (
            <View key={x.id} style={styles.row}>
              <View style={styles.icon}>
                <MaterialCommunityIcons name={TYPE_ICON[x.ty] || 'car-side'} size={20} color={Colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.no}>{x.no}</Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {x.nm} → {x.meet} · {x.co}
                </Text>
                <Text style={styles.meta}>
                  In {fmtTime(x.en)}
                  {x.ex ? `  ·  Out ${fmtTime(x.ex)}` : ''}
                </Text>
              </View>
              {x.ex ? (
                <Pill label="Exited" tone="green" />
              ) : can ? (
                <TouchableOpacity
                  style={styles.exitBtn}
                  onPress={() => {
                    dispatch(visitorExit({ id: x.id, user: userName }));
                    toast('Exit recorded');
                  }}
                >
                  <MaterialCommunityIcons name="logout-variant" size={14} color={Colors.white} />
                  <Text style={styles.exitText}>Exit</Text>
                </TouchableOpacity>
              ) : (
                <Pill label="Inside" tone="gold" />
              )}
            </View>
          ))
        ) : (
          <EmptyState text="No visitors inside" />
        )}
      </SectionCard>

      <RegisterVisitorSheet visible={open} onClose={() => setOpen(false)} onDone={() => setTab('inside')} />
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '800', color: Colors.TitleColor },
  sub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2, marginBottom: 12 },
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: Colors.cardColor, borderWidth: 1, borderColor: Colors.neutral.border },
  tabOn: { backgroundColor: Colors.primary2, borderColor: Colors.primary2 },
  tabText: { fontSize: 12, fontWeight: '700', color: Colors.SecondTitleColor },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: Colors.neutral.border },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: Colors.primaryBg, alignItems: 'center', justifyContent: 'center' },
  no: { fontSize: 14, fontWeight: '800', color: Colors.TitleColor },
  meta: { fontSize: 11.5, color: Colors.textSecondary, marginTop: 1 },
  exitBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.accent, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 10 },
  exitText: { fontSize: 12, fontWeight: '800', color: Colors.white },
});

export default VisitorLogScreen;
