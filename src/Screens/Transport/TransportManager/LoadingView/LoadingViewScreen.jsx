// Transport Manager – Loading / Unloading details (VIEW ONLY).
// Opened from Material Loading when the user is not Dispatch.
// Start / complete / edit belong to the Dispatch Manager
// (Screens/Transport/DispatchManager/LoadingDetails). Change TM-only things here.
import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../../../themes/colors';
import { useNow } from '../../../../hooks/useWorkflow';
import { SLA, minsSince, fmtDur, fmtTime } from '../../../../utils/workflow';
import { FormScreen } from '../../../../components/FormScreen';
import {
  SectionCard,
  SlaBar,
  InfoNote,
} from '../../../../components/Workflow/WorkflowUI';
import { getTripStatusLabel } from '../../../../utils/trip';


const LoadingViewScreen = ({ navigation, route }) => {
  const now = useNow();
  const sel = route?.params?.row || {};

  const isInward = sel.movementCategory === 'INLOADING';
  const isAssigned = sel.status === 'TRIP_ASSIGNED';
  const started = isAssigned && !!sel.loadingStartedAt;
  const word = isInward ? 'unloading' : 'loading';
  const Word = isInward ? 'Unloading' : 'Loading';

  const rows = [
    ['account-outline', isInward ? 'Supplier' : 'Customer', sel.cu],
    ['map-marker-outline', 'Location', sel.location],
    ['package-variant', 'Material', sel.material],
    ['weight', 'Required', sel.qty !== '' ? `${sel.qty} ${sel.unit || ''}` : '-'],
    ['account-tie-outline', 'Dispatch Mgr', sel.as],
    ['note-text-outline', 'Remarks', sel.remarks],
  ];

  return (
    <FormScreen
      navigation={navigation}
      title={sel.no || Word}
      onBack={() => navigation.goBack()}
    >
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <MaterialCommunityIcons
            name="truck-outline"
            size={24}
            color={colors.primary}
          />
        </View>
        <View style={styles.flex}>
          <Text style={styles.heroNo}>{sel.no || '-'}</Text>
          <Text style={styles.heroMeta} numberOfLines={1}>
            {sel.tripNumber} · Driver {sel.driver} · {sel.co}
          </Text>
        </View>
      </View>

      <SectionCard title="Trip Details" icon="clipboard-text-outline" tone="blue">
        {rows.map(([ic, l, val]) => (
          <View key={l} style={styles.dRow}>
            <MaterialCommunityIcons
              name={ic}
              size={15}
              color={colors.textSecondary}
            />
            <Text style={styles.dLbl}>{l}</Text>
            <Text style={styles.dVal} numberOfLines={2}>
              {val || '-'}
            </Text>
          </View>
        ))}
        {isAssigned ? (
          <View style={styles.sla}>
            <SlaBar elapsed={minsSince(sel.ts, now)} limit={SLA.loading} />
          </View>
        ) : null}
      </SectionCard>

      {isAssigned ? (
        <InfoNote icon="eye-outline" tone="blue">
          {started
            ? `${Word} started ${fmtTime(sel.loadingStartedAt)} · ${fmtDur(
                minsSince(sel.loadingStartedAt, now),
              )} ago – the Dispatch Manager will complete it.`
            : `Waiting for ${word} – the Dispatch Manager will start it.`}
        </InfoNote>
      ) : (
        <>
          <InfoNote icon="check-decagram-outline" tone="green">
            {isInward ? 'Unloaded' : 'Loaded'} {sel.loadedMaterial || '-'} ·{' '}
            {sel.loadedQty || '-'} {sel.unit || ''}{' '}
            {sel.loadedAt ? `at ${fmtTime(sel.loadedAt)}` : ''}. Now:{' '}
            {isInward && sel.status === 'BILL_GENERATED'
              ? 'ready for gate exit'
              : getTripStatusLabel(sel.status)}
            .
          </InfoNote>
          {sel.loadingPhoto ? (
            <Image source={{ uri: sel.loadingPhoto }} style={styles.preview} />
          ) : null}
        </>
      )}
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.cardColor,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroNo: { fontSize: 18, fontWeight: '800', color: colors.TitleColor },
  heroMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  dRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
  },
  dLbl: { width: 92, fontSize: 12, color: colors.textSecondary },
  dVal: { flex: 1, fontSize: 13, fontWeight: '700', color: colors.TitleColor },
  sla: { marginTop: 10 },
  preview: { width: '100%', height: 160, borderRadius: 12, marginTop: 10 },
});

export default LoadingViewScreen;
