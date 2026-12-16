import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Platform,
  ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';

const ExitConfirmationScreen = ({ navigation, route }) => {
  const vehicle = route?.params?.vehicle || null;
  const vehicles = route?.params?.vehicles || (vehicle ? [vehicle] : []);
  // Trip number (company) or entry number GV-xxxx (private)
  const exitId = vehicle?.tripNumber || '-';
  const count = route?.params?.count || vehicles.length;
  const exitTime = route?.params?.exitTime || '--:--';
  const exitDate = route?.params?.exitDate || '--';
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleViewDetails = () => {
    navigation?.navigate?.('VehicleExitDetails', {
      vehicle,
      vehicles,
      exitId: exitId,
      exitTime,
      exitDate,
    });
  };

  const handleCreateNext = () => {
    if (loading) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      navigation?.goBack?.();
    }, 900);
  };

  const handleCopyExitId = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />

        <BackHeader
          navigation={navigation}
          title="Exit Confirmation"
          onBackPress={() => navigation.goBack()}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Success State */}
          <View style={styles.successCard}>
            <View style={styles.successIconWrap}>
              <LinearGradient
                colors={colors.gradients.gold}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.successBadge}
              >
                <MaterialCommunityIcons
                  name="check"
                  size={38}
                  color={colors.textInverse}
                />
              </LinearGradient>
            </View>

            <Text style={styles.successTitle}>Exit Saved</Text>
            <Text style={styles.successSubtitle}>Successfully</Text>
            <Text style={styles.successDesc}>
              {count} vehicle(s) exited the factory gate.
            </Text>
          </View>

          {/* Exit Time Info */}
          <View style={styles.exitTimeCard}>
            <View style={styles.exitTimeRow}>
              <MaterialCommunityIcons
                name="clock-outline"
                size={18}
                color={colors.accent}
              />
              <View style={styles.exitTimeTextWrap}>
                <Text style={styles.exitTimeLabel}>Exit Time</Text>
                <Text style={styles.exitTimeValue}>{exitTime}</Text>
              </View>
              <View style={styles.exitTimeTextWrap}>
                <Text style={styles.exitTimeLabel}>Exit Date</Text>
                <Text style={styles.exitTimeValue}>{exitDate}</Text>
              </View>
            </View>
          </View>

          {/* Vehicle Details Card */}
          {vehicles.length > 0 ? (
            <View style={styles.detailsCard}>
              <Text style={styles.detailsTitle}>
                Exited Vehicles ({count})
              </Text>
              {vehicles.map((v, idx) => (
                <View key={v.id} style={styles.vehicleDetailRow}>
                  <View style={styles.vehicleIconWrap}>
                    <MaterialCommunityIcons
                      name="truck-fast-outline"
                      size={16}
                      color={colors.accent}
                    />
                  </View>
                  <View style={styles.vehicleDetailText}>
                    <Text style={styles.vehicleNumber}>{v.number}</Text>
                    <Text style={styles.vehicleDriver}>
                      {v.driver}
                      {v.company ? ` • ${v.company}` : ''}
                    </Text>
                    <Text style={styles.vehicleDuration}>
                      Entry: {v.entryTime || '--:--'} | Duration: 2h 30m
                    </Text>
                  </View>
                  {idx !== vehicles.length - 1 && (
                    <View style={styles.detailDivider} />
                  )}
                </View>
              ))}
            </View>
          ) : null}

          {/* Exit ID Section */}
          <View style={styles.exitIdCard}>
            <View style={styles.exitIdRow}>
              <View style={styles.exitIdIconWrap}>
                <MaterialCommunityIcons
                  name="file-document-outline"
                  size={20}
                  color={colors.accent}
                />
              </View>
              <View style={styles.exitIdTextWrap}>
                <Text style={styles.exitIdLabel}>Exit ID</Text>
                <Text style={styles.exitIdValue}>{exitId}</Text>
              </View>
              <TouchableOpacity
                onPress={handleCopyExitId}
                style={styles.exitIdCopyBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialCommunityIcons
                  name={copied ? 'check-all' : 'content-copy'}
                  size={20}
                  color={colors.accent}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonsSection}>
     

            <TouchableOpacity
              onPress={handleCreateNext}
              disabled={loading}
              style={[
                styles.secondaryBtn,
                loading && { opacity: colors.opacity.medium },
              ]}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <View style={styles.secondaryContent}>
                  <MaterialCommunityIcons
                    name="plus"
                    size={20}
                    color={colors.primary}
                  />
                  <Text style={styles.secondaryText}>Create Next Exit</Text>
                </View>
              )}
            </TouchableOpacity>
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
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 32,
  },
  successCard: {
    alignItems: 'center',
    marginBottom: 20,
  },
  successIconWrap: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: colors.warningBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  successBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: FontSize?.xl || 24,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: colors.TitleColor,
    marginBottom: 2,
  },
  successSubtitle: {
    fontSize: FontSize?.md || 16,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.warning,
    marginBottom: 8,
  },
  successDesc: {
    fontSize: FontSize?.sm || 14,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 12,
  },
  exitTimeCard: {
    backgroundColor: colors.cardColor,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    padding: 16,
    marginBottom: 16,
  },
  exitTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  exitTimeTextWrap: {
    alignItems: 'center',
  },
  exitTimeLabel: {
    fontSize: FontSize?.xs || 12,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  exitTimeValue: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
    marginTop: 2,
  },
  detailsCard: {
    backgroundColor: colors.cardColor,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    overflow: 'hidden',
    marginBottom: 16,
  },
  detailsTitle: {
    fontSize: FontSize?.xs || 12,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textSecondary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  vehicleDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  vehicleIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.cardColorLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  vehicleDetailText: {
    flex: 1,
  },
  vehicleNumber: {
    fontSize: FontSize?.md || 15.5,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  vehicleDriver: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
    marginTop: 1,
  },
  vehicleDuration: {
    fontSize: FontSize?.xs || 11,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textMuted,
    marginTop: 1,
  },
  detailDivider: {
    height: 1,
    backgroundColor: colors.neutral.border,
    marginHorizontal: 14,
  },
  exitIdCard: {
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warning,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 22,
  },
  exitIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  exitIdIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  exitIdTextWrap: {
    flex: 1,
  },
  exitIdLabel: {
    fontSize: FontSize?.xs || 12,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  exitIdValue: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
    marginTop: 1,
  },
  exitIdCopyBtn: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonsSection: {
    gap: 12,
  },
  primaryBtn: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  primaryGradient: {
    height: 52,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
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
  secondaryBtn: {
    height: 52,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
  },
  secondaryContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryText: {
    fontSize: FontSize?.md || 16,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.primary,
  },
});

export default ExitConfirmationScreen;
