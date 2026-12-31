import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useSelector } from 'react-redux';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../common/LinearGradient';
import Svg, { Path, Polygon } from 'react-native-svg';

import { FontFamily, FontSize } from '../../themes/typography';
import colors from '../../themes/colors';
import {
  ELEVATED_ROLES,
  HOME_ROUTE,
  ROLE,
  ROLE_LABEL,
  normalizeRole,
} from '../../utils/workflow';
import { getPrimaryRole } from '../../config/roles';
import { ROLE_MENUS } from '../../config/menuConfig';
import AppLayout from '../AppLayout/AppLayout';

// Drawer entries are mapped to screens that actually exist in AuthStack.
// Nested screens (Compliance / Alerts / Maintenance) live inside the "More" stack.
const MENU_ITEMS = [
  {
    key: 'Dashboard',
    label: 'Dashboard',
    icon: 'view-dashboard-outline',
    activeIcon: 'view-dashboard',
    home: true,
    menuKey: 'Dashboard',
    tint: colors.successBg,
    accent: colors.primary,
  },
  {
    // Driver: own trip history (list → details)
    key: 'DriverMyTrips',
    label: 'My Trips',
    icon: 'truck-delivery-outline',
    activeIcon: 'truck-delivery',
    route: 'DriverMyTrips',
    activeNames: ['DriverMyTrips', 'DriverMyTripDetails'],
    roles: [ROLE.DRIVER_TRANSPORTER],
    tint: colors.infoBg,
    accent: colors.info,
  },
  {
    key: 'VehicleWorkflow',
    label: 'Vehicle Workflow',
    icon: 'transit-connection-variant',
    route: 'VehicleWorkflow',
    menuKey: 'Transport',
    roles: [...ELEVATED_ROLES, ROLE.TM, ROLE.DM, ROLE.UM, ROLE.AC],
    tint: colors.successBg,
    accent: colors.primary,
  },
  {
    key: 'VehicleEntry',
    label: 'Gate Entry',
    icon: 'login-variant',
    route: 'VehicleEntry',
    menuKey: 'Transport',
    roles: [ROLE.GATE, ...ELEVATED_ROLES],
    tint: colors.successBg,
    accent: colors.success,
  },
  {
    key: 'VehicleExit',
    label: 'Gate Exit',
    icon: 'logout-variant',
    route: 'VehicleExit',
    menuKey: 'Transport',
    roles: [ROLE.GATE, ...ELEVATED_ROLES],
    tint: colors.warningBg,
    accent: colors.warning,
  },
  {
    // Gate: add a customer / supplier that is not in the list
    key: 'PartyMaster',
    label: 'Customer & Supplier',
    icon: 'account-group-outline',
    route: 'PartyMaster',
    menuKey: 'Transport',
    roles: [ROLE.GATE, ROLE.FLEET_CONTROLLER, ROLE.SUPERADMIN, ROLE.ADMIN],
    tint: colors.infoBg,
    accent: colors.info,
  },
  // {
  //   key: 'VisitorLog',
  //   label: 'Visitor Log',
  //   icon: 'car-side',
  //   route: 'VisitorLog',
  //   menuKey: 'Transport',
  //   roles: [ROLE.GATE, ...ELEVATED_ROLES],
  //   tint: colors.infoBg,
  //   accent: colors.info,
  // },
  {
    key: 'LiveTrips',
    label: 'Live Trips',
    icon: 'map-marker-path',
    route: 'LiveTrips',
    menuKey: 'Transport',
    roles: [...ELEVATED_ROLES, ROLE.TM, ROLE.DM, ROLE.UM, ROLE.AC],
    tint: colors.primaryBg,
    accent: colors.accent,
  },
  {
    key: 'BillingInvoice',
    label: 'Billing & Invoice',
    icon: 'receipt',
    route: 'BillingInvoice',
    roles: [ROLE.AC, ...ELEVATED_ROLES],
    tint: colors.successBg,
    accent: colors.success,
  },
  {
    key: 'UnitMaster',
    label: 'Unit Master',
    icon: 'scale-balance',
    route: 'UnitMaster',
    roles: [ROLE.SUPERADMIN, ROLE.ADMIN],
    tint: colors.successBg,
    accent: colors.primary,
  },
  // {
  //   key: 'Tasks',
  //   label: 'Work Management',
  //   icon: 'clipboard-text-outline',
  //   activeIcon: 'clipboard-text',
  //   route: 'Tasks',
  //   // Role restriction ab menuConfig ROLE_MENUS se aayegi (WorkManagement)
  //   menuKey: 'WorkManagement',
  //   tint: colors.infoBg,
  //   accent: colors.info,
  // },

  // {
  //   key: 'Compliance',
  //   label: 'Compliance',
  //   icon: 'file-check-outline',
  //   activeIcon: 'file-check',
  //   route: 'More',
  //   params: { screen: 'Compliance' },
  //   menuKey: 'Compliance',
  //   activeNames: ['Compliance', 'ComplianceList', 'ComplianceDetails'],
  //   tint: colors.infoBg,
  //   accent: colors.info,
  // },
  // {
  //   key: 'Alerts',
  //   label: 'Alerts',
  //   icon: 'bell-alert-outline',
  //   activeIcon: 'bell-alert',
  //   route: 'More',
  //   params: { screen: 'Alerts' },
  //   menuKey: 'Monitoring',
  //   activeNames: ['Alerts', 'AlertsList', 'AlertDetails'],
  //   tint: colors.dangerBg,
  //   accent: colors.danger,
  // },

  // {
  //   key: 'AIAssistant',
  //   label: 'Ask Amber AI',
  //   icon: 'robot-happy-outline',
  //   route: 'AIAssistant',
  //   menuKey: 'ReportsAI',
  //   tint: colors.primaryBg,
  //   accent: colors.accent,
  // },
  // {
  //   key: 'Settings',
  //   label: 'Settings',
  //   icon: 'cog-outline',
  //   activeIcon: 'cog',
  //   route: 'Settings',
  //   tint: colors.successBg,
  //   accent: colors.success,
  // },
];

