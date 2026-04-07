import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Image,
  Dimensions,
  ScrollView,
  TouchableOpacity,
  FlatList,
} from "react-native";
import React, { useState, useEffect } from "react";
import UpcomingEventsScreen from "./UpcomingEventsScreen";
import UserListItem from "../../components/UserListItem";
import SmallButton from "../../components/SmallButton";
import Memory from "../../components/Memory";
import { useNavigation } from "@react-navigation/core";
import { format } from "date-fns";
import { useFocusEffect } from "@react-navigation/native";
import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import { API } from "aws-amplify";
import moment from "moment";
import { StackActions } from "@react-navigation/native";

const Tab = createMaterialTopTabNavigator();

const PersonalProfile = ({ propUserInfo, setUserInfo }) => {
  const navigation = useNavigation();
  const [userInfo, setPersonalUserInfo] = useState(propUserInfo);
  useFocusEffect(
    React.useCallback(() => {
      setPersonalUserInfo(propUserInfo);
    }, [propUserInfo])
  );
  const navigateToPosts = (index) => {
    navigation.navigate({
      name: "Posts",
      params: {
        isUser: userInfo.isUser,
        username: userInfo.username,
        posts: userInfo.Posts.items,
        startingIndex: index,
        firstName: userInfo.firstName,
        lastName: userInfo.lastName,
        userType: userInfo.userType,
        userId: userInfo.id,
        userProfilePicture: userInfo.pictureKey,
      },
    });
  };

  const removefromPlans = async (eventId, index) => {
    let tempUserInfo = { ...userInfo };

    tempUserInfo.SavedEvents.items.splice(index, 1);
    setPersonalUserInfo(tempUserInfo);
    //Delete the user plan
  };

  const deleteEvent = async (eventId) => {
    //Delete the user plan  
    console.log("needs to be implemented")
  };

  const ListEmpty = () => {
    return (
      <View
        style={{
          alignItems: "center",
          justifyContent: "center",
          marginTop: "50%",
        }}
      >
        <Text>
          {userInfo.isUser
            ? "You do not have any plans"
            : userInfo.isFriends
              ? userInfo.username + " does not have any plans"
              : "Become friends with " +
              userInfo.username +
              " to view their plans"}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          marginTop: 5,
        }}
      >
        <TouchableOpacity
          onPress={() => {
            if (
              userInfo.AttendedEvents.items.length != 0 &&
              (userInfo.isFriends || userInfo.isUser)
            ) {
              const pushAction = StackActions.push("Events", {
                eventsList: userInfo.AttendedEvents.items,
              });
              navigation.dispatch(pushAction);
            }
          }}
          style={{ width: Dimensions.get("screen").width / 3 }}
        >
          <Text style={styles.profileNum}>
            {userInfo.AttendedEvents.items.length}
          </Text>
          <Text style={styles.profileNumLabel}>Events</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            if (
              userInfo.Followings.items.length != 0 &&
              (userInfo.isFriends || userInfo.isUser)
            ) {
              const pushAction = StackActions.push("Followers", {
                viewFriends: false,
                viewFollowers: false,
                usersList: userInfo.Followings.items,
                isUser: userInfo.isUser,
              });
              navigation.dispatch(pushAction);
            }
          }}
          style={{ width: Dimensions.get("screen").width / 3 }}
        >
          <Text style={styles.profileNum}>
            {userInfo.Followings.items.length}
          </Text>
          <Text style={styles.profileNumLabel}>Following</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            width: Dimensions.get("screen").width / 3,
          }}
          onPress={() => {
            if (
              userInfo.Friends.items.length != 0 &&
              (userInfo.isFriends || userInfo.isUser)
            ) {
              const pushAction = StackActions.push("Followers", {
                viewFriends: true,
                viewFollowers: false,
                usersList: userInfo.Friends.items,
                isUser: userInfo.isUser,
              });
              navigation.dispatch(pushAction);
            }
          }}
        >
          <Text style={styles.profileNum}>{userInfo.Friends.items.length}</Text>
          <Text style={styles.profileNumLabel}>Friends</Text>
        </TouchableOpacity>
      </View>
      <View
        style={{
          width: "100%",
          height: 1,
          backgroundColor: "#D7D8D7",
          marginTop: 10,
        }}
      ></View>
      <Text
        style={{
          marginLeft: 15,
          marginTop: 5,
          fontWeight: "bold",
          color: "black",
          fontSize: 22,
        }}
      >
        Plans
      </Text>
      <FlatList
        ListEmptyComponent={<ListEmpty />}
        style={{ paddingTop: 10 }}
        data={userInfo.SavedEvents.items}
        renderItem={({ item, index }) => (
          <UserListItem
            index={index}
            profilePicture={item.plans.Event.pictureId}
            text={item.plans.Event.eventName}
            secondaryText={
              moment(item.plans.Event.date).format("MMMM Do YYYY") +
              " - " +
              moment(
                moment.utc(item.plans.Event.startTime, "HH:mm:ss").toDate()
              )
                .format("hh:mm A")
                .replace(/^0(?:0:0?)?/, "")
            }
            button1={
              userInfo.id == item.plans.Event.usersID &&
              userInfo.isUser && (
                <SmallButton
                  type="secondary"
                  fgColor="black"
                  bgColor={global.primaryColor}
                  text="edit"
                  onPress={() => {
                    navigation.navigate("PromoteEvent", {
                      eventEdit: eventInfo,
                    });
                  }}
                />
              )
            }
            button2={
              userInfo.isUser && (
                <SmallButton
                  type="danger"
                  text={
                    item.plans.Event.Host.id == userInfo.id
                      ? "Cancel Event"
                      : "Remove"
                  }
                  onPress={() => {
                    removefromPlans(item.plans.Event.id, index);
                    if (item.plans.Event.Host.id == userInfo.id) {
                      deleteEvent(item.plans.Event.id);
                    }
                  }}
                />
              )
            }
            onPress={() =>
              navigation.navigate({
                name: "Event",
                params: {
                  eventId: item.plans.Event.id,
                },
              })
            }
          />
        )}
      />
      {/* {global.currentUser.userType == "PERSONAL" && (
        <Tab.Navigator
          initialRouteName="Memories"
          screenOptions={{
            tabBarLabelStyle: { fontSize: 12 },
            tabBarStyle: {
              backgroundColor: "white",
            },
            tabBarIndicatorStyle: { backgroundColor: "yellow", height: 3 },
          }}
        >
          <Tab.Screen
            name="Memories"
            children={() =>
              userInfo.Posts.items.length == 0 || !userInfo.isFriends ? (
                <View
                  style={{
                    alignItems: "center",
                    justifyContent: "center",
                    flex: 1,
                    marginBottom: 20,
                  }}
                >
                  <Text>
                    {userInfo.isUser
                      ? "You do not have any memories"
                      : userInfo.isFriends
                      ? userInfo.username + " does not have any memories"
                      : "Become friends with " +
                        userInfo.username +
                        " to view their memories"}
                  </Text>
                </View>
              ) : (
                <View>
                  <View
                    style={{
                      flexDirection: "row",
                      flex: 1,
                      flexWrap: "wrap",
                    }}
                  >
                    <FlatList
                      data={userInfo.Posts.items}
                      horizontal={false}
                      numColumns={3}
                      renderItem={({ item, index }) => (
                        <Memory
                          item={item}
                          atEnd={
                            index ==
                            Object.keys(userInfo.Posts.items).length - 1
                          }
                          onPress={() => navigateToPosts(index)}
                        />
                      )}
                    />
                  </View>
                </View>
              )
            }
          />
          <Tab.Screen
            name="Plans"
            children={() =>
              userInfo.SavedEvents.items.length == 0 || !userInfo.isFriends ? (
                <View
                  style={{
                    alignItems: "center",
                    justifyContent: "center",
                    flex: 1,
                    marginBottom: 20,
                  }}
                >
                  <Text>
                    {userInfo.isUser
                      ? "You do not have any plans"
                      : userInfo.isFriends
                      ? userInfo.username + " does not have any plans"
                      : "Become friends with " +
                        userInfo.username +
                        " to view their plans"}
                  </Text>
                </View>
              ) : (
                <FlatList
                  style={{ paddingTop: 10 }}
                  data={userInfo.SavedEvents.items}
                  renderItem={({ item, index }) => (
                    <UserListItem
                      index={index}
                      profilePicture={item.plans.Event.pictureId}
                      text={item.plans.Event.eventName}
                      secondaryText={
                        moment(item.plans.Event.date).format("MMMM Do YYYY") +
                        " - " +
                        moment(
                          moment
                            .utc(item.plans.Event.startTime, "HH:mm:ss")
                            .toDate()
                        )
                          .format("hh:mm A")
                          .replace(/^0(?:0:0?)?/, "")
                      }
                      button1={
                        userInfo.id == item.plans.Event.usersID &&
                        userInfo.isUser && (
                          <SmallButton
                            type="secondary"
                            fgColor="black"
                            bgColor="yellow"
                            text="edit"
                            onPress={() => {
                              navigation.navigate("PromoteEvent", {
                                eventEdit: eventInfo,
                              });
                            }}
                          />
                        )
                      }
                      button2={
                        userInfo.isUser && (
                          <SmallButton
                            type="danger"
                            text={
                              item.plans.Event.Host.id == userInfo.id
                                ? "Cancel Event"
                                : "Remove"
                            }
                            onPress={() => {
                              removefromPlans(item.plans.Event.id, index);
                              if (item.plans.Event.Host.id == userInfo.id) {
                                deleteEvent(item.plans.Event.id);
                              }
                            }}
                          />
                        )
                      }
                      onPress={() =>
                        navigation.navigate({
                          name: "Event",
                          params: {
                            eventId: item.plans.Event.id,
                          },
                        })
                      }
                    />
                  )}
                />
              )
            }
          />
        </Tab.Navigator>
      )} */}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  profileNum: {
    textAlign: "center",
    fontWeight: "400",
    fontSize: 16,
    color: "black",
  },
  profileNumLabel: {
    textAlign: "center",
    fontSize: 14,
    color: "#808080",
  },
});

export default PersonalProfile;
