import {
  View,
  Text,
  ScrollView,
  Dimensions,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import React, { useState, useEffect } from "react";
import { Amplify, Storage } from "aws-amplify";
import Header from "../../components/Header";
import UserListItem from "../../components/UserListItem";
import SmallButton from "../../components/SmallButton";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/core";
import { API } from "aws-amplify";
import { StackActions } from "@react-navigation/native";
import { Skeleton } from "@rneui/themed";
//This variable is used to differentiate between users and businesses in notifications page
//Backend won't use variable any more but it is used in line 160: notifiations={viewFollowers} and used to decide on the styling for the button sent to notificationsListItem.js
var viewFollowers = false;

const NotificationsScreen = () => {
  const [recent, setRecent] = useState([]);
  const [earlier, setEarlier] = useState([]);
  const [notifications, setNotifications] = useState(null);
  const [listEnd, setListEnd] = useState(false);
  const [showSpinner, setShowSpinner] = useState(true);
  const [offset, setOffset] = useState(0);
  const loadLimit = 50;
  const currentUserId = global.currentUserId;
  const currentUserType = global.currentUser.user_type_id;

  useEffect(() => {
    (async () => {
      getNotifications();
    })();
  }, []);

  const getNotifications = async () => {
    if (listEnd) {
      return;
    }

    let sqlResult;
    if (currentUserType == global.personalUserId) {
      sqlResult = await API.get(
        "aventapi",
        "/aventapi/user_notifications-userId",
        {
          queryStringParameters: {
            id: currentUserId,
            offset: offset,
            limit: loadLimit,
          },
        }
      );

      //UPDATE UNSEEN NOTIFICATIONS
      global.unseenNotifs = false;

      let seenNotifications = await API.post(
        "aventapi",
        "/aventapi/user_notifications-seen",
        {
          body: {
            id: currentUserId,
          },
        }
      );
    } else if (
      currentUserType == global.businessUserId ||
      currentUserType == global.businessConvertId
    ) {
      sqlResult = await API.get(
        "aventapi",
        "/aventapi/business_notifications-businessId",
        {
          queryStringParameters: {
            id: currentUserId,
            offset: offset,
            limit: loadLimit,
          },
        }
      );

      global.unseenNotifs = false;
      //UPDATE UNSEEN NOTIFICATIONS
      let seenNotifications = await API.post(
        "aventapi",
        "/aventapi/business_notifications-seen",
        {
          body: {
            id: currentUserId,
          },
        }
      );
    }

    let tempNotifications = sqlResult.data;

    tempNotifications = await Promise.all(
      tempNotifications.map(async (item) => {
        const image = await Storage.get(item.picture_key);
        item.picture_key = image;

        return item;
      })
    );

    setOffset(offset + loadLimit);

    if (tempNotifications.length < loadLimit) {
      setListEnd(true);
      setShowSpinner(false);
    }

    tempNotifications.map((tempNotifications) => {
      tempNotifications.body = updateText(tempNotifications);
    });

    if (notifications) {
      setNotifications([...notifications, ...tempNotifications]);
      setRecent([...notifications, ...tempNotifications]);
    } else {
      setNotifications(tempNotifications);
      setRecent(tempNotifications);
    }

    global.currentUser.unseenNotifs = [];
  };

  const sendNotification = async (notifType, toUser) => {
    try {
      let userNotificationTokens = await API.get(
        "aventapi",
        "/aventapi/notification_tokens-userId",
        {
          queryStringParameters: {
            id: toUser,
          },
        }
      );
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
    } catch (e) {
      console.log(e);
    }
  };

  const acceptFriendRequest = async (index, senderId, notification_id) => {
    try {
      //update friends table
      let sqlResult = await API.post("aventapi", "/aventapi/friends-accept", {
        body: {
          user_id: senderId,
          friend_id: currentUserId,
        },
      });

      //delete notification
      // THIS HAS BEEN ADDED TO THE ABOVE TRANSACTION AS A DB TRANSACTION
      // const sqlResult = await API.del(
      //   "aventapi",
      //   "/aventapi/user_notifications",
      //   {
      //     body: {
      //       notification_id: notification_id,
      //     },
      //   }
      // );

      if (!sqlResult.success) {
        throw err;
      }

      const tempRecent = [...recent];
      tempRecent.splice(index, 1);
      setNotifications(tempRecent);

      //SEND PUSH NOTIFICATION
      sendNotification("AcceptRequest", senderId);
    } catch (e) {
      console.error(e);
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to accept this friend request. Please try again later."
      );
    }
  };

  const declineFriendRequest = async (index, senderId, notification_id) => {
    try {
      //delete from friends table
      let deleteFriends = await API.del(
        "aventapi",
        "/aventapi/friends-user_id-friend_id-notification_id",
        {
          body: {
            user_id: senderId,
            friend_id: currentUserId,
            notification_id: notification_id,
          },
        }
      );

      if (!deleteFriends.success) {
        throw err;
      }

      //delete notification
      //THIS IS NOW APART OF THE ABOVE ROUTE AS A DB TRANSACTION
      // const sqlResult = await API.del(
      //   "aventapi",
      //   "/aventapi/user_notifications",
      //   {
      //     body: {
      //       notification_id: notification_id,
      //     },
      //   }
      // );

      // if (!sqlResult.success) {
      //   throw err;
      // }

      const tempRecent = [...recent];
      tempRecent.splice(index, 1);
      setNotifications(tempRecent);
    } catch (e) {
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to decline this friend request. Please try again later."
      );
      console.error(e);
    }
  };

  const updateText = (notif) => {
    if (notif.notification_type_id == global.postCommentNotificaion) {
      return notif.username + " commented on a post: " + notif.Comment.text;
    } else if (notif.notification_type_id == global.friendRequestNotification) {
      return notif.username + " wants to be your friend";
    } else if (notif.notification_type_id == global.newFollowerNotification) {
      return notif.username + " has started following you";
    } else {
      return "this is a notifications";
    }
  };

  const organizeNotifications = (notifications) => {
    // let currTime = new Date();
    // let lastWeek = new Date();
    // let orgRecent = [];
    // let orgEarlier = [];
    // lastWeek.setDate(lastWeek.getDate() - 7);
    // for (var x = 0; x < notifications.length; x++) {
    //   notifications[x].body = updateText(notifications[x]);
    //   const currentTimestamp = currTime.getTime();
    //   const lastWeekTimestamp = lastWeek.getTime();
    //   let notificationDate = new Date(notifications[x].createdAt);
    //   const originalTimestamp = notificationDate.getTime();
    //   if (
    //     originalTimestamp >= lastWeekTimestamp &&
    //     originalTimestamp <= currentTimestamp
    //   ) {
    //     orgRecent.push(notifications[x]);
    //   } else {
    //     orgEarlier.push(notifications[x]);
    //   }
    // }
    // setRecent(orgRecent);
    // setEarlier(orgEarlier);
    // setNotifications(notifications);
  };

  function confirm(index) {
    console.warn("Confirm this item: " + notifications[index].id);
  }
  function destroy(index) {
    console.warn("Destroy this item: " + notifications[index].id);
  }

  const navigation = useNavigation();

  if (!notifications) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "white" }}>
        <View style={{ height: Dimensions.get("window").height }}>
          <Header 
            leftIcon="arrow-back" 
            title="Notifications"
            leftOnPress={() => navigation.goBack()} 
          />
          <FlatList
            data={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]}
            renderItem={() => (
              <View
                style={{
                  flexDirection: "row",
                  flex: 1,
                  flexGrow: 1,
                  alignItems: "center",
                  marginBottom: 9,
                }}
              >
                <View style={{ flex: 2 }}>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Skeleton
                      style={{ marginLeft: 10 }}
                      circle={true}
                      height={50}
                      width={50}
                    />

                    <View
                      style={{
                        marginLeft: 10,
                        flex: 2,
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      <Skeleton height={14} width={150} />
                      <Skeleton height={14} width={150} />
                    </View>
                  </View>
                </View>
              </View>
            )}
            scrollEnabled={false}
          />
        </View>
        {/* <ActivityIndicator color="yellow" size="large" /> */}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "white" }}>
      <View style={{ height: Dimensions.get("window").height }}>
        <Header
          leftIcon="arrow-back"
          title="Notifications"
          leftOnPress={() => navigation.goBack()}
        />
        <View
          contentContainerStyle={{ paddingBottom: 80 }}
          style={{
            backgroundColor: "white",
          }}
        >
          {/* <View style={styles.topText}>
            <Text style={styles.sectionText}>Recent</Text>
          </View> */}
          {recent.length == 0 ? (
            <Text
              style={{
                alignSelf: "center",
                marginTop: "33%",
                fontSize: 20,
              }}
            >
              No recent notifications
            </Text>
          ) : (
            <FlatList
              data={notifications}
              onEndReached={() => {
                if (!listEnd) {
                  setShowSpinner();
                  getNotifications();
                }
              }}
              onEndReachedThreshold={0.5}
              ListFooterComponent={
                showSpinner && (
                  <SafeAreaView style={{ flex: 1 }}>
                    <ActivityIndicator
                      color={global.primaryColor}
                      size="large"
                    />
                  </SafeAreaView>
                )
              }
              renderItem={({ item, index }) => (
                <UserListItem
                  key={index}
                  onPress={() => {
                    if ((item.type = "NewFollower")) {
                      const pushAction = StackActions.push("OtherProfile", {
                        userId: item.sender_id,
                      });
                      navigation.dispatch(pushAction);
                    }
                  }}
                  profilePicture={item.picture_key}
                  text={item["body"]}
                  notification={viewFollowers}
                  button1={
                    item.notification_type_id ==
                      global.newFollowerNotification ||
                    item.notification_type_id ==
                      global.postCommentNotificaion ? (
                      <></>
                    ) : (
                      <SmallButton
                        text={"Accept"}
                        type="secondary"
                        bgColor={global.primaryColor}
                        fgColor="black"
                        onPress={() => {
                          if (
                            item.notification_type_id ==
                            global.friendRequestNotification
                          ) {
                            acceptFriendRequest(
                              index,
                              item.sender_id,
                              item.notification_id
                            );
                          } else {
                            confirm(index);
                          }
                        }}
                      />
                    )
                  }
                  button2={
                    item.notification_type_id ==
                      global.newFollowerNotification ||
                    (item.type == item.notification_type_id) ==
                      global.postCommentNotificaion ? (
                      <></>
                    ) : (
                      <SmallButton
                        text={viewFollowers ? "Remove" : "Decline"}
                        type="secondary"
                        bgColor="#EBEFF2"
                        fgColor="black"
                        onPress={() => {
                          if (
                            item.notification_type_id ==
                            global.friendRequestNotification
                          ) {
                            declineFriendRequest(
                              index,
                              item.sender_id,
                              item.notification_id
                            );
                          } else {
                            destroy(index);
                          }
                        }}
                      />
                    )
                  }
                />
              )}
            />
          )}
          {/* <View style={styles.topText}>
            <Text style={styles.sectionText}>Earlier</Text>
          </View>
          {earlier.length == 0 ? (
            <Text style={{ alignSelf: "center" }}>
              No earlier notifications
            </Text>
          ) : (
            earlier.map((item, index) => (
              <UserListItem
                key={index}
                // profilePicture={item["picture"]}
                text={item["body"]}
                notification={viewFollowers}
                button1={
                  viewFollowers ? (
                    <></>
                  ) : (
                    <SmallButton
                      text={"Confirm"}
                      type="secondary"
                      bgColor="yellow"
                      fgColor="black"
                      onPress={() => confirm(index)}
                    />
                  )
                }
                button2={<SmallButton
                  text={viewFollowers ? "Remove" : "Decline"}
                  type="secondary"
                  bgColor="#EBEFF2"
                  fgColor="black"
                  onPress={() => destroy(index)}
                />}
              />
            ))
          )} */}
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  sectionText: {
    marginTop: 15,
    padding: 10,
    // marginBottom: 5,
    fontWeight: "bold",
    color: "grey",
    fontSize: 18,
  },
  topText: {
    borderBottomWidth: 1,
    borderColor: "grey",
    marginVertical: 5,
    marginHorizontal: 10,
  },
});

export default NotificationsScreen;
