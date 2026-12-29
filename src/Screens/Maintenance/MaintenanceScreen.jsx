import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../components/common/LinearGradient';

import { FontFamily, FontSize } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import BackHeader from '../../components/BackHeader/BackHeader';

const MAINTENANCE_DATA = {
  Due: [
    {
      id: 1,
      machineId: 'PKG-M03',
      machineType: 'Packaging Machine',
      lastMaintenance: 'Oct 20, 2024',
      nextDue: 'Dec 5, 2024 (Today)',
      maintenanceType: 'Preventive',
      status: 'Overdue',
      statusColor: '#DC2626',
      icon: 'wrench-outline',
    },
    {
      id: 2,
      machineId: 'PRN-P01',
      machineType: 'Printing Press',
      lastMaintenance: 'Oct 15, 2024',
      nextDue: 'Dec 7, 2024',
      maintenanceType: 'Preventive',
      status: 'Due Soon',
      statusColor: '#F59E0B',
      icon: 'printer-outline',
    },
    {
      id: 3,
      machineId: 'CNS-E02',
      machineType: 'Excavator',
      lastMaintenance: 'Nov 1, 2024',
      nextDue: 'Dec 10, 2024',
      maintenanceType: 'Preventive',
      status: 'Scheduled',
      statusColor: '#2563EB',
      icon: 'hammer-wrench',
    },
  ],
  Completed: [
    {
      id: 4,
      machineId: 'PKG-M01',
      machineType: 'Packaging Machine',
      lastMaintenance: 'Nov 28, 2024',
      nextDue: 'Feb 28, 2025',
      maintenanceType: 'Preventive',
      status: 'Completed',
      statusColor: '#16A34A',
      icon: 'check-circle-outline',
    },
    {
      id: 5,
      machineId: 'TRK-V02',
      machineType: 'Transport Vehicle',
      lastMaintenance: 'Nov 25, 2024',
      nextDue: 'Feb 25, 2025',
      maintenanceType: 'Preventive',
      status: 'Completed',
      statusColor: '#16A34A',
      icon: 'truck-check-outline',
    },
  ],
};

const TABS = ['Due', 'Completed'];

const MaintenanceScreen = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState('Due');
  const data = MAINTENANCE_DATA[activeTab] || [];

  const handleSchedulePress = (e, item) => {
    e?.stopPropagation?.();
    Alert.alert(
      'Schedule Maintenance',
      `Schedule ${item.maintenanceType.toLowerCase()} maintenance for ${
        item.machineId
      } (${item.machineType})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () => {
            // TODO: Connect scheduling API or modal
          },
        },
      ],
    );
  };

  const renderMaintenanceCard = ({ item }) => (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={() =>
        navigation?.navigate?.('MaintenanceDetails', { maintenance: item })
      }
      style={styles.card}
    >
      <LinearGradient
        colors={['#FFFFFF', '#F8FAFC']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.cardGradient}
      >
        {/* Header */}
        <View style={styles.cardHeader}>
          <View style={styles.iconContainer}>
            <LinearGradient
              colors={['#FFF5EB', '#FDE7D4']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.iconBg}
            >
              <MaterialCommunityIcons
                name={item.icon}
                size={24}
                color="#FF7A00"
              />
            </LinearGradient>
          </View>

          <View style={styles.headerContent}>
            <View style={styles.machineRow}>
              <Text style={styles.machineId} numberOfLines={1}>
                {item.machineId}
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: `${item.statusColor}18` },
                ]}
              >
                <Text
                  style={[styles.statusText, { color: item.statusColor }]}
                  numberOfLines={1}
                >
                  {item.status}
                </Text>
              </View>
            </View>
            <Text style={styles.machineType} numberOfLines={1}>
              {item.machineType}
            </Text>
          </View>
        </View>

        {/* Timeline */}
        <View style={styles.timelineSection}>
          <View style={styles.timelineItem}>
            <MaterialCommunityIcons name="history" size={16} color="#64748B" />
            <View style={styles.timelineContent}>
              <Text style={styles.timelineLabel}>Last Maintenance</Text>
              <Text style={styles.timelineValue} numberOfLines={1}>
                {item.lastMaintenance}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.timelineItem}>
            <MaterialCommunityIcons
              name="calendar-alert"
              size={16}
              color={item.statusColor}
            />
            <View style={styles.timelineContent}>
              <Text style={styles.timelineLabel}>Next Due</Text>
              <Text
                style={[styles.timelineValue, { color: item.statusColor }]}
                numberOfLines={1}
              >
                {item.nextDue}
              </Text>
            </View>
          </View>
        </View>

        {/* Action */}
        <View style={styles.actionRow}>
          {item.status !== 'Completed' ? (
            <TouchableOpacity
              style={styles.actionButton}
              activeOpacity={0.75}
              onPress={e => handleSchedulePress(e, item)}
            >
              <MaterialCommunityIcons name="check" size={16} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>Schedule</Text>
            </TouchableOpacity>
          ) : (
            <View />
          )}

          <MaterialCommunityIcons
            name="chevron-right"
            size={20}
            color="#94A3B8"
          />
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <AppLayout>
      <View style={styles.container}>
        <BackHeader navigation={navigation} title="Maintenance" />

        {/* Title Section */}
        <View style={styles.titleSection}>
          <View style={styles.titleRow}>
            <MaterialCommunityIcons name="wrench" size={26} color="#FF7A00" />
            <Text style={styles.sectionHeading}>Maintenance Schedule</Text>
          </View>
          <Text style={styles.subtitle}>
            Manage equipment maintenance and schedules
          </Text>
        </View>

        {/* Tab Selector */}
        <View style={styles.tabContainer}>
          {TABS.map(tab => {
            const isActive = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                activeOpacity={0.75}
                onPress={() => setActiveTab(tab)}
                style={[styles.tab, isActive && styles.tabActive]}
              >
                <Text
                  style={[styles.tabText, isActive && styles.tabTextActive]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Maintenance List */}
        <FlatList
          data={data}
          renderItem={renderMaintenanceCard}
          keyExtractor={item => item.id.toString()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <MaterialCommunityIcons
                name="wrench-outline"
                size={40}
                color="#94A3B8"
              />
              <Text style={styles.emptyText}>
                No {activeTab.toLowerCase()} maintenance records
              </Text>
            </View>
          }
        />
      </View>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EEF3F8',
  },
  titleSection: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  sectionHeading: {
    fontSize: FontSize.lg || 20,
    fontFamily: FontFamily.bold,
    fontWeight: '800',
    color: '#0F172A',
    marginLeft: 10,
  },
  subtitle: {
    fontSize: FontSize.sm || 13,
    fontFamily: FontFamily.regular,
    color: '#64748B',
    marginLeft: 36,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  tabActive: {
    backgroundColor: '#FF7A00',
  },
  tabText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: '#475569',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
    flexGrow: 1,
  },
  card: {
    marginBottom: 12,
    borderRadius: 14,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  cardGradient: {
    padding: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 10,
    overflow: 'hidden',
  },
  iconBg: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerContent: {
    flex: 1,
  },
  machineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  machineId: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.bold,
    fontWeight: '700',
    color: '#0F172A',
    flexShrink: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    flexShrink: 0,
  },
  statusText: {
    fontSize: FontSize.xs || 11,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
  },
  machineType: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.regular,
    color: '#64748B',
  },
  timelineSection: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 8,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#FF7A00',
    borderRadius: 8,
  },
  actionButtonText: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 8,
  },
  emptyText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.medium,
    color: '#64748B',
  },
});

export default MaintenanceScreen;
