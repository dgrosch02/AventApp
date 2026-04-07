import { registerRootComponent } from "expo";
import { vexo } from "vexo-analytics";

import App from "./App";

// You may want to wrap this with `if (!__DEV__) { ... }` to only run Vexo in production.
if (!__DEV__) {
  vexo("6fc89d62-0b79-4b7f-b750-9a59ebb070d1");
}

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
