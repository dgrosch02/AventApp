import {
  View,
  Text,
  FlatList,
  Dimensions,
  Alert,
  ActivityIndicator,
  VirtualizedList,
  Image,
} from "react-native";
import Header from "../../components/Header";
import UserListItem from "../../components/UserListItem";
import SmallButton from "../../components/SmallButton";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/core";
import { API, Storage } from "aws-amplify";
import React, { useState, useEffect } from "react";
import { StackActions } from "@react-navigation/native";
import * as FileSystem from "expo-file-system";
import { manipulateAsync, FlipType, SaveFormat } from "expo-image-manipulator";
import { Asset } from "expo-asset";

const Followers = (props) => {
  const navigation = useNavigation();
  const userId = props.route.params.userId;
  const viewFriends = props.route.params?.viewFriends;
  const viewFollowers = props.route.params?.viewFollowers;
  const [usersList, setUsersList] = useState(undefined);
  const currentUserId = global.currentUserId;
  const isUser = props.route.params?.isUser;
  const [nextToken, setNextToken] = useState(null);
  const [showSpinner, setShowSpinner] = useState(true);
  const [listEnd, setListEnd] = useState(false);
  const [offset, setOffset] = useState(0);
  const loadLimit = 15;
  const defaultPicture = require("../../../assets/images/default-profile-picture.jpg");

  useEffect(() => {
    getItems();
  }, []);

  const getItems = async () => {
    let tempItems;
    let dataItems;
    let tempNextToken;

    if (listEnd) {
      return;
    }

    if (viewFriends) {
      tempItems = await API.get("aventapi", "/aventapi/getUserFriends", {
        queryStringParameters: {
          id: userId,
          offset: offset,
          limit: loadLimit,
        },
      });
      dataItems = tempItems.data;
    } else if (viewFollowers) {
      tempItems = await API.get("aventapi", "/aventapi/followers-userId", {
        queryStringParameters: {
          id: userId,
          offset: offset,
          limit: loadLimit,
        },
      });
      dataItems = tempItems.data;
    } else {
      tempItems = await API.get("aventapi", "/aventapi/followings-userId", {
        queryStringParameters: {
          id: userId,
          offset: offset,
          limit: loadLimit,
        },
      });
      dataItems = tempItems.data;
    }

    //get user pictures
    dataItems = await Promise.all(
      dataItems.map(async (item) => {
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
          // item.picture_key = await Storage.get(item.picture_key);
        }
        return item;
      })
    );

    setOffset(offset + loadLimit);

    if (dataItems.length < loadLimit) {
      setListEnd(true);
      setShowSpinner(false);
    }

    if (usersList) {
      setUsersList([...usersList, ...dataItems]);
    } else {
      setUsersList(dataItems);
    }
  };

  const removeFollowing = async (following_id, index) => {
    try {
      const sqlResult = await API.del("aventapi", "/aventapi/followings", {
        body: {
          followingsId: following_id,
        },
      });
      if (sqlResult.success) {
        const tempUsersList = [...usersList];
        tempUsersList.splice(index, 1);

        setUsersList(tempUsersList);
      } else {
        throw err;
      }
    } catch (e) {
      console.log(e);
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to remove this business from your followings list. Please try again later."
      );
    }
  };

  const removeFriend = async (friendship_id, index) => {
    try {
      const sqlResult = await API.del("aventapi", "/aventapi/friends", {
        body: {
          id: friendship_id,
        },
      });
      if (sqlResult.success) {
        const tempUsersList = [...usersList];
        tempUsersList.splice(index, 1);

        setUsersList(tempUsersList);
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

  const confirmRemoveFollowing = (otherUserID, index, username) => {
    Alert.alert(
      "Unfollow",
      "Are you sure you want to stop following " + username + "?",
      [
        {
          text: "Cancel",
          onPress: () => {},
          style: "cancel",
        },
        {
          text: "Unfollow",
          onPress: () => removeFollowing(otherUserID, index),
        },
      ]
    );
  };

  const confirmRemoveFriend = (otherUserID, index, username) => {
    Alert.alert(
      "Remove Friend",
      "Are you sure you want to remove " +
        username +
        " from your friends list? To change this, you will need to send another friend request.",
      [
        {
          text: "Cancel",
          onPress: () => {},
          style: "cancel",
        },
        {
          text: "Remove Friend",
          onPress: () => {
            removeFriend(otherUserID, index);
          },
        },
      ]
    );
  };

  const confirmRemoveFollower = (otherUserID, index, username) => {
    Alert.alert(
      "Remove Follower",
      "Are you sure you want to remove " + username + "?",
      [
        {
          text: "Cancel",
          onPress: () => {},
          style: "cancel",
        },
        {
          text: "Remove Follower",
          onPress: () => removeFollowing(otherUserID, index),
        },
      ]
    );
  };

  const loadingFooter = () => {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          marginBottom: 20,
        }}
      >
        <ActivityIndicator color={global.primaryColor} size="large" />
      </SafeAreaView>
    );
  };

  if (!usersList) {
    return (
      <SafeAreaView
        style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
      >
        <ActivityIndicator color={global.primaryColor} size="large" />
      </SafeAreaView>
    );
  }

  const keyExtractor = (item, index) => "key" + index;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "white" }}>
      <View style={{ height: Dimensions.get("window").height }}>
        <Header
          leftIcon="arrow-back"
          leftOnPress={() => {
            navigation.goBack();
          }}
          title={
            viewFriends ? "Friends" : viewFollowers ? "Followers" : "Following"
          }
        />
        <FlatList
          data={usersList}
          maxToRenderPerBatch={25}
          initialNumToRender={20}
          onEndReached={() => {
            if (!listEnd) {
              setShowSpinner(true);
              getItems();
            }
          }}
          removeClippedSubviews={true}
          ListFooterComponent={showSpinner && loadingFooter}
          keyExtractor={keyExtractor}
          renderItem={({ item, index }) => {
            return (
              <UserListItem
                shouldComponentUpdate={false}
                profilePicture={item.picture_key}
                text={item.username}
                button1={
                  isUser && (
                    <SmallButton
                      text={
                        viewFollowers || viewFriends ? "Remove" : "Unfollow"
                      }
                      type="danger"
                      onPress={() => {
                        if (viewFollowers) {
                          confirmRemoveFollower(
                            item.following_id,
                            index,
                            item.username
                          );
                        } else if (viewFriends) {
                          confirmRemoveFriend(
                            item.friendship_id,
                            index,
                            item.username
                          );
                        } else {
                          confirmRemoveFollowing(
                            item.following_id,
                            index,
                            item.username
                          );
                        }
                      }}
                    />
                  )
                }
                onPress={() => {
                  const pushAction = StackActions.push("OtherProfile", {
                    userId: item.friend_user_id,
                    userTypeId: item.user_type_id,
                  });
                  navigation.dispatch(pushAction);
                }}
              />
            );
          }}
        />
      </View>
    </SafeAreaView>
  );
};

export default Followers;
