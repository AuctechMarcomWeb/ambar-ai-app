import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../components/common/LinearGradient';

import { FontFamily, FontSize } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import BackHeader from '../../components/BackHeader/BackHeader';

const TASKS_DATA = {
  Active: [
    {
      id: 1,
      title: 'Quality Check - Batch #2024-001',
      company: 'Packaging',
      assignee: 'Rajesh Kumar',
      dueDate: 'Dec 5, 2024',
      priority: 'High',
      priorityColor: '#DC2626',
      status: 'In Progress',
      statusColor: '#F59E0B',
      progress: 65,
      icon: 'package-variant-closed',
    },
    {
      id: 2,
      title: 'Offset Plate & Proof Calibration',
      company: 'Printing Press',
      assignee: 'Amit Singh',
      dueDate: 'Dec 8, 2024',
      priority: 'Medium',
      priorityColor: '#D97706',
      status: 'Pending',
      statusColor: '#2563EB',
      progress: 25,
      icon: 'printer-outline',
    },
    {
      id: 3,
      title: 'Site Safety & Slab Inspection',
      company: 'Construction',
      assignee: 'Vikram Patel',
      dueDate: 'Dec 6, 2024',
      priority: 'High',
      priorityColor: '#DC2626',
      status: 'In Progress',
      statusColor: '#F59E0B',
      progress: 80,
      icon: 'shield-check-outline',
    },
  ],
  Completed: [
    {
      id: 4,
      title: 'Daily Carton Packing Summary',
      company: 'Packaging',
      assignee: 'Suresh Verma',
      dueDate: 'Completed 04 Dec 2024',
      priority: 'Medium',
      priorityColor: '#D97706',
      status: 'Completed',
      statusColor: '#16A34A',
      progress: 100,
      icon: 'check-circle-outline',
    },
    {
      id: 5,
      title: 'Press & Site Equipment Log',
      company: 'Construction',
      assignee: 'Mahesh Rao',
      dueDate: 'Completed 03 Dec 2024',
      priority: 'Low',
      priorityColor: '#2563EB',
      status: 'Completed',
      statusColor: '#16A34A',
      progress: 100,
      icon: 'check-circle-outline',
    },
  ],
};

const TABS = ['Active', 'Completed'];

const WorkManagementScreen = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState('Active');
  const data = TASKS_DATA[activeTab] || [];

  const renderTaskCard = ({ item }) => (
    <TouchableOpacity
      activeOpacity={0.78}
      onPress={() => navigation?.navigate?.('WorkDetails', { task: item })}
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
            <View style={styles.topMetaRow}>
              <Text style={styles.companyTag} numberOfLines={1}>
                {item.company}
              </Text>
              <Text style={styles.dueText} numberOfLines={1}>
                {item.dueDate}
              </Text>
            </View>
            <Text style={styles.taskTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.assignee} numberOfLines={1}>
              Assigned to {item.assignee}
            </Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressSection}>
          <View style={styles.progressBar}>
            <LinearGradient
              colors={['#FF7A00', '#FF9640']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.progressFill, { width: `${item.progress}%` }]}
            />
          </View>
          <Text style={styles.progressText}>{item.progress}%</Text>
        </View>

        {/* Footer */}
        <View style={styles.cardFooter}>
          <View style={styles.footerLeft}>
            <View
              style={[
                styles.priorityBadge,
                { backgroundColor: `${item.priorityColor}18` },
              ]}
            >
              <Text style={[styles.priorityText, { color: item.priorityColor }]}>
                {item.priority}
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: `${item.statusColor}18` },
              ]}
            >
              <Text style={[styles.statusText, { color: item.statusColor }]}>
                {item.status}
              </Text>
            </View>
          </View>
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
        <BackHeader navigation={navigation} title="Tasks & Work Management" />

        {/* Title Section */}
        <View style={styles.titleSection}>
          <View style={styles.titleRow}>
            <MaterialCommunityIcons
              name="clipboard-check-outline"
              size={26}
              color="#FF7A00"
            />
            <Text style={styles.sectionTitle}>Tasks & Work</Text>
          </View>
          <Text style={styles.subtitle}>
            Manage assigned tasks across Packaging, Printing & Construction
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

        {/* Tasks List */}
        <FlatList
          data={data}
          renderItem={renderTaskCard}
          keyExtractor={item => item.id.toString()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <MaterialCommunityIcons
                name="clipboard-text-outline"
                size={40}
                color="#94A3B8"
              />
              <Text style={styles.emptyText}>
                No {activeTab.toLowerCase()} tasks found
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
  sectionTitle: {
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
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 3,
  },
  companyTag: {
    fontSize: 11,
    fontFamily: FontFamily.semiBold,
    fontWeight: '700',
    color: '#FF7A00',
  },
  dueText: {
    fontSize: 11,
    fontFamily: FontFamily.regular,
    color: '#64748B',
  },
  taskTitle: {
    fontSize: FontSize.md || 15,
    fontFamily: FontFamily.bold,
    fontWeight: '700',
    color: '#0F172A',
  },
  assignee: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.regular,
    color: '#64748B',
    marginTop: 3,
  },
  progressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: 8,
    borderRadius: 4,
  },
  progressText: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.semiBold,
    fontWeight: '700',
    color: '#FF7A00',
    minWidth: 36,
    textAlign: 'right',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  footerLeft: {
    flexDirection: 'row',
    gap: 8,
    flex: 1,
  },
  priorityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  priorityText: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  statusText: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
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

export default WorkManagementScreen;