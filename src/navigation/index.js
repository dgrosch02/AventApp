import {
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image,
  useWindowDimensions,
  Vibration,
} from "react-native";
import React, { useEffect, useState, useRef } from "react";
import { NavigationContainer, useFocusEffect } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import LogoAvent from "../../assets/aventIconTrans.png";

import MapScreen from "../screens/MapScreens";
import ListScreen from "../screens/ListScreen";
import PromoteEventScreen from "../screens/PromoteEventScreen";
import ProfileScreen from "../screens/ProfileScreens";
import NotificationsScreen from "../screens/NotificationsScreen";
import FeedScreen from "../screens/FeedScreen";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import FontAwesome from "react-native-vector-icons/FontAwesome";
import Ionicons from "react-native-vector-icons/Ionicons";
import SearchScreen from "../screens/SearchScreens/SearchScreen";
import LocationSearchScreen from "../screens/LocationSearchScreen/LocationSearchScreen";
import SignInScreen from "../screens/SignInScreens";
import SignUpEmailScreen from "../screens/SignUpEmailScreen";
import SignInEmailScreen from "../screens/SignInEmailScreens";
import SocialUsernameScreen from "../screens/SocialUsernameScreen";
import TransBusinessScreen from "../screens/TransBusinessScreen";
import SignUpPhoneScreen from "../screens/SignUpPhoneScreen";
import SignInPhoneScreen from "../screens/SignInPhoneScreen";
import SignUpScreen from "../screens/SignUpScreens";
import LoadingScreen from "../screens/LoadingScreen";
import BusSignUpScreen from "../screens/BusSignUpScreens";
import BusConfirmScreen from "../screens/BusConfirmScreens";
import ConfirmEmailScreen from "../screens/ConfirmEmailScreens";
import ConfirmPhoneScreen from "../screens/ConfirmPhoneScreen";
import ConfirmTransEmailScreen from "../screens/ConfirmTransEmailScreens";
import ForgotPasswordScreen from "../screens/ForgotPasswordScreens";
import NewPasswordScreen from "../screens/NewPasswordScreen";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Events from "../screens/ProfileScreens/Events";
import PostScreen from "../screens/PostScreens/PostScreen";
import "../globals.js";
import EventPage from "../screens/EventPage";
import TermsScreen from "../screens/TermsScreen";
import PrivacyScreen from "../screens/PrivacyScreen";
import EditProfileScreen from "../screens/EditProfileScreen";
import ErrorBoundary from "../components/ErrorBoundary";
import SettingsScreen from "../screens/SettingsScreen";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import FollowersPage from "../screens/FollowersPage";
import { navigationRef } from "../navigation/RootNavigation";
import { useUserCon } from "../UserContext";
import { API } from "aws-amplify";
import * as Haptics from "expo-haptics";
import { identifyDevice } from "vexo-analytics";
import projectConfig from "../../config.js";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const SignTab = createMaterialTopTabNavigator();

const SignInStack = createNativeStackNavigator();

const ListStack = createNativeStackNavigator();
const MapStack = createNativeStackNavigator();
const UserStack = createNativeStackNavigator();

