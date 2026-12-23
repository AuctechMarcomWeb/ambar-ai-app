// Same simple layout as the Gateman dashboard – reused for every role.
// Props: tiles (4), bars (3), alerts, recent, titles & bottom-nav key.
import React, { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  RefreshControl,
} from 'react-native';
import { Text, MAX_FONT_SCALE } from '../ScaledText/ScaledText';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';

import Colors from '../../themes/colors';
import DashboardHeader from '../DashboardHeader/DashboardHeader';
import BottomNav from '../BottomNav/BottomNav';

// Phones: Alerts & Recent stacked (full width, readable at any font size).
// Wide screens (tablet / landscape): side by side, tiles 4 in a row.
const WIDE_MIN = 600;

const RoleDashboard = ({
  navigation,
  active,
  tiles = [],
  barsTitle = "Today's Activity",
  barsLink = { label: 'Reports →', route: 'ReportsList' },
  bars = [],
  alertsTitle = 'Alerts',
  alerts = [],
  recentTitle = 'Recent',
  recent = [],
  unreadCount = 0,
  onRefresh, // async () => void — pull-to-refresh
  alertsLink, // { route, params } – alerts "All →" (role screen in Transport/<Role>/)
  recentLink, // { route, params } – recent "All →"
}) => {
  const alertsAll = () => go(alertsLink?.route, alertsLink?.params);
  const recentAll = () => go(recentLink?.route, recentLink?.params);
  const go = (route, params) => route && navigation?.navigate?.(route, params);
  const [refreshing, setRefreshing] = useState(false);
  // Live size (rotation / split screen); large system font counts as narrower
  const { width, fontScale } = useWindowDimensions();
  const wide = width / Math.min(Math.max(fontScale, 1), MAX_FONT_SCALE) >= WIDE_MIN;

  const handleRefresh = async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View style={styles.screenRoot}>
      <LinearGradient
        colors={Colors.gradients.navy}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.fixedHeaderWrap}
      >
        <DashboardHeader
          unreadCount={unreadCount}
          onNotificationPress={() => go('Notifications')}
          onProfilePress={() => go('ProfileScreen')}
        />
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          ) : undefined
        }
      >
        <View style={styles.bodyContainer}>
          {/* Main 2x2 Action & Count Tiles */}
          <View style={styles.gateSectionCard}>
            <View style={styles.gateTilesGrid}>
              {tiles.map(tile => (
                <TouchableOpacity
                  key={tile.id}
                  activeOpacity={0.86}
                  onPress={() => go(tile.route, tile.params)}
                  style={[
                    styles.gateTileTouch,
                    wide && styles.gateTileTouchWide,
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

          {/* Today's Activity */}
          <View style={styles.activityCard}>
            <View style={styles.activityHeader}>
              <View style={styles.activityTitleWrap}>
                <MaterialCommunityIcons
                  name="chart-bar"
                  size={16}
                  color={Colors.accent}
                />
                <Text style={styles.miniCardTitle} numberOfLines={2}>{barsTitle}</Text>
              </View>
              {barsLink ? (
                <TouchableOpacity
                  activeOpacity={0.75}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  onPress={() => go(barsLink.route, barsLink.params)}
                >
                  <Text style={styles.viewReportLink}>{barsLink.label}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <View style={styles.barsRow}>
              {bars.map(bar => (
                <TouchableOpacity
                  key={bar.key}
                  activeOpacity={bar.route ? 0.75 : 1}
                  disabled={!bar.route}
                  onPress={() => go(bar.route, bar.params)}
                  style={styles.barColumn}
                >
                  <Text style={styles.barCount} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{bar.count}</Text>
                  <View style={styles.barTrack}>
                    <LinearGradient
                      colors={bar.colors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={[
                        styles.barFill,
                        { height: `${Math.round(bar.heightPct * 100)}%` },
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
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Alerts + Recent */}
          <View style={[styles.bottomSplitRow, wide && styles.bottomSplitWide]}>
            <View style={[styles.attentionCard, wide && styles.splitCardWide]}>
              <TouchableOpacity
                activeOpacity={0.75}
                disabled={!alertsLink}
                onPress={alertsAll}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                style={styles.splitHeader}
              >
                <View style={styles.splitTitleLeft}>
                  <MaterialCommunityIcons
                    name="bell-ring-outline"
                    size={16}
                    color={Colors.danger}
                  />
                  <Text style={styles.splitTitle}>{alertsTitle}</Text>
                </View>
                {alertsLink ? (
                  <Text style={styles.viewAllLink}>All →</Text>
                ) : null}
              </TouchableOpacity>
              {alerts.map(item => (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.82}
                  onPress={() => go(item.route, item.params)}
                  style={[styles.attentionRow, { borderLeftColor: item.color }]}
                >
                  <View style={styles.attentionIconCol}>
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={18}
                      color={item.color}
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
                      style={[styles.attentionBadgeText, { color: item.color }]}
                    >
                      {item.badge}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            <View style={[styles.recentCard, wide && styles.splitCardWide]}>
              <TouchableOpacity
                activeOpacity={0.75}
                disabled={!recentLink}
                onPress={recentAll}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                style={styles.splitHeader}
              >
                <View style={styles.splitTitleLeft}>
                  <MaterialCommunityIcons
                    name="history"
                    size={16}
                    color={Colors.success}
                  />
                  <Text style={styles.splitTitle}>{recentTitle}</Text>
                </View>
                {recentLink ? (
                  <Text style={styles.viewAllLink}>All →</Text>
                ) : null}
              </TouchableOpacity>
              {recent.map((act, idx) => (
                <TouchableOpacity
                  key={act.id}
                  activeOpacity={0.8}
                  // Row's own route → go there, otherwise the full activity list
                  disabled={!act.route && !recentLink}
                  onPress={() =>
                    act.route ? go(act.route, act.params) : recentAll()
                  }
                  style={styles.recentRow}
                >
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
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      <BottomNav active={active} />
    </View>
  );
};

const card = {
  backgroundColor: Colors.cardColor,
  elevation: 2,
  shadowColor: Colors.black,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.05,
  shadowRadius: 4,
};

const styles = StyleSheet.create({
  screenRoot: { flex: 1, backgroundColor: Colors.background },
  fixedHeaderWrap: { zIndex: 10, elevation: 4 },
  scrollContent: { paddingBottom: 18, flexGrow: 1 },
  bodyContainer: { paddingHorizontal: 11, marginTop: 12 },
  gateSectionCard: {
    ...card,
    borderRadius: 18,
    padding: 10,
    marginBottom: 10,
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
  gateTileTouchWide: { width: '24%' },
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
  activityCard: { ...card, borderRadius: 16, padding: 10, marginBottom: 10 },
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
  activityTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  viewReportLink: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.accent,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    minHeight: 108,
    paddingTop: 4,
  },
  barColumn: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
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
  barFill: { width: '100%', borderRadius: 6 },
  barIcon: { marginTop: 4 },
  barLabel: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '500',
    marginTop: 1,
  },
  bottomSplitRow: { gap: 10 },
  bottomSplitWide: { flexDirection: 'row', alignItems: 'flex-start' },
  attentionCard: { ...card, borderRadius: 16, padding: 12 },
  recentCard: { ...card, borderRadius: 16, padding: 12 },
  splitCardWide: { flex: 1 },
  splitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    minHeight: 32,
  },
  splitTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  splitTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.TitleColor,
    flexShrink: 1,
  },
  viewAllLink: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.accent,
    paddingVertical: 4,
    paddingLeft: 6,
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
  attentionIconCol: { marginRight: 8 },
  attentionTextCol: { flex: 1, marginRight: 6 },
  attentionTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.TitleColor,
  },
  attentionSub: { fontSize: 11, color: Colors.secondary, marginTop: 2 },
  attentionBadge: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  attentionBadgeText: { fontSize: 10.5, fontWeight: '700' },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  timelineCol: { alignItems: 'center', marginRight: 7 },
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
  recentTextCol: { flex: 1 },
  recentTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.TitleColor,
  },
  recentMeta: { fontSize: 11, color: Colors.secondary, marginTop: 2 },
});

export default RoleDashboard;
