import {
  View,
  Text,
  FlatList,
  Dimensions,
  ActivityIndicator,
} from "react-native";
import Header from "../../components/Header";
import UserListItem from "../../components/UserListItem";
import SmallButton from "../../components/SmallButton";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/core";
import { format } from "date-fns";
import { StackActions } from "@react-navigation/native";
import React, { useState, useEffect } from "react";
import { API, Storage } from "aws-amplify";
import * as FileSystem from "expo-file-system";
import moment from "moment";

const Events = (props) => {
  const navigation = useNavigation();
  const userId = props.route.params.userId;
  const [eventList, setEventList] = useState(undefined);
  const [nextToken, setNextToken] = useState(null);
  const [eventsEnd, setEventsEnd] = useState(false);
  const [showSpinner, setShowSpinner] = useState(true);
  const [offset, setOffset] = useState(0);
  const loadLimit = 15;

  useEffect(() => {
    getUserEvents(userId);
  }, []);

  const getUserEvents = async (userId) => {
    if (eventsEnd) {
      return;
    }
    let tempEvents = await API.get(
      "aventapi",
      "/aventapi/attended_events-userId",
      {
        queryStringParameters: {
          id: userId,
          offset: offset,
          limit: loadLimit,
        },
      }
    );

    //get user pictures
    tempEvents.data = await Promise.all(
      tempEvents.data.map(async (item) => {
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

    setOffset(offset + loadLimit);

    if (tempEvents.data.length == 0) {
      setEventsEnd(true);
      setShowSpinner(false);
    }

    if (eventList) {
      setEventList([...eventList, ...tempEvents.data]);
    } else {
      setEventList(tempEvents.data);
    }
  };

  if (!eventList) {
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
      <View style={{ height: Dimensions.get("window").height }}>
        <Header
          leftIcon="arrow-back"
          leftOnPress={() => navigation.goBack()}
          title="Check Ins"
        />
        <FlatList
          data={eventList}
          onEndReached={() => {
            if (!eventsEnd) {
              setShowSpinner(true);
              getUserEvents(userId);
            }
          }}
          renderItem={({ item, index }) => (
            <UserListItem
              profilePicture={item.picture_key}
              text={item.event_name}
              secondaryText={moment(item.start_date_time).format(
                "MMMM Do YYYY"
              )}
              onPress={() => {
                const pushAction = StackActions.push("Event", {
                  eventId: item.event_id,
                });
                navigation.dispatch(pushAction);
              }}
            />
          )}
          ListFooterComponent={
            showSpinner && (
              <SafeAreaView style={{ flex: 1 }}>
                <ActivityIndicator color={global.primaryColor} size="large" />
              </SafeAreaView>
            )
          }
        />
      </View>
    </SafeAreaView>
  );
};

export default Events;
