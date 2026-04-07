import {
  View,
  Text,
  Dimensions,
  StyleSheet,
  TouchableOpacity,
  FlatList,
} from "react-native";
import { Image } from "expo-image";
import Icon from "react-native-vector-icons/FontAwesome";
import MaterialIcon from "react-native-vector-icons/MaterialIcons";
import React, { useEffect, useState } from "react";
import { useNavigation } from "@react-navigation/core";
import { Amplify, Storage } from "aws-amplify";
import moment from "moment";

const FloatingEventItem = ({
  event,
  setSelectedLocationEvents,
  // setMultipleEventView,
  // multipleEventView,
  // isMultipleEvent = false,
}) => {
  const navigation = useNavigation();
  const [pictureUri, setPictureUri] = useState(undefined);
  const [hasMultiple, setHasMultiple] = useState(false);
  const getImage = async (key, event) => {
    if (key) {
      let pictureUrl = await Storage.get(key);
      setPictureUri(pictureUrl);
    }
  };

  const getDayString = (startDateTime, status) => {
    if (status == "ACTIVE") {
      return "";
    }
    let day = moment(moment.utc(startDateTime)).local().format("MM/DD/YYYY");
    let currentDay = moment().format("MM/DD/YYYY");
    if (day == currentDay) {
      return "Today";
    }
    return day;
  };

  const getTimeRemaining = (start, end) => {
    let duration = moment.duration(moment(end).diff(moment()));
    let hours = duration.asHours();

    if (duration < 0) {
      return "Ended";
    }

    if (hours >= 1) {
      hours = hours.toFixed(2);
      let minutes = Math.floor((hours - Math.floor(hours)) * 60);
      if (minutes <= 9) {
        minutes = "0" + minutes;
      }
      return `${Math.floor(hours)}h ${minutes}m`;
    } else {
      let minutes = duration.asMinutes();
      minutes = Math.round(minutes);
      return `${minutes}m`;
    }
  };

  useEffect(() => {}, []);

  useEffect(() => {
    getImage(event.picture_key, event);
    if (event.eventList && event.eventList.length > 1) {
      setHasMultiple(true);
    }
  }, [event]);

  function additionalEvent() {
    if (multipleEventView) {
      setSelectedLocationEvents([]);
      setMultipleEventView(false);
    } else {
      setSelectedLocationEvents(event.eventList);
      setMultipleEventView(true);
    }
  }
  // const currentEvent = event;
  return (
    <TouchableOpacity
      style={[
        styles.content,
        // { marginRight: index == event.length - 1 ? 30 : 0 },
      ]}
      onPress={() =>
        isMultipleEvent
          ? navigation.navigate({
              name: "Event",
              params: { eventId: event.id },
            })
          : event.eventCount && event.eventCount == 1
          ? navigation.navigate({
              name: "Event",
              params: { eventId: event.eventList[0].id },
            })
          : additionalEvent()
      }
    >
      <Image style={[styles.eventImage]} source={{ uri: pictureUri }} />
      <View style={{ marginLeft: 5, flex: 1 }}>
        <View
          style={{
            flexDirection: "row",
            // alignItems: "center",
          }}
        >
          <View style={{ flex: 2 }}>
            <Text
              style={{
                flexWrap: "wrap",
                fontWeight: "bold",
                fontSize: 18,
                color: "black",
              }}
              numberOfLines={1}
            >
              {event.event_name}
            </Text>
            <View style={{ flexDirection: "row" }}>
              <MaterialIcon
                style={{ alignSelf: "center", marginRight: 2 }}
                name={"business"}
                color="black"
                size={15}
              />
              <Text
                style={{
                  fontSize: 16,
                  color: "black",
                }}
                numberOfLines={1}
              >
                {event.host}
              </Text>
            </View>
          </View>

          <View style={{ marginLeft: "auto", flex: 1 }}>
            {event.status != "ACTIVE" && (
              <View
                style={{
                  marginLeft: "auto",
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontStyle: "italic",
                  }}
                >
                  {getDayString(event.start_date_time, event.status)}
                </Text>
              </View>
            )}

            <View
              style={{
                marginLeft: "auto",

                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {event.status == "ACTIVE" &&
                getTimeRemaining(event.startDateTime, event.end_date_time) !=
                  "Ended" && (
                  <View
                    style={{
                      height: 7,
                      width: 7,
                      borderRadius: 100,
                      backgroundColor: "#00fa00",
                      // marginRight: 2,
                    }}
                  ></View>
                )}
              <Text
                style={{
                  fontWeight: "bold",
                  fontSize: 14,
                  color: "black",
                  paddingLeft: 4,
                  // marginLeft: "auto",
                }}
                numberOfLines={1}
              >
                {hasMultiple
                  ? ""
                  : event.status == "UPCOMING" || event.status == "SOON"
                  ? moment(moment.utc(event.start_date_time).toDate())
                      .format("hh:mm A")
                      .replace(/^0(?:0:0?)?/, "")
                  : event.status == "ACTIVE"
                  ? getTimeRemaining(event.start_date_time, event.end_date_time)
                  : "Ended"}
              </Text>
            </View>
          </View>
        </View>

        <Text
          style={{
            fontSize: 15,
            color: "#808080",
            flex: 8,
          }}
          numberOfLines={2}
        >
          {event.description}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  content: {
    flexDirection: "row",
    // alignItems: "center",
    width: Dimensions.get("window").width * 0.7,
    height: 100,
    padding: 8,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    marginLeft: 30,
  },
  eventImage: {
    alignItems: "center",
    alignSelf: "center",
    borderRadius: 10,
    width: 70,
    height: 80,
    alignItems: "center",
    justifyContent: "center",
  },
  arrowIcon: {
    alignSelf: "center",
    marginLeft: "auto",
    alignContent: "center",
    justifyContent: "center",
    width: 50,
    height: 50,
    marginTop: 10,
    borderRadius: 30,
    backgroundColor: global.primaryColor,
    borderColor: "black",
    borderWidth: 2,
  },

  flatListContent: {
    paddingBottom: 20,
    marginRight: 50,
    alignItems: "center",
    // width:Dimensions.get('window').width*.6
  },
  pillStyle: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 44 / 2,
    marginTop: "auto",
  },
  tagList: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
});

export default FloatingEventItem;
