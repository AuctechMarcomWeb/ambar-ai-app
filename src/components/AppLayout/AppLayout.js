import React from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import Colors from '../../themes/colors';

/**
 * Screen wrapper: status-bar safe area on top and (by default) a spacer at the
 * bottom so content never sits under the Android nav bar / iPhone home
 * indicator (the app is edge-to-edge).
 * Pass bottomInset={false} when the screen handles the bottom itself
 * (e.g. a sticky footer that adds the inset).
 */
const AppLayout = ({
  children,
  statusBarColor,
  barStyle = 'light-content',
  bottomInset = true,
  bottomColor = Colors.background,
}) => {
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView
      edges={['top']}
      style={[
        styles.container,
        { backgroundColor: statusBarColor || Colors.primaryDark || '#071930' },
      ]}
    >
      <StatusBar
        backgroundColor={statusBarColor || Colors.primaryDark || '#071930'}
        barStyle={barStyle}
      />
      {children}
      {bottomInset && insets.bottom > 0 ? (
        <View style={{ height: insets.bottom, backgroundColor: bottomColor }} />
      ) : null}
    </SafeAreaView>
  );
};

export default AppLayout;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
