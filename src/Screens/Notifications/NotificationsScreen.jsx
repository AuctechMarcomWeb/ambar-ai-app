import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator,
  Modal,
  Pressable,
} from 'react-native';

import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';

import colors from '../../themes/colors';
import { FontFamily } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import { homeRouteFor } from '../../utils/workflow';
import {
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  deleteAllNotifications,
} from '../../redux/slice/notificationSlice';
import { navigateTo } from '../../navigation/navigationRef';

const KIND = {
  bad: {
    icon: 'alert-circle-outline',
    color: colors.danger || '#E53935',
    bg: colors.dangerBg || 'rgba(229,57,53,0.12)',
  },
  ok: {
    icon: 'check-circle-outline',
    color: colors.success || '#1E9E3A',
    bg: colors.successBg || 'rgba(30,158,58,0.12)',
  },
  info: {
    icon: 'information-outline',
    color: colors.info || '#2563EB',
    bg: colors.infoBg || 'rgba(37,99,235,0.12)',
  },
};

// Backend NotificationType → card style + label
const TYPE_META = {
  ARRIVED_AT_FACTORY: { kind: 'bad', label: 'Vehicle arrived' },
  GATE_IN_COMPLETE: { kind: 'ok', label: 'Gate-in' },
  TRIP_ASSIGNED: { kind: 'info', label: 'Trip assigned' },
  LOADING_COMPLETE: { kind: 'ok', label: 'Loading' },
  BILL_GENERATED: { kind: 'ok', label: 'Billing' },
  GATE_OUT_COMPLETE: { kind: 'ok', label: 'Gate-out' },
  DELAY_ACKNOWLEDGEMENT: { kind: 'bad', label: 'Delay' },
  EXPENSE_ADDED: { kind: 'info', label: 'Expense' },
  TRIP_STATUS_UPDATE: { kind: 'info', label: 'Trip update' },
  SYSTEM_ALERT: { kind: 'info', label: 'System' },
};

const metaFor = item => {
  const meta = TYPE_META[item.type] || { kind: 'info', label: 'Update' };
  const kind = item.priority === 'URGENT' ? 'bad' : meta.kind;
  return { ...KIND[kind], label: meta.label };
};

const timeAgo = value => {
  const ts = new Date(value).getTime();
  if (!Number.isFinite(ts)) return '';
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString();
};

