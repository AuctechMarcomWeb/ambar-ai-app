// Reports – list of the trip reports. Each one opens its own screen
// (date range + filters). Backend: /reports/* (SUPERADMIN / ADMIN / DIRECTOR / HOD).
import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';

import colors from '../../themes/colors';
import { FontFamily } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import { homeRouteFor } from '../../utils/workflow';
import { navigateTo } from '../../navigation/navigationRef';

const REPORTS = [
  {
    route: 'ExpenseReport',
    title: 'Expense Report',
    description: 'Every driver expense with vehicle, trip, distance and time',
    filters: 'Driver · Vehicle · Expense type',
    icon: 'cash-multiple',
    color: '#5B2FC9',
    bg: '#EFE9FD',
  },
  {
    route: 'MonthlyExpenseReport',
    title: 'Monthly Expense Report',
    description: 'Day-wise expenses by type (diesel, toll …) for a month',
    filters: 'Company · Driver · Vehicle · Expense type',
    icon: 'calendar-month-outline',
    color: '#1E9E3A',
    bg: '#E6F6E8',
  },
  {
    route: 'DelayedTripsReport',
    title: 'Delay Trip Report',
    description: 'Late trips – which stage was late, road delay and reason',
    filters: 'Driver',
    icon: 'clock-alert-outline',
    color: '#E53935',
    bg: '#FDECEC',
  },
  {
    route: 'TripPerformanceReport',
    title: 'Trip Performance Report',
    description: 'Stage times, on-time %, return time and driver-wise performance',
    filters: 'Driver · Vehicle',
    icon: 'speedometer',
    color: '#2563EB',
    bg: '#EBF3FE',
  },
];

const ReportsScreen = ({ navigation }) => {
  const homeUser = useSelector(state => state.user?.user || state.user?.profile);

  const handleBack = () => {
    if (navigation?.canGoBack?.()) navigation.goBack();
    else navigateTo(homeRouteFor(homeUser));
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.75}
      onPress={() => navigation?.navigate?.(item.route)}
    >
      <View style={[styles.iconBadge, { backgroundColor: item.bg }]}>
        <Icon name={item.icon} size={24} color={item.color} />
      </View>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.description} numberOfLines={2}>
          {item.description}
        </Text>
        <View style={styles.filterRow}>
          <Icon name="filter-variant" size={13} color={colors.textMuted} />
          <Text style={styles.filterText} numberOfLines={1}>
            {item.filters}
          </Text>
        </View>
      </View>
      <Icon name="chevron-right" size={22} color={item.color} />
    </TouchableOpacity>
  );

  return (
    <AppLayout statusBarColor={colors.primary2 || '#0B1F5C'}>
      <View style={styles.screen}>
        <StatusBar barStyle="light-content" backgroundColor={colors.primary2 || '#0B1F5C'} />

        <View style={styles.header}>
          <TouchableOpacity style={styles.headerBtn} onPress={handleBack} activeOpacity={0.75}>
            <Icon name="arrow-left" size={22} color={colors.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Reports</Text>
          <View style={styles.headerPlaceholder} />
        </View>

        <FlatList
          data={REPORTS}
          renderItem={renderItem}
          keyExtractor={item => item.route}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
        />
      </View>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },

  header: {
    backgroundColor: colors.primary2 || '#0B1F5C',
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.glass || 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPlaceholder: { width: 36, height: 36 },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    fontFamily: FontFamily?.semiBold || undefined,
    color: colors.white,
  },

  list: { padding: 16, paddingBottom: 28 },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.neutral?.border || '#E2E8F0',
    padding: 14,
    marginBottom: 12,
    gap: 12,
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, minWidth: 0 },
  title: {
    fontSize: 15,
    fontWeight: '700',
    fontFamily: FontFamily?.semiBold || undefined,
    color: colors.TitleColor || '#111A3A',
  },
  description: {
    fontSize: 12,
    color: colors.textSecondary || '#64748B',
    marginTop: 3,
    lineHeight: 17,
  },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  filterText: { flex: 1, fontSize: 11, color: colors.textMuted || '#94A3B8' },
});

export default ReportsScreen;
