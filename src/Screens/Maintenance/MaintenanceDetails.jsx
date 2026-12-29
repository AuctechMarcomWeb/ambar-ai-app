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

const INITIAL_CHECKLIST = [
  { id: 'oil', label: 'Oil and fluid check', checked: true },
  { id: 'belt', label: 'Belt and pulley inspection', checked: true },
  { id: 'bearing', label: 'Bearing lubrication', checked: true },
  { id: 'electrical', label: 'Electrical connections check', checked: true },
];

const MaintenanceDetails = ({ navigation, route }) => {
  const initialMaintenance = route?.params?.maintenance || {};
  const [maintenance, setMaintenance] = useState(initialMaintenance);
  const [checklist, setChecklist] = useState(INITIAL_CHECKLIST);

  const statusColor = maintenance.statusColor || '#FF7A00';
  const statusLabel = maintenance.status || 'Scheduled';
  const iconName = maintenance.icon || 'wrench-outline';

  const toggleChecklistItem = id => {
    setChecklist(prev =>
      prev.map(item =>
        item.id === id ? { ...item, checked: !item.checked } : item,
      ),
    );
  };

  const handleScheduleMaintenance = () => {
    setMaintenance(prev => ({
      ...prev,
      status: 'Scheduled',
      statusColor: '#2563EB',
    }));
    Alert.alert(
      'Maintenance Scheduled',
      `Maintenance scheduled for ${maintenance.machineId || 'machine'}.`,
    );
  };

  const handleContactTechnician = () => {
    Alert.alert(
      'Contact Technician',
      `Reach out to maintenance technician for ${
        maintenance.machineId || 'this machine'
      }?`,
    );
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <BackHeader navigation={navigation} title="Maintenance Details" />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Machine Header Card */}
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
                <Text style={styles.machineId} numberOfLines={1}>
                  {maintenance.machineId || 'N/A'}
                </Text>
                <Text style={styles.machineType} numberOfLines={1}>
                  {maintenance.machineType || 'Equipment'}
                </Text>
              </View>

              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: `${statusColor}20` },
                ]}
              >
                <Text
                  style={[styles.statusText, { color: statusColor }]}
                  numberOfLines={1}
                >
                  {statusLabel}
                </Text>
              </View>
            </View>
          </LinearGradient>

          {/* Machine Details */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Machine Information</Text>
            <View style={styles.card}>
              <View style={styles.infoRow}>
                <MaterialCommunityIcons
                  name="identifier"
                  size={20}
                  color="#FF7A00"
                />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Machine ID</Text>
                  <Text style={styles.infoValue}>
                    {maintenance.machineId || '—'}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <MaterialCommunityIcons
                  name="cog-outline"
                  size={20}
                  color="#2563EB"
                />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Type</Text>
                  <Text style={styles.infoValue}>
                    {maintenance.machineType || '—'}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <MaterialCommunityIcons
                  name="factory"
                  size={20}
                  color="#16A34A"
                />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Location</Text>
                  <Text style={styles.infoValue}>Production Floor A</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Maintenance Timeline */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Maintenance Timeline</Text>
            <View style={styles.card}>
              <View style={styles.timelineItem}>
                <View style={styles.timelineDot} />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineLabel}>Last Maintenance</Text>
                  <Text style={styles.timelineValue}>
                    {maintenance.lastMaintenance || '—'}
                  </Text>
                  <Text style={styles.timelineDescription}>
                    Preventive maintenance completed successfully
                  </Text>
                </View>
              </View>

              <View style={styles.timelineDivider} />

              <View style={styles.timelineItem}>
                <View
                  style={[styles.timelineDot, { backgroundColor: statusColor }]}
                />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineLabel}>Next Due</Text>
                  <Text style={[styles.timelineValue, { color: statusColor }]}>
                    {maintenance.nextDue || '—'}
                  </Text>
                  <Text style={styles.timelineDescription}>
                    Schedule maintenance appointment
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Maintenance Type */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Maintenance Type</Text>
            <View style={styles.card}>
              <View style={styles.maintenanceTypeBadge}>
                <MaterialCommunityIcons
                  name="wrench-outline"
                  size={20}
                  color="#FF7A00"
                />
                <Text style={styles.maintenanceTypeText}>
                  {maintenance.maintenanceType || 'Preventive'}
                </Text>
              </View>
              <Text style={styles.maintenanceDescription}>
                Regular preventive maintenance to ensure optimal machine
                performance and prevent unexpected breakdowns.
              </Text>
            </View>
          </View>

          {/* Maintenance Checklist */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Maintenance Checklist</Text>
            <View style={styles.card}>
              {checklist.map((item, idx) => (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.7}
                  onPress={() => toggleChecklistItem(item.id)}
                  style={[
                    styles.checklistItem,
                    idx === checklist.length - 1 && styles.lastChecklistItem,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={
                      item.checked
                        ? 'check-circle'
                        : 'checkbox-blank-circle-outline'
                    }
                    size={20}
                    color={item.checked ? '#16A34A' : '#94A3B8'}
                  />
                  <Text style={styles.checklistText}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Cost Estimate */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cost Estimate</Text>
            <View style={styles.card}>
              <View style={styles.costRow}>
                <Text style={styles.costLabel}>Labor Cost</Text>
                <Text style={styles.costValue}>₹2,500</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.costRow}>
                <Text style={styles.costLabel}>Parts & Materials</Text>
                <Text style={styles.costValue}>₹1,200</Text>
              </View>
              <View style={styles.totalDivider} />
              <View style={styles.costRow}>
                <Text style={styles.costLabelBold}>Total Estimated Cost</Text>
                <Text style={styles.costValueBold}>₹3,700</Text>
              </View>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionContainer}>
            {statusLabel !== 'Completed' && (
              <TouchableOpacity
                style={styles.primaryButton}
                activeOpacity={0.8}
                onPress={handleScheduleMaintenance}
              >
                <LinearGradient
                  colors={['#FF7A00', '#FF9640']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.buttonGradient}
                >
                  <MaterialCommunityIcons
                    name="calendar-plus"
                    size={20}
                    color="#FFFFFF"
                  />
                  <Text style={styles.buttonText}>Schedule Maintenance</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.secondaryButton}
              activeOpacity={0.75}
              onPress={handleContactTechnician}
            >
              <MaterialCommunityIcons
                name="phone-outline"
                size={20}
                color="#2563EB"
              />
              <Text style={styles.secondaryButtonText}>Contact Technician</Text>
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
  machineId: {
    fontSize: FontSize.lg || 18,
    fontFamily: FontFamily.bold,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  machineType: {
    fontSize: FontSize.sm || 13,
    fontFamily: FontFamily.regular,
    color: '#64748B',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    flexShrink: 0,
  },
  statusText: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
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
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.regular,
    color: '#64748B',
  },
  infoValue: {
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
  totalDivider: {
    height: 2,
    backgroundColor: '#E2E8F0',
    marginVertical: 10,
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
    backgroundColor: '#16A34A',
    marginTop: 4,
  },
  timelineContent: {
    flex: 1,
  },
  timelineLabel: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.regular,
    color: '#64748B',
  },
  timelineValue: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: '#0F172A',
    marginTop: 2,
  },
  timelineDescription: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.regular,
    color: '#94A3B8',
    marginTop: 4,
  },
  timelineDivider: {
    height: 20,
    marginVertical: 8,
    marginLeft: 5,
    borderLeftWidth: 2,
    borderLeftColor: '#E2E8F0',
  },
  maintenanceTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#FFF5EB',
    marginBottom: 10,
  },
  maintenanceTypeText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: '#FF7A00',
  },
  maintenanceDescription: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.regular,
    color: '#475569',
    lineHeight: 21,
  },
  checklistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  lastChecklistItem: {
    paddingBottom: 0,
  },
  checklistText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.regular,
    color: '#0F172A',
    flex: 1,
  },
  costRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  costLabel: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.regular,
    color: '#475569',
  },
  costValue: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: '#0F172A',
  },
  costLabelBold: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.bold,
    fontWeight: '700',
    color: '#0F172A',
  },
  costValueBold: {
    fontSize: FontSize.lg || 18,
    fontFamily: FontFamily.bold,
    fontWeight: '800',
    color: '#FF7A00',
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

export default MaintenanceDetails;
