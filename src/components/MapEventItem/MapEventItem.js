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
import Geolocation from '@react-native-community/geolocation';

const MapEventItem = ({
  event,
  status,
}) => {
  const navigation = useNavigation();
  const [pictureUri, setPictureUri] = useState(undefined);
  const [hasMultiple, setHasMultiple] = useState(false);
  const [distanceToEvent, setDistanceToEvent] = useState(0);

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

  useEffect(() => {
    getImage(event.picture_key, event);
    getDistanceToEvent();
  }, [event]);

  // const currentEvent = event;
  return (
    <TouchableOpacity
      style={[
        styles.content,
        styles.shadowContainer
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
                {event.username}
              </Text>
            </View>
          </View>

          <View style={{ marginLeft: "auto" }}>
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
                justifyContent: "center",
              }}
            >
              {status == "ACTIVE" &&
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
                {status == "UPCOMING" || status == "SOON"
                  ? moment(moment.utc(event.start_date_time).toDate())
                      .format("hh:mm A")
                      .replace(/^0(?:0:0?)?/, "")
                  : status == "ACTIVE"
                  ? getTimeRemaining(event.start_date_time, event.end_date_time)
                  : "Ended"}
              </Text>
            </View>
          </View>
        </View>
        <Text style={{fontSize: 11.5, paddingBottom: 3, color: "#0082dd"}}>
          {distanceToEvent} mi away
        </Text>
        <Text
          style={{
            fontSize: 15,
            color: "#808080",
            flex: 8,
          }}
          numberOfLines={5}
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
    alignItems: "center",
    justifyContent: "center",
    width: Dimensions.get("window").width * 0.8,
    height: 130,
    padding: 8,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    // marginLeft: 30,
  },
  eventImage: {
    alignItems: "center",
    alignSelf: "center",
    borderRadius: 14,
    width: 100,
    height: 115,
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
  shadowContainer: {
    backgroundColor: "white",
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: {
        elevation: 8,
      },
    }),
  },
});

export default MapEventItem;
