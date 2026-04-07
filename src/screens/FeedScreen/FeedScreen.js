import {
  View,
  FlatList,
  Text,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import Header from "../../components/Header";
import React, { useEffect, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { API, Storage } from "aws-amplify";
import FeedItem from "./FeedItem";
import { useNavigation } from "@react-navigation/core";
import moment from "moment-timezone";
import SmallButton from "../../components/SmallButton";
import { useFocusEffect } from "@react-navigation/native";

const FeedScreen = () => {
  const navigation = useNavigation();

  const [coords, setCoords] = useState({
    latitude: null,
    longitude: null,
    latitudeDelta: null,
    longitudeDelta: null,
  });

  const [postData, setPostData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const getLocation = async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          setErrorMsg("Permission to access location was denied");
          return;
        }
        let currLocation = await Location.getLastKnownPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setCoords({
          ...coords,
          latitude: currLocation.coords.latitude,
          longitude: currLocation.coords.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });

        // setUpdateEvents(true);
      } catch (e) {
        setCoords({
          ...coords,
          latitude: 39.952341,
          longitude: -75.148501,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });

        // setUpdateEvents(true);
      }
    };
    getLocation();
  }, []);

  const getPosts = async () => {
    const localNow = new Date();
    const localBegin = new Date();
    localNow.setHours(23);
    localNow.setMinutes(59);
    localNow.setSeconds(59);
    localBegin.setHours(0);
    localBegin.setMinutes(0);
    localBegin.setSeconds(0);
    const utcEndDay = moment(localNow).utc().format("YYYY-MM-DD HH:mm:ss");
    const utcBeginDay = moment(localBegin).utc().format("YYYY-MM-DD HH:mm:ss");
    let data = [];

    const selfCheckIn = await API.get(
      "aventapi",
      "/aventapi/selfCheckIn-userId",
      {
        queryStringParameters: {
          user_id: global.currentUserId,
          start_date_time: utcBeginDay,
          end_date_time: utcEndDay,
        },
      }
    );

    data.push(...selfCheckIn.data);

    const posts = await API.get("aventapi", "/aventapi/checkInFeed-userId", {
      queryStringParameters: {
        user_id: global.currentUserId,
        start_date_time: utcBeginDay,
        end_date_time: utcEndDay,
      },
    });

    data.push(...posts.data);

    if (data.length != 0) {
      data = await Promise.all(
        data.map(async (post) => {
          const image = await Storage.get(post.event_picture);
          post.event_picture = image;

          // const profilePicture = await Storage.get(post.user_profile_picture);
          // post.user_profile_picture = profilePicture;

          let resizedProfilePictureKey = "300x300/" + post.user_profile_picture;
          let tempImage = await Storage.get(resizedProfilePictureKey);

          let checkImage = await fetch(tempImage);

          if (checkImage.ok) {
            post.user_profile_picture = tempImage;
          } else {
            let resizedImage = await API.get(
              "imageResizeApi",
              "/imageResizeApi",
              {
                queryStringParameters: {
                  picture_key: post.user_profile_picture,
                  width: 300,
                  height: 300,
                },
              }
            );
            post.user_profile_picture = `data:image/jpeg;base64,${resizedImage}`;
          }
          return post;
        })
      );
    }

    setPostData(data);
  };

  useEffect(() => {
    getPosts();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await getPosts();
    setRefreshing(false);
  };

  if (!postData) {
    return (
      <SafeAreaView
        style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
      >
        <ActivityIndicator color={global.primaryColor} size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "white" }}>
      <Header
        firstIcon="notifications"
        firstIconOnPress={() => navigation.navigate("Notifications")}
        secondIcon="search"
        secondIconOnPress={() => {
          navigation.navigate("SearchScreen", {
            user: global.currentUser,
            coords: coords,
          });
        }}
      />
      <View
        style={{
          flex: 1,
          paddingTop: 10,
        }}
      >
        <FlatList
          data={postData}
          style={{ marginBottom: 10 }}
          keyExtractor={(item) => item.post_id.toString()}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
          ListEmptyComponent={
            <View
              style={{
                flex: 1,
                marginTop: "75%",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  marginHorizontal: 50,
                  textAlign: "center",
                  marginBottom: 5,
                }}
              >
                None of your friends have checked in today
              </Text>
              <SmallButton
                text="Find Friends"
                onPress={() => {
                  navigation.navigate("SearchScreen", {
                    user: global.currentUser,
                    coords: coords,
                    initialRoute: "Users",
                  });
                }}
              />
            </View>
          }
          renderItem={({ item, index }) => (
            <FeedItem item={item} finalItem={index == postData.length - 1} />
          )}
        ></FlatList>
      </View>
    </SafeAreaView>
  );
};

export default FeedScreen;