// Deepest active route name from the nested drawer → stack state.
const getActiveRouteName = state => {
  if (!state) return '';
  const index = state.index ?? 0;
  const route = state.routes?.[index];
  if (!route) return '';
  if (route.state) {
    return getActiveRouteName(route.state) || route.name;
  }
  return route.name;
};

const Sidebar = ({ navigation }) => {
  const state = useSelector(s => s.user || {});
  const user = state.user || state.profile || {};

  const role = normalizeRole(getPrimaryRole(user) || state.role);
  const homeRoute = HOME_ROUTE[role] || 'Dashboard';
  const userName =
    user?.name || user?.fullName || user?.username || 'Admin User';
  const roleLabel = ROLE_LABEL[role] || user?.role || 'Admin';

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

  // Menus = menuConfig ROLE_MENUS (per role) + item-specific roles.
  // An item with menuKey is shown only when that menu is allowed for the role.
  const roleMenus = ROLE_MENUS[role] || [];
  const menus = useMemo(
    () =>
      MENU_ITEMS.filter(
        menu =>
          (!menu.menuKey || roleMenus.includes(menu.menuKey)) &&
          (!menu.roles || menu.roles.includes(role)),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [role, roleMenus.join(',')],
  );

  const activeRoute = getActiveRouteName(navigation?.getState?.());

  const isMenuActive = menu => {
    const routes = menu.activeNames || [menu.home ? homeRoute : menu.route];
    return routes.includes(activeRoute);
  };

  const handleMenuPress = menu => {
    const screen = menu.home ? homeRoute : menu.route;
    if (!screen) return;

    navigation?.navigate?.('AuthStack', {
      screen,
      ...(menu.params ? { params: menu.params } : {}),
    });
    navigation?.closeDrawer?.();
  };

  return (
    <AppLayout>
      <View style={styles.mainContainer}>
        {/* Header – same navy gradient as the dashboard header */}
        <LinearGradient
          colors={colors.gradients.navy}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerGlow} />

          <View style={styles.headerTop}>
            <View style={styles.brandRow}>
              <View style={styles.logoMarkBox}>
                <Svg width={24} height={20} viewBox="0 0 120 96">
                  <Path
                    d="M58 8 L20 84 L38 84 L62 34 L76 62 L92 54 L66 8 Z"
                    fill={colors.white}
                  />
                  <Path
                    d="M16 86 C36 62, 68 48, 102 52 L96 66 C68 62, 42 72, 24 88 Z"
                    fill={colors.primary}
                  />
                  <Polygon
                    points="76,68 98,64 104,78 82,78"
                    fill={colors.gold}
                  />
                </Svg>
              </View>

              <View style={styles.brandTextGroup}>
                <Text style={styles.brandTitle}>
                  Amber <Text style={styles.brandAI}>AI</Text>
                </Text>
                <Text style={styles.brandSubtitle} numberOfLines={1}>
                  Operations Control Center
                </Text>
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
        </LinearGradient>

        {/* Menu list */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>NAVIGATION</Text>
            <View style={styles.sectionLine} />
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
                      colors={colors.gradients.green}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.menuItem, styles.activeMenuItem]}
                    >
                      <View style={styles.activeMenuIconContainer}>
                        <MaterialCommunityIcons
                          name={menu.activeIcon || menu.icon}
                          size={20}
                          color={colors.white}
                        />
                      </View>

                      <Text style={styles.activeMenuText} numberOfLines={1}>
                        {menu.label}
                      </Text>

                      <MaterialCommunityIcons
                        name="chevron-right"
                        size={18}
                        color={colors.white}
                      />
                    </LinearGradient>
                  ) : (
                    <View style={[styles.menuItem, styles.inactiveMenuItem]}>
                      <View
                        style={[
                          styles.menuIconContainer,
                          { backgroundColor: menu.tint || colors.successBg },
                        ]}
                      >
                        <MaterialCommunityIcons
                          name={menu.icon}
                          size={20}
                          color={menu.accent || colors.primary}
                        />
                      </View>

                      <Text style={styles.menuText} numberOfLines={1}>
                        {menu.label}
                      </Text>

                      <MaterialCommunityIcons
                        name="chevron-right"
                        size={17}
                        color={colors.textMuted}
                      />
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            );
          })}
        </ScrollView>

        <View style={styles.poweredByFooter}>
          <Text style={styles.poweredByText}>
            Powered by <Text style={styles.poweredByBrand}>corecace</Text>
          </Text>
        </View>
      </View>
    </AppLayout>
  );
};

export default Sidebar;

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 0,
    // borderBottomLeftRadius: 20,
    // borderBottomRightRadius: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  headerGlow: {
    position: 'absolute',
    right: -30,
    top: -14,
    width: 140,
    height: 110,
    borderRadius: 70,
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
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  brandTextGroup: {
    flexShrink: 1,
  },
  brandTitle: {
    fontSize: FontSize?.lg || 18,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.white,
    lineHeight: 21,
  },
  brandAI: {
    color: colors.primary,
  },
  brandSubtitle: {
    fontSize: 10,
    fontFamily: FontFamily?.regular,
    color: 'rgba(255, 255, 255, 0.78)',
    marginTop: 1,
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
    fontFamily: FontFamily?.bold,
    fontWeight: '800',
    color: colors.white,
  },
  userInfo: {
    flex: 1,
    marginRight: 8,
  },
  userName: {
    fontSize: FontSize?.sm || 12,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '700',
    color: colors.white,
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  userRole: {
    fontSize: 11,
    fontFamily: FontFamily?.medium,
    color: colors.gold,
    fontWeight: '600',
    marginLeft: 5,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
    marginRight: 5,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.success,
  },
  scrollView: {
    flex: 1,
    backgroundColor: colors.background,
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
    fontSize: 10.5,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 1,
  },
  sectionLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.inputBorder,
    marginHorizontal: 8,
  },
  menuWrapper: {
    marginBottom: 9,
  },
  menuTouch: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
  },
  inactiveMenuItem: {
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    elevation: 1,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
  },
  activeMenuItem: {
    elevation: 3,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.28,
    shadowRadius: 4,
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  activeMenuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  menuText: {
    flex: 1,
    fontSize: FontSize?.sm || 12,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.TitleColor,
    marginRight: 8,
  },
  activeMenuText: {
    flex: 1,
    fontSize: FontSize?.sm || 12,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.white,
    marginRight: 8,
  },
  bottomCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginTop: 12,
    backgroundColor: colors.cardColor,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  bottomLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bottomInfoText: {
    fontSize: 11.5,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.textSecondary,
    marginLeft: 10,
  },
  versionText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.secondary,
    backgroundColor: colors.cardColorLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  poweredByFooter: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.neutral.border,
  },
  poweredByText: {
    fontSize: 11.5,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
  },
  poweredByBrand: {
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.primary2,
  },
});
