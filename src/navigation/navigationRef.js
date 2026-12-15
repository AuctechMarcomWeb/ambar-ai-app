import { createNavigationContainerRef } from '@react-navigation/native';

// Root-level ref: resolves screen names directly even from inside
// nested navigators (Drawer → Stack).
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
