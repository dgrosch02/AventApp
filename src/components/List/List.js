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
import React, { useEffect, useState } from "react";
import { useNavigation } from "@react-navigation/core";
import { Amplify, Storage, API } from "aws-amplify";
import moment from "moment";
import MaterialIcon from "react-native-vector-icons/MaterialIcons";
import Geolocation from '@react-native-community/geolocation';

const FloatingEventItem = ({ event, status }) => {
  const [distanceToEvent, setDistanceToEvent] = useState(0);

  const degreesToRadians = (degrees) => {
    var radians = (degrees * Math.PI)/180;
    return radians;
  }

  const getDistanceToEvent = () => {
    Geolocation.getCurrentPosition(currLocation => {
      const currLat = degreesToRadians(currLocation.coords.latitude);
      const currLong = degreesToRadians(currLocation.coords.longitude);
      const eventLat = degreesToRadians(event.latitude);
      const eventLong = degreesToRadians(event.longitude);
      const radius = 6571;

      // Haversine equation
      const distanceInKm = Math.acos(Math.sin(currLat) * Math.sin(eventLat) + 
        Math.cos(currLat) * Math.cos(eventLat) * Math.cos(currLong - eventLong)) * radius;

      // Converting to miles from km
      const distanceInMiles = distanceInKm * 0.62137;
      setDistanceToEvent(Math.round(distanceInMiles * 10) / 10) // Rounding to one decimal place
    })
  }

  const navigation = useNavigation();
  // const [pictureUri, setPictureUri] = useState(undefined);
  // const getImage = async (key, event) => {
  //   if (key) {
  //     resizedImage = await API.get("imageResizeApi", "/imageResizeApi", {
  //       queryStringParameters: {
  //         picture_key: key,
  //         width: 300,
  //         height: 300,
  //       },
  //     });

  //     // let pictureUrl = `data:image/jpeg;base64,${resizedImage}`;
  //     let pictureUrl = await Storage.get(key);
  //     setPictureUri(pictureUrl);
  //   }
  // };

  const getDayString = (startDateTime, status) => {
    if (status == "ACTIVE") {
      return "Today";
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

  useEffect(() => {
    // getImage(event.picture_key, event);
    getDistanceToEvent()
  }, [event]);

  // const currentEvent = event;
  return (
    <TouchableOpacity
      style={[
        styles.content,
        // { marginRight: index == event.length - 1 ? 30 : 0 },
      ]}
      onPress={() =>
        navigation.navigate({
          name: "Event",
          params: { 
            eventId: event.id,
            changeDate: event.changeDate,
            newDate: event.date,
            cancelled: event.cancelled,
          },
        })
      }
    >
      <Image style={[styles.eventImage]} source={{ uri: event.picture_key }} />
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
              numberOfLines={2}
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
                {event.username}
              </Text>
            </View>
          </View>
          <View
            style={{
              marginLeft: "auto",
              flex: 1,
            }}
          >
            {status != "ACTIVE" && (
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
                  {getDayString(event.start_date_time, status)}
                </Text>
              </View>
            )}
            <View
              style={{
                marginLeft: "auto",
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              {status == "ACTIVE" &&
                getTimeRemaining(event.start_date_time, event.end_date_time) !=
                  "Ended" && (
                  <View
                    style={{
                      height: 7,
                      width: 7,
                      borderRadius: 100,
                      backgroundColor: "#00fa00",
                      // marginRight: 5,
                    }}
                  ></View>
                )}

              <Text
                style={{
                  fontWeight: "bold",
                  fontSize: 14,
                  color: "black",
                  marginLeft: "auto",
                  paddingLeft: 4,
                }}
                numberOfLines={1}
              >
                {status == "UPCOMING" || status == "SOON"
                  ? moment(moment.utc(event.start_date_time).toDate())
                      .format("hh:mm A")
                      .replace(/^0(?:0:0?)?/, "")
                  : status == "ACTIVE"
                  ? getTimeRemaining(event.start_date_time, event.end_date_time)
                  : "Ended"}
              </Text>
            </View>
            {status == "ACTIVE" && (
              <Text
                style={{
                  alignSelf: "center",
                  fontSize: 12,
                  lineHeight: 12,
                  marginLeft: "auto",
                }}
              >
                remaining
              </Text>
            )}
          </View>
        </View>
        <Text style={{fontSize: 11.5, color: "#0082dd"}}>
          {distanceToEvent} mi away
        </Text>
        <Text
          style={{
            fontSize: 15,
            color: "#808080",
            flex: 8,
            marginTop: 5,
          }}
          numberOfLines={4}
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
    // width: Dimensions.get("window").width * 0.7,
    height: 150,
    padding: 8,
    borderRadius: 10,
    backgroundColor: "#edebe1",
    // marginLeft: 30,
    marginHorizontal: 10,
    marginBottom: 10,
  },
  eventImage: {
    alignItems: "center",
    alignSelf: "center",
    borderRadius: 5,
    width: 110,
    height: 130,
    alignItems: "center",
    justifyContent: "center",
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
