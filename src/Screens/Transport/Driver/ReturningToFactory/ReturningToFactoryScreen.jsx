import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../../../components/common/LinearGradient';
import { useFocusEffect } from '@react-navigation/native';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';
import { getMyActiveTrip, updateDriverStatus } from '../../../../api/trips';
import { tripVehicleNumber, tripDriverName, tripCustomerName } from '../../../../utils/gateTrip';

const ReturningToFactoryScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [trip, setTrip] = useState(null);

  useFocusEffect(
    useCallback(() => {
      getMyActiveTrip().then(res => setTrip(res.success ? res.data : null));
    }, []),
  );

  // UNLOADING_COMPLETE → RETURN_TO_FACTORY → (reached) TRIP_COMPLETE
  const returning = trip?.status === 'RETURN_TO_FACTORY';
  const canStart = !returning && trip?.status === 'UNLOADING_COMPLETE';

  // Timing of each step (only what is recorded)
  const timings = [
    ['Unloaded at', trip?.unloadingAt],
    ['Return started', trip?.returnToFactoryAt],
    ['Factory reached', trip?.tripCompleteAt],
  ].filter(([, at]) => at);

  const handleStartReturn = async () => {
    if (loading) return;
    if (!trip?.id) {
      Alert.alert('No Active Trip', 'No active trip found.');
      return;
    }
    const action = returning ? 'ARRIVED_AT_FACTORY_FINAL' : 'RETURN_TO_FACTORY';
    if (!returning && trip.status !== 'UNLOADING_COMPLETE') {
      Alert.alert('Not Allowed', 'Complete unloading first.');
      return;
    }

    setLoading(true);
    try {
      const res = await updateDriverStatus({ tripId: trip.id, action });
      if (!res.success) {
        Alert.alert('Update Failed', res.message || 'Could not update trip.');
        return;
      }
      if (returning) {
        Alert.alert('Trip Completed', 'You have reached the factory. Trip closed.');
        navigation?.navigate?.('DriverDashboard');
      } else {
        Alert.alert('Return Journey Started', 'Return time recorded.');
        setTrip(res.data || trip);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />

        <BackHeader
          navigation={navigation}
          title="Returning to Factory"
          onBackPress={() => navigation.goBack()}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Header */}
          <View style={styles.headerSection}>
            <View style={styles.headerIconWrap}>
              <MaterialCommunityIcons
                name="truck-outline"
                size={48}
                color={colors.info}
              />
            </View>
            <Text style={styles.headerTitle}>Returning to Factory</Text>
            <Text style={styles.headerSubtitle}>
              {returning
                ? 'On the way back. Tap when you reach the factory.'
                : 'Unloading completed. Begin return journey.'}
            </Text>
          </View>

          {/* Status Card */}
          <View style={styles.statusCard}>
            <View style={styles.statusRow}>
              <MaterialCommunityIcons
                name="truck"
                size={18}
                color={colors.textSecondary}
                style={styles.statusIcon}
              />
              <View style={styles.statusTextWrap}>
                <Text style={styles.statusLabel}>Vehicle Number</Text>
                <Text style={styles.statusValue}>{tripVehicleNumber(trip)}</Text>
              </View>
            </View>
            <View style={styles.divider} />
            <View style={styles.statusRow}>
              <MaterialCommunityIcons
                name="account"
                size={18}
                color={colors.textSecondary}
                style={styles.statusIcon}
              />
              <View style={styles.statusTextWrap}>
                <Text style={styles.statusLabel}>Driver</Text>
                <Text style={styles.statusValue}>{tripDriverName(trip)}</Text>
              </View>
            </View>
            <View style={styles.divider} />
            <View style={styles.statusRow}>
              <MaterialCommunityIcons
                name="account-outline"
                size={18}
                color={colors.textSecondary}
                style={styles.statusIcon}
              />
              <View style={styles.statusTextWrap}>
                <Text style={styles.statusLabel}>Customer</Text>
                <Text style={styles.statusValue}>{tripCustomerName(trip)}</Text>
              </View>
            </View>
          </View>

          {/* Info Section */}
          <View style={styles.infoSection}>
            <Text style={styles.sectionTitle}>Return Journey</Text>
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <MaterialCommunityIcons
                  name="clock-outline"
                  size={18}
                  color={colors.textSecondary}
                  style={styles.infoIcon}
                />
                <View style={styles.infoTextWrap}>
                  <Text style={styles.infoLabel}>Return Start Time</Text>
                  <Text style={styles.infoValue}>Auto-recorded</Text>
                </View>
              </View>
              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <MaterialCommunityIcons
                  name="map-marker"
                  size={18}
                    color={colors.textSecondary}
                style={styles.infoIcon}
              />
              <View style={styles.infoTextWrap}>
                <Text style={styles.infoLabel}>Location Tracking</Text>
                <Text style={styles.infoValue}>Active during return</Text>
              </View>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <MaterialCommunityIcons
                name="home-outline"
                size={18}
                color={colors.textSecondary}
                style={styles.infoIcon}
              />
              <View style={styles.infoTextWrap}>
                <Text style={styles.infoLabel}>Destination</Text>
                <Text style={styles.statusValue}>Factory Premises</Text>
              </View>
            </View>
            {timings.map(([label, at]) => (
              <React.Fragment key={label}>
                <View style={styles.divider} />
                <View style={styles.infoRow}>
                  <MaterialCommunityIcons
                    name="clock-outline"
                    size={18}
                    color={colors.textSecondary}
                    style={styles.infoIcon}
                  />
                  <View style={styles.infoTextWrap}>
                    <Text style={styles.infoLabel}>{label}</Text>
                    <Text style={styles.infoValue}>
                      {new Date(at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                </View>
              </React.Fragment>
            ))}
          </View>
          </View>
        </ScrollView>

        {/* Action stays fixed at the bottom – always visible */}
        <View style={styles.footer}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleStartReturn}
            disabled={loading || !(returning || canStart)}
            style={[
              styles.returnBtn,
              (loading || !(returning || canStart)) && styles.returnBtnOff,
            ]}
          >
            <LinearGradient
              colors={colors.gradients.navy}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.returnGradient}
            >
              <View style={styles.btnContent}>
                {loading ? (
                  <ActivityIndicator size="small" color={colors.textInverse} />
                ) : (
                  <>
                    <MaterialCommunityIcons
                      name={returning ? 'factory' : 'road-variant'}
                      size={20}
                      color={colors.textInverse}
                    />
                    <Text style={styles.btnText}>
                      {returning
                        ? 'Arrived at Factory – End Trip'
                        : 'Start Return to Factory'}
                    </Text>
                  </>
                )}
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </View>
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
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  headerIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    elevation: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  headerTitle: {
    fontSize: FontSize?.lg || 20,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: colors.TitleColor,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
  },
  statusCard: {
    backgroundColor: colors.cardColor,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  statusRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  divider: {
    height: 1,
    backgroundColor: colors.neutral.border,
    marginLeft: 16,
  },
  statusIcon: {
    marginRight: 10,
  },
  statusTextWrap: {
    flex: 1,
  },
  statusLabel: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
  },
  statusValue: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  infoSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: colors.TitleColor,
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: colors.cardColor,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  infoRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  infoIcon: {
    marginRight: 10,
  },
  infoTextWrap: {
    flex: 1,
  },
  infoLabel: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  infoValue: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textPrimary,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.neutral.border,
  },
  returnBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    overflow: 'hidden',
    width: '100%',
  },
  returnBtnOff: { opacity: 0.5 },
  returnGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: {
    fontSize: FontSize?.md || 16,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.textInverse,
  },
});

export default ReturningToFactoryScreen;