const index = () => {
  const [user, setUser] = useState(undefined);
  const [loadingUser, setLoadingUser] = useState(true);
  const notificationListener = useRef();
  const responseListener = useRef();
  const [notification, setNotification] = useState(false);
  const { userCon } = useUserCon();
  const { height } = useWindowDimensions();
  const projectId = projectConfig.eas.projectId;

  const setUserAndNotifications = async (user) => {
    global.currentUser = user;
    global.currentUserId = user.id;
    let tempToken = await getNotificationToken();
    global.deviceToken = tempToken;

    //Log user for analytics
    if (!__DEV__) {
      await identifyDevice(user.username);
    }

    //TODO GET TOKENS
    await configureNotificationTokens(tempToken, user);

    let unseenNotifs;
    if (user.user_type_id == global.personalUserId) {
      unseenNotifs = await API.get(
        "aventapi",
        "/aventapi/user_notifications-unseen-userId",
        {
          queryStringParameters: {
            id: user.id,
          },
        }
      );
    } else {
      unseenNotifs = await API.get(
        "aventapi",
        "/aventapi/business_notifications-unseen-userId",
        {
          queryStringParameters: {
            id: user.id,
          },
        }
      );
    }
    if (unseenNotifs.data.length > 0) {
      global.unseenNotifs = true;
    }
    if (user.user_type_id == 3) {
      let userData = user;
      userData["businessConvert"] = true;
      setUser(userData);
    } else {
      setUser(user);
    }
  };

  const configureNotificationTokens = async (tempToken, user) => {
    try {
      let getUserTokenByIdEndpoint;
      let updateUserId;
      let updateBusinessId;

      if (user.user_type_id == global.personalUserId) {
        getUserTokenByIdEndpoint = "/aventapi/notification_tokens-userId";
        updateUserId = user.id;
      } else if (
        user.user_type_id == global.businessUserId ||
        user.user_type_id == global.businessConvertId
      ) {
        getUserTokenByIdEndpoint = "/aventapi/notification_tokens-businessId";
        updateBusinessId = user.id;
      } else {
        return;
      }

      let userTokens = await API.get("aventapi", getUserTokenByIdEndpoint, {
        queryStringParameters: {
          id: user.id,
        },
      });

      userTokens = userTokens.data;

      let hasToken = false;

      for (let userToken of userTokens) {
        if (userToken.token == tempToken) {
          hasToken = true;
          break;
        }
      }

      // if user does not have current token change user token
      if (!hasToken) {
        if (tempToken != null) {
          //check if notification token exists
          let tokenResult = await API.get(
            "aventapi",
            "/aventapi/notification_tokens-token",
            {
              queryStringParameters: {
                token: tempToken,
              },
            }
          );
          if (tokenResult.data.length > 0) {
            //if token exists update the user associated with it
            let updateToken = await API.post(
              "aventapi",
              "/aventapi/notification_tokens-update",
              {
                body: {
                  id: tokenResult.data[0].id,
                  userId: updateUserId,
                  businessId: updateBusinessId,
                },
              }
            );
          } else {
            //if token does not exist, create new Notification Token
            let updateToken = await API.post(
              "aventapi",
              "/aventapi/notification_tokens-insert",
              {
                body: {
                  token: tempToken,
                  userId: updateUserId,
                  businessId: updateBusinessId,
                },
              }
            );
          }
        }
      }
    } catch (e) {
      console.log(e);
    }
  };

  const getNotificationToken = async () => {
    if (!Device.isDevice) {
      Alert.alert("Must use physical device for push notifications");
      return null;
    }

    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== "granted") {
      return null;
    }

    if (Platform.OS === "android") {
      Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.Max,
      });
    }

    const token = await Notifications.getExpoPushTokenAsync({
      projectId: projectId,
    });

    return token.data;
  };

  useEffect(() => {
    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        setNotification(notification);
      });

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        //if clicked on route to notifications page
      });

    return () => {
      Notifications.removeNotificationSubscription(
        notificationListener.current
      );
      Notifications.removeNotificationSubscription(responseListener.current);
    };
  }, []);

  useEffect(() => {
    if (userCon != null) {
      setUserAndNotifications(userCon);
    } else {
      if (userCon && userCon.user === "none") {
        setUser(userCon);
      }
    }
  }, [userCon]);

  function TabItem() {
    return (
      <ErrorBoundary>
        <Tab.Navigator
          initialRouteName={
            user.user_type_id == global.personalUserId ? "MapMain" : "User"
          }
          screenOptions={{
            tabBarLabelStyle: { fontSize: 12 },
            tabBarActiveTintColor: global.primaryColor,
            tabBarShowLabel: false,
            tabBarStyle: {
              paddingBottom: 0,
              backgroundColor: "#1B1212",
              position: "absolute",
              // marginHorizontal: "10%",
              borderRadius: 0,
              borderTopColor: "transparent",
              height: 80,
              bottom: 0,
              // marginBottom: "4%",
            },
            headerShown: false,
          }}
        >
          {/* {user.user_type_id == global.personalUserId ? ( */}
          <>
            {user.user_type_id == global.personalUserId && (
              <Tab.Screen
                name="Feed"
                component={FeedScreen}
                listeners={() => ({
                  tabPress: () => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  },
                })}
                options={{
                  tabBarIcon: ({ focused, color }) => (
                    <Ionicons
                      name="people"
                      size={25}
                      color={focused ? global.primaryColor : "white"}
                    />
                  ),
                }}
              />
            )}
            <Tab.Screen
              name="MapMain"
              component={MapStackScreen}
              listeners={() => ({
                tabPress: () => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                },
              })}
              options={{
                tabBarIcon: ({ focused, color }) => (
                  <FontAwesome
                    name="map"
                    size={25}
                    color={focused ? global.primaryColor : "white"}
                  />
                ),
              }}
            />
            <Tab.Screen
              name="User"
              component={UserStackScreen}
              listeners={() => ({
                tabPress: () => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                },
              })}
              options={{
                tabBarIcon: ({ focused, color }) => (
                  <FontAwesome
                    name="user"
                    size={25}
                    color={focused ? global.primaryColor : "white"}
                  />
                ),
              }}
            />
          </>
          {/* ) : (
            <Tab.Screen
              name="User"
              component={UserStackScreen}
              listeners={() => ({
                tabPress: () => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                },
              })}
              options={{
                tabBarIcon: ({ focused, color }) => (
                  <FontAwesome
                    name="user"
                    size={25}
                    color={focused ? global.primaryColor : "white"}
                  />
                ),
              }}
            />
          )} */}
        </Tab.Navigator>
      </ErrorBoundary>
    );
  }

  function ListStackScreen() {
    return (
      <ListStack.Navigator screenOptions={{ headerShown: false }}>
        <ListStack.Screen name="List" component={ListScreen} />
        <ListStack.Screen name="Profile" component={ProfileScreen} />
      </ListStack.Navigator>
    );
  }

  function MapStackScreen() {
    return (
      <MapStack.Navigator screenOptions={{ headerShown: false }}>
        {/* <MapStack.Screen name="ListMain" component={ListStackScreen} /> */}
        <MapStack.Screen
          name="Map"
          component={MapScreen}
          initialParams={global.currentUser}
        />
      </MapStack.Navigator>
    );
  }
  function UserStackScreen() {
    return (
      <UserStack.Navigator screenOptions={{ headerShown: false }}>
        <UserStack.Screen
          name="Profile"
          component={ProfileScreen}
          initialParams={{
            userId: global.currentUserId,
            userTypeId: global.currentUser.user_type_id,
            fromMain: true,
          }}
        />
      </UserStack.Navigator>
    );
  }

  function SignUpTabScreen() {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#FFDF47" }}>
        <SignTab.Navigator
          bar
          initialRouteName="Sign In"
          screenOptions={{
            tabBarLabelStyle: { fontSize: 12 },
            tabBarStyle: { backgroundColor: "#FFDF47" },
            tabBarGap: 2,
          }}
        >
          <SignTab.Screen name="Sign Up" component={SignUpScreen} />
          <SignTab.Screen name="Businesses" component={BusSignUpScreen} />
        </SignTab.Navigator>
      </SafeAreaView>
    );
  }

  return (
    <ErrorBoundary>
      <SafeAreaProvider style={{ backgroundColor: "#FFDF47" }}>
        <NavigationContainer style={styles.navigation} ref={navigationRef}>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            {user && user != undefined && user.user != "none" ? (
              <>
                {user.businessConvert && (
                  <Stack.Screen
                    name="TransBusiness"
                    component={TransBusinessScreen}
                    initialParams={{ oldUser: user }}
                  />
                )}
                <Stack.Screen name="Home" component={TabItem} />
                <Stack.Screen
                  name="SearchScreen"
                  component={SearchScreen}
                  options={{}}
                />
                <Stack.Screen
                  name="EditProfile"
                  component={EditProfileScreen}
                />
                <Stack.Screen name="Settings" component={SettingsScreen} />
                <SignInStack.Screen name="Terms" component={TermsScreen} />
                <SignInStack.Screen name="Privacy" component={PrivacyScreen} />
                <Stack.Screen
                  name="Notifications"
                  component={NotificationsScreen}
                />
                <Stack.Screen
                  name="PromoteEvent"
                  component={PromoteEventScreen}
                />
                <Stack.Screen name="Followers" component={FollowersPage} />
                <Stack.Screen name="Event" component={EventPage} />
                <Stack.Screen name="Events" component={Events} />
                <Stack.Screen name="OtherProfile" component={ProfileScreen} />
                <Stack.Screen
                  name="LocationSearch"
                  component={LocationSearchScreen}
                />
                <Stack.Screen
                  name="ConfirmTransEmail"
                  component={ConfirmTransEmailScreen}
                  style={styles.root}
                />
                {/* <Stack.Screen
                  name="ListMain"
                  component={ListStackScreen}
                /> */}
              </>
            ) : (
              <>
                {user == undefined ? (
                  <>
                    <SignInStack.Screen
                      name="Loading"
                      component={LoadingScreen}
                    />
                  </>
                ) : (
                  <>
                    <SignInStack.Screen
                      name="SignUp"
                      component={SignUpTabScreen}
                    />
                    <SignInStack.Screen
                      name="SignIn"
                      component={SignInScreen}
                    />
                    <SignInStack.Screen
                      name="SignUpEmail"
                      component={SignUpEmailScreen}
                    />
                    <SignInStack.Screen
                      name="SignInEmail"
                      component={SignInEmailScreen}
                    />
                    <SignInStack.Screen name="Terms" component={TermsScreen} />
                    <SignInStack.Screen
                      name="Privacy"
                      component={PrivacyScreen}
                    />
                    <SignInStack.Screen
                      name="SignUpPhone"
                      component={SignUpPhoneScreen}
                    />
                    <SignInStack.Screen
                      name="SignInPhone"
                      component={SignInPhoneScreen}
                    />
                    <SignInStack.Screen
                      name="BusConfirm"
                      component={BusConfirmScreen}
                    />
                    <SignInStack.Screen
                      name="ConfirmEmail"
                      component={ConfirmEmailScreen}
                      style={styles.root}
                    />
                    <SignInStack.Screen
                      name="ConfirmPhone"
                      component={ConfirmPhoneScreen}
                      style={styles.root}
                    />
                    <SignInStack.Screen
                      name="ForgotPassword"
                      component={ForgotPasswordScreen}
                      style={styles.root}
                    />
                    <SignInStack.Screen
                      name="NewPassword"
                      component={NewPasswordScreen}
                      style={styles.root}
                    />
                    <Stack.Screen
                      name="SocialUsername"
                      component={SocialUsernameScreen}
                    />
                    <Stack.Screen
                      name="LocationSearch"
                      component={LocationSearchScreen}
                    />
                  </>
                )}
              </>
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
};

const styles = StyleSheet.create({
  navigation: {
    backgroundColor: "black",
  },
  root: {
    flex: 1,
    backgroundColor: "white",
  },
});

export default index;
