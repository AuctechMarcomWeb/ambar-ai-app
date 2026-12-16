import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Alert,
} from 'react-native';

import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';

import colors from '../../themes/colors';
import { FontFamily } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import useWorkflow from '../../hooks/useWorkflow';
import { fmtTime, homeRouteFor } from '../../utils/workflow';
import {
  dismissNotification,
  clearNotifications,
} from '../../redux/slice/workflowSlice';
import { navigateTo } from '../../navigation/navigationRef';

const KIND = {
  bad: {
    icon: 'alert-circle-outline',
    color: colors.danger || '#E53935',
    bg: colors.dangerBg || 'rgba(229,57,53,0.12)',
    label: 'Action needed',
  },
  ok: {
    icon: 'check-circle-outline',
    color: colors.success || '#1E9E3A',
    bg: colors.successBg || 'rgba(30,158,58,0.12)',
    label: 'Completed',
  },
  info: {
    icon: 'information-outline',
    color: colors.info || '#2563EB',
    bg: colors.infoBg || 'rgba(37,99,235,0.12)',
    label: 'Update',
  },
};

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'bad', label: 'Alerts' },
  { key: 'info', label: 'Updates' },
];

const NotificationsScreen = ({ navigation }) => {
  const homeUser = useSelector(state => state.user?.user || state.user?.profile);
  const dispatch = useDispatch();
  const workflow = useWorkflow();
  const { myNotifications = [], me, meLabel } = workflow || {};
  const [tab, setTab] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const data = myNotifications.filter(n => {
    if (tab === 'all') return true;
    if (tab === 'bad') return n.kind === 'bad';
    return n.kind !== 'bad';
  });

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const reloadFn =
        workflow?.refreshNotifications ||
        workflow?.refreshWorkflow ||
        workflow?.fetchWorkflow ||
        workflow?.reload;

      if (typeof reloadFn === 'function') {
        await reloadFn();
      }
    } finally {
      setTimeout(() => {
        setRefreshing(false);
      }, 300);
    }
  }, [workflow]);

  const handleBack = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigateTo(homeRouteFor(homeUser));
    }
  };

  const handleClearAll = () => {
    if (!myNotifications.length) return;
    Alert.alert(
      'Clear Notifications',
      'Sab notifications delete kar diye jayein?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => dispatch(clearNotifications(me)),
        },
      ],
    );
  };

  const renderItem = ({ item }) => {
    const kind = KIND[item.kind] || KIND.info;

    return (
      <View style={[styles.card, { borderLeftColor: kind.color }]}>
        <View style={[styles.iconBadge, { backgroundColor: kind.bg }]}>
          <Icon name={kind.icon} size={19} color={kind.color} />
        </View>

        <View style={styles.cardBody}>
          <View style={styles.cardTopRow}>
            <Text style={styles.cardLabel} numberOfLines={1}>
              {kind.label}
            </Text>
            <Text style={styles.time}>{fmtTime(item.at)}</Text>
          </View>

          <Text style={styles.cardText}>{item.text}</Text>
        </View>

        <TouchableOpacity
          style={styles.dismissBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          onPress={() => dispatch(dismissNotification(item.id))}
          accessibilityLabel="Dismiss notification"
        >
          <Icon name="close" size={16} color={colors.textMuted || '#94A3B8'} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <AppLayout statusBarColor={colors.primary2 || '#0B1F5C'}>
      <View style={styles.screen}>
        <StatusBar
          barStyle="light-content"
          backgroundColor={colors.primary2 || '#0B1F5C'}
        />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={handleBack}
            activeOpacity={0.75}
          >
            <Icon name="arrow-left" size={22} color={colors.white} />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Notifications</Text>

          {myNotifications.length > 0 ? (
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={handleClearAll}
              activeOpacity={0.75}
            >
              <Text style={styles.clearText}>Clear all</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.headerPlaceholder} />
          )}
        </View>

        {/* Tabs */}
        {/* <View style={styles.tabs}>
          {TABS.map(t => {
            const active = tab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                style={[styles.tab, active && styles.tabActive]}
                activeOpacity={0.75}
                onPress={() => setTab(t.key)}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View> */}

        <FlatList
          data={data}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[colors.primary || '#1E9E3A']}
              tintColor={colors.primary || '#1E9E3A'}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Icon
                  name="bell-check-outline"
                  size={34}
                  color={colors.primary || '#1E9E3A'}
                />
              </View>
              <Text style={styles.emptyTitle}>No notifications</Text>
              <Text style={styles.emptyText}>
                New updates for your role will appear here.
              </Text>
            </View>
          }
        />
      </View>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Header
  header: {
    backgroundColor: colors.primary2 || '#0B1F5C',
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },

  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.glass || 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerPlaceholder: {
    width: 36,
    height: 36,
  },

  clearBtn: {
    minWidth: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },

  clearText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
  },

  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    fontFamily: FontFamily?.semiBold || undefined,
    color: colors.white,
  },

  // Summary
  summaryCard: {
    margin: 16,
    marginBottom: 12,
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.neutral?.border || '#E2E8F0',
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },

  summaryIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.primaryBg || 'rgba(91,47,201,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  summaryInfo: {
    flex: 1,
  },

  summaryTitle: {
    fontSize: 15,
    fontWeight: '700',
    fontFamily: FontFamily?.semiBold || undefined,
    color: colors.TitleColor || '#111A3A',
  },

  summarySub: {
    fontSize: 11,
    color: colors.textSecondary || '#64748B',
    marginTop: 4,
  },

  // Tabs
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 6,
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.neutral?.border || '#E2E8F0',
    padding: 4,
  },

  tab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 7,
    alignItems: 'center',
  },

  tabActive: {
    backgroundColor: colors.primary || '#1E9E3A',
  },

  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary || '#64748B',
  },

  tabTextActive: {
    color: colors.white,
    fontWeight: '700',
  },

  // List
  list: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    flexGrow: 1,
  },

  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.neutral?.border || '#E2E8F0',
    borderLeftWidth: 4,
    padding: 12,
    marginBottom: 10,
  },

  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  cardBody: {
    flex: 1,
  },

  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  cardLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted || '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },

  time: {
    fontSize: 10,
    color: colors.textMuted || '#94A3B8',
    marginLeft: 8,
  },

  cardText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.TitleColor || '#111A3A',
    marginTop: 5,
    lineHeight: 19,
  },

  dismissBtn: {
    padding: 2,
    marginLeft: 6,
  },

  // Empty
  empty: {
    alignItems: 'center',
    paddingVertical: 70,
  },

  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primaryLight || '#E6F6E8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.TitleColor || '#111A3A',
    marginTop: 14,
  },

  emptyText: {
    fontSize: 12,
    color: colors.textSecondary || '#64748B',
    marginTop: 6,
    textAlign: 'center',
  },
});

export default NotificationsScreen;
