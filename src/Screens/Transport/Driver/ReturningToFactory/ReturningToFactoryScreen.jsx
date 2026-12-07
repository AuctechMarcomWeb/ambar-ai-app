import React, { useState } from 'react';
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
import LinearGradient from 'react-native-linear-gradient';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';

const ReturningToFactoryScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);

  const handleStartReturn = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      Alert.alert('Return Journey Started', 'Return time and GPS location recorded');
      navigation?.navigate?.('ReachedFactory');
    }, 1000);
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
              Unloading completed. Begin return journey.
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
                <Text style={styles.statusValue}>UP32 CN 4418</Text>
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
                <Text style={styles.statusValue}>Rajesh Kumar</Text>
              </View>
            </View>
            <View style={styles.divider} />
            <View style={styles.statusRow}>
              <MaterialCommunityIcons
                name="account-cowhide"
                size={18}
                color={colors.textSecondary}
                style={styles.statusIcon}
              />
              <View style={styles.statusTextWrap}>
                <Text style={styles.statusLabel}>Customer</Text>
                <Text style={styles.statusValue}>Acme Construction</Text>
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
          </View>
          </View>

          {/* Start Return Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleStartReturn}
            disabled={loading}
            style={styles.returnBtn}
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
                      name="road-variant"
                      size={20}
                      color={colors.textInverse}
                    />
                    <Text style={styles.btnText}>
                      Start Return to Factory
                    </Text>
                  </>
                )}
              </View>
            </LinearGradient>
          </TouchableOpacity>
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
  returnBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    overflow: 'hidden',
    width: '100%',
  },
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
