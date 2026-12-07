import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';

import { FontFamily, FontSize } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import BackHeader from '../../components/BackHeader/BackHeader';

const COMPLIANCE_DATA = {
  Pending: [
    {
      id: 1,
      title: 'Safety Audit Q4 2024',
      dueDate: '15 Dec 2024',
      progress: 65,
      status: 'In Progress',
      statusColor: '#F59E0B',
      icon: 'clipboard-check-outline',
    },
    {
      id: 2,
      title: 'Environmental Report',
      dueDate: '20 Dec 2024',
      progress: 30,
      status: 'Not Started',
      statusColor: '#DC2626',
      icon: 'leaf-outline',
    },
    {
      id: 3,
      title: 'Labour Compliance Review',
      dueDate: '10 Dec 2024',
      progress: 85,
      status: 'Nearly Complete',
      statusColor: '#16A34A',
      icon: 'briefcase-check-outline',
    },
  ],
  Completed: [
    {
      id: 4,
      title: 'Fire Safety Certification',
      dueDate: 'Completed 05 Dec 2024',
      progress: 100,
      status: 'Completed',
      statusColor: '#16A34A',
      icon: 'shield-check-outline',
    },
    {
      id: 5,
      title: 'Building Code Compliance',
      dueDate: 'Completed 28 Nov 2024',
      progress: 100,
      status: 'Completed',
      statusColor: '#16A34A',
      icon: 'home-check-outline',
    },
  ],
};

const TABS = ['Pending', 'Completed'];

const ComplianceScreen = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState('Pending');
  const data = COMPLIANCE_DATA[activeTab] || [];

  const renderComplianceCard = ({ item }) => {
    const clampedProgress = Math.max(
      0,
      Math.min(100, Number(item.progress) || 0),
    );

    return (
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() =>
          navigation?.navigate?.('ComplianceDetails', { compliance: item })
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
              <Text style={styles.complianceTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.dueDate} numberOfLines={1}>
                {item.dueDate}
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
                style={[styles.progressFill, { width: `${clampedProgress}%` }]}
              />
            </View>
            <Text style={styles.progressText}>{clampedProgress}%</Text>
          </View>

          {/* Status */}
          <View style={styles.statusRow}>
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
            <MaterialCommunityIcons
              name="chevron-right"
              size={20}
              color="#94A3B8"
            />
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <BackHeader navigation={navigation} title="Compliance" />

        {/* Title Section */}
        <View style={styles.titleSection}>
          <View style={styles.titleRow}>
            <MaterialCommunityIcons
              name="file-check"
              size={26}
              color="#FF7A00"
            />
            <Text style={styles.sectionHeading}>
              Compliance & Certifications
            </Text>
          </View>
          <Text style={styles.subtitle}>
            Track all compliance requirements and audits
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

        {/* Compliance List */}
        <FlatList
          data={data}
          renderItem={renderComplianceCard}
          keyExtractor={item => item.id.toString()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <MaterialCommunityIcons
                name="file-check-outline"
                size={40}
                color="#94A3B8"
              />
              <Text style={styles.emptyText}>
                No {activeTab.toLowerCase()} compliance items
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
    flexShrink: 1,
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
  complianceTitle: {
    fontSize: FontSize.md || 15,
    fontFamily: FontFamily.bold,
    fontWeight: '700',
    color: '#0F172A',
  },
  dueDate: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.regular,
    color: '#64748B',
    marginTop: 3,
  },
  progressSection: {
    marginBottom: 12,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: {
    height: 8,
    borderRadius: 4,
  },
  progressText: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: '#FF7A00',
    textAlign: 'right',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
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

export default ComplianceScreen;
