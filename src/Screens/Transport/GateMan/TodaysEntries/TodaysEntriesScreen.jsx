import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';

import { fetchTripsToday } from '../../../../utils/tripDashboard';
import {
  GATE_TODAY_STATUSES,
  fetchPrivateToday,
  formatGateDate,
  privateVisitRow,
  formatGateTime,
  movementLabel,
  tripCompanyName,
  tripCustomerName,
  tripDriverName,
  tripVehicleNumber,
} from '../../../../utils/gateTrip';

const toEntryRow = trip => {
  const isExited = Boolean(trip.gateOutAt);
  const isPending = trip.status === 'BILL_GENERATED';
  const status = isExited ? 'exited' : isPending ? 'pending' : 'inside';
  const at = trip.gateInAt || trip.arrivedAtFactoryAt || trip.createdAt;

  return {
    id: trip.id,
    trip,
    tripNumber: trip.tripNumber || '-',
    number: tripVehicleNumber(trip),
    type: movementLabel(trip.movementCategory),
    driver: tripDriverName(trip),
    company: tripCompanyName(trip),
    customer: tripCustomerName(trip),
    location: tripCustomerName(trip),
    entryTime: formatGateTime(at),
    entryDate: formatGateDate(at),
    status,
    statusColor: isExited
      ? colors.textMuted
      : isPending
      ? colors.warning
      : colors.success,
  };
};

const TodaysEntriesScreen = ({ navigation }) => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');

  const loadEntries = useCallback(async () => {
    // Vehicles with gate-in today (incl. ones that already left / completed)
    // + private / guest vehicles that entered today
    const [rows, visits] = await Promise.all([
      fetchTripsToday(GATE_TODAY_STATUSES, 'gateInAt'),
      fetchPrivateToday(),
    ]);
    const privateRows = visits.map(v => ({
      ...privateVisitRow(v),
      statusColor: v.status === 'EXITED' ? colors.textMuted : colors.success,
    }));
    const tripRows = rows.map(toEntryRow);
    const at = r => new Date(r.isPrivate ? r.entryAt : r.trip?.gateInAt || 0);
    setEntries([...tripRows, ...privateRows].sort((a, b) => at(b) - at(a)));
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadEntries();
    }, [loadEntries]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadEntries();
  };

  const filteredEntries = useMemo(() => {
    if (!searchText.trim()) return entries;
    const q = searchText.toLowerCase();
    return entries.filter(
      v =>
        v.number.toLowerCase().includes(q) ||
        v.driver.toLowerCase().includes(q) ||
        v.company.toLowerCase().includes(q) ||
        v.tripNumber.toLowerCase().includes(q),
    );
  }, [entries, searchText]);

  return (
    <AppLayout>
      <View style={styles.container}>
        <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />

        <BackHeader
          navigation={navigation}
          title="Today's Entries"
          onBackPress={() => navigation.goBack()}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {/* Search Section */}
          <View style={styles.searchSection}>
            <View style={styles.searchCard}>
              <MaterialCommunityIcons
                name="magnify"
                size={20}
                color={colors.textMuted}
                style={styles.searchIcon}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search vehicle number, driver or company..."
                placeholderTextColor={colors.textMuted}
                value={searchText}
                onChangeText={setSearchText}
                keyboardType="default"
                autoCapitalize="characters"
              />
            </View>
          </View>

          {/* Entries List */}
          <View style={styles.listSection}>
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>Today's Gate Entries</Text>
              <Text style={styles.listSubtitle}>
                {filteredEntries.length} vehicle(s) entered today
              </Text>
            </View>

            {loading ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.loadingText}>Loading entries...</Text>
              </View>
            ) : filteredEntries.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialCommunityIcons
                  name="truck-remove"
                  size={48}
                  color={colors.textMuted}
                  style={styles.emptyIcon}
                />
                <Text style={styles.emptyTitle}>No entries today</Text>
                <Text style={styles.emptySubtitle}>
                  No vehicles have entered the factory today.
                </Text>
              </View>
            ) : (
              filteredEntries.map(entry => (
                <TouchableOpacity
                  key={entry.id}
                  activeOpacity={0.85}
                  onPress={() =>
                    navigation?.navigate?.('TodaysEntriesDetails', {
                      vehicle: entry,
                    })
                  }
                  style={styles.entryItem}
                >
                  <View style={styles.entryLeft}>
                    <Text style={styles.entryNumber}>{entry.number}</Text>
                    <Text style={styles.entryType}>
                      {entry.tripNumber} • {entry.type}
                    </Text>
                    <Text style={styles.entryDriver}>
                      Driver: {entry.driver}
                    </Text>
                  </View>
                  <View style={styles.entryRight}>
                    <View style={styles.entryTimeBox}>
                      <Text style={styles.entryTime}>{entry.entryTime}</Text>
                      <Text style={styles.entryDate}>{entry.entryDate}</Text>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: entry.statusColor },
                      ]}
                    >
                      <Text style={styles.statusText}>
                        {entry.status === 'inside'
                          ? 'Inside'
                          : entry.status === 'pending'
                          ? 'Pending'
                          : 'Exited'}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        </ScrollView>
      </View>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  searchSection: {
    marginBottom: 16,
    marginTop: 12,
  },
  searchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 54,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.cardColor,
    borderRadius: 12,
    padding: 14,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  statLabel: {
    fontSize: FontSize?.xs || 11,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  statValue: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: colors.TitleColor,
  },
  listSection: {
    marginBottom: 16,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  listTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: colors.TitleColor,
  },
  listSubtitle: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
  },
  entryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 8,
  },
  entryLeft: {
    flex: 1,
    marginRight: 12,
  },
  entryNumber: {
    fontSize: FontSize?.md || 16,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  entryType: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
    marginTop: 2,
  },
  entryDriver: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
    marginTop: 1,
  },
  entryRight: {
    alignItems: 'flex-end',
  },
  entryTimeBox: {
    alignItems: 'flex-end',
  },
  entryTime: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  entryDate: {
    fontSize: FontSize?.xs || 11,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textMuted,
    marginTop: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignItems: 'center',
  },
  statusText: {
    fontSize: FontSize?.xs || 11,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textInverse,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  loadingWrap: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  loadingText: {
    marginTop: 10,
    fontSize: FontSize?.sm || 13,
    color: colors.textSecondary,
  },
});

export default TodaysEntriesScreen;
