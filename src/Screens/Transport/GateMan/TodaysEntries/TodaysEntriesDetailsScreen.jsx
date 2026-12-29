import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../../../components/common/LinearGradient';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';
import TripCorrectionCard from '../../../../components/TripCorrection/TripCorrectionCard';
import { gateExitAction } from '../../../../utils/gateTrip';

const TodaysEntriesDetailsScreen = ({ navigation, route }) => {
  const vehicle = route?.params?.vehicle || null;
  const exitAction = gateExitAction(vehicle);

  // Real exit happens on Vehicle Exit (confirm modal + API); open it on the
  // right tab with this vehicle searched.
  const handleExitVehicle = () => {
    if (!exitAction.canExit) return;
    navigation?.navigate?.('VehicleExit', {
      tab: exitAction.tab,
      search: vehicle?.number || '',
      at: Date.now(),
    });
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />

        <BackHeader
          navigation={navigation}
          title="Entry Details"
          onBackPress={() => navigation.goBack()}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Header Card */}
          <View style={styles.headerCard}>
            <LinearGradient
              colors={colors.gradients.purple}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.headerGradient}
            >
              <MaterialCommunityIcons
                name="truck-check-outline"
                size={32}
                color={colors.textInverse}
              />
            </LinearGradient>
            <View style={styles.headerInfo}>
              <Text style={styles.headerTitle}>
                {vehicle?.number || 'Vehicle Number'}
              </Text>
              <Text style={styles.headerSubtitle}>
                {vehicle?.driver || 'Driver'} • {vehicle?.company || 'Company'}
              </Text>
            </View>
          </View>

          {/* Details Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons
                name="information-outline"
                size={18}
                color={colors.primary}
              />
              <Text style={styles.sectionTitle}>Vehicle Details</Text>
            </View>

            <View style={styles.detailRow}>
              <MaterialCommunityIcons
                name="account"
                size={18}
                color={colors.primary}
                style={styles.detailIcon}
              />
              <View style={styles.detailTextWrap}>
                <Text style={styles.detailLabel}>Driver Name</Text>
                <Text style={styles.detailValue}>
                  {vehicle?.driver || '--'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <MaterialCommunityIcons
                name="factory"
                size={18}
                color={colors.primary}
                style={styles.detailIcon}
              />
              <View style={styles.detailTextWrap}>
                <Text style={styles.detailLabel}>Company</Text>
                <Text style={styles.detailValue}>
                  {vehicle?.company || '--'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <MaterialCommunityIcons
                name="truck"
                size={18}
                color={colors.primary}
                style={styles.detailIcon}
              />
              <View style={styles.detailTextWrap}>
                <Text style={styles.detailLabel}>Vehicle Type</Text>
                <Text style={styles.detailValue}>{vehicle?.type || '--'}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <MaterialCommunityIcons
                name="map-marker-outline"
                size={18}
                color={colors.primary}
                style={styles.detailIcon}
              />
              <View style={styles.detailTextWrap}>
                <Text style={styles.detailLabel}>Location</Text>
                <Text style={styles.detailValue}>
                  {vehicle?.location || 'Warehouse A'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <MaterialCommunityIcons
                name="clock-outline"
                size={18}
                color={colors.primary}
                style={styles.detailIcon}
              />
              <View style={styles.detailTextWrap}>
                <Text style={styles.detailLabel}>Entry Time</Text>
                <Text style={styles.detailValue}>
                  {vehicle?.entryTime || '--:--'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <MaterialCommunityIcons
                name="calendar"
                size={18}
                color={colors.primary}
                style={styles.detailIcon}
              />
              <View style={styles.detailTextWrap}>
                <Text style={styles.detailLabel}>Entry Date</Text>
                <Text style={styles.detailValue}>
                  {vehicle?.entryDate || '--'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <MaterialCommunityIcons
                name="check-circle-outline"
                size={18}
                color={vehicle?.statusColor || colors.primary}
                style={styles.detailIcon}
              />
              <View style={styles.detailTextWrap}>
                <Text style={styles.detailLabel}>Status</Text>
                <Text style={styles.detailValue}>
                  {exitAction.statusText ||
                    (vehicle?.status === 'pending'
                      ? 'Bill generated, ready to exit'
                      : 'Inside Factory')}
                </Text>
              </View>
            </View>
          </View>

          {/* Action Button */}
          {exitAction.show ? (
            <View style={styles.actionSection}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleExitVehicle}
                disabled={!exitAction.canExit}
                style={[
                  styles.exitBtn,
                  !exitAction.canExit && styles.exitBtnDisabled,
                ]}
              >
                <LinearGradient
                  colors={[colors.danger, colors.danger]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.exitGradient}
                >
                  <View style={styles.btnContent}>
                    <MaterialCommunityIcons
                      name="logout-variant"
                      size={20}
                      color={colors.textInverse}
                    />
                    <Text style={styles.btnText}>{exitAction.label}</Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : null}
          {/* Gate made a mistake? Edit / cancel Gate-In (until TM assigns)
              or cancel Gate-Out (until the driver reaches the customer) */}
          {vehicle?.trip?.id ? (
            <>
              <TripCorrectionCard
                tripId={vehicle.trip.id}
                step="GATE_IN"
                onEdit={t =>
                  navigation.navigate('GateInForm', {
                    mode: 'edit',
                    tripId: t.id,
                    number: t.vehicleRegNo || vehicle.number,
                    type: t.vehicle?.vehicleType || vehicle.type,
                    tripNumber: t.tripNumber,
                    driverName: t.driver?.name || vehicle.driver,
                    companyId: t.companyId || '',
                    customerId: t.customerId || '',
                    movement: t.movementCategory || '',
                  })
                }
                onChanged={() => navigation.goBack()}
              />
              <TripCorrectionCard
                tripId={vehicle.trip.id}
                step="GATE_OUT"
                onChanged={() => navigation.goBack()}
              />
            </>
          ) : null}
        </ScrollView>
      </View>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  exitBtnDisabled: {
    opacity: 0.5,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 32,
  },
  headerCard: {
    alignItems: 'center',
    marginBottom: 22,
  },
  headerGradient: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    elevation: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  headerInfo: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FontSize?.lg || 20,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: colors.TitleColor,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: FontSize?.sm || 13.5,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
  },
  section: {
    backgroundColor: colors.cardColor,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    marginBottom: 20,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
    backgroundColor: colors.cardColorLight,
  },
  sectionTitle: {
    fontSize: FontSize?.sm || 13.5,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  divider: {
    height: 1,
    backgroundColor: colors.neutral.border,
    marginHorizontal: 16,
  },
  detailIcon: {
    marginRight: 12,
  },
  detailTextWrap: {
    flex: 1,
  },
  detailLabel: {
    fontSize: FontSize?.xs || 12,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
  },
  detailValue: {
    fontSize: FontSize?.sm || 14,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: 2,
  },
  actionSection: {
    marginBottom: 16,
  },
  exitBtn: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  exitGradient: {
    minHeight: 52,
    width: '100%',
    paddingVertical: 14,
    paddingHorizontal: 16,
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

export default TodaysEntriesDetailsScreen;
