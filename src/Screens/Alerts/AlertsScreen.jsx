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

const ALERTS_DATA = {
  Active: [
    {
      id: 1,
      title: 'High Temperature Alert',
      message: 'Production line 3 temperature exceeded 95°C',
      time: '2 mins ago',
      severity: 'High',
      severityColor: '#DC2626',
      icon: 'thermometer-high',
    },
    {
      id: 2,
      title: 'Machine Maintenance Due',
      message: 'Packaging Machine #5 maintenance required',
      time: '15 mins ago',
      severity: 'Medium',
      severityColor: '#F59E0B',
      icon: 'wrench-clock',
    },
    {
      id: 3,
      title: 'Quality Check Failed',
      message: '5 units failed quality inspection',
      time: '28 mins ago',
      severity: 'High',
      severityColor: '#DC2626',
      icon: 'alert-circle-outline',
    },
    {
      id: 4,
      title: 'Low Stock Warning',
      message: 'Raw material stock below threshold',
      time: '45 mins ago',
      severity: 'Medium',
      severityColor: '#F59E0B',
      icon: 'package-down',
    },
  ],
  Resolved: [
    {
      id: 5,
      title: 'Power Supply Restored',
      message: 'Production line 2 power supply restored',
      time: 'Today at 09:30 AM',
      severity: 'Resolved',
      severityColor: '#16A34A',
      icon: 'check-circle-outline',
    },
    {
      id: 6,
      title: 'Network Connection Restored',
      message: 'Server connection re-established',
      time: 'Yesterday at 03:15 PM',
      severity: 'Resolved',
      severityColor: '#16A34A',
      icon: 'wifi-check',
    },
  ],
};

const TABS = ['Active', 'Resolved'];

const AlertsScreen = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState('Active');
  const data = ALERTS_DATA[activeTab] || [];

  const handleAcknowledge = (e, item) => {
    e?.stopPropagation?.();
    Alert.alert('Acknowledge Alert', `Mark "${item.title}" as acknowledged?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Acknowledge',
        onPress: () => {
          // TODO: Update alert status via state or API
        },
      },
    ]);
  };

  const renderAlertCard = ({ item }) => (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={() => navigation?.navigate?.('AlertDetails', { alert: item })}
      style={styles.card}
    >
      <LinearGradient
        colors={['#FFFFFF', '#F8FAFC']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.cardGradient}
      >
        {/* Alert Header with Severity */}
        <View style={styles.alertHeader}>
          <View
            style={[
              styles.severityDot,
              { backgroundColor: item.severityColor },
            ]}
          />
          <View style={styles.headerContent}>
            <Text style={styles.alertTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.time} numberOfLines={1}>
              {item.time}
            </Text>
          </View>
          <View
            style={[
              styles.severityBadge,
              { backgroundColor: `${item.severityColor}18` },
            ]}
          >
            <Text
              style={[styles.severityText, { color: item.severityColor }]}
              numberOfLines={1}
            >
              {item.severity}
            </Text>
          </View>
        </View>

        {/* Message */}
        <View style={styles.messageContainer}>
          <MaterialCommunityIcons
            name={item.icon}
            size={20}
            color={item.severityColor}
          />
          <Text style={styles.message}>{item.message}</Text>
        </View>

        {/* Action */}
        <View style={styles.actionRow}>
          {item.severity !== 'Resolved' ? (
            <TouchableOpacity
              style={styles.actionButton}
              activeOpacity={0.75}
              onPress={e => handleAcknowledge(e, item)}
            >
              <Text style={styles.actionText}>Acknowledge</Text>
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
        <BackHeader navigation={navigation} title="Alerts" />

        {/* Title Section */}
        <View style={styles.titleSection}>
          <View style={styles.titleRow}>
            <MaterialCommunityIcons
              name="bell-alert"
              size={26}
              color="#FF7A00"
            />
            <Text style={styles.sectionHeading}>System Alerts</Text>
          </View>
          <Text style={styles.subtitle}>
            Monitor active alerts and system events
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

        {/* Alerts List */}
        <FlatList
          data={data}
          renderItem={renderAlertCard}
          keyExtractor={item => item.id.toString()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <MaterialCommunityIcons
                name="bell-check-outline"
                size={40}
                color="#94A3B8"
              />
              <Text style={styles.emptyText}>
                No {activeTab.toLowerCase()} alerts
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
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  severityDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  headerContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: FontSize.md || 15,
    fontFamily: FontFamily.bold,
    fontWeight: '700',
    color: '#0F172A',
  },
  time: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.regular,
    color: '#64748B',
    marginTop: 2,
  },
  severityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    flexShrink: 0,
  },
  severityText: {
    fontSize: FontSize.xs || 11,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
  },
  messageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  message: {
    flex: 1,
    fontSize: FontSize.sm || 13,
    fontFamily: FontFamily.regular,
    color: '#475569',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#FF7A00',
    borderRadius: 8,
  },
  actionText: {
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

export default AlertsScreen;
