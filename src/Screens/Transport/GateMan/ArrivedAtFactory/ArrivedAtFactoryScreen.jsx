// Gate – drivers who tapped "Arrived at Factory" (real /trips API).
// Tap a vehicle → Gate-In form screen → gateIn API → Transport Manager gets it for assignment.
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';
import { getTrips } from '../../../../api/trips';
import {
  formatGateTime,
  tripDriverName,
  tripVehicleNumber,
  tripVehicleType,
} from '../../../../utils/gateTrip';
import { GATE_WAIT_LIMIT, fmtDur, minsSince } from '../../../../utils/workflow';

const ArrivedAtFactoryScreen = ({
  navigation,
  title = 'Arrived at Factory',
}) => {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');

  const loadTrips = useCallback(async () => {
    const result = await getTrips({ status: 'ARRIVED_AT_FACTORY' });
    if (result.success) {
      setTrips(Array.isArray(result.data) ? result.data : []);
    } else {
      Alert.alert('Error', result.message || 'Unable to load trips.');
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTrips();
    }, [loadTrips]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadTrips();
  };

  const arrived = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return trips
      .filter(
        t =>
          !q ||
          tripVehicleNumber(t).toLowerCase().includes(q) ||
          String(t.tripNumber || '')
            .toLowerCase()
            .includes(q) ||
          tripDriverName(t).toLowerCase().includes(q),
      )
      .sort(
        (a, b) =>
          new Date(a.arrivedAtFactoryAt || a.createdAt || 0).getTime() -
          new Date(b.arrivedAtFactoryAt || b.createdAt || 0).getTime(),
      );
  }, [trips, searchText]);

  // Gate-In form is a full screen (company / customer / movement / photo)
  const openGateIn = trip =>
    navigation.navigate('GateInForm', {
      mode: 'arrived',
      tripId: trip.id,
      number: tripVehicleNumber(trip),
      type: tripVehicleType(trip),
      tripNumber: trip.tripNumber || '',
      driverName: tripDriverName(trip),
      companyId: trip.company?.id || '',
      customerId: trip.customer?.id || '',
      movement: trip.movementCategory || '',
      arrivedAt: trip.arrivedAtFactoryAt || trip.createdAt || '',
    });

  return (
    <AppLayout>
      <View style={styles.container}>
        <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />
        <BackHeader navigation={navigation} title={title} />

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
                placeholder="Search vehicle number, driver or trip..."
                placeholderTextColor={colors.placeHolderColor}
                selectionColor={colors.cursorColor}
                value={searchText}
                onChangeText={setSearchText}
                autoCapitalize="characters"
              />
              {searchText.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchText('')}
                  style={styles.clearBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <MaterialCommunityIcons
                    name="close-circle"
                    size={18}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Vehicle List */}
          <View style={styles.listSection}>
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>Arrived Vehicles</Text>
              <Text style={styles.listSubtitle}>
                {arrived.length} vehicle(s)
              </Text>
            </View>

            {loading ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.loadingText}>Loading trips...</Text>
              </View>
            ) : arrived.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialCommunityIcons
                  name="truck-check-outline"
                  size={48}
                  color={colors.textMuted}
                  style={styles.emptyIcon}
                />
                <Text style={styles.emptyTitle}>No driver waiting</Text>
                <Text style={styles.emptySubtitle}>
                  When a driver taps “Arrived at Factory” in the Driver app, the
                  vehicle shows here.
                </Text>
              </View>
            ) : (
              arrived.map(trip => {
                const arrivedAt =
                  trip.arrivedAtFactoryAt || trip.createdAt || Date.now();
                const m = minsSince(new Date(arrivedAt).getTime());
                const late = m > GATE_WAIT_LIMIT;
                return (
                  <TouchableOpacity
                    key={trip.id}
                    activeOpacity={0.85}
                    onPress={() => openGateIn(trip)}
                    style={styles.vehicleItem}
                  >
                    <View style={styles.vehicleLeft}>
                      <Text style={styles.vehicleNumber}>
                        {tripVehicleNumber(trip)}
                      </Text>
                      <Text style={styles.vehicleType}>
                        {trip.tripNumber || '-'} •{' '}
                        {trip.vehicle?.vehicleType || 'Truck'}
                      </Text>
                      <Text style={styles.vehicleDriver}>
                        Driver: {tripDriverName(trip)}
                      </Text>
                      {trip.returnedFrom?.tripNumber ? (
                        <View style={styles.returnedBadge}>
                          <MaterialCommunityIcons
                            name="home-import-outline"
                            size={13}
                            color={colors.primary}
                          />
                          <Text style={styles.returnedText}>
                            Returned from {trip.returnedFrom.tripNumber}
                            {Number.isFinite(trip.returnedFrom.returnTotalMins)
                              ? ` · return ${fmtDur(
                                  trip.returnedFrom.returnTotalMins,
                                )}`
                              : ''}
                          </Text>
                        </View>
                      ) : null}
                      <Text
                        style={[
                          styles.vehicleWait,
                          late && { color: colors.danger },
                        ]}
                      >
                        Arrived {formatGateTime(arrivedAt)} • Waiting{' '}
                        {fmtDur(m)}
                      </Text>
                    </View>

                    <View style={styles.vehicleRight}>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: late
                              ? colors.danger
                              : colors.warning,
                          },
                        ]}
                      >
                        <Text style={styles.statusText}>
                          {late ? 'Late' : 'Waiting'}
                        </Text>
                      </View>
                      <MaterialCommunityIcons
                        name="chevron-right"
                        size={20}
                        color={colors.textMuted}
                        style={styles.rightIcon}
                      />
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </ScrollView>
      </View>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  returnedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: colors.primaryBg,
  },
  returnedText: {
    marginLeft: 4,
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.primary,
  },
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 28 },
  searchSection: { marginBottom: 12, marginTop: 12 },
  searchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
  },
  searchIcon: { marginRight: 10 },
  searchInput: {
    flex: 1,
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  clearBtn: { padding: 4, marginLeft: 6 },
  listSection: { marginBottom: 16 },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  listTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold,
    fontWeight: '800',
    color: colors.TitleColor,
  },
  listSubtitle: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.primary,
  },
  loadingWrap: { alignItems: 'center', paddingVertical: 48 },
  loadingText: {
    marginTop: 10,
    fontSize: FontSize?.sm || 13,
    color: colors.textSecondary,
  },
  vehicleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
  },
  vehicleLeft: { flex: 1, marginRight: 12 },
  vehicleNumber: {
    fontSize: FontSize?.md || 16,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  vehicleType: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
    marginTop: 2,
  },
  vehicleDriver: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
    marginTop: 2,
  },
  vehicleWait: {
    fontSize: FontSize?.xs || 11,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.warning,
    marginTop: 3,
  },
  vehicleRight: { alignItems: 'flex-end' },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignItems: 'center',
  },
  statusText: {
    fontSize: FontSize?.xs || 11,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.textInverse,
  },
  rightIcon: { marginTop: 6 },
  emptyState: { alignItems: 'center', paddingVertical: 56 },
  emptyIcon: { marginBottom: 12 },
  emptyTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.TitleColor,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 32,
  },

});

export default ArrivedAtFactoryScreen;
