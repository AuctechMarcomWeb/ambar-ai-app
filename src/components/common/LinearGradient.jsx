/**
 * Drop-in replacement for `react-native-linear-gradient`.
 *
 * Why: on iOS (new architecture) the native gradient view shrinks its own frame by
 * its padding, so a gradient box with padding looks inset and clips its children.
 * Here a normal View takes the whole style (padding, layout, radius) and the
 * gradient is drawn behind the children as an absolute-fill layer without padding.
 * Same props as the library: colors, start, end, locations, useAngle, angle, angleCenter.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import NativeLinearGradient from 'react-native-linear-gradient';

const RADIUS_KEYS = [
  'borderRadius',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
  'borderTopStartRadius',
  'borderTopEndRadius',
  'borderBottomStartRadius',
  'borderBottomEndRadius',
];

const LinearGradient = ({
  colors,
  start,
  end,
  locations,
  useAngle,
  angle,
  angleCenter,
  style,
  children,
  ...rest
}) => {
  const flat = StyleSheet.flatten(style) || {};
  const radius = {};
  RADIUS_KEYS.forEach(k => {
    if (flat[k] != null) radius[k] = flat[k];
  });

  return (
    <View style={style} {...rest}>
      <NativeLinearGradient
        pointerEvents="none"
        colors={colors}
        start={start}
        end={end}
        locations={locations}
        useAngle={useAngle}
        angle={angle}
        angleCenter={angleCenter}
        style={[StyleSheet.absoluteFill, radius]}
      />
      {children}
    </View>
  );
};

export default LinearGradient;