const fullDateTime = value => {
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return '';
  return `${d.toLocaleDateString()} · ${d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
};

const PRIORITY_LABEL = { LOW: 'Low', MEDIUM: 'Normal', HIGH: 'High', URGENT: 'Urgent' };

// Short, useful details only
const detailRows = item => {
  const m = item?.metadata || {};
  return [
    ['Trip', m.tripNumber],
    ['Vehicle', m.vehicleRegNo],
    ['Bill no.', m.billNumber],
    ['Amount', m.amount != null ? `₹${m.amount}` : null],
    ['Priority', PRIORITY_LABEL[item?.priority]],
    ['Time', fullDateTime(item?.createdAt)],
  ].filter(([, v]) => v !== undefined && v !== null && v !== '');
};

const NotificationsScreen = ({ navigation }) => {
  const homeUser = useSelector(state => state.user?.user || state.user?.profile);
  const { items, unreadCount, loading, loadingMore, error, page, totalPages } =
    useSelector(state => state.notifications);
  const dispatch = useDispatch();
  const [selected, setSelected] = useState(null);

  // Always load fresh data when the screen opens
  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  const handleRefresh = useCallback(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  const handleLoadMore = useCallback(() => {
    if (page < totalPages) dispatch(fetchNotifications({ loadMore: true }));
  }, [dispatch, page, totalPages]);

  const handleBack = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigateTo(homeRouteFor(homeUser));
    }
  };

  const handleClearAll = () => {
    if (!items.length) return;
    Alert.alert('Clear Notifications', 'Sab notifications delete kar diye jayein?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          const result = await dispatch(deleteAllNotifications());
          if (deleteAllNotifications.rejected.match(result)) {
            Alert.alert('Error', result.payload || 'Could not clear notifications.');
          }
        },
      },
    ]);
  };

  const handlePress = item => {
    if (!item.isRead) dispatch(markNotificationRead(item.id));
    setSelected(item);
  };

  const handleDelete = async item => {
    const result = await dispatch(deleteNotification(item.id));
    if (deleteNotification.rejected.match(result)) {
      Alert.alert('Error', result.payload || 'Could not delete notification.');
    }
  };

  const renderItem = ({ item }) => {
    const meta = metaFor(item);

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => handlePress(item)}
        style={[
          styles.card,
          { borderLeftColor: meta.color },
          !item.isRead && styles.cardUnread,
        ]}
      >
        <View style={[styles.iconBadge, { backgroundColor: meta.bg }]}>
          <Icon name={meta.icon} size={19} color={meta.color} />
        </View>

        <View style={styles.cardBody}>
          <View style={styles.cardTopRow}>
            <View style={styles.labelRow}>
              {!item.isRead && <View style={styles.unreadDot} />}
              <Text style={styles.cardLabel} numberOfLines={1}>
                {meta.label}
              </Text>
            </View>
            <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
          </View>

          {!!item.title && (
            <Text style={styles.cardTitle} numberOfLines={2}>
              {item.title}
            </Text>
          )}
          <Text style={[styles.cardText, item.isRead && styles.cardTextRead]}>
            {item.message}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.dismissBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          onPress={() => handleDelete(item)}
          accessibilityLabel="Delete notification"
        >
          <Icon name="close" size={16} color={colors.textMuted || '#94A3B8'} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const showInitialLoader = loading && !items.length;

  return (
    <AppLayout statusBarColor={colors.primary2 || '#0B1F5C'}>
      <View style={styles.screen}>
        <StatusBar barStyle="light-content" backgroundColor={colors.primary2 || '#0B1F5C'} />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerBtn} onPress={handleBack} activeOpacity={0.75}>
            <Icon name="arrow-left" size={22} color={colors.white} />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Notifications</Text>

          {items.length > 0 ? (
            <TouchableOpacity style={styles.clearBtn} onPress={handleClearAll} activeOpacity={0.75}>
              <Text style={styles.clearText}>Clear all</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.headerPlaceholder} />
          )}
        </View>

        {unreadCount > 0 && (
          <View style={styles.unreadBar}>
            <Text style={styles.unreadBarText}>{unreadCount} unread</Text>
            <TouchableOpacity
              onPress={() => dispatch(markAllNotificationsRead())}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.markAllText}>Mark all as read</Text>
            </TouchableOpacity>
          </View>
        )}

        {showInitialLoader ? (
          <View style={styles.empty}>
            <ActivityIndicator size="large" color={colors.primary || '#1E9E3A'} />
          </View>
        ) : (
          <FlatList
            data={items}
            renderItem={renderItem}
            keyExtractor={item => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.4}
            refreshControl={
              <RefreshControl
                refreshing={loading && items.length > 0}
                onRefresh={handleRefresh}
                colors={[colors.primary || '#1E9E3A']}
                tintColor={colors.primary || '#1E9E3A'}
              />
            }
            ListFooterComponent={
              loadingMore ? (
                <ActivityIndicator style={styles.footerLoader} color={colors.primary || '#1E9E3A'} />
              ) : null
            }
            ListEmptyComponent={
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Icon
                    name={error ? 'wifi-off' : 'bell-check-outline'}
                    size={34}
                    color={colors.primary || '#1E9E3A'}
                  />
                </View>
                <Text style={styles.emptyTitle}>
                  {error ? 'Could not load notifications' : 'No notifications'}
                </Text>
                <Text style={styles.emptyText}>
                  {error ? 'Pull down to try again.' : 'New updates for your role will appear here.'}
                </Text>
              </View>
            }
          />
        )}

        {/* Details modal */}
        <Modal
          visible={!!selected}
          transparent
          animationType="fade"
          onRequestClose={() => setSelected(null)}
          statusBarTranslucent
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setSelected(null)}>
            {!!selected && (
              <Pressable style={styles.modalCard} onPress={() => {}}>
                {(() => {
                  const meta = metaFor(selected);
                  return (
                    <View style={styles.modalHeader}>
                      <View style={[styles.iconBadge, { backgroundColor: meta.bg }]}>
                        <Icon name={meta.icon} size={20} color={meta.color} />
                      </View>
                      <Text style={[styles.modalLabel, { color: meta.color }]}>
                        {meta.label}
                      </Text>
                      <TouchableOpacity
                        onPress={() => setSelected(null)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        accessibilityLabel="Close"
                      >
                        <Icon name="close" size={20} color={colors.textMuted || '#94A3B8'} />
                      </TouchableOpacity>
                    </View>
                  );
                })()}

                {!!selected.title && <Text style={styles.modalTitle}>{selected.title}</Text>}
                <Text style={styles.modalMessage}>{selected.message}</Text>

                <View style={styles.modalRows}>
                  {detailRows(selected).map(([label, value]) => (
                    <View key={label} style={styles.modalRow}>
                      <Text style={styles.modalRowLabel}>{label}</Text>
                      <Text style={styles.modalRowValue} numberOfLines={1}>
                        {String(value)}
                      </Text>
                    </View>
                  ))}
                </View>

                <TouchableOpacity
                  style={styles.modalBtn}
                  activeOpacity={0.85}
                  onPress={() => setSelected(null)}
                >
                  <Text style={styles.modalBtnText}>Close</Text>
                </TouchableOpacity>
              </Pressable>
            )}
          </Pressable>
        </Modal>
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
    fontWeight: '500',
    color: colors.TitleColor || '#111A3A',
    marginTop: 3,
    lineHeight: 19,
  },

  dismissBtn: {
    padding: 2,
    marginLeft: 6,
  },


  // Server-backed additions
  cardUnread: {
    backgroundColor: colors.primaryLight || '#F1F8F2',
  },

  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },

  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.danger || '#E53935',
    marginRight: 6,
  },

  cardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.TitleColor || '#111A3A',
    marginTop: 5,
  },

  cardTextRead: {
    fontWeight: '400',
    color: colors.textSecondary || '#64748B',
  },

  unreadBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginBottom: 10,
  },

  unreadBarText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary || '#64748B',
  },

  markAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary || '#1E9E3A',
  },

  footerLoader: {
    marginVertical: 16,
  },

  // Details modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },

  modalCard: {
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 16,
    padding: 16,
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  modalLabel: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },

  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: FontFamily?.semiBold || undefined,
    color: colors.TitleColor || '#111A3A',
    marginTop: 14,
  },

  modalMessage: {
    fontSize: 13.5,
    color: colors.textSecondary || '#475569',
    lineHeight: 20,
    marginTop: 6,
  },

  modalRows: {
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.neutral?.border || '#E2E8F0',
    paddingTop: 6,
  },

  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
  },

  modalRowLabel: {
    fontSize: 12.5,
    color: colors.textMuted || '#94A3B8',
  },

  modalRowValue: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.TitleColor || '#111A3A',
    marginLeft: 12,
    flexShrink: 1,
    textAlign: 'right',
  },

  modalBtn: {
    marginTop: 14,
    backgroundColor: colors.primary || '#1E9E3A',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },

  modalBtnText: {
    color: colors.white || '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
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
