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
import LinearGradient from '../../../../components/common/LinearGradient';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';

const EntryConfirmationScreen = ({ navigation, route }) => {
  const vehicle = route?.params?.vehicle || null;
  const vehicles = route?.params?.vehicles || (vehicle ? [vehicle] : []);
  // Trip gate-in → trip number; private entry → vehicle master id (VEH-xxxx)
  const entryId =
    route?.params?.entryId ||
    vehicle?.tripNumber ||
    vehicle?.vehicleCode ||
    '-';
  const count = route?.params?.count || vehicles.length;
  const entryTime = route?.params?.entryTime || '--:--';
  const entryDate = route?.params?.entryDate || '--';
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCreateNext = () => {
    if (loading) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      // Back to the gate vehicle list (not the filled Add Private form)
      navigation?.navigate?.('VehicleEntry');
    }, 900);
  };

  const handleCopyEntryId = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />

        <BackHeader
          navigation={navigation}
          title="Entry Confirmation"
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
                colors={colors.gradients.green}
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

            <Text style={styles.successTitle}>Entry Saved</Text>
            <Text style={styles.successSubtitle}>Successfully</Text>
            <Text style={styles.successDesc}>
              {count} vehicle(s) registered and gate entry has been created.
            </Text>
          </View>

          {/* Entry Time Info */}
          <View style={styles.entryTimeCard}>
            <View style={styles.entryTimeRow}>
              <MaterialCommunityIcons
                name="clock-outline"
                size={18}
                color={colors.primary}
              />
              <View style={styles.entryTimeTextWrap}>
                <Text style={styles.entryTimeLabel}>Entry Time</Text>
                <Text style={styles.entryTimeValue}>{entryTime}</Text>
              </View>
              <View style={styles.entryTimeTextWrap}>
                <Text style={styles.entryTimeLabel}>Entry Date</Text>
                <Text style={styles.entryTimeValue}>{entryDate}</Text>
              </View>
            </View>
          </View>

          {/* Vehicle Details Card */}
          {vehicles.length > 0 ? (
            <View style={styles.detailsCard}>
              <Text style={styles.detailsTitle}>
                Confirmed Vehicles ({count})
              </Text>
              {vehicles.map((v, idx) => (
                <View key={v.id} style={styles.vehicleDetailRow}>
                  <View style={styles.vehicleIconWrap}>
                    <MaterialCommunityIcons
                      name="truck"
                      size={16}
                      color={colors.primary2}
                    />
                  </View>
                  <View style={styles.vehicleDetailText}>
                    <Text style={styles.vehicleNumber}>{v.number}</Text>
                    <Text style={styles.vehicleDriver}>
                      {v.driver}
                      {v.company ? ` • ${v.company}` : ''}
                    </Text>
                  </View>
                  {idx !== vehicles.length - 1 && (
                    <View style={styles.detailDivider} />
                  )}
                </View>
              ))}
            </View>
          ) : null}

          {/* Entry ID Section */}
          <View style={styles.entryIdCard}>
            <View style={styles.entryIdRow}>
              <View style={styles.entryIdIconWrap}>
                <MaterialCommunityIcons
                  name="file-document-outline"
                  size={20}
                  color={colors.primary}
                />
              </View>
              <View style={styles.entryIdTextWrap}>
                <Text style={styles.entryIdLabel}>Entry ID</Text>
                <Text style={styles.entryIdValue}>{entryId}</Text>
              </View>
              <TouchableOpacity
                onPress={handleCopyEntryId}
                style={styles.entryIdCopyBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialCommunityIcons
                  name={copied ? 'check-all' : 'content-copy'}
                  size={20}
                  color={colors.primary}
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
                  <Text style={styles.secondaryText}>Create Next Entry</Text>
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
    backgroundColor: colors.primaryLight,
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
    color: colors.primary,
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
  entryTimeCard: {
    backgroundColor: colors.cardColor,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    padding: 16,
    marginBottom: 16,
  },
  entryTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  entryTimeTextWrap: {
    alignItems: 'center',
  },
  entryTimeLabel: {
    fontSize: FontSize?.xs || 12,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  entryTimeValue: {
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
    marginTop: 2,
  },
  detailDivider: {
    height: 1,
    backgroundColor: colors.neutral.border,
    marginHorizontal: 14,
  },
  entryIdCard: {
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 22,
  },
  entryIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  entryIdIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  entryIdTextWrap: {
    flex: 1,
  },
  entryIdLabel: {
    fontSize: FontSize?.xs || 12,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  entryIdValue: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
    marginTop: 1,
  },
  entryIdCopyBtn: {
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

export default EntryConfirmationScreen;
