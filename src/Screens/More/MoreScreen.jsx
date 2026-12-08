import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';

import { useSelector } from 'react-redux';

import { FontFamily, FontSize } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import BackHeader from '../../components/BackHeader/BackHeader';
import { getPrimaryRole } from '../../config/roles';
import { ROLE_MENUS } from '../../config/menuConfig';

const MENU_ITEMS = [
  {
    id: 0,
    icon: 'robot-happy-outline',
    label: 'Ask Amber AI',
    description: 'Get insights & smart actions',
    routeName: 'AIAssistant',
    menuKey: 'ReportsAI',
    color: '#FF7A00',
    bgColor: '#FFF5EB',
  },
  {
    id: 1,
    icon: 'file-check-outline',
    label: 'Compliance',
    description: 'Track compliance & safety requirements',
    routeName: 'Compliance',
    menuKey: 'Compliance',
    color: '#2563EB',
    bgColor: '#EFF6FF',
  },
  {
    id: 2,
    icon: 'bell-alert-outline',
    label: 'Alerts',
    description: 'Monitor live operational alerts',
    routeName: 'Alerts',
    menuKey: 'Monitoring',
    color: '#DC2626',
    bgColor: '#FEF2F2',
    badge: 4,
  },
  {
    id: 9,
    icon: 'bell-outline',
    label: 'Notifications',
    description: 'All updates for your role',
    routeName: 'Notifications',
    color: '#5B2FC9',
    bgColor: '#EFE9FD',
  },
  {
    id: 3,
    icon: 'wrench-outline',
    label: 'Maintenance',
    description: 'Packaging, press & site schedules',
    routeName: 'Maintenance',
    menuKey: 'MaintenancePurchase',
    color: '#7C3AED',
    bgColor: '#FAF5FF',
  },
  {
    id: 4,
    icon: 'account-multiple-outline',
    label: 'Team',
    description: 'Manage team members & roles',
    routeName: 'Team',
    menuKey: 'Administration',
    color: '#16A34A',
    bgColor: '#F0FDF4',
  },
  // {
  //   id: 5,
  //   icon: 'cog-outline',
  //   label: 'Settings',
  //   description: 'App preferences & account',
  //   routeName: 'Settings',
  //   color: '#4F46E5',
  //   bgColor: '#EEF2FF',
  // },
  {
    id: 6,
    icon: 'help-circle-outline',
    label: 'Help & Support',
    description: 'Get help or report an issue',
    routeName: 'Support',
    color: '#D97706',
    bgColor: '#FFFBEB',
  },
  {
    id: 7,
    icon: 'information-outline',
    label: 'About',
    description: 'Version 1.0.0 • Build 42',
    routeName: 'About',
    color: '#DB2777',
    bgColor: '#FDF2F8',
  },
  {
    id: 8,
    icon: 'file-document-outline',
    label: 'Terms & Privacy',
    description: 'View policies & guidelines',
    routeName: 'Privacy',
    color: '#0284C7',
    bgColor: '#F0F9FF',
  },
];

const DIRECT_ROUTES = new Set([
  'AIAssistant',
  'Compliance',
  'Alerts',
  'Notifications',
  'Maintenance',
  'Settings',
]);

const MoreScreen = ({ navigation }) => {
  // Role ke hisaab se menus (menuConfig ROLE_MENUS)
  const role = useSelector(s => getPrimaryRole(s.user?.user || s.user?.profile));
  const roleMenus = ROLE_MENUS[role] || [];
  const visibleItems = MENU_ITEMS.filter(
    item => !item.menuKey || roleMenus.includes(item.menuKey),
  );
  const canSee = menuKey => roleMenus.includes(menuKey);

  const handleMenuPress = item => {
    if (DIRECT_ROUTES.has(item.routeName)) {
      navigation?.navigate?.(item.routeName);
      return;
    }
    Alert.alert(item.label, `${item.label} screen is coming soon.`);
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <BackHeader navigation={navigation} title="More Options" />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
    

          {/* Quick Stats */}
          <View style={styles.statsContainer}>
            {canSee('Monitoring') && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigation?.navigate?.('Alerts')}
              style={styles.statCard}
            >
              <MaterialCommunityIcons
                name="bell-outline"
                size={22}
                color="#DC2626"
              />
              <Text style={styles.statValue}>4</Text>
              <Text style={styles.statLabel}>Alerts</Text>
            </TouchableOpacity>
            )}

            {canSee('MaintenancePurchase') && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigation?.navigate?.('Maintenance')}
              style={styles.statCard}
            >
              <MaterialCommunityIcons
                name="wrench-outline"
                size={22}
                color="#7C3AED"
              />
              <Text style={styles.statValue}>2</Text>
              <Text style={styles.statLabel}>Maintenance</Text>
            </TouchableOpacity>
            )}

            {canSee('Compliance') && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigation?.navigate?.('Compliance')}
              style={styles.statCard}
            >
              <MaterialCommunityIcons
                name="file-check-outline"
                size={22}
                color="#2563EB"
              />
              <Text style={styles.statValue}>3</Text>
              <Text style={styles.statLabel}>Pending</Text>
            </TouchableOpacity>
            )}
          </View>

          {/* Menu List */}
          <View style={styles.listSection}>
            {visibleItems.map(item => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.78}
                onPress={() => handleMenuPress(item)}
                style={styles.menuCard}
              >
                <LinearGradient
                  colors={['#FFFFFF', '#F8FAFC']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.cardGradient}
                >
                  <View style={styles.cardContent}>
                    <View
                      style={[
                        styles.iconContainer,
                        { backgroundColor: item.bgColor },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={item.icon}
                        size={24}
                        color={item.color}
                      />
                      {item.badge ? (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>{item.badge}</Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.textContent}>
                      <Text style={styles.label} numberOfLines={1}>
                        {item.label}
                      </Text>
                      <Text style={styles.description} numberOfLines={1}>
                        {item.description}
                      </Text>
                    </View>

                    <MaterialCommunityIcons
                      name="chevron-right"
                      size={22}
                      color="#94A3B8"
                    />
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            ))}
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
    paddingTop: 14,
    paddingBottom: 24,
  },
  heroCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  heroTextWrap: {
    flex: 1,
  },
  heroTitle: {
    fontSize: FontSize.lg || 18,
    fontFamily: FontFamily.bold,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroSubtitle: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.regular,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 3,
    lineHeight: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 4,
    elevation: 1,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  statValue: {
    fontSize: FontSize.lg || 18,
    fontFamily: FontFamily.bold,
    fontWeight: '800',
    color: '#0F172A',
  },
  statLabel: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.regular,
    color: '#64748B',
  },
  listSection: {
    gap: 10,
  },
  menuCard: {
    borderRadius: 14,
    overflow: 'hidden',
    elevation: 1,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  cardGradient: {
    padding: 13,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#DC2626',
    borderRadius: 10,
    minWidth: 19,
    height: 19,
    paddingHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 10,
    fontFamily: FontFamily.bold,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  textContent: {
    flex: 1,
  },
  label: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.semiBold,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  description: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.regular,
    color: '#64748B',
  },
});

export default MoreScreen;
