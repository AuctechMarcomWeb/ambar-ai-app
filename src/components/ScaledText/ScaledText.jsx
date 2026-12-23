// Text for dashboards: follows the phone's font size setting, but grows at most
// MAX_FONT_SCALE× so tiles, bars and headers keep their shape on large fonts.
// Pass maxFontSizeMultiplier to override for one text.
import React from 'react';
import { Text as RNText } from 'react-native';

export const MAX_FONT_SCALE = 1.25;

export const Text = React.forwardRef((props, ref) => (
  <RNText ref={ref} maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />
));
Text.displayName = 'ScaledText';

export default Text;
