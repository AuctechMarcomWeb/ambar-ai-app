import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Platform,
} from 'react-native';
import { useSelector } from 'react-redux';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path, Polygon } from 'react-native-svg';

import { FontFamily, FontSize } from '../../themes/typography';
import colors from '../../themes/colors';
import AppLayout from '../AppLayout/AppLayout';

const PRIMARY_ORANGE = colors?.primary || '#FF7A00';
const DARK_NAVY = ['#061426', '#0A2240', '#123663'];

const Sidebar = ({ navigation }) => {
  const { user } = useSelector(state => state.user || {});
  const [expandedMenu, setExpandedMenu] = useState(null);

  const userRole = user?.role || 'Admin';
  const userName = user?.name || 'Admin User';

  const initials = useMemo(() => {
    const parts = String(userName || 'A')
      .trim()
      .split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return String(userName || 'A')
      .slice(0, 2)
      .toUpperCase();
  }, [userName]);

  const allMenus = [
    { key: 'Dashboard', label: 'Dashboard', icon: 'view-dashboard' },
    { key: 'Packaging', label: 'Packaging', icon: 'package-variant' },
    { key: 'PrintingPress', label: 'Printing Press', icon: 'printer' },
    { key: 'Construction', label: 'Construction', icon: 'hard-hat' },
    { key: 'VehicleWorkflow', label: 'Transport Workflow', icon: 'truck' },
    { key: 'LiveTrips', label: 'Live Trips', icon: 'map-marker-path' },
    { key: 'VisitorLog', label: 'Visitor Log', icon: 'car-side' },
    { key: 'Compliance', label: 'Compliance', icon: 'file-check' },
    { key: 'Alerts', label: 'Alerts', icon: 'bell-alert' },
    { key: 'Reports', label: 'Reports', icon: 'chart-line' },
    { key: 'Maintenance', label: 'Maintenance', icon: 'wrench' },
    { key: 'Settings', label: 'Settings', icon: 'cog' },
  ];

  const menus = allMenus;
  const currentRoute =
    navigation?.getState?.()?.routes?.[navigation?.getState?.()?.index]?.name;

  const handleMenuPress = menu => {
    navigation?.navigate?.('AuthStack', { screen: menu.key });
    navigation?.closeDrawer?.();
    setExpandedMenu(null);
  };

  const isMenuActive = menu => {
    return currentRoute === menu.key;
  };

  return (
    <AppLayout>
      <View style={styles.mainContainer}>
        <StatusBar backgroundColor="#061426" barStyle="light-content" />

        {/* Header with AMBER Logo */}
        <LinearGradient
          colors={DARK_NAVY}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerAmberGlow} />

          <View style={styles.headerTop}>
            <View style={styles.brandRow}>
              <View style={styles.logoMarkBox}>
                <Svg width={28} height={22} viewBox="0 0 120 96">
                  <Path
                    d="M58 8 L20 84 L38 84 L62 34 L76 62 L92 54 L66 8 Z"
                    fill={colors?.white || '#FFFFFF'}
                  />
                  <Path
                    d="M16 86 C36 62, 68 48, 102 52 L96 66 C68 62, 42 72, 24 88 Z"
                    fill={PRIMARY_ORANGE}
                  />
                  <Polygon
                    points="76,68 98,64 104,78 82,78"
                    fill={colors?.gold || '#FBBF24'}
                  />
                </Svg>
              </View>

              <View style={styles.brandTextGroup}>
                <Text style={styles.brandTitle}>Amber</Text>
                <Text style={styles.brandSubtitle}>Operations Control</Text>
              </View>
            </View>

            {navigation?.closeDrawer && (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => navigation.closeDrawer()}
                style={styles.closeBtn}
                accessibilityLabel="Close menu"
              >
                <MaterialCommunityIcons
                  name="close"
                  size={18}
                  color="rgba(255, 255, 255, 0.85)"
                />
              </TouchableOpacity>
            )}
          </View>

          {/* User Card */}
          {/* <View style={styles.userCard}>
          <LinearGradient
            colors={['#FF8A1E', '#EE6C00']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.userAvatar}
          >
            <Text style={styles.avatarInitials}>{initials}</Text>
          </LinearGradient>

          <View style={styles.userInfo}>
            <Text style={styles.userName} numberOfLines={1}>
              {userName}
            </Text>
            <View style={styles.roleRow}>
              <MaterialCommunityIcons
                name="badge-account-outline"
                size={13}
                color="#FDBA74"
              />
              <Text style={styles.userRole} numberOfLines={1}>
                {userRole}
              </Text>
            </View>
          </View>

          <View style={styles.statusPill}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>Online</Text>
          </View>
        </View> */}
        </LinearGradient>

        {/* Menu List */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>NAVIGATION</Text>
            <View style={styles.sectionLine} />
            {/* <Text style={styles.menuCount}>{menus.length}</Text> */}
          </View>

          {menus.map(menu => {
            const isActive = isMenuActive(menu);

            return (
              <View key={menu.key} style={styles.menuWrapper}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => handleMenuPress(menu)}
                  style={styles.menuTouch}
                >
                  {isActive ? (
                    <LinearGradient
                      colors={['#FF8A1E', PRIMARY_ORANGE, '#EA580C']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.menuItem, styles.activeMenuItem]}
                    >
                      <View style={styles.activeMenuIconContainer}>
                        <MaterialCommunityIcons
                          name={menu.icon || 'circle-outline'}
                          size={20}
                          color="#FFFFFF"
                        />
                      </View>

                      <Text style={styles.activeMenuText} numberOfLines={1}>
                        {menu.label || menu.key}
                      </Text>

                      <View style={styles.activePillBadge}>
                        <View style={styles.activeDot} />
                      </View>
                    </LinearGradient>
                  ) : (
                    <View style={[styles.menuItem, styles.inactiveMenuItem]}>
                      <View style={styles.menuIconContainer}>
                        <MaterialCommunityIcons
                          name={menu.icon || 'circle-outline'}
                          size={20}
                          color={PRIMARY_ORANGE}
                        />
                      </View>

                      <Text style={styles.menuText} numberOfLines={1}>
                        {menu.label || menu.key}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            );
          })}

          {/* Footer */}
          <View style={styles.bottomCard}>
            <View style={styles.bottomLeft}>
              <MaterialCommunityIcons
                name="robot-happy-outline"
                size={18}
                color={PRIMARY_ORANGE}
              />
              <Text style={styles.bottomInfoText}>AucWin • Control Suite</Text>
            </View>
            <Text style={styles.versionText}>v1.0</Text>
          </View>
        </ScrollView>
      </View>
    </AppLayout>
  );
};

