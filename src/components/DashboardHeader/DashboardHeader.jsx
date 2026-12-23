import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import { Text } from '../ScaledText/ScaledText';
import { useSelector } from 'react-redux';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Svg, { Path, Polygon } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Colors from '../../themes/colors';
import { FontFamily, FontSize } from '../../themes/typography';
import { getUserAvatarUri, isValidImageUri } from '../../utils/avatar';

const DashboardHeader = ({
  // Kept for backward compatibility; the bell always shows the live server count
  unreadCount: _legacyUnreadCount,
  onSearchPress,
  onNotificationPress,
  onProfilePress,
  profilePhoto,
}) => {
  const navigation = useNavigation();
  const user = useSelector(
    state => state.user?.user || state.user?.profile || {},
  );
  const unreadCount = useSelector(state => state.notifications?.unreadCount || 0);
  const [photoFailed, setPhotoFailed] = useState(false);

  const avatarUri =
    (profilePhoto && isValidImageUri(profilePhoto) ? profilePhoto : null) ||
    getUserAvatarUri(user);
  const showAvatar = !!avatarUri && !photoFailed;

  const handleMenuPress = () => {
    if (navigation?.openDrawer) {
      navigation.openDrawer();
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.header}>
      <View style={styles.leftSection}>
        <TouchableOpacity
          style={styles.iconBtn}
          activeOpacity={0.75}
          onPress={handleMenuPress}
          accessibilityLabel="Open menu"
        >
          <MaterialCommunityIcons
            name="menu"
            size={24}
            color={Colors.white || '#FFFFFF'}
          />
        </TouchableOpacity>

        <View style={styles.brandBlock}>
          <View style={styles.brandTopRow}>
            <Svg width={24} height={20} viewBox="0 0 120 96">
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
            size={21}
            color={Colors.white || '#FFFFFF'}
          />
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.profileBtn}
          activeOpacity={0.75}
          onPress={onProfilePress}
          accessibilityLabel="Profile"
        >
          {showAvatar ? (
            <Image
              source={{ uri: avatarUri }}
              style={styles.profileImage}
              onError={() => setPhotoFailed(true)}
            />
          ) : (
            <MaterialCommunityIcons name="account" size={20} color="#0A2240" />
          )}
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
    paddingHorizontal: 10,
    paddingVertical: 16,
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
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  brandBlock: {
    marginLeft: 4,
    flexShrink: 1,
  },
  brandTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: Colors.white || '#FFFFFF',
    marginLeft: 5,
    lineHeight: 22,
  },
  brandAI: {
    color: Colors.primary || '#FF7A00',
  },
  brandSub: {
    fontSize: 10,
    fontFamily: FontFamily?.regular || undefined,
    color: 'rgba(255, 255, 255, 0.78)',
    marginTop: -2,
    lineHeight: 13,
  },
  badge: {
    position: 'absolute',
    top: 3,
    right: 3,
    minWidth: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#071930',
  },
  badgeText: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  profileBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
    overflow: 'hidden',
  },
  profileImage: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
});

export default DashboardHeader;