// Driver – Trip Timeline: who is doing what on my trip (Gate, Transport
// Manager, Dispatch Manager, Accounts) + the full activity log.
// params.tripId → that trip (e.g. opened from a push); otherwise my active trip.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../../../components/common/LinearGradient';
import { useSelector } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';

import Colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';
import { getMyActiveTrip, getTripById } from '../../../../api/trips';
import {
  STATE_TEXT,
  currentTeam,
  fmtWhen,
  getTeamStatus,
  getTimelineEvents,
} from '../../../../utils/tripTeamStatus';

const AUTO_REFRESH_MS = 30000;

const STATE_STYLE = {
  done: { fg: Colors.success, bg: Colors.successBg, icon: 'check-circle' },
  active: { fg: Colors.info, bg: Colors.infoBg, icon: 'progress-clock' },
  waiting: { fg: Colors.warning, bg: Colors.warningBg, icon: 'timer-sand' },
  pending: {
    fg: Colors.textMuted,
    bg: Colors.cardColorLight,
    icon: 'clock-outline',
  },
};

const TripTimelineScreen = ({ navigation, route }) => {
  const tripId = route?.params?.tripId || '';
  const myId = useSelector(
    s => s.user?.user?.id || s.user?.user?.data?.id || s.user?.profile?.id,
  );

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);

  const load = useCallback(
    async ({ refresh = false } = {}) => {
      if (refresh) setRefreshing(true);
      const res = tripId ? await getTripById(tripId) : await getMyActiveTrip();
      if (res.success) {
        setTrip(res.data || null);
        setError('');
        setUpdatedAt(new Date());
      } else {
        setError(res.message || 'Could not load trip.');
      }
      setLoading(false);
      setRefreshing(false);
    },
    [tripId],
  );

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Live: refresh quietly while the trip is open
  const live = !!trip && !['TRIP_COMPLETE', 'CANCELLED'].includes(trip.status);
  useEffect(() => {
    if (!live) return undefined;
    const t = setInterval(() => load(), AUTO_REFRESH_MS);
    return () => clearInterval(t);
  }, [live, load]);

  const team = useMemo(() => getTeamStatus(trip), [trip]);
  const now = useMemo(() => currentTeam(trip), [trip]);
  const events = useMemo(
    () => getTimelineEvents(trip, myId).slice().reverse(), // newest first
    [trip, myId],
  );
  const doneCount = team.filter(t => t.state === 'done').length;

  return (
    <AppLayout>
      <BackHeader navigation={navigation} title="Trip Timeline" />
      <ScrollView
        style={styles.root}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load({ refresh: true })}
            colors={[Colors.primary]}
          />
        }
      >
        {loading ? (
          <ActivityIndicator
            size="large"
            color={Colors.primary}
            style={styles.loader}
          />
        ) : !trip ? (
          <View style={styles.empty}>
            <MaterialCommunityIcons
              name="truck-remove-outline"
              size={44}
              color={Colors.textMuted}
            />
            <Text style={styles.emptyTitle}>{error || 'No active trip'}</Text>
            <Text style={styles.emptyHi}>अभी कोई ट्रिप नहीं</Text>
          </View>
        ) : (
          <>
            {/* Summary */}
            <LinearGradient
              colors={Colors.gradients.brand}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.hero}
            >
              <View style={styles.heroTop}>
                <View style={styles.flex1}>
                  <Text style={styles.heroTrip}>{trip.tripNumber}</Text>
                  <Text style={styles.heroVehicle} numberOfLines={1}>
                    {trip.vehicleRegNo || trip.vehicle?.registrationNumber}
                    {trip.customer?.partyName
                      ? ` · ${trip.customer.partyName}`
                      : ''}
                  </Text>
                </View>
                {live ? (
                  <View style={styles.livePill}>
                    <View style={styles.liveDot} />
                    <Text style={styles.liveText}>LIVE</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.nowBox}>
                <MaterialCommunityIcons
                  name={now ? 'account-clock-outline' : 'steering'}
                  size={20}
                  color={Colors.gold}
                />
                <View style={styles.flex1}>
                  <Text style={styles.nowLabel}>Now with · अभी किसके पास</Text>
                  <Text style={styles.nowValue} numberOfLines={2}>
                    {now
                      ? `${now.role}${now.person ? ` (${now.person})` : ''} · ${
                          now.roleHi
                        }`
                      : trip.status === 'TRIP_COMPLETE'
                      ? 'Trip complete · ट्रिप पूरी'
                      : 'Your turn · आपकी बारी'}
                  </Text>
                </View>
              </View>

              <View style={styles.heroFoot}>
                <Text style={styles.heroFootText}>
                  {doneCount}/{team.length} teams done · टीम पूरी
                </Text>
                {updatedAt ? (
                  <Text style={styles.heroFootText}>
                    Updated {fmtWhen(updatedAt)}
                  </Text>
                ) : null}
              </View>
            </LinearGradient>

            {/* Team status */}
            <Text style={styles.sectionTitle}>Team Status · टीम स्टेटस</Text>
            {team.map(t => {
              const st = STATE_STYLE[t.state];
              return (
                <View
                  key={t.key}
                  style={[
                    styles.teamCard,
                    (t.state === 'waiting' || t.state === 'active') && {
                      borderColor: st.fg,
                    },
                  ]}
                >
                  <View style={[styles.teamIcon, { backgroundColor: st.bg }]}>
                    <MaterialCommunityIcons
                      name={t.icon}
                      size={22}
                      color={st.fg}
                    />
                  </View>
                  <View style={styles.flex1}>
                    <Text style={styles.teamRole}>{t.role}</Text>
                    <Text style={styles.teamRoleHi}>{t.roleHi}</Text>
                    {t.person ? (
                      <Text style={styles.teamPerson} numberOfLines={1}>
                        <MaterialCommunityIcons
                          name="account"
                          size={12}
                          color={Colors.textSecondary}
                        />{' '}
                        {t.person}
                      </Text>
                    ) : null}
                    {t.detail ? (
                      <Text style={styles.teamDetail} numberOfLines={2}>
                        {t.detail}
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.teamRight}>
                    <View
                      style={[styles.statePill, { backgroundColor: st.bg }]}
                    >
                      <MaterialCommunityIcons
                        name={st.icon}
                        size={12}
                        color={st.fg}
                      />
                      <Text style={[styles.stateText, { color: st.fg }]}>
                        {STATE_TEXT[t.state].split(' · ')[0]}
                      </Text>
                    </View>
                    <Text style={[styles.stateHi, { color: st.fg }]}>
                      {STATE_TEXT[t.state].split(' · ')[1]}
                    </Text>
                    {t.at ? (
                      <Text style={styles.teamTime}>{fmtWhen(t.at)}</Text>
                    ) : null}
                  </View>
                </View>
              );
            })}

            {/* Full activity log */}
            <Text style={styles.sectionTitle}>
              Full Timeline · पूरी टाइमलाइन
            </Text>
            <View style={styles.logCard}>
              {events.length ? (
                events.map((e, idx) => (
                  <View key={e.id || idx} style={styles.logRow}>
                    <View style={styles.logCol}>
                      <View
                        style={[
                          styles.logDot,
                          idx === 0 && styles.logDotLatest,
                        ]}
                      >
                        <MaterialCommunityIcons
                          name={e.icon}
                          size={15}
                          color={idx === 0 ? Colors.white : Colors.accent}
                        />
                      </View>
                      {idx !== events.length - 1 ? (
                        <View style={styles.logLine} />
                      ) : null}
                    </View>
                    <View style={styles.logBody}>
                      <View style={styles.logHead}>
                        <Text style={styles.logTitle} numberOfLines={1}>
                          {e.title}
                        </Text>
                        <Text style={styles.logTime}>{fmtWhen(e.at)}</Text>
                      </View>
                      {e.titleHi ? (
                        <Text style={styles.logTitleHi}>{e.titleHi}</Text>
                      ) : null}
                      {e.by ? (
                        <Text style={styles.logBy} numberOfLines={1}>
                          {e.by}
                          {e.byRole ? ` · ${e.byRole}` : ''}
                        </Text>
                      ) : null}
                      {e.note ? (
                        <Text style={styles.logNote} numberOfLines={3}>
                          “{e.note}”
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ))
              ) : (
                <Text style={styles.noLogs}>
                  No activity yet · अभी कोई गतिविधि नहीं
                </Text>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 14, paddingBottom: 28 },
  flex1: { flex: 1 },
  loader: { marginTop: 60 },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 6 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: Colors.TitleColor },
  emptyHi: { fontSize: 14, fontWeight: '700', color: Colors.accent },

  hero: { borderRadius: 20, padding: 16, marginBottom: 16 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroTrip: { fontSize: 20, fontWeight: '800', color: Colors.white },
  heroVehicle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(34,176,74,0.25)',
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#4ADE80',
  },
  liveText: { fontSize: 11, fontWeight: '800', color: '#4ADE80' },
  nowBox: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  nowLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
  },
  nowValue: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.white,
    marginTop: 2,
  },
  heroFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  heroFootText: { fontSize: 11.5, color: 'rgba(255,255,255,0.7)' },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.TitleColor,
    marginBottom: 10,
    marginTop: 4,
  },
  teamCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: Colors.cardColor,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: Colors.neutral.border,
  },
  teamIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamRole: { fontSize: 14.5, fontWeight: '800', color: Colors.TitleColor },
  teamRoleHi: { fontSize: 12.5, fontWeight: '700', color: Colors.accent },
  teamPerson: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 4,
  },
  teamDetail: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  teamRight: { alignItems: 'flex-end', maxWidth: 120 },
  statePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  stateText: { fontSize: 11, fontWeight: '800' },
  stateHi: { fontSize: 11, fontWeight: '700', marginTop: 3 },
  teamTime: { fontSize: 11, color: Colors.textSecondary, marginTop: 3 },

  logCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  logRow: { flexDirection: 'row', gap: 12 },
  logCol: { alignItems: 'center', width: 30 },
  logDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.primaryBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logDotLatest: { backgroundColor: Colors.accent },
  logLine: {
    flex: 1,
    width: 2,
    minHeight: 12,
    backgroundColor: Colors.neutral.border,
    marginVertical: 2,
  },
  logBody: { flex: 1, paddingBottom: 14 },
  logHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: Colors.TitleColor,
  },
  logTime: { fontSize: 11.5, fontWeight: '600', color: Colors.textSecondary },
  logTitleHi: { fontSize: 12.5, fontWeight: '700', color: Colors.accent },
  logBy: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  logNote: {
    fontSize: 12,
    color: Colors.SecondTitleColor,
    fontStyle: 'italic',
    marginTop: 3,
  },
  noLogs: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
});

export default TripTimelineScreen;