export default Sidebar;

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#EEF3F8',
  },
  header: {
    paddingHorizontal: 14,
    paddingTop: Platform.OS === 'android' ? 14 : 18,
    paddingBottom: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  headerAmberGlow: {
    position: 'absolute',
    right: -28,
    top: -12,
    width: 140,
    height: 110,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 122, 0, 0.22)',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  logoMarkBox: {
    width: 40,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  brandTextGroup: {
    flexShrink: 1,
  },
  brandTitle: {
    fontSize: FontSize?.xl || 20,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  brandSubtitle: {
    fontSize: 11,
    fontFamily: FontFamily?.regular || undefined,
    color: 'rgba(255, 255, 255, 0.78)',
    marginTop: 2,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 14,
  },
  userAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarInitials: {
    fontSize: 13,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  userInfo: {
    flex: 1,
    marginRight: 8,
  },
  userName: {
    fontSize: FontSize?.sm || 14,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  userRole: {
    fontSize: 11.5,
    fontFamily: FontFamily?.medium || undefined,
    color: '#FDBA74',
    fontWeight: '600',
    marginLeft: 5,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
    marginRight: 5,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#15803D',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#EEF3F8',
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 1,
  },
  sectionLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#CBD5E1',
    marginHorizontal: 8,
  },
  menuCount: {
    fontSize: 11,
    fontWeight: '700',
    color: PRIMARY_ORANGE,
    backgroundColor: '#FFF2E8',
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 999,
  },
  menuWrapper: {
    marginBottom: 10,
  },
  menuTouch: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  inactiveMenuItem: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 1,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
  },
  activeMenuItem: {
    elevation: 3,
    shadowColor: PRIMARY_ORANGE,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#FFF2E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    flexShrink: 0,
  },
  activeMenuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    flexShrink: 0,
  },
  menuText: {
    flex: 1,
    fontSize: FontSize?.sm || 14,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: '#0F172A',
    marginRight: 10,
  },
  activeMenuText: {
    flex: 1,
    fontSize: FontSize?.sm || 14,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: '#FFFFFF',
    marginRight: 10,
  },
  activePillBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FFFFFF',
  },
  bottomCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginTop: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  bottomLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bottomInfoText: {
    fontSize: 12,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: '#334155',
    marginLeft: 10,
  },
  versionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
});
