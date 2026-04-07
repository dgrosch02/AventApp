import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
} from "react-native";
import { Image } from "expo-image";
import React, { useState, useEffect } from "react";
import Header from "../../components/Header";
import CustomButton from "../../components/CustomButton";
import SmallButton from "../../components/SmallButton";
import UpcomingEventsScreen from "./UpcomingEventsScreen";
import WeeklyEventsView from "./WeeklyEventsView";
import { SafeAreaView } from "react-native-safe-area-context";
import { Storage } from "aws-amplify";
import moment from "moment";
import { useNavigation } from "@react-navigation/core";
import { Tabs, MaterialTabBar } from "react-native-collapsible-tab-view";
import { StackActions } from "@react-navigation/native";
import * as Notifications from "expo-notifications";
import { calculateNextDate } from "../../helperFunctions";

import UserListItem from "../../components/UserListItem";

import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";

import { API } from "aws-amplify";

import { useFocusEffect } from "@react-navigation/native";
import { Skeleton } from "@rneui/themed";

const Tab = createMaterialTopTabNavigator();

const ProfileScreen = (props) => {
  const currentUserId = global.currentUserId;
  const currentUserType = global.currentUser.user_type_id;
  //This button text will be determined by account type and relationship with that account
  const userId = props.route.params.userId;
  const userTypeId = props.route.params?.userTypeId;
  const fromMain = props.route.params?.fromMain;

  const [followingStatus, setFollowingStatus] = useState(false);
  const [friendsStatus, setFriendsStatus] = useState(true);
  const [pendingStatus, setPendingStatus] = useState(false);
  const [userInfo, setUserInfo] = useState(undefined);
  const [profileImage, setProfileImage] = useState(undefined);

  const [userUpcoming, setUserUpcoming] = useState(undefined);
  const [upcomingOffset, setUpcomingOffset] = useState(0);
  const [upcomingEnd, setUpcomingEnd] = useState(null);

  const [weeklyEvents, setWeeklyEvents] = useState(undefined);

  const [userPast, setUserPast] = useState(undefined);
  const [pastOffset, setPastOffset] = useState(0);
  const [pastEnd, setPastEnd] = useState(null);

  const [userCheckIns, setUserCheckIns] = useState(null);

  const [showSpinner, setShowSpinner] = useState(true);
  const loadLimit = 15;

  useFocusEffect(
    React.useCallback(() => {
      getUserInfo(true);
    }, [])
  );

  const getUserInfo = async (reload) => {
    try {
      let compareDate = moment(new Date()).format("YYYY-MM-DD");
      let compareTime = moment().utc().format("HH:mm:ss");
      //Check if current User
      let isUser = userId == currentUserId;
      //Check user type
      //Check if user type is Business
      let isBusiness = userTypeId == 2 || userTypeId == 3;

      //Get user info
      let tempUserInfo;
      let tempUser;
      try {
        let sqlResult;
        if (isBusiness) {
          sqlResult = await API.get("aventapi", "/aventapi/getBusinessById", {
            queryStringParameters: {
              id: userId,
              currentUserId: currentUserId,
            },
          });
        } else {
          sqlResult = await API.get("aventapi", "/aventapi/getUserById", {
            queryStringParameters: {
              id: userId,
              currentUserId: currentUserId,
            },
          });
        }
        tempUser = sqlResult.data[0];
        tempUser.isBusiness = isBusiness;
        tempUser.isUser = isUser;
      } catch (e) {
        console.log(e);
      }

      //Get Picture
      try {
        let resizedPictureKey = "300x300/" + tempUser.picture_key;
        let tempImage = await Storage.get(resizedPictureKey);

        let checkImage = await fetch(tempImage);

        if (checkImage.ok) {
          tempUser.pictureUri = tempImage;
        } else {
          let resizedImage = await API.get(
            "imageResizeApi",
            "/imageResizeApi",
            {
              queryStringParameters: {
                picture_key: tempUser.picture_key,
                width: 300,
                height: 300,
              },
            }
          );

          tempUser.pictureUri = `data:image/jpeg;base64,${resizedImage}`;
        }
      } catch (e) {
        console.error(e);
      }

      // If not current user check friend/following status
      tempUser["isFriends"] =
        tempUser.friendship_status_id && tempUser.friendship_status_id == 2;
      tempUser["isPending"] =
        tempUser.friendship_status_id &&
        tempUser.friendship_status_id == 1 &&
        tempUser.friend_request_sender == 0;
      tempUser["isFollowing"] = tempUser.following_id;
      tempUser["isFollower"] = false;
      tempUser["isRequested"] =
        tempUser.friendship_status_id &&
        tempUser.friendship_status_id == 1 &&
        tempUser.friend_request_sender == 1;

      //Check if user has profile Picture
      if (!tempUser.pictureId) {
        tempUser.pictureId =
          "https://www.personality-insights.com/wp-content/uploads/2017/12/default-profile-pic-e1513291410505.jpg";
      }
      setUserInfo(tempUser);

      //Depending on user type get check ins or upcoming/past
      if (tempUser.user_type_id == global.personalUserId) {
        getUserCheckIns();
      }

      if (tempUser.user_type_id == global.businessUserId) {
        getWeeklyEvents(userId);
        getUserUpcoming(userId, reload);
      }
    } catch (e) {
      console.log(e);
    }
  };

  const getUserCheckIns = async () => {
    let tempCheckIns = await API.get(
      "aventapi",
      "/aventapi/attended_events-userId",
      {
        queryStringParameters: {
          id: userId,
          offset: 0,
          limit: 15,
        },
      }
    );

    //get user pictures
    tempCheckIns.data = await Promise.all(
      tempCheckIns.data.map(async (item) => {
        if (item.picture_key == "images/default-profile-picture.png") {
          item.picture_key = "";
        } else {
          let resizedPictureKey = "300x300/" + item.picture_key;
          let tempImage = await Storage.get(resizedPictureKey);

          let checkImage = await fetch(tempImage);

          if (checkImage.ok) {
            item.picture_key = tempImage;
          } else {
            let resizedImage = await API.get(
              "imageResizeApi",
              "/imageResizeApi",
              {
                queryStringParameters: {
                  picture_key: item.picture_key,
                  width: 300,
                  height: 300,
                },
              }
            );

            item.picture_key = `data:image/jpeg;base64,${resizedImage}`;
          }
          // const image = await Storage.get(item.picture_key);
          // item.picture_key = image;
        }

        return item;
      })
    );

    setUserCheckIns(tempCheckIns.data);
    setShowSpinner(false);
  };

  const addMissingDaysOfWeek = (data) => {
    const allDaysOfWeek = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];

    // Create a map for fast lookup
    const existingDays = new Set(data.map((item) => item.title));

    // Filter out the days that already exist
    const missingDays = allDaysOfWeek.filter((day) => !existingDays.has(day));

    // Add missing days with empty data
    const missingDaysData = missingDays.map((day) => ({
      title: day,
      data: [],
    }));

    // Concatenate the existing data and missing days data
    const result = [...data, ...missingDaysData];

    // Sort the result based on the order of allDaysOfWeek
    result.sort(
      (a, b) => allDaysOfWeek.indexOf(a.title) - allDaysOfWeek.indexOf(b.title)
    );

    return result;
  };

  const checkEventCancelled = async (event_id, date) => {
    let cancelledEvent = await API.get(
      "aventapi",
      "/aventapi/cancelled_events-event_id",
      {
        queryStringParameters: {
          event_id: event_id,
          date: date,
        },
      }
    );

    return cancelledEvent.data.length > 0;
  };

  const getWeeklyEvents = async (userId) => {
    let weeklyEvents = await API.get("aventapi", "/aventapi/getWeeklyEvents", {
      queryStringParameters: {
        id: userId,
      },
    });

    //format data
    weeklyEvents.data = await Promise.all(
      weeklyEvents.data.map(async (item) => {
        //format images
        let resizedPictureKey = "300x300/" + item.event_picture;
        let tempImage = await Storage.get(resizedPictureKey);

        let checkImage = await fetch(tempImage);

        if (checkImage.ok) {
          item.picture_uri = tempImage;
        } else {
          let resizedImage = await API.get(
            "imageResizeApi",
            "/imageResizeApi",
            {
              queryStringParameters: {
                picture_key: item.event_picture,
                width: 300,
                height: 300,
              },
            }
          );

          item.picture_uri = `data:image/jpeg;base64,${resizedImage}`;
        }

        //format date and times
        item.start_time = moment(moment.utc(item.start_date_time).toDate())
          .format("hh:mm A")
          .replace(/^0(?:0:0?)?/, "");

        item.end_time = moment(moment.utc(item.end_date_time).toDate())
          .format("hh:mm A")
          .replace(/^0(?:0:0?)?/, "");

        let dateMoment = moment(item.start_date_time);
        item.date = dateMoment.format("MMMM Do YYYY");
        item.changeDate = false;

        if (
          item.status_id == 4 ||
          moment(item.start_date_time).day() != item.day_of_week_id
        ) {
          next_date = calculateNextDate(item.day_of_week_id);
          dateMoment = moment(next_date);
          item.date = dateMoment.format("MMMM Do YYYY");
          item.changeDate = true;
        }

        item.cancelled = await checkEventCancelled(
          item.event_id,
          dateMoment.format("YYYY-MM-DD")
        );
        return item;
      })
    );

    //format weekly events
    let groupedEvents = weeklyEvents.data.reduce((acc, event) => {
      if (!acc[event.day]) {
        acc[event.day] = [];
      }
      acc[event.day].push(event);
      return acc;
    }, {});

    let formattedData = [];
    Object.keys(groupedEvents).map((day) => {
      formattedData.push({
        title: day,
        data: groupedEvents[day],
      });
    });

    formattedData = addMissingDaysOfWeek(formattedData);
    setWeeklyEvents(formattedData);
  };

  const getUserUpcoming = async (userId, reload) => {
    if (upcomingEnd) {
      return;
    }

    let sqlResult = await API.get("aventapi", "/aventapi/getUserUpcoming", {
      queryStringParameters: {
        id: userId,
        offset: upcomingOffset,
        limit: loadLimit,
      },
    });

    //get user pictures
    sqlResult.data = await Promise.all(
      sqlResult.data.map(async (item) => {
        let resizedPictureKey = "300x300/" + item.picture_key;
        let tempImage = await Storage.get(resizedPictureKey);

        let checkImage = await fetch(tempImage);

        if (checkImage.ok) {
          item.picture_key = tempImage;
        } else {
          let resizedImage = await API.get(
            "imageResizeApi",
            "/imageResizeApi",
            {
              queryStringParameters: {
                picture_key: item.picture_key,
                width: 300,
                height: 300,
              },
            }
          );

          item.picture_key = `data:image/jpeg;base64,${resizedImage}`;
        }

        return item;
      })
    );

    setUpcomingOffset(upcomingOffset + loadLimit);
    if (sqlResult.data.length < loadLimit) {
      setUpcomingEnd(true);
      setShowSpinner(false);
    }

    if (userUpcoming) {
      setUserUpcoming([...userUpcoming, ...sqlResult.data]);
    } else {
      setUserUpcoming(sqlResult.data);
    }
  };

  //Send Friend Request
  const sendFriendRequest = async () => {
    try {
      const postBody = {
        body: {
          friend_id: userId,
          user_id: currentUserId,
        },
      };

      const restData = await API.post(
        "aventapi",
        "/aventapi/friends-request",
        postBody
      );

      if (!restData.success) {
        throw err;
      }

      const tempUserInfo = { ...userInfo };

      tempUserInfo.isPending = true;
      setUserInfo(tempUserInfo);

      //TODO//
      sendNotification("FriendRequest");
    } catch (e) {
      console.log(e);
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to send your friend request. Please try again later."
      );
    }
  };

  const sendNotification = async (notifType) => {
    let userNotificationTokens;
    if (notifType == "NewFollower") {
      userNotificationTokens = await API.get(
        "aventapi",
        "/aventapi/notification_tokens-businessId",
        {
          queryStringParameters: {
            id: userId,
          },
        }
      );
    } else {
      userNotificationTokens = await API.get(
        "aventapi",
        "/aventapi/notification_tokens-userId",
        {
          queryStringParameters: {
            id: userId,
          },
        }
      );
    }

    if (userNotificationTokens.data.length > 0) {
      pushTokens = [];
      pushData = {};

      let userTokens = userNotificationTokens.data;
      let username = global.currentUser.username;

      for (let userToken of userTokens) {
        pushTokens.push(userToken.token);
        pushData[userToken.token] = {
          username: username,
          id: currentUserId,
          type: notifType,
        };
      }

      //send notification
      const postBody = {
        body: {
          type: notifType,
          pushTokens: pushTokens,
          data: pushData,
        },
      };

      const restData = await API.post(
        "notificationApi",
        "/notifications",
        postBody
      );
    }
  };

  const cancelFriendRequest = async () => {
    try {
      const sqlResult = await API.del(
        "aventapi",
        "/aventapi/friends-cancelRequest",
        {
          body: {
            sender_id: currentUserId,
            friend_id: userId,
          },
        }
      );

      if (sqlResult.success) {
        const tempUserInfo = { ...userInfo };
        if (userInfo.isFriends) {
          tempUserInfo.friendCount -= 1;
        }
        tempUserInfo.isPending = false;
        tempUserInfo.isFriends = false;
        tempUserInfo.isRequested = false;

        setUserInfo(tempUserInfo);
      } else {
        throw err;
      }
    } catch (e) {
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to cancel your friend request. Please try again later."
      );
      console.log(e);
    }
  };

  //Cancel Friend Request
  const declineFriendRequest = async () => {
    try {
      const sqlResult = await API.del(
        "aventapi",
        "/aventapi/friends-cancelRequest",
        {
          body: {
            sender_id: userId,
            friend_id: currentUserId,
          },
        }
      );

      if (sqlResult.success) {
        const tempUserInfo = { ...userInfo };
        if (userInfo.isFriends) {
          tempUserInfo.friendCount -= 1;
        }
        tempUserInfo.isPending = false;
        tempUserInfo.isFriends = false;
        tempUserInfo.isRequested = false;

        setUserInfo(tempUserInfo);
      } else {
        throw err;
      }
    } catch (e) {
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to decline this friend request. Please try again later."
      );
      console.log(e);
    }
  };

  const acceptFriendRequest = async () => {
    try {
      let friendsAccept = await API.post(
        "aventapi",
        "/aventapi/friends-accept",
        {
          body: {
            user_id: userId,
            friend_id: currentUserId,
          },
        }
      );

      if (!friendsAccept.success) {
        throw err;
      }

      //delete notification
      //THIS HAS BEEN MOVED TO THE friends-accpet ROUTE IN A DB TRANSACTION
      // const sqlResult = await API.del(
      //   "aventapi",
      //   "/aventapi/user_notifications-user_id-sender_id",
      //   {
      //     body: {
      //       user_id: currentUserId,
      //       sender_id: userId,
      //     },
      //   }
      // );

      const tempUserInfo = { ...userInfo };

      tempUserInfo.isPending = false;
      tempUserInfo.isFriends = true;
      tempUserInfo.isRequested = false;
      tempUserInfo.friendCount += 1;

      setUserInfo(tempUserInfo);

      sendNotification("AcceptRequest");
    } catch (e) {
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to accept this friend request. Please try again later."
      );
      console.log(e);
    }
  };

  const deleteEvent = async (eventId) => {
    Alert.alert(
      "Delete Event",
      "Are you sure you want to delete this event? You will be unable to reverse this action.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {},
        {
          text: "Delete",
          onPress: async () => {
            try {
              const sqlResult = await API.del(
                "aventapi",
                "/aventapi/event_schedule",
                {
                  body: {
                    event_schedule_id: eventId,
                  },
                }
              );

              if (!sqlResult.success) {
                throw err;
              }
              let tempUpcomingEvents = [...userUpcoming];
              const filteredData = tempUpcomingEvents.filter(
                (item) => item.event_id !== eventId
              );
              setUserUpcoming(filteredData);
              //Delete the user event
            } catch (e) {
              Alert.alert(
                "Oops! Something went wrong",
                "We were unable to delete this event. Please try again later."
              );
            }
          },
        },
      ]
    );

    // getUserInfo();
  };

  //Follow Business
  const followUser = async () => {
    try {
      const postBody = {
        body: {
          business_id: userId,
          user_id: currentUserId,
        },
      };

      const restData = await API.post(
        "aventapi",
        "/aventapi/followings",
        postBody
      );

      if (!restData.success) {
        throw err;
      }
      //If following is a success, update following id and attempt to send notification
      const tempUserInfo = { ...userInfo };
      tempUserInfo.isFollowing = true;
      tempUserInfo.followingCount += 1;
      tempUserInfo.following_id = restData.newFollowingsId;

      setUserInfo(tempUserInfo);

      //THIS ROUTE HAS BEEN COMBINED WITH THE ABOVE ROUTE IN A DB TRANSACTION
      try {
        const newFollowerBody = {
          body: {
            business_id: userId,
            user_id: currentUserId,
          },
        };

        const newFollower = await API.post(
          "aventapi",
          "/aventapi/business_notifications",
          newFollowerBody
        );

        if (newFollower.success) {
          sendNotification("NewFollower");
        } else {
          console.error(
            "There was an issue sending the new follower notificaion"
          );
        }
      } catch (e) {
        console.error("There was an error sending the notification");
      }
    } catch (e) {
      console.error(e);
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to add this bussiness to your followings list. Please try again later."
      );
    }
  };

  const confirmUnfollowUser = () => {
    Alert.alert(
      "Unfollow",
      "Are you sure you want to stop following " + userInfo.username + "?",
      [
        {
          text: "Cancel",
          onPress: () => {},
          style: "cancel",
        },
        {
          text: "Unfollow",
          onPress: () => unFollowUser(),
        },
      ]
    );
  };

  const confirmRemoveFollower = () => {
    Alert.alert(
      "Remove Follow",
      "Are you sure you want to remove " +
        userInfo.username +
        " from your followers?",
      [
        {
          text: "Cancel",
          onPress: () => {},
          style: "cancel",
        },
        {
          text: "Remove Follower",
          onPress: () => unFollowUser(),
        },
      ]
    );
  };

  const confirmRemoveFriend = () => {
    Alert.alert(
      "Remove Friend",
      "Are you sure you want to remove " +
        userInfo.username +
        " from your friends list? To change this, you will need to send another friend request.",
      [
        {
          text: "Cancel",
          onPress: () => {},
          style: "cancel",
        },
        {
          text: "Remove Friend",
          onPress: () => removeFriend(),
        },
      ]
    );
  };

  const removeFriend = async () => {
    try {
      const sqlResult = await API.del("aventapi", "/aventapi/friends", {
        body: {
          id: userInfo.friendship_id,
        },
      });
      if (sqlResult.success) {
        const tempUserInfo = { ...userInfo };

        tempUserInfo.isPending = false;
        tempUserInfo.isFriends = false;
        tempUserInfo.isRequested = false;
        if (userInfo.isFriends) {
          tempUserInfo.friendCount -= 1;
        }

        setUserInfo(tempUserInfo);
      } else {
        throw err;
      }
    } catch (e) {
      console.error(e);
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to remove this friend. Please try again later."
      );
    }
  };

  //Unfollow Business
  const unFollowUser = async () => {
    try {
      const tempUserInfo = { ...userInfo };

      tempUserInfo.isFollowing = false;
      tempUserInfo.isFollower = false;

      tempUserInfo.followingCount -= 1;

      setUserInfo(tempUserInfo);

      const sqlResult = await API.del("aventapi", "/aventapi/followings", {
        body: {
          followingsId: userInfo.following_id,
        },
      });
    } catch (e) {
      console.error(e);
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to remove this business from your followings list. Please try again later."
      );
    }
  };

  const navigation = useNavigation();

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
            ? "You have not checked in anywhere"
            : userInfo.isFriends
            ? userInfo.username + " has not checked in anywhere"
            : "Become friends with " +
              userInfo.username +
              " to view their check ins"}
        </Text>
      </View>
    );
  };

  if (!userInfo) {
    const ProfileSkeleton = () => {
      return (
        <View
          pointerEvents="box-none"
          style={{
            borderBottomColor: "rgba(0, 0, 0, 0.1)",
            borderBottomWidth: 1,
          }}
        >
          <View
            pointerEvents="none"
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginTop: 10,
            }}
          >
            <Skeleton
              width={100}
              height={100}
              borderRadius={500}
              circle={true}
              style={{ marginLeft: 10 }}
            />
            <View style={{ paddingLeft: 15, marginRight: 75 }}>
              <Skeleton width={200} height={25} style={{ marginBottom: 5 }} />
            </View>
          </View>
          <View pointerEvents="none" style={{ marginHorizontal: 15 }}>
            <Skeleton
              width={Dimensions.get("screen").width - 30}
              height={20}
              style={{ marginTop: 10 }}
            />
          </View>
          <View style={{ marginHorizontal: 15 }}>
            <Skeleton
              style={{ marginTop: 15 }}
              circle={true}
              width={Dimensions.get("screen").width - 30}
              height={35}
            />
          </View>

          <View style={{ marginHorizontal: 15 }}>
            <Skeleton
              width={Dimensions.get("screen").width - 30}
              height={40}
              style={{ marginTop: 10, marginBottom: 10 }}
            />
          </View>
        </View>
      );
    };

    return (
      <View style={styles.container}>
        <View style={[styles.appbar, { elevation: 0 }]}>
          <SafeAreaView style={{ backgroundColor: "white" }}>
            {userId == currentUserId ? (
              <Header
                firstIcon="notifications"
                firstIconOnPress={() => navigation.navigate("Notifications")}
                secondIcon="settings"
                secondIconOnPress={() => navigation.navigate("Settings")}
              />
            ) : (
              <Header
                leftIcon="arrow-back"
                leftOnPress={() => navigation.goBack()}
              ></Header>
            )}

            {/* <ActivityIndicator color="yellow" size="large" /> */}
          </SafeAreaView>
        </View>
        <Tabs.Container
          renderHeader={ProfileSkeleton}
          renderTabBar={(props) => (
            <MaterialTabBar {...props} indicatorStyle={{ height: 0 }} />
          )}
        >
          {/* <Tabs.Tab name="" /> */}
        </Tabs.Container>
      </View>
    );
  }

  const PersonalHeader = () => {
    return (
      <View>
        <ProfileHeader />
      </View>
    );
  };

  const ProfileHeader = () => {
    return (
      <View pointerEvents="box-none">
        <View
          pointerEvents="none"
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginTop: 10,
          }}
        >
          <Image
            style={{
              borderRadius: 500,
              width: 100,
              height: 100,
              marginLeft: 10,
              borderWidth: 2,
            }}
            contentFit="cover"
            source={{
              uri: userInfo.pictureUri,
            }}
            cachePolicy={"memory-disk"}
          />
          <View
            pointerEvents="none"
            style={{ paddingLeft: 15, marginRight: 75 }}
          >
            {(userInfo.user_type_id == global.personalUserId &&
              userInfo.name) ||
            userInfo.user_type_id == global.businessUserId ? (
              <View style={{ flexDirection: "row" }}>
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: "bold",
                    color: "black",
                    flex: 1,
                    flexWrap: "wrap",
                  }}
                >
                  {userInfo.isBusiness ? userInfo.username : userInfo.name}
                </Text>
              </View>
            ) : (
              <></>
            )}
            {userInfo.isBusiness && userInfo.business_type ? (
              <Text style={{ fontSize: 16, color: "black" }}>
                {userInfo.business_type}
              </Text>
            ) : (
              !userInfo.isBusiness && (
                <Text style={!userInfo.name ? { fontSize: 24 } : {}}>
                  @{userInfo.username}
                </Text>
              )
            )}
            <View
              style={{
                flexDirection: "row",
                width: Dimensions.get("screen").width - 135,
              }}
            >
              {userInfo.isBusiness && userInfo.address && (
                <Text style={{ flex: 1, flexWrap: "wrap", color: "#808080" }}>
                  {userInfo.address}
                </Text>
              )}
            </View>
          </View>
        </View>

        <View pointerEvents="none" style={{ marginHorizontal: 15 }}>
          {userInfo.bio && (
            <Text
              style={{
                color: "black",
                marginTop: 10,
                fontSize: 18,
              }}
            >
              {userInfo.bio}
            </Text>
          )}
        </View>
        <View style={{ marginHorizontal: 15 }}>
          {userInfo.isBusiness && userInfo.website_url ? (
            <TouchableOpacity
              onPress={() => Linking.openURL(userInfo.website_url)}
            >
              <Text style={{ fontSize: 18, color: "blue", marginTop: 5 }}>
                {userInfo.website_url}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={{ marginBottom: 10 }}></View>
          )}
          {userInfo.isBusiness && (
            <TouchableOpacity
              onPress={() => {
                if (userInfo.following_count != 0) {
                  const pushAction = StackActions.push("Followers", {
                    userId: userId,
                    viewFriends: false,
                    viewFollowers: true,
                    isUser: userInfo.isUser,
                  });
                  navigation.dispatch(pushAction);
                }
              }}
            >
              <Text
                style={{
                  fontWeight: "bold",
                  color: "black",
                  fontSize: 18,
                  marginTop: 5,
                }}
              >
                {userInfo.follower_count} Followers
              </Text>
            </TouchableOpacity>
          )}
          {userInfo.isUser ? (
            <View>
              <CustomButton
                text="Edit Profile"
                type="secondary"
                fgColor="black"
                padding={8}
                borderRadius={100}
                onPress={() =>
                  navigation.navigate({
                    name: "EditProfile",
                    params: { userInfo: userInfo },
                  })
                }
                shadowStyle={false}
              />
              {userInfo.isBusiness && (
                <CustomButton
                  text="Create Event"
                  type="primary"
                  fgColor="black"
                  padding={8}
                  borderRadius={100}
                  onPress={() =>
                    navigation.navigate({
                      name: "PromoteEvent",
                    })
                  }
                  shadowStyle={false}
                />
              )}
            </View>
          ) : userInfo.isBusiness && userInfo.isFollowing ? (
            <CustomButton
              onPress={confirmUnfollowUser}
              text="Following"
              padding={8}
              borderRadius={100}
              shadowStyle={false}
            />
          ) : userInfo.isBusiness &&
            !userInfo.isFollowing &&
            currentUserType == global.personalUserId ? (
            <CustomButton
              onPress={followUser}
              text="Follow"
              type="secondary"
              fgColor="black"
              padding={8}
              borderRadius={100}
              shadowStyle={false}
            />
          ) : !userInfo.isBusiness &&
            !userInfo.isFollower &&
            currentUserType == global.businessUserId ? (
            <View></View>
          ) : userInfo.isBusiness &&
            currentUserType == global.businessUserId ? (
            <View></View>
          ) : userInfo.isRequested ? (
            <View style={{ alignItems: "center" }}>
              <Text>{userInfo.username} wants to be your friend</Text>
              <CustomButton
                onPress={acceptFriendRequest}
                text="Accept"
                type="primary"
                fgColor="black"
                padding={8}
                borderRadius={100}
              />
              <CustomButton
                onPress={declineFriendRequest}
                text="Decline"
                type="secondary"
                fgColor="black"
                padding={8}
                borderRadius={100}
              />
            </View>
          ) : (
            <CustomButton
              onPress={
                userInfo.isFriends
                  ? confirmRemoveFriend
                  : userInfo.isPending
                  ? cancelFriendRequest
                  : userInfo.isFollower
                  ? confirmRemoveFollower
                  : sendFriendRequest
              }
              text={
                userInfo.isFriends
                  ? "Friends"
                  : userInfo.isPending
                  ? "Requested"
                  : userInfo.isFollower
                  ? "Remove Follower"
                  : "Add Friend"
              }
              type={userInfo.isFriends ? "primary" : "secondary"}
              fgColor="black"
              padding={8}
              borderRadius={100}
              shadowStyle={false}
            />
          )}
        </View>
        {!userInfo.isBusiness && (
          <View>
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
                    userInfo.attendedCount != 0 &&
                    (userInfo.isFriends || userInfo.isUser)
                  ) {
                    const pushAction = StackActions.push("Events", {
                      userId: userId,
                    });
                    navigation.dispatch(pushAction);
                  }
                }}
                style={{ width: Dimensions.get("screen").width / 3 }}
              >
                <Text style={styles.profileNum}>{userInfo.attended_count}</Text>
                <Text style={styles.profileNumLabel}>Check Ins</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  if (
                    userInfo.followingCount != 0 &&
                    (userInfo.isFriends || userInfo.isUser)
                  ) {
                    const pushAction = StackActions.push("Followers", {
                      userId: userId,
                      viewFriends: false,
                      viewFollowers: false,
                      isUser: userInfo.isUser,
                    });
                    navigation.dispatch(pushAction);
                  }
                }}
                style={{ width: Dimensions.get("screen").width / 3 }}
              >
                <Text style={styles.profileNum}>
                  {userInfo.following_count}
                </Text>
                <Text style={styles.profileNumLabel}>Following</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{
                  width: Dimensions.get("screen").width / 3,
                }}
                onPress={() => {
                  if (
                    userInfo.friendCount != 0 &&
                    (userInfo.isFriends || userInfo.isUser)
                  ) {
                    const pushAction = StackActions.push("Followers", {
                      userId: userId,
                      viewFriends: true,
                      viewFollowers: false,
                      isUser: userInfo.isUser,
                    });
                    navigation.dispatch(pushAction);
                  }
                }}
              >
                <Text style={styles.profileNum}>{userInfo.friend_count}</Text>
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
            {/* {currentUserType == "PERSONAL" && (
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
            )} */}
          </View>
        )}
        <View pointerEvents="none">
          {/* {userInfo.isBusiness && (
            <Text
              style={{
                marginLeft: 15,
                fontWeight: "bold",
                color: "black",
                fontSize: 22,
              }}
            >
              Events
            </Text>
          )} */}
        </View>
      </View>
    );
  };

  return userInfo.isBusiness ? (
    <View style={styles.container}>
      <View style={[styles.appbar, { elevation: 0 }]}>
        <SafeAreaView
          style={{
            backgroundColor: "white",
          }}
        >
          {userInfo.isUser && fromMain ? (
            <Header
              firstIcon="notifications"
              secondIcon="settings"
              firstIconOnPress={() => navigation.navigate("Notifications")}
              secondIconOnPress={() =>
                navigation.navigate({
                  name: "Settings",
                  // params: { userInfo: userInfo },
                })
              }
            />
          ) : userInfo.isUser ? (
            <Header
              leftIcon="arrow-back"
              leftOnPress={() => navigation.goBack()}
              firstIcon="notifications"
              secondIcon="settings"
              firstIconOnPress={() => navigation.navigate("Notifications")}
              secondIconOnPress={() =>
                navigation.navigate({
                  name: "Settings",
                  // params: { userInfo: userInfo },
                })
              }
            />
          ) : (
            <Header
              leftIcon="arrow-back"
              leftOnPress={() => navigation.goBack()}
            />
          )}
        </SafeAreaView>
      </View>
      <Tabs.Container
        renderHeader={ProfileHeader}
        renderTabBar={(props) => (
          <MaterialTabBar
            {...props}
            indicatorStyle={{ backgroundColor: "yellow", height: 2 }}
          />
        )}
      >
        <Tabs.Tab name="Weekly Events">
          {weeklyEvents ? (
            <WeeklyEventsView
              events={weeklyEvents}
              isUser={userInfo.isUser}
              username={userInfo.username}
            />
          ) : (
            <SafeAreaView
              style={{
                flex: 1,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <ActivityIndicator color={global.primaryColor} size="large" />
            </SafeAreaView>
          )}
        </Tabs.Tab>
        <Tabs.Tab name="Special Events">
          {userUpcoming ? (
            <UpcomingEventsScreen
              showSpinner={showSpinner}
              onEndReached={() => {
                if (!upcomingEnd) {
                  setShowSpinner(true);
                  getUserUpcoming(userId, false);
                }
              }}
              upcomingEvents={userUpcoming}
              isUser={userInfo.isUser}
              username={userInfo.username}
              deleteEvent={deleteEvent}
            />
          ) : (
            <SafeAreaView
              style={{
                flex: 1,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <ActivityIndicator color={global.primaryColor} size="large" />
            </SafeAreaView>
          )}
        </Tabs.Tab>
        {/* <Tabs.Tab name="Past">
          {userPast ? (
            <PastEventsScreen
              showSpinner={showSpinner}
              onEndReached={getUserPast}
              pastEvents={userPast}
              isUser={userInfo.isUser}
              username={userInfo.username}
            />
          ) : (
            <SafeAreaView
              style={{
                flex: 1,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <ActivityIndicator color={global.primaryColor} size="large" />
            </SafeAreaView>
          )}
        </Tabs.Tab> */}
      </Tabs.Container>
    </View>
  ) : (
    <View
      style={[
        styles.container,
        currentUserType == global.businessUserId
          ? { backgroundColor: "white" }
          : {},
      ]}
    >
      <View style={[styles.appbar, { elevation: 0 }]}>
        <SafeAreaView
          style={{
            backgroundColor: "white",
          }}
        >
          {userInfo.isUser && fromMain ? (
            <Header
              firstIcon="notifications"
              secondIcon="settings"
              firstIconOnPress={() => navigation.navigate("Notifications")}
              secondIconOnPress={() =>
                navigation.navigate({
                  name: "Settings",
                  // params: { userInfo: userInfo },
                })
              }
            />
          ) : userInfo.isUser ? (
            <Header
              leftIcon="arrow-back"
              leftOnPress={() => navigation.goBack()}
              firstIcon="notifications"
              secondIcon="settings"
              firstIconOnPress={() => navigation.navigate("Notifications")}
              secondIconOnPress={() =>
                navigation.navigate({
                  name: "Settings",
                  // params: { userInfo: userInfo },
                })
              }
            />
          ) : (
            <Header
              leftIcon="arrow-back"
              leftOnPress={() => navigation.goBack()}
            />
          )}
        </SafeAreaView>
      </View>

      {currentUserType == global.personalUserId ? (
        <Tabs.Container
          renderHeader={ProfileHeader}
          renderTabBar={(props) => (
            <MaterialTabBar
              {...props}
              indicatorStyle={{
                height: 0,
              }}
              labelStyle={{
                alignSelf: "flex-start",
                marginLeft: 5,
                fontWeight: "bold",
                color: "black",
                fontSize: 22,
                textTransform: "capitalize",
              }}
            />
          )}
        >
          <Tabs.Tab name={"Check Ins"}>
            {!userCheckIns ? (
              <SafeAreaView
                style={{
                  flex: 1,
                }}
              >
                <ActivityIndicator color={global.primaryColor} size="large" />
              </SafeAreaView>
            ) : (
              <Tabs.FlatList
                style={{ marginTop: 5 }}
                ListEmptyComponent={<ListEmpty />}
                data={userCheckIns}
                ListFooterComponent={
                  showSpinner ? (
                    <SafeAreaView style={{ flex: 1 }}>
                      <ActivityIndicator
                        color={global.primaryColor}
                        size="large"
                      />
                    </SafeAreaView>
                  ) : (
                    userInfo.isFriends &&
                    userCheckIns.length > 15 && (
                      <View
                        style={{
                          marginHorizontal: 30,
                          marginTop: 15,
                          marginBottom: 100,
                        }}
                      >
                        <CustomButton
                          text="View More"
                          type="primary"
                          fgColor="black"
                          padding={8}
                          borderRadius={100}
                          onPress={() => {
                            const pushAction = StackActions.push("Events", {
                              userId: userId,
                            });
                            navigation.dispatch(pushAction);
                          }}
                        />
                      </View>
                    )
                  )
                }
                renderItem={({ item, index }) => (
                  <UserListItem
                    index={index}
                    profilePicture={item.picture_key}
                    text={item.event_name}
                    secondaryText={moment(item.start_date_time).format(
                      "MMMM Do YYYY"
                    )}
                    onPress={() =>
                      navigation.navigate({
                        name: "Event",
                        params: {
                          eventId: item.event_id,
                        },
                      })
                    }
                  />
                )}
              />
            )}
          </Tabs.Tab>
        </Tabs.Container>
      ) : (
        <PersonalHeader />
      )}

      {/* <PersonalProfile propUserInfo={userInfo} setUserInfo={setUserInfo} /> */}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#eceff1",
    height: Platform.OS === "web" ? "100vh" : "100%",
  },
  appbar: {
    borderBottomColor: "rgba(0, 0, 0, 0.1)",
    zIndex: 1,
  },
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

export default ProfileScreen;
