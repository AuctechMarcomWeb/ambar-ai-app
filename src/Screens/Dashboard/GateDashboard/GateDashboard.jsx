// Gate dashboard – counts/alerts/logs from real /trips API (no dummy data).
import React, { useCallback, useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  RefreshControl,
} from 'react-native';
import { Text, MAX_FONT_SCALE } from '../../../components/ScaledText/ScaledText';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../../components/common/LinearGradient';
import { useFocusEffect } from '@react-navigation/native';
import { useSelector } from 'react-redux';

import Colors from '../../../themes/colors';
import DashboardHeader from '../../../components/DashboardHeader/DashboardHeader';
import BottomNav from '../../../components/BottomNav/BottomNav';
import { getTrips, getTripsByStatus } from '../../../api/trips';
import {
  GATE_INSIDE_STATUSES,
  GATE_TODAY_STATUSES,
  fetchPrivateExitedToday,
  fetchPrivateInside,
  fetchPrivateToday,
  formatGateTime,
  tripVehicleNumber,
  tripCustomerName,
} from '../../../utils/gateTrip';
import {
  EXITED_STATUSES,
  fetchTripsToday,
  sortByTimeDesc,
} from '../../../utils/tripDashboard';

// Phones: Alerts & Recent stacked; wide screens: side by side, tiles 4 in a row.
const WIDE_MIN = 600;

const GATE_TILES = [
  {
    id: 'entry',
    title: 'Vehicle Entry',
    hi: 'गाड़ी एंट्री',
    subtitle: '(Registered Vehicles)',
    icon: 'login-variant',
    gradient: Colors.gradients.green,
    route: 'VehicleEntry',
  },
  {
    id: 'exit',
    title: 'Vehicle Exit',
    hi: 'गाड़ी बाहर',
    subtitle: '(Gate Out)',
    icon: 'logout-variant',
    gradient: Colors.gradients.gold,
    route: 'VehicleExit',
  },

  {
    id: 'today',
    title: "Today's Entries",
    hi: 'आज की एंट्री',
    icon: 'clipboard-check-multiple-outline',
    gradient: [Colors.info, Colors.primary2],
    route: 'TodaysEntries',
  },
  {
    id: 'inside',
    title: 'Inside Factory',
    hi: 'फैक्ट्री के अंदर',
    icon: 'factory',
    gradient: Colors.gradients.purple,
    route: 'InsideFactory',
  },
];

const GATE_ACTIVITY_BARS = [
  {
    key: 'gate-in',
    label: 'Gate In',
    hi: 'अंदर आई',
    icon: 'login-variant',
    colors: Colors.gradients.green,
  },
  {
    key: 'gate-out',
    label: 'Gate Out',
    hi: 'बाहर गई',
    icon: 'logout-variant',
    colors: Colors.gradients.gold,
  },

  {
    key: 'pending',
    label: 'Pending Out',
    hi: 'बाहर जाना बाकी',
    icon: 'clock-alert-outline',
    colors: Colors.gradients.purple,
  },
];

