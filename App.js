/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 * @flow strict-local
 */

import {
  SafeAreaView,
  StyleSheet,
  Text,
  Picker,
  View,
  StatusBar,
  Alert,
} from "react-native";
import * as Linking from "expo-linking";
import React, { useState, useEffect } from "react";
import Navigation from "./src/navigation";
import { Amplify, Auth } from "aws-amplify";
import awsconfig from "./src/aws-exports";
import * as WebBrowser from "expo-web-browser";
import * as Notifications from "expo-notifications";
import * as RootNavigation from "./src/navigation/RootNavigation";
import { UserProvider } from "./src/UserContext";

const isLocalHost = Boolean(__DEV__);

// Assuming you have two redirect URIs, and the first is for localhost and second is for production
// const [localRedirectSignIn, productionRedirectSignIn, mikeLocalSignIn] = ["exp://192.168.1.155:19000", "exp://192.168.1.155:19000", "exp://192.168.1.155:19000"]
// const signInRoutes = awsconfig.oauth.redirectSignIn.split(",");

// const [localRedirectSignOut, productionRedirectSignOut, mikeLocalSignOut] = ["exp://192.168.1.155:19000", "exp://192.168.1.155:19000", "exp://192.168.1.155:19000"]
// const signOutRoutes = awsconfig.oauth.redirectSignOut.split(",");

// async function urlOpener(url, redirectUrl) {
//   const { type, url: newUrl } = await WebBrowser.openAuthSessionAsync(
//     url,
//     redirectUrl,
//     {
//       preferEphemeralSession: true,
//     }
//   );
//   if (type === "success" && Platform.OS === "ios") {
//     WebBrowser.dismissBrowser();
//     // if (!redirectUrl.includes('signout')) {
//     return await Linking.openURL(newUrl);
//     // }
//   }
// }

const updatedConfig = {
  ...awsconfig,
  // oauth: {
  //   ...awsconfig.oauth,
  //   redirectSignIn: isLocalHost ? signInRoutes[0] : signInRoutes[1],
  //   redirectSignOut: isLocalHost ? signOutRoutes[0] : signOutRoutes[1],
  //   urlOpener,
  //   // domain: "avent.aventonline.com",
  // },
};

Amplify.configure(updatedConfig);

// Auth.configure(updatedConfig);

//  Auth.configure({
//   ...awsconfig,
//   DataStore: {
//     authModeStrategyType: AuthModeStrategyType.MULTI_AUTH
//   }});

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const App = () => {
  const lastNotificationResponse = Notifications.useLastNotificationResponse();

  // const url = Linking.getInitialURL();

  useEffect(() => {
    if (lastNotificationResponse) {
      let notifType =
        lastNotificationResponse.notification.request.content.data.type;
      if (notifType == "FriendRequest" || notifType == "AcceptRequest") {
        RootNavigation.navigate("OtherProfile", {
          userId: lastNotificationResponse.notification.request.content.data.id,
        });
      } else if (notifType == "PlanStartingSoon") {
        RootNavigation.navigate("Event", {
          eventId:
            lastNotificationResponse.notification.request.content.data.eventId,
        });
      } else if (
        notifType == "CancelEvent" ||
        notifType == "UncancelEvent" ||
        notifType == "UpdateEvent" ||
        notifType == "CreateEvent"
      ) {
        RootNavigation.navigate("OtherProfile", {
          userId: lastNotificationResponse.notification.request.content.data.id,
          userTypeId: global.businessUserId,
        });
      } else {
        RootNavigation.navigate("Notifications");
      }
    }
  }, [lastNotificationResponse]);

  //  Auth.signOut()
  return (
    //  <SafeAreaView style={styles.root}>
    <UserProvider style={styles.root}>
      <StatusBar
        backgroundColor="transparent"
        barStyle={"dark-content"}
        translucent={true}
      />
      <Navigation />
    </UserProvider>

    // </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    // backgroundColor: "#26eb26",
  },
});

export default App;
