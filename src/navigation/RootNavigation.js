// RootNavigation.js

import * as React from "react";
import { StackActions } from "@react-navigation/native";

export const navigationRef = React.createRef();

export function navigate(name, params) {
  if (name == "OtherProfile" || name == "Event") {
    const pushAction = StackActions.push(name, params);
    navigationRef.current?.dispatch(pushAction);
  } else {
    navigationRef.current?.navigate(name, params);
  }
}
