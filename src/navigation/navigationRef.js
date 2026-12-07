import { createNavigationContainerRef } from '@react-navigation/native';

// Root-level ref: nested navigators (Drawer → Stack) ke andar se bhi
// screen names directly resolve karne ke liye.
export const navigationRef = createNavigationContainerRef();

export const navigateTo = (name, params) => {
  if (!navigationRef.isReady()) {
    return false;
  }
  try {
    navigationRef.navigate(name, params);
    return true;
  } catch (error) {
    console.warn(`Navigation to "${name}" failed:`, error?.message);
    return false;
  }
};
