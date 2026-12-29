import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../components/common/LinearGradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FontFamily, FontSize } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import BackHeader from '../../components/BackHeader/BackHeader';

const AlertDetails = ({ navigation, route }) => {
  const alert = route?.params?.alert || {};

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppLayout>
        <BackHeader 
          navigation={navigation} 
          title="Alert Details" 
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Alert Header Card */}
          <LinearGradient
            colors={['#FFF5EB', '#FDE7D4']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headerCard}
          >
            <View style={styles.headerTop}>
              <View
                style={[
                  styles.severityIcon,
                  { backgroundColor: alert.severityColor + '20' },
                ]}
              >
                <MaterialCommunityIcons
                  name={alert.icon}
                  size={32}
                  color={alert.severityColor}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{alert.title}</Text>
                <Text style={styles.time}>{alert.time}</Text>
              </View>
            </View>
          </LinearGradient>

          {/* Severity Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Severity</Text>
            <View style={styles.card}>
              <View
                style={[
                  styles.severityBadge,
                  { backgroundColor: alert.severityColor + '20' },
                ]}
              >
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={20}
                  color={alert.severityColor}
                />
                <Text style={[styles.severityText, { color: alert.severityColor }]}>
                  {alert.severity}
                </Text>
              </View>
            </View>
          </View>

          {/* Alert Message */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Alert Message</Text>
            <View style={styles.card}>
              <View style={styles.messageBox}>
                <MaterialCommunityIcons
                  name={alert.icon}
                  size={24}
                  color={alert.severityColor}
                />
                <Text style={styles.messageText}>{alert.message}</Text>
              </View>
            </View>
          </View>

          {/* Alert Details */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Details</Text>
            <View style={styles.card}>
              <View style={styles.detailRow}>
                <MaterialCommunityIcons
                  name="clock-outline"
                  size={20}
                  color="#FF7A00"
                />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Time</Text>
                  <Text style={styles.detailValue}>{alert.time}</Text>
                </View>
              </View>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <MaterialCommunityIcons
                  name="alert-box-outline"
                  size={20}
                  color="#2563EB"
                />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Alert Type</Text>
                  <Text style={styles.detailValue}>System Alert</Text>
                </View>
              </View>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <MaterialCommunityIcons
                  name="server"
                  size={20}
                  color="#16A34A"
                />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Source</Text>
                  <Text style={styles.detailValue}>Production System</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Impact Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Impact Assessment</Text>
            <View style={styles.card}>
              <Text style={styles.impactText}>
                This alert indicates a potential issue that requires immediate
                attention. Please review the details and take appropriate action
                to prevent disruption to operations.
              </Text>
            </View>
          </View>

          {/* Timeline Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Timeline</Text>
            <View style={styles.card}>
              <View style={styles.timelineItem}>
                <View style={styles.timelineDot} />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineTitle}>Alert Triggered</Text>
                  <Text style={styles.timelineTime}>{alert.time}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Action Buttons */}
          {alert.severity !== 'Resolved' && (
            <View style={styles.actionContainer}>
              <TouchableOpacity
                style={styles.primaryButton}
                activeOpacity={0.7}
              >
                <LinearGradient
                  colors={['#FF7A00', '#FF9640']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.buttonGradient}
                >
                  <MaterialCommunityIcons
                    name="check-circle-outline"
                    size={20}
                    color="#FFFFFF"
                  />
                  <Text style={styles.buttonText}>Acknowledge Alert</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryButton}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons
                  name="phone-outline"
                  size={20}
                  color="#2563EB"
                />
                <Text style={styles.secondaryButtonText}>Contact Support</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </AppLayout>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EEF3F8',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 20,
  },
  headerCard: {
    padding: 16,
    borderRadius: 14,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  severityIcon: {
    width: 60,
    height: 60,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: FontSize.lg || 18,
    fontFamily: FontFamily.bold,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  time: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.regular,
    color: '#64748B',
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.bold,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 10,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    elevation: 1,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  severityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  severityText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
  },
  messageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
  },
  messageText: {
    flex: 1,
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.regular,
    color: '#475569',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.regular,
    color: '#64748B',
  },
  detailValue: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: '#0F172A',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 10,
  },
  impactText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.regular,
    color: '#475569',
    lineHeight: 22,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FF7A00',
    marginTop: 4,
  },
  timelineContent: {
    flex: 1,
  },
  timelineTitle: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: '#0F172A',
  },
  timelineTime: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.regular,
    color: '#64748B',
    marginTop: 2,
  },
  actionContainer: {
    gap: 10,
    marginBottom: 10,
  },
  primaryButton: {
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#FF7A00',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  buttonText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.bold,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    gap: 8,
    elevation: 1,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  secondaryButtonText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: '#2563EB',
  },
});

export default AlertDetails;