const GateDashboard = ({ navigation }) => {
  const user = useSelector(
    state => state.user?.user || state.user?.profile || {},
  );
  const [trips, setTrips] = useState({
    arrived: [],
    today: [],
    inside: [],
    exitPending: [],
    gateOut: [],
    privateToday: [],
    privateInside: [],
    privateOut: [],
  });

  const [refreshing, setRefreshing] = useState(false);
  // Live size (rotation / split screen); large system font counts as narrower
  const { width, fontScale } = useWindowDimensions();
  const wide = width / Math.min(Math.max(fontScale, 1), MAX_FONT_SCALE) >= WIDE_MIN;
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadCounts();
    } finally {
      setRefreshing(false);
    }
  };

  const loadCounts = useCallback(async () => {
    const noPaging = { isPagination: 'false' };
    // today = gate-in today, gateOut = gate-out today (even if the trip moved on)
    // private* = guest vehicles (GateVisit), counted with company trips
    const [
      arrivedRes,
      today,
      insideRes,
      exitRes,
      gateOut,
      privateToday,
      privateInside,
      privateOut,
    ] = await Promise.all([
      getTrips({ ...noPaging, status: 'ARRIVED_AT_FACTORY' }),
      fetchTripsToday(GATE_TODAY_STATUSES, 'gateInAt'),
      getTripsByStatus(GATE_INSIDE_STATUSES, noPaging),
      getTrips({ ...noPaging, status: 'BILL_GENERATED' }),
      fetchTripsToday(EXITED_STATUSES, 'gateOutAt'),
      fetchPrivateToday(),
      fetchPrivateInside(),
      fetchPrivateExitedToday(),
    ]);

    const rows = res =>
      res.success && Array.isArray(res.data) ? res.data : [];

    setTrips({
      arrived: rows(arrivedRes),
      today,
      inside: rows(insideRes),
      exitPending: rows(exitRes),
      gateOut,
      privateToday,
      privateInside,
      privateOut,
    });
  }, []);

  const counts = {
    arrived: trips.arrived.length,
    today: trips.today.length + trips.privateToday.length,
    inside: trips.inside.length + trips.privateInside.length,
    // pending exit = bill generated trips + private vehicles still inside
    exitPending: trips.exitPending.length + trips.privateInside.length,
    gateOut: trips.gateOut.length + trips.privateOut.length,
  };

  useFocusEffect(
    useCallback(() => {
      loadCounts();
    }, [loadCounts]),
  );

  const arrivedCount = counts.arrived;
  const tiles = GATE_TILES.map(tile => {
    if (tile.id === 'today') {
      return { ...tile, value: String(counts.today).padStart(2, '0') };
    }
    if (tile.id === 'inside') {
      return { ...tile, value: String(counts.inside).padStart(2, '0') };
    }
    if (tile.id === 'exit') {
      // Bill generated → ready for Gate-Out
      return { ...tile, subtitle: `(${counts.exitPending} ready to exit)` };
    }
    return tile;
  }).concat({
    id: 'arrived',
    title: 'Arrived at Factory',
    hi: 'फैक्ट्री पहुँची गाड़ियाँ',
    value: String(arrivedCount).padStart(2, '0'),
    icon: 'truck-outline',
    gradient: arrivedCount
      ? [Colors.danger, '#C62828']
      : Colors.gradients.green,
    route: 'ArrivedAtFactory',
    full: true,
  });

  const gateActivity = [
    { ...GATE_ACTIVITY_BARS[0], count: String(counts.today).padStart(2, '0') },
    {
      ...GATE_ACTIVITY_BARS[1],
      count: String(counts.gateOut).padStart(2, '0'),
    },
    {
      ...GATE_ACTIVITY_BARS[2],
      count: String(counts.exitPending).padStart(2, '0'),
    },
  ];
  const maxBar = Math.max(1, ...gateActivity.map(b => Number(b.count) || 0));

  // Real gate checks: vehicles waiting for gate-out first, then gate-in.
  const gateAlerts = [
    ...trips.exitPending.slice(0, 2).map(trip => ({
      id: `exit-${trip.id}`,
      title: `${tripVehicleNumber(trip)} exit pending · बाहर जाना बाकी`,
      subtitle: `${tripCustomerName(trip)} • Bill generated ${formatGateTime(
        trip.billGeneratedAt || trip.updatedAt,
      )}`,
      badge: 'Gate Out',
      badgeBg: Colors.warningBg,
      badgeColor: Colors.warning,
      accentColor: Colors.warning,
      icon: 'logout-variant',
      iconColor: Colors.warning,
      route: 'VehicleExit',
    })),
    ...trips.arrived.slice(0, 2).map(trip => ({
      id: `arrived-${trip.id}`,
      title: `${tripVehicleNumber(trip)} waiting at gate · गेट पर इंतज़ार`,
      subtitle: `Arrived ${formatGateTime(
        trip.arrivedAtFactoryAt || trip.createdAt,
      )} • Gate-in pending`,
      badge: 'Gate In',
      badgeBg: Colors.dangerBg,
      badgeColor: Colors.danger,
      accentColor: Colors.danger,
      icon: 'alert-circle-outline',
      iconColor: Colors.danger,
      route: 'ArrivedAtFactory',
    })),
  ].slice(0, 3);

  const alerts =
    gateAlerts.length > 0
      ? gateAlerts
      : [
          {
            id: 'none',
            title: 'No pending gate check · कोई जाँच बाकी नहीं',
            subtitle: 'All vehicles are clear · सब गाड़ियाँ क्लियर',
            badge: 'OK',
            badgeBg: Colors.successBg,
            badgeColor: Colors.success,
            accentColor: Colors.success,
            icon: 'check-circle-outline',
            iconColor: Colors.success,
            route: 'InsideFactory',
          },
        ];

  const tripEventTime = trip =>
    trip.gateOutAt ||
    trip.gateInAt ||
    trip.arrivedAtFactoryAt ||
    trip.updatedAt ||
    trip.createdAt;

  // Company trips + private visits today, newest first
  const gateEvents = [
    ...trips.today.map(trip => ({
      id: trip.id,
      number: tripVehicleNumber(trip),
      exited: Boolean(trip.gateOutAt),
      at: tripEventTime(trip),
      tag: '',
    })),
    ...trips.privateToday.map(v => ({
      id: `gv-${v.id}`,
      number: v.vehicleRegNo,
      exited: v.status === 'EXITED',
      at: v.exitAt || v.entryAt,
      tag: ' • Visitor',
    })),
  ];

  const recentLogs = sortByTimeDesc(gateEvents, e => e.at)
    .slice(0, 3)
    .map(e => ({
      id: e.id,
      title: `${e.number} ${
        e.exited ? 'exited · बाहर गई' : 'entered · अंदर आई'
      }`,
      meta: `${e.exited ? 'Exit' : 'Entry'} • ${formatGateTime(e.at)}${e.tag}`,
      icon: e.exited ? 'logout-variant' : 'login-variant',
      iconColor: e.exited ? Colors.info : Colors.success,
      iconBg: e.exited ? Colors.infoBg : Colors.successBg,
    }));

  const recent =
    recentLogs.length > 0
      ? recentLogs
      : [
          {
            id: 'none',
            title: 'No gate activity today · आज कोई एंट्री नहीं',
            meta: "Today's movements will appear here",
            icon: 'history',
            iconColor: Colors.textMuted,
            iconBg: Colors.cardColorLight,
          },
        ];

  return (
    <View style={styles.screenRoot}>
      <LinearGradient
        colors={Colors.gradients.navy}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.fixedHeaderWrap}
      >
        <DashboardHeader
          userRole="Gate"
          userName={user?.name || 'Gate Staff'}
          unreadCount={0}
          onMenuPress={() => navigation?.openDrawer?.()}
          onNotificationPress={() => navigation?.navigate?.('Notifications')}
          onProfilePress={() => navigation?.navigate?.('ProfileScreen')}
        />
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        <View style={styles.bodyContainer}>
          {/* Main Gate 2x2 Action & Count Tiles */}
          <View style={styles.gateSectionCard}>
            <View style={styles.gateTilesGrid}>
              {tiles.map(tile => (
                <TouchableOpacity
                  key={tile.id}
                  activeOpacity={0.86}
                  onPress={() =>
                    navigation?.navigate?.(tile.route, { gateAction: tile.id })
                  }
                  style={[
                    styles.gateTileTouch,
                    wide && styles.gateTileTouchWide,
                    tile.full && styles.gateTileFull,
                  ]}
                >
                  <LinearGradient
                    colors={tile.gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.gateTileGradient}
                  >
                    <MaterialCommunityIcons
                      name={tile.icon}
                      size={28}
                      color={Colors.textInverse}
                    />
                    <Text style={styles.gateTileTitle} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75}>
                      {tile.title}
                    </Text>
                    {tile.hi ? (
                      <Text style={styles.gateTileHi} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                        {tile.hi}
                      </Text>
                    ) : null}
                    {tile.subtitle ? (
                      <Text style={styles.gateTileSub} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                        {tile.subtitle}
                      </Text>
                    ) : (
                      <Text style={styles.gateTileCount} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{tile.value}</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Today's Gate Activity */}
          <View style={styles.activityCard}>
            <View style={styles.activityHeader}>
              <View style={styles.activityTitleWrap}>
                <MaterialCommunityIcons
                  name="chart-bar"
                  size={16}
                  color={Colors.accent}
                />
                <Text style={styles.miniCardTitle} numberOfLines={2}>
                  Today&apos;s Gate Activity · आज की गेट गतिविधि
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.75}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                onPress={() => navigation?.navigate?.('TodaysEntries')}
              >
                <Text style={styles.viewReportLink}>Gate Log →</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.barsRow}>
              {gateActivity.map(bar => (
                <View key={bar.key} style={styles.barColumn}>
                  <Text style={styles.barCount} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{bar.count}</Text>
                  <View style={styles.barTrack}>
                    <LinearGradient
                      colors={bar.colors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={[
                        styles.barFill,
                        {
                          height: `${Math.max(
                            8,
                            Math.round(
                              ((Number(bar.count) || 0) / maxBar) * 100,
                            ),
                          )}%`,
                        },
                      ]}
                    />
                  </View>
                  <MaterialCommunityIcons
                    name={bar.icon}
                    size={14}
                    color={Colors.textSecondary}
                    style={styles.barIcon}
                  />
                  <Text style={styles.barLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                    {bar.label}
                  </Text>
                  {bar.hi ? (
                    <Text style={styles.barHi} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                      {bar.hi}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          </View>

          {/* Gate Alerts + Recent Gate Logs */}
          <View style={[styles.bottomSplitRow, wide && styles.bottomSplitWide]}>
            <View style={[styles.attentionCard, wide && styles.splitCardWide]}>
              <View style={styles.splitHeader}>
                <View style={styles.splitTitleLeft}>
                  <MaterialCommunityIcons
                    name="bell-ring-outline"
                    size={16}
                    color={Colors.danger}
                  />
                  <Text style={styles.splitTitle}>Gate Checks · गेट जाँच</Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.75}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  onPress={() => navigation?.navigate?.('GateChecks')}
                >
                  <Text style={styles.viewAllLink}>All →</Text>
                </TouchableOpacity>
              </View>

              {alerts.map(item => (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.82}
                  onPress={() => navigation?.navigate?.(item.route)}
                  style={[
                    styles.attentionRow,
                    { borderLeftColor: item.accentColor },
                  ]}
                >
                  <View style={styles.attentionIconCol}>
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={18}
                      color={item.iconColor}
                    />
                  </View>
                  <View style={styles.attentionTextCol}>
                    <Text style={styles.attentionTitle} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <Text style={styles.attentionSub} numberOfLines={1}>
                      {item.subtitle}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.attentionBadge,
                      { backgroundColor: item.badgeBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.attentionBadgeText,
                        { color: item.badgeColor },
                      ]}
                    >
                      {item.badge}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            <View style={[styles.recentCard, wide && styles.splitCardWide]}>
              <View style={styles.splitHeader}>
                <View style={styles.splitTitleLeft}>
                  <MaterialCommunityIcons
                    name="history"
                    size={16}
                    color={Colors.success}
                  />
                  <Text style={styles.splitTitle}>
                    Recent Gate · हाल की एंट्री
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.75}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  onPress={() => navigation?.navigate?.('TodaysEntries')}
                >
                  <Text style={styles.viewAllLink}>All →</Text>
                </TouchableOpacity>
              </View>

              {recent.map((act, idx) => (
                <View key={act.id} style={styles.recentRow}>
                  <View style={styles.timelineCol}>
                    <View
                      style={[
                        styles.recentIconCircle,
                        { backgroundColor: act.iconBg },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={act.icon}
                        size={15}
                        color={act.iconColor}
                      />
                    </View>
                    {idx !== recent.length - 1 && (
                      <View style={styles.timelineLine} />
                    )}
                  </View>

                  <View style={styles.recentTextCol}>
                    <Text style={styles.recentTitle} numberOfLines={2}>
                      {act.title}
                    </Text>
                    <Text style={styles.recentMeta} numberOfLines={1}>
                      {act.meta}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      <BottomNav active="GateDashboard" />
    </View>
  );
};

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  fixedHeaderWrap: {
    zIndex: 10,
    elevation: 4,
  },
  scrollContent: {
    paddingBottom: 18,
    flexGrow: 1,
  },
  bodyContainer: {
    paddingHorizontal: 11,
    marginTop: 12,
  },
  gateSectionCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 18,
    padding: 10,
    marginBottom: 10,
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
  },
  gateTilesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gateTileTouch: {
    width: '48.8%',
    marginBottom: 8,
    borderRadius: 14,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
  },
  gateTileGradient: {
    minHeight: 88,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gateTileTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.textInverse,
    marginTop: 4,
    textAlign: 'center',
  },
  gateTileHi: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textInverse,
    opacity: 0.92,
    marginTop: 1,
    textAlign: 'center',
  },
  gateTileSub: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textInverse,
    marginTop: 1,
    textAlign: 'center',
  },
  gateTileCount: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textInverse,
    marginTop: 1,
  },
  sectionCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.TitleColor,
  },
  opsScroll: {
    gap: 10,
    paddingRight: 4,
  },
  opItem: {
    width: 68,
    alignItems: 'center',
  },
  opIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 5,
  },
  opLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.SecondTitleColor,
    textAlign: 'center',
    lineHeight: 12,
  },
  gateTileFull: {
    width: '100%',
  },
  activityCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 16,
    padding: 10,
    marginBottom: 10,
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  miniCardTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.TitleColor,
    flexShrink: 1,
  },
  activityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  activityTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
    marginRight: 6,
  },
  viewReportLink: {
    paddingVertical: 4,
    paddingHorizontal: 4,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.accent,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    minHeight: 122,
    paddingTop: 4,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barCount: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.TitleColor,
    marginBottom: 3,
  },
  barTrack: {
    width: 18,
    height: 62,
    borderRadius: 6,
    backgroundColor: Colors.cardColorLight,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 6,
  },
  barIcon: {
    marginTop: 4,
  },
  barLabel: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '500',
    marginTop: 1,
  },
  barHi: {
    fontSize: 9.5,
    color: Colors.accent,
    fontWeight: '700',
  },
  bottomSplitRow: { gap: 10 },
  bottomSplitWide: { flexDirection: 'row', alignItems: 'flex-start' },
  splitCardWide: { flex: 1 },
  gateTileTouchWide: { width: '24%' },
  attentionCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 16,
    padding: 12,
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  recentCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 16,
    padding: 12,
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  splitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  splitTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  splitTitle: {
    flexShrink: 1,
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.TitleColor,
  },
  viewAllLink: {
    paddingVertical: 4,
    paddingLeft: 6,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.accent,
  },
  attentionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardColorLight,
    borderRadius: 10,
    borderLeftWidth: 3,
    paddingVertical: 9,
    paddingHorizontal: 8,
    marginBottom: 6,
  },
  attentionIconCol: {
    marginRight: 8,
  },
  attentionTextCol: {
    flex: 1,
    marginRight: 6,
  },
  attentionTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.TitleColor,
  },
  attentionSub: {
    fontSize: 11,
    color: Colors.secondary,
    marginTop: 2,
  },
  attentionBadge: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  attentionBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  timelineCol: {
    alignItems: 'center',
    marginRight: 7,
  },
  recentIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timelineLine: {
    width: 1.5,
    height: 20,
    backgroundColor: Colors.neutral.border,
    marginTop: 2,
  },
  recentTextCol: {
    flex: 1,
  },
  recentTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.TitleColor,
  },
  recentMeta: {
    fontSize: 11,
    color: Colors.secondary,
    marginTop: 2,
  },
});

export default GateDashboard;
