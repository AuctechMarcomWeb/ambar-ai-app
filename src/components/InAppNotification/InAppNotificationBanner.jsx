import React, { useCallback, useEffect, useRef } from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../themes/colors';
import { FontFamily } from '../../themes/typography';
import {
  hideBanner,
  markNotificationRead,
} from '../../redux/slice/notificationSlice';
import { navigationRef } from '../../navigation/navigationRef';
import { getPrimaryRole } from '../../config/roles';
import { ROLE, normalizeRole } from '../../utils/workflow';

const VISIBLE_MS = 4500;
const HIDDEN_Y = -220;

/**
 * Top drop-down banner for a push that arrives while the app is open
 * (Android does not show those in the tray). Tap → Notifications screen,
 * swipe up or ✕ → dismiss, auto-hides after a few seconds.
 */
const InAppNotificationBanner = () => {
  const banner = useSelector(state => state.notifications?.banner);
  const isDriver = useSelector(
    s =>
      normalizeRole(getPrimaryRole(s.user?.user || s.user?.profile)) ===
      ROLE.DRIVER,
  );
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(HIDDEN_Y)).current;
  const timer = useRef(null);

  const dismiss = useCallback(() => {
    clearTimeout(timer.current);
    Animated.timing(translateY, {
      toValue: HIDDEN_Y,
      duration: 220,
      useNativeDriver: true,
    }).start(() => dispatch(hideBanner()));
  }, [dispatch, translateY]);

  useEffect(() => {
    if (!banner) return undefined;
    translateY.setValue(HIDDEN_Y);
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      friction: 8,
      tension: 70,
    }).start();
    clearTimeout(timer.current);
    timer.current = setTimeout(dismiss, VISIBLE_MS);
    return () => clearTimeout(timer.current);
  }, [banner, dismiss, translateY]);

  // Swipe up to dismiss
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6,
      onPanResponderMove: (_, g) => {
        if (g.dy < 0) translateY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy < -30) {
          dismiss();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  if (!banner) return null;

  const handlePress = () => {
    if (banner.id) dispatch(markNotificationRead(banner.id));
    dismiss();
    if (navigationRef.isReady()) {
      try {
        // Driver: trip update → that trip's timeline
        if (isDriver && banner.tripId) {
          navigationRef.navigate('DriverTripTimeline', {
            tripId: banner.tripId,
          });
        } else {
          navigationRef.navigate('Notifications');
        }
      } catch (error) {
        console.warn('Open notifications failed:', error?.message);
      }
    }
  };

  const urgent = banner.priority === 'URGENT' || banner.priority === 'HIGH';

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.wrap,
        { paddingTop: insets.top + 8, transform: [{ translateY }] },
      ]}
      pointerEvents="box-none"
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={handlePress}
        style={styles.card}
      >
        <View style={[styles.icon, urgent && styles.iconUrgent]}>
          <Icon
            name={urgent ? 'bell-alert-outline' : 'bell-outline'}
            size={20}
            color={
              urgent ? colors.danger || '#E53935' : colors.primary || '#1E9E3A'
            }
          />
        </View>

        <View style={styles.body}>
          <Text style={styles.app}>Amber AI · now</Text>
          {!!banner.title && (
            <Text style={styles.title} numberOfLines={1}>
              {banner.title}
            </Text>
          )}
          {!!banner.body && (
            <Text style={styles.text} numberOfLines={2}>
              {banner.body}
            </Text>
          )}
        </View>

        <TouchableOpacity
          onPress={dismiss}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel="Dismiss notification"
        >
          <Icon name="close" size={18} color={colors.textMuted || '#94A3B8'} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 10,
    zIndex: 9999,
    elevation: 9999,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 12,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.successBg || 'rgba(30,158,58,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  iconUrgent: {
    backgroundColor: colors.dangerBg || 'rgba(229,57,53,0.12)',
  },
  body: {
    flex: 1,
    marginRight: 8,
  },
  app: {
    fontSize: 10,
    color: colors.textMuted || '#94A3B8',
    fontWeight: '600',
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    fontFamily: FontFamily?.semiBold || undefined,
    color: colors.TitleColor || '#111A3A',
    marginTop: 2,
  },
  text: {
    fontSize: 12.5,
    color: colors.textSecondary || '#64748B',
    marginTop: 2,
    lineHeight: 17,
  },
});

export default InAppNotificationBanner;
