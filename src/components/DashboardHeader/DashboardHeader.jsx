import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Svg, { Path, Polygon } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';

import Colors from '../../themes/colors';
import { FontFamily, FontSize } from '../../themes/typography';
import { SafeAreaView } from 'react-native-safe-area-context';

const DashboardHeader = ({
  unreadCount = 1,
  onSearchPress,
  onNotificationPress,
  onProfilePress,
}) => {
  const navigation = useNavigation();

  const handleMenuPress = () => {
    if (navigation?.openDrawer) {
      navigation.openDrawer();
    }
  };
  return (
    <SafeAreaView style={styles.header}>
      <View style={styles.leftSection}>
        <TouchableOpacity
          style={styles.iconBtn}
          activeOpacity={0.75}
          onPress={handleMenuPress}
          accessibilityLabel="Open menu"
        >
          <MaterialCommunityIcons
            name="menu"
            size={25}
            color={Colors.white || '#FFFFFF'}
          />
        </TouchableOpacity>

        <View style={styles.brandBlock}>
          <View style={styles.brandTopRow}>
            <Svg width={28} height={22} viewBox="0 0 120 96">
              <Path
                d="M58 8 L20 84 L38 84 L62 34 L76 62 L92 54 L66 8 Z"
                fill={Colors.white || '#FFFFFF'}
              />
              <Path
                d="M16 86 C36 62, 68 48, 102 52 L96 66 C68 62, 42 72, 24 88 Z"
                fill={Colors.primary || '#FF7A00'}
              />
              <Polygon
                points="76,68 98,64 104,78 82,78"
                fill={Colors.gold || '#FBBF24'}
              />
            </Svg>
            <Text style={styles.brandTitle}>
              Amber <Text style={styles.brandAI}>AI</Text>
            </Text>
          </View>
          <Text style={styles.brandSub} numberOfLines={1}>
            Operations Control Center
          </Text>
        </View>
      </View>

      <View style={styles.rightSection}>
        <TouchableOpacity
          style={styles.iconBtn}
          activeOpacity={0.75}
          onPress={onNotificationPress}
          accessibilityLabel="Notifications"
        >
          <MaterialCommunityIcons
            name="bell-outline"
            size={22}
            color={Colors.white || '#FFFFFF'}
          />
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.profileBtn}
          activeOpacity={0.75}
          onPress={onProfilePress}
          accessibilityLabel="Profile"
        >
          <MaterialCommunityIcons name="account" size={22} color="#0A2240" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: 'transparent',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 2,
    position: 'relative',
  },
  brandBlock: {
    marginLeft: 8,
    flexShrink: 1,
  },
  brandTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: FontSize?.lg || 20,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: Colors.white || '#FFFFFF',
    marginLeft: 6,
  },
  brandAI: {
    color: Colors.primary || '#FF7A00',
  },
  brandSub: {
    fontSize: 10.5,
    fontFamily: FontFamily?.regular || undefined,
    color: 'rgba(255, 255, 255, 0.78)',
    marginTop: -1,
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#071930',
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  profileBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
  },
});

export default DashboardHeader;
