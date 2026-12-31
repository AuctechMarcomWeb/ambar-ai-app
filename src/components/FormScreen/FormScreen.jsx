// Full-screen form layout (replaces big form modals / sheets).
// - Back header on top
// - Body scrolls; the focused input is scrolled into view when the keyboard opens
// - Footer (submit button) sticks to the bottom and rides above the keyboard
// - Works on iOS and Android edge-to-edge (where adjustResize no longer resizes)
import React, { useCallback, useEffect, useRef } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  StatusBar,
  Keyboard,
  KeyboardAvoidingView,
  TextInput,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import colors from '../../themes/colors';
import AppLayout from '../AppLayout/AppLayout';
import BackHeader from '../BackHeader/BackHeader';
import useKeyboardHeight from '../../hooks/useKeyboardHeight';

// Space kept between the focused input and the keyboard / top edge
const FOCUS_GAP = 24;

const FormScreen = ({
  navigation,
  title,
  onBack,
  rightIcon,
  onRightPress,
  footer,
  children,
  contentStyle,
  scrollTopKey, // changes (e.g. wizard step) → scroll back to the top
}) => {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const scrollRef = useRef(null);
  const scrollY = useRef(0);
  const viewportH = useRef(0);

  // Keep the focused TextInput visible once the keyboard has opened
  const revealFocusedInput = useCallback(() => {
    const input = TextInput.State.currentlyFocusedInput?.();
    const scroll = scrollRef.current;
    const content = scroll?.getInnerViewRef?.();
    if (!input || !content || !input.measureLayout) return;
    input.measureLayout(
      content,
      (x, y, w, h) => {
        const top = scrollY.current;
        const bottom = top + viewportH.current;
        if (y + h + FOCUS_GAP > bottom) {
          scroll.scrollTo({
            y: y + h + FOCUS_GAP - viewportH.current,
            animated: true,
          });
        } else if (y - FOCUS_GAP < top) {
          scroll.scrollTo({ y: Math.max(0, y - FOCUS_GAP), animated: true });
        }
      },
      () => {},
    );
  }, []);

  useEffect(() => {
    if (scrollTopKey === undefined) return;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [scrollTopKey]);

  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () =>
      // wait one frame for KeyboardAvoidingView to shrink the scroll area
      setTimeout(revealFocusedInput, 60),
    );
    return () => sub.remove();
  }, [revealFocusedInput]);

  return (
    // With a footer, the footer itself keeps clear of the nav bar
    <AppLayout bottomInset={!footer}>
      <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />
      <BackHeader
        navigation={navigation}
        title={title}
        onBack={onBack}
        rightIcon={rightIcon}
        onRightPress={onRightPress}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        // 'padding' on both: Android is edge-to-edge, so the window is not
        // resized by the keyboard. KAV only pads the part the keyboard covers.
        behavior="padding"
      >
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={[styles.content, contentStyle]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
          scrollEventThrottle={32}
          onScroll={e => {
            scrollY.current = e.nativeEvent.contentOffset.y;
          }}
          onLayout={e => {
            viewportH.current = e.nativeEvent.layout.height;
          }}
        >
          {children}
        </ScrollView>

        {footer ? (
          <View
            style={[
              styles.footer,
              // nav-bar inset only when the keyboard is closed
              { paddingBottom: 12 + (keyboardHeight ? 0 : insets.bottom) },
            ]}
          >
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: { padding: 14, paddingBottom: 28 },
  footer: {
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: colors.cardColor,
    borderTopWidth: 1,
    borderTopColor: colors.neutral.border,
  },
});

export default FormScreen;
