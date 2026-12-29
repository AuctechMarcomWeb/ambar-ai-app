import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../components/common/LinearGradient';

import { FontFamily, FontSize } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import BackHeader from '../../components/BackHeader/BackHeader';

const ComplianceDetails = ({ navigation, route }) => {
  const initialCompliance = route?.params?.compliance || {};
  const [compliance, setCompliance] = useState(initialCompliance);

  const statusColor = compliance.statusColor || '#FF7A00';
  const statusLabel = compliance.status || 'Pending';
  const iconName = compliance.icon || 'file-check-outline';
  const clampedProgress = Math.max(
    0,
    Math.min(100, Number(compliance.progress) || 0),
  );

  const handleMarkComplete = () => {
    setCompliance(prev => ({
      ...prev,
      progress: 100,
      status: 'Completed',
      statusColor: '#16A34A',
    }));
    Alert.alert('Updated', 'Compliance item marked as completed.');
  };

  const handleEdit = () => {
    Alert.alert(
      'Edit Compliance',
      `Edit details for "${compliance.title || 'Compliance Item'}"?`,
    );
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <BackHeader navigation={navigation} title="Compliance Details" />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Header Card */}
          <LinearGradient
            colors={['#FFF5EB', '#FDE7D4']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headerCard}
          >
            <View style={styles.headerTop}>
              <View style={styles.iconBg}>
                <MaterialCommunityIcons
                  name={iconName}
                  size={30}
                  color="#FF7A00"
                />
              </View>
              <View style={styles.headerTextWrap}>
                <Text style={styles.title} numberOfLines={2}>
                  {compliance.title || 'Compliance Item'}
                </Text>
                <Text style={styles.dueDate} numberOfLines={1}>
                  {compliance.dueDate || 'No due date'}
                </Text>
              </View>
            </View>
          </LinearGradient>

          {/* Progress Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Progress</Text>
            <View style={styles.card}>
              <View style={styles.progressContainer}>
                <View style={styles.progressBar}>
                  <LinearGradient
                    colors={['#FF7A00', '#FF9640']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[
                      styles.progressFill,
                      { width: `${clampedProgress}%` },
                    ]}
                  />
                </View>
                <Text style={styles.progressText}>
                  {clampedProgress}% Complete
                </Text>
              </View>
            </View>
          </View>

          {/* Status Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Status</Text>
            <View style={styles.card}>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: `${statusColor}18` },
                ]}
              >
                <MaterialCommunityIcons
                  name="information-outline"
                  size={20}
                  color={statusColor}
                />
                <Text style={[styles.statusText, { color: statusColor }]}>
                  {statusLabel}
                </Text>
              </View>
            </View>
          </View>

          {/* Details Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Details</Text>
            <View style={styles.card}>
              <View style={styles.detailRow}>
                <MaterialCommunityIcons
                  name="calendar-check-outline"
                  size={20}
                  color="#FF7A00"
                />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Due Date</Text>
                  <Text style={styles.detailValue}>
                    {compliance.dueDate || '—'}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.detailRow}>
                <MaterialCommunityIcons
                  name="clock-outline"
                  size={20}
                  color="#2563EB"
                />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Last Updated</Text>
                  <Text style={styles.detailValue}>Today at 10:30 AM</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.detailRow}>
                <MaterialCommunityIcons
                  name="account-outline"
                  size={20}
                  color="#16A34A"
                />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Assigned To</Text>
                  <Text style={styles.detailValue}>Compliance Team</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Description Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <View style={styles.card}>
              <Text style={styles.descriptionText}>
                This compliance task requires thorough review and documentation.
                All requirements must be met by the due date to ensure
                regulatory compliance and avoid potential penalties.
              </Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionContainer}>
            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.8}
              onPress={handleMarkComplete}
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
                <Text style={styles.buttonText}>Mark Complete</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              activeOpacity={0.75}
              onPress={handleEdit}
            >
              <MaterialCommunityIcons
                name="pencil-outline"
                size={20}
                color="#2563EB"
              />
              <Text style={styles.secondaryButtonText}>Edit</Text>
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
    backgroundColor: '#EEF3F8',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    paddingBottom: 24,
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
  headerTextWrap: {
    flex: 1,
  },
  iconBg: {
    width: 58,
    height: 58,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FDBA74',
  },
  title: {
    fontSize: FontSize.lg || 18,
    fontFamily: FontFamily.bold,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  dueDate: {
    fontSize: FontSize.sm || 13,
    fontFamily: FontFamily.regular,
    color: '#64748B',
  },
  section: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.bold,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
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
  progressContainer: {
    gap: 8,
  },
  progressBar: {
    height: 10,
    backgroundColor: '#E2E8F0',
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressFill: {
    height: 10,
    borderRadius: 5,
  },
  progressText: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: '#FF7A00',
    textAlign: 'right',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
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
  descriptionText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.regular,
    color: '#475569',
    lineHeight: 21,
  },
  actionContainer: {
    gap: 10,
    marginTop: 4,
  },
  primaryButton: {
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#FF7A00',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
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
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  secondaryButtonText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: '#2563EB',
  },
});

export default ComplianceDetails;
