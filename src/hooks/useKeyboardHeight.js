// Keyboard height (0 when hidden) + a max height for modals/sheets so the
// whole modal stays above the keyboard and its content can scroll.
import { useEffect, useState } from 'react';
import { Dimensions, Keyboard, Platform } from 'react-native';

export const useKeyboardHeight = () => {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const showEvt =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvt, e =>
      setHeight(e?.endCoordinates?.height || 0),
    );
    const hide = Keyboard.addListener(hideEvt, () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return height;
};

/**
 * Max height for a modal card: `ratio` of the screen when the keyboard is
 * hidden, and the free space above the keyboard (minus `gap`) when it is open.
 */
export const useModalMaxHeight = (ratio = 0.88, gap = 48) => {
  const kb = useKeyboardHeight();
  const screenH = Dimensions.get('window').height;
  const full = Math.round(screenH * ratio);
  return kb ? Math.min(full, screenH - kb - gap) : full;
};

export default useKeyboardHeight;

/**
 * For screen-level modals: `maxHeight` for the card (scroll inside it) and
 * `backdropStyle` that lifts a centred card above the keyboard on iOS
 * (Android modals resize with the keyboard by themselves).
 */
export const useModalKeyboard = (ratio = 0.86) => {
  const kb = useKeyboardHeight();
  const screenH = Dimensions.get('window').height;
  const full = Math.round(screenH * ratio);
  const maxHeight = kb ? Math.min(full, screenH - kb - 48) : full;
  const backdropStyle =
    Platform.OS === 'ios' && kb ? { paddingBottom: kb } : null;
  return { maxHeight, backdropStyle, keyboardHeight: kb };
};
