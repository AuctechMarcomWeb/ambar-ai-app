import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useDispatch } from 'react-redux';

import Colors from '../../themes/colors';
import DashboardHeader from '../DashboardHeader/DashboardHeader';
import BottomNav from '../BottomNav/BottomNav';
import AppLayout from '../AppLayout/AppLayout';
import BackHeader from '../BackHeader/BackHeader';
import useWorkflow from '../../hooks/useWorkflow';
import { checkEscalations } from '../../redux/slice/workflowSlice';
import { navigateTo } from '../../navigation/navigationRef';

// Dashboard layout: navy header with live bell count, scroll body, role-based bottom nav.
// `overlay`: floats over the scroll body, just above the bottom nav (e.g. the AI button).
export const DashboardShell = ({ navigation, active, children, onRefresh, overlay }) => {
  const { myNotifications } = useWorkflow();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient colors={Colors.gradients.navy} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.header}>
        <DashboardHeader
          unreadCount={myNotifications.length}
          onNotificationPress={() => {
            navigation?.navigate?.('Notifications');
            navigateTo('Notifications');
          }}
          onProfilePress={() => navigation?.navigate?.('ProfileScreen')}
        />
      </LinearGradient>
      <View style={styles.root}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.scroll, overlay ? styles.scrollOverlay : null]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[Colors.primary]} />}
        >
          {children}
        </ScrollView>
        {overlay}
      </View>
      <BottomNav active={active} />
    </View>
  );
};

// Inner screen layout with back header.
export const SubShell = ({ navigation, title, children, rightIcon, onRightPress, scroll = true }) => (
  <AppLayout>
    <BackHeader navigation={navigation} title={title} rightIcon={rightIcon} onRightPress={onRightPress} />
    <View style={styles.root}>
      {scroll ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {children}
        </ScrollView>
      ) : (
        children
      )}
    </View>
  </AppLayout>
);

// Invisible: checks gate-wait escalations every 20s while logged in.
export const WorkflowTicker = () => {
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(checkEscalations());
    const t = setInterval(() => dispatch(checkEscalations()), 20000);
    return () => clearInterval(t);
  }, [dispatch]);
  return null;
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: { zIndex: 10, elevation: 4 },
  scroll: { padding: 14, paddingBottom: 28 },
  scrollOverlay: { paddingBottom: 96 }, // room so the floating button never hides the last card
});
