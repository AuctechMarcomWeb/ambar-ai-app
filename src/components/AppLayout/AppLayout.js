import React from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Colors from '../../themes/colors';

const AppLayout = ({
  children,
  statusBarColor,
  barStyle = 'light-content',
}) => {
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
    </SafeAreaView>
  );
};

export default AppLayout;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
