/**
 * @format
 */

import { AppRegistry } from 'react-native';

// Release builds: drop debug logs (they slow the JS thread). Errors and
// warnings are kept; dev builds keep everything.
if (!__DEV__) {
  const noop = () => {};
  console.log = noop;
  console.info = noop;
  console.debug = noop;
}
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
