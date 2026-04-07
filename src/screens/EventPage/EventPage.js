import {
  View,
  Text,
  StyleSheet,
  Button,
  Image,
  ImageBackground,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  Linking,
} from "react-native";
import React, { useState, useEffect } from "react";
import SmallButton from "../../components/SmallButton";
import Header from "../../components/Header";
import Icon from "react-native-vector-icons/FontAwesome";
import MaterialIcon from "react-native-vector-icons/MaterialIcons";
import Ionicon from "react-native-vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/core";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { API } from "aws-amplify";
import { format } from "date-fns";
import { StackActions } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { Video, AVPlaybackStatu, Audio } from "expo-av";
import { Amplify, Storage } from "aws-amplify";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import Geolocation from '@react-native-community/geolocation';
import moment from "moment";
import * as Notifications from "expo-notifications";
import { calculateEventStatus, calculateNextDate } from "../../helperFunctions";
import * as Calendar from "expo-calendar";
import * as AddCalendarEvent from "react-native-add-calendar-event";
import { RadioButton } from "react-native-paper";
import { customEvent } from "vexo-analytics";

const EventStickyHeader = ({
  text,
  viewStyle = null,
  textStyle,
  buttonText,
  onPress,
  type = "primary",
  bgColor,
  fgColor,
}) => {
  const navigation = useNavigation();

  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "white",
        },
        viewStyle,
      ]}
    >
      <View>
        <Text style={[textStyle]}>{text}</Text>
      </View>
      {buttonText && (
        <SmallButton
          text={buttonText}
          onPress={onPress}
          type={type}
          bgColor={bgColor}
          fgColor={fgColor}
        />
      )}
    </View>
  );
};

const EventPage = (props) => {
  const navigation = useNavigation();
  const eventId = props.route.params?.eventId;
  const changeDate = props.route.params?.changeDate;
  const newDate = props.route.params?.newDate;
  const [cancelled, setCancelled] = useState(props.route.params?.cancelled);
  const [modalVisible, setModalVisible] = useState(false);
  const [textModalVisible, setTextModalVisible] = useState(false);
  const [textPost, setTextPost] = useState("");
  const [eventInfo, setEventInfo] = useState(undefined);
  const currentUserId = global.currentUserId;
  const currentUser = global.currentUser;
  const [checkInComment, setCheckInComment] = useState("");
  const [checkInImage, setCheckInImage] = useState(null);
  const [buttonClicked, setButtonClicked] = useState(false);
  const [cancelType, setCancelType] = useState("one");

  useEffect(() => {
    (async () => {
      try {
        let queryParameters = {
          event_schedule_id: eventId,
        };
        if (currentUser.user_type_id == global.personalUserId) {
          queryParameters.current_user_id = currentUserId;
        }
        const sqlResult = await API.get(
          "aventapi",
          "/aventapi/event_schedule",
          {
            queryStringParameters: queryParameters,
          }
        );
        finalizeEventInfo(sqlResult.data[0]);
      } catch (e) {
        console.log(e);
      }
    })();
  }, []);

  const finalizeEventInfo = async (tempEventInfo, tempUserInfo) => {
    if (changeDate) {
      tempEventInfo.status = "UPCOMING";
    } else {
      tempEventInfo.status = calculateEventStatus(
        tempEventInfo.start_date_time,
        tempEventInfo.end_date_time
      );
    }


    if (tempEventInfo.plan_id) {
      tempEventInfo.isPlanned = true;
    } else {
      tempEventInfo.isPlanned = false;
    }

    if (currentUser.checked_in_event_id == eventId) {
      tempEventInfo.isCheckedIn = true;
    } else {
      tempEventInfo.isCheckedIn = false;
    }

    //Get Picture
    try {
      // let resizedEventImage = await API.get(
      //   "imageResizeApi",
      //   "/imageResizeApi",
      //   {
      //     queryStringParameters: {
      //       picture_key: tempEventInfo.picture_key,
      //       width: 800,
      //       height: 400,
      //     },
      //   }
      // );

      // tempEventInfo.picture_uri = `data:image/jpeg;base64,${resizedEventImage}`;
      tempEventInfo.picture_uri = await Storage.get(tempEventInfo.picture_key);

      //get host picture
      let resizedPictureKey = "300x300/" + tempEventInfo.host_picture_key;
      let tempImage = await Storage.get(resizedPictureKey);

      let checkImage = await fetch(tempImage);

      if (checkImage.ok) {
        tempEventInfo.host_picture_uri = tempImage;
      } else {
        let resizedImage = await API.get("imageResizeApi", "/imageResizeApi", {
          queryStringParameters: {
            picture_key: tempEventInfo.host_picture_key,
            width: 300,
            height: 300,
          },
        });

        tempEventInfo.host_picture_uri = `data:image/jpeg;base64,${resizedImage}`;
      }
    } catch (e) {
      console.log("Error getting s3 photo");
    }

    //Get Picture
    try {
      tempEventInfo["S3Key"] = tempEventInfo["picture_key"];
      tempEventInfo["picture_key"] = await Storage.get(
        tempEventInfo["picture_key"]
      );
      // TODO(unknown) Do we need this?
      // tempEventInfo.Host.pictureUri = await Storage.get(
      //   tempEventInfo.Host.pictureId
      // );
    } catch (e) {
      console.log("Error getting s3 photo");
    }

    //Get Host profile picture

    //Format date
    if (changeDate) {
      tempEventInfo.date = newDate;
    } else {
      let eventDate = tempEventInfo.start_date_time;
      tempEventInfo.date = moment(eventDate).format("MMMM Do YYYY");
    }

    //Format Time
    tempEventInfo.startTime = moment(
      moment.utc(tempEventInfo.start_date_time).toDate()
    )
      .format("hh:mm A")
      .replace(/^0(?:0:0?)?/, "");

    tempEventInfo.endTime = moment(
      moment.utc(tempEventInfo.end_date_time).toDate()
    )
      .format("hh:mm A")
      .replace(/^0(?:0:0?)?/, "");

    //Check if current user is the host
    tempEventInfo.isHost = tempEventInfo.host_id == global.currentUserId;

    //Get Host profile picture
    setEventInfo(tempEventInfo);
  };

  const removefromPlans = async () => {
    //Delete the user plan
    try {
      const removePlan = await API.post(
        "aventapi",
        "/aventapi/removePlanById",
        {
          body: {
            id: eventInfo.plan_id,
          },
        }
      );
      if (removePlan.success) {
        let tempEventInfo = { ...eventInfo };
        tempEventInfo.isPlanned = false;
        setEventInfo(tempEventInfo);
        await Notifications.cancelScheduledNotificationAsync(
          eventId.toString()
        );
      } else {
        throw err;
      }
    } catch (e) {
      console.log(e);
      Alert.alert(
        "Something went wrong",
        "Something went wrong when trying to remove this plan. Please try again",
        [
          {
            text: "Close",
            style: "cancel",
          },
        ]
      );
    }
  };

  const storeFileInS3 = async (fileUri, awsKey = null, access = "public") => {
    const blob = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.onload = function () {
        resolve(xhr.response);
      };
      xhr.onerror = function () {
        reject(new TypeError("Network request failed"));
      };
      xhr.responseType = "blob";
      xhr.open("GET", fileUri, true);
      xhr.send(null);
    });
    const { name, type } = blob._data;
    const options = {
      level: access,
      contentType: type,
    };
    const key = awsKey || name;
    try {
      const result = await Storage.put(key, blob, options);
      return {
        access,
        key: result.key,
      };
    } catch (err) {
      throw err;
    }
  };

  const confirmCheckIn = async () => {
    try {
      setButtonClicked(true);

      const checkInResult = await API.post(
        "aventapi",
        "/aventapi/user_check_ins",
        {
          body: {
            user_id: currentUserId,
            event_schedule_id: eventId,
          },
        }
      );
      if (!checkInResult.success || !currentUserId) {
        throw err;
      }

      global.currentUser.checked_in_event_id = eventId;

      try {
        const attendedEventResult = await API.post(
          "aventapi",
          "/aventapi/attended_events",
          {
            body: {
              user_id: currentUserId,
              event_schedule_id: eventId,
            },
          }
        );
      } catch (e) {
        console.error(e);
        console.log("Unable to create attended event. It may already exist");
      }

      if (!__DEV__) {
        customEvent("check-in", {
          userId: currentUserId,
          eventId: eventId,
          eventName: eventInfo.event_name,
        });
      }

      let tempEventInfo = { ...eventInfo };
      tempEventInfo.isCheckedIn = true;
      global.checkedInEvent = tempEventInfo;
      sendCheckInNotificaitons();
      setEventInfo(tempEventInfo);
      setButtonClicked(false);
    } catch (e) {
      console.error(e);
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to check you into this event. Please try again later."
      );
    }

    //upload image to S3
    // let filename = checkInImage.substring(
    //   checkInImage.lastIndexOf("/") + 1,
    //   checkInImage.length
    // );

    // storageDir = "images";

    // const key = `${storageDir}/${filename}`;

    // let uploadResult = storeFileInS3(checkInImage, key);

    // setModalVisible(false);
  };

  const degreesToRadians = (degrees) => {
    return (degrees * Math.PI) / 180;
  };

  const sendCheckInNotificaitons = async () => {
    let notifType = "CheckIn";
    pushData = {};

    let username = global.currentUser.username;
    pushData = {
      username: username,
      id: currentUserId,
      type: notifType,
      event_name: eventInfo.event_name,
    };

    //send notification
    const postBody = {
      body: {
        type: notifType,
        data: pushData,
      },
    };

    const restData = await API.post(
      "notificationApi",
      "/notifications",
      postBody
    );
  };

  const notifyFollowers = async (notifType) => {
    pushData = {};

    let username = global.currentUser.username;
    pushData = {
      username: username,
      id: currentUserId,
      type: notifType,
      event_name: eventInfo.event_name,
      date: eventInfo.date,
    };

    //send notification
    const postBody = {
      body: {
        type: notifType,
        data: pushData,
      },
    };

    const restData = await API.post(
      "notificationApi",
      "/notifications",
      postBody
    );
  };

  const distanceInFeetBetweenEarthCoordinates = (lat1, lon1, lat2, lon2) => {
    var earthRadiusKm = 6371;
    var kmTofeet = 3280.84;

    var dLat = degreesToRadians(lat2 - lat1);
    var dLon = degreesToRadians(lon2 - lon1);

    lat1 = degreesToRadians(lat1);
    lat2 = degreesToRadians(lat2);

    var a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
    var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return earthRadiusKm * c * 3280.84;
  };

  const checkIn = async () => {
    let tempEventInfo = { ...eventInfo };
    let eventStatus = calculateEventStatus(
      tempEventInfo.start_date_time,
      tempEventInfo.end_date_time
    );

    // let currLocation = await Location.getLastKnownPositionAsync({
    //   accuracy: Location.Accuracy.Balanced,
    // });
    try{
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErrorMsg("Permission to access location was denied");
        return;
      }
      Geolocation.getCurrentPosition(currLocation => {
        let userlatitude = currLocation.coords.latitude;
        let userLongitude = currLocation.coords.longitude;

        let distance = distanceInFeetBetweenEarthCoordinates(
          userlatitude,
          userLongitude,
          tempEventInfo.latitude,
          tempEventInfo.longitude
        );

        //Check if user is at the location (checking within 1000 feet)
        if (distance > 1000) {
          Alert.alert(
            "Not at Location",
            "You are not close enough to this event to check in. Please go to the host location before checking in."
          );
          return;
        }

        //Check if event is still active
        if (eventStatus != "SOON" && eventStatus != "ACTIVE") {
          Alert.alert(
            "Unable to Check In",
            "This event has ended and is no longer allowing check ins. Please refresh this page"
          );
          return;
        }

        //if the user is not checked in check in
        if (!eventInfo.isCheckedIn) {
          //Check if user is checked in somewhere else
          // if (checkedInOther) {
          //   Alert.alert(
          //     "Already checked in",
          //     "You are already checked in at " +
          //       checkedInOther.Event.eventName +
          //       ", would you still like to continue?",
          //     [
          //       {
          //         text: "Cancel",
          //         style: "cancel",
          //       },
          //       { text: "Check In", onPress: confirmCheckIn },
          //     ]
          //   );
          //   return;
          // }
          confirmCheckIn();
          // setModalVisible(true);
        }
      })
    } catch(e){
      console.log("Had trouble checkin in");
    }
    // let currLocation = await Geolocation.getCurrentPosition();
    // console.log(currLocation)
    
  };

  const addToPlans = async () => {
    try {
      setButtonClicked(true);
      let tempEventInfo = { ...eventInfo };

      const { status } = await Calendar.requestCalendarPermissionsAsync();

      if (status === "granted") {
        let calendarStart = tempEventInfo.start_date_time;
        let calendarEnd = tempEventInfo.end_date_time;

        let hoursDifference = moment(tempEventInfo.end_date_time).diff(
          moment(tempEventInfo.start_date_time),
          "hours"
        );

        if (changeDate) {
          let startTime = moment
            .utc(tempEventInfo.start_date_time)
            .format("HH:mm:ss.sss");

          calendarStart =
            moment(tempEventInfo.date, "MMMM Do YYYY").format("YYYY-MM-DD") +
            "T" +
            startTime +
            "Z";

          calendarEnd = moment(calendarStart)
            .add(hoursDifference, "hours")
            .toISOString();
        }

        title = tempEventInfo.event_name + " @ " + tempEventInfo.username;
        startDate = calendarStart;
        endDate = calendarEnd;
        location = tempEventInfo.location;

        const eventConfig = {
          title,
          startDate,
          endDate,
          location,
        };

        let newEvent = await AddCalendarEvent.presentEventCreatingDialog(
          eventConfig
        );

        // Schedule Notifications for when event is about to start

        const trigger = new Date(new Date(calendarStart));
        trigger.setHours(trigger.getHours() - 1);

        Notifications.scheduleNotificationAsync({
          identifier: tempEventInfo.event_id.toString(),
          content: {
            title: "Event Starting Soon!",
            body:
              tempEventInfo.event_name +
              " at " +
              tempEventInfo.host_username +
              " is starting soon!",
            priority: "high",
            data: {
              type: "PlanStartingSoon",
              eventId: tempEventInfo.event_id,
            },
          },
          trigger,
        });

        //Log Event for analytics
        if (!__DEV__) {
          customEvent("add-to-calendar", {
            userId: currentUserId,
            eventId: tempEventInfo.event_id,
            eventName: eventInfo.event_name,
          });
        }
      } else {
        Alert.alert(
          "Calendar Permission",
          "You must give Avent permission to access your calendar in order to fulfill this action."
        );
      }
    } catch (e) {
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to add this event to your calendar. Please try again later."
      );
      console.error(e);
    }
    setButtonClicked(false);
  };

  const getRecurrenceString = (recurringDays) => {
    let days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ];

    let currentDay = recurringDays[0];
    let string = days[currentDay];

    for (let day of recurringDays) {
      if (day == currentDay) {
        continue;
      }

      if (day == parseInt(currentDay) + 1) {
        //Within period, continue
        currentDay = day;
      } else {
        string += ", ";
        string += days[day];
        currentDay = day;
      }

      if (
        recurringDays.indexOf(currentDay) == recurringDays.length - 1 &&
        !string.includes(days[currentDay])
      ) {
        //End of list
        string += " - ";
        string += days[currentDay];
      }
    }

    return string;
  };

  // const postText = async () => {
  //   let newPostText = textPost;

  //   let tempEventInfo = { ...eventInfo };
  //   tempEventInfo.Posts.items = [
  //     ...tempEventInfo.Posts.items,
  //     newPost.data.createPosts,
  //   ];
  //   setEventInfo(tempEventInfo);
  //   setTextModalVisible(false);
  // };

  const takeCheckInPicture = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if (permissionResult.granted === false) {
      alert("You've refused to allow this app to access your camera.");
      return;
    }

    let result = await ImagePicker.launchCameraAsync();

    // Explore the result
    if (!result.canceled) {
      setCheckInImage(result.assets[0].uri);
    }
  };

  const confirmUncancelEvent = () => {
    Alert.alert(
      "Uncancel Event",
      "Are you sure you want to uncancel this event?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {},
        {
          text: "Yes",
          onPress: async () => {
            uncancelEvent();
          },
        },
      ]
    );
  };

  const confirmCancelSpecialEvent = () => {
    Alert.alert(
      "Cancel Special Event",
      "Are you sure you want to cancel this event? You can not undo this action.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {},
        {
          text: "Yes",
          onPress: async () => {
            cancelSpecialEvent();
          },
        },
      ]
    );
  };

  const uncancelEvent = async () => {
    try {
      let event_id = eventInfo.event_id;
      let cancelDate = eventInfo.date;
      if (changeDate) {
        cancelDate = newDate;
      }
      dateString = moment(cancelDate, "MMMM Do YYYY").format("YYYY-MM-DD");

      const sqlResult = await API.del(
        "aventapi",
        "/aventapi/cancelled_events",
        {
          body: {
            event_id: eventInfo.event_id,
            date: dateString,
          },
        }
      );

      if (!sqlResult.success) {
        throw err;
      }
      setCancelled(false);
      notifyFollowers("UncancelEvent");
    } catch (e) {
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to uncancel this event. Please try again later."
      );
    }
  };

  const cancelSpecialEvent = async () => {
    try {
      const sqlResult = await API.del("aventapi", "/aventapi/events", {
        body: {
          event_id: eventInfo.event_id,
        },
      });

      if (!sqlResult.success) {
        throw err;
      }

      navigation.goBack();
    } catch (e) {
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to cancel this event. Please try again later."
      );
    }
  };

  const cancelEvent = async () => {
    try {
      switch (cancelType) {
        case "one":
          //add date to cancel table
          let cancelDate = eventInfo.date;
          if (changeDate) {
            cancelDate = newDate;
          }
          dateString = moment(cancelDate, "MMMM Do YYYY").format("YYYY-MM-DD");

          let cancelOne = await API.post(
            "aventapi",
            "/aventapi/cancelled_events",
            {
              body: {
                event_id: eventInfo.event_id,
                date: dateString,
              },
            }
          );

          if (!cancelOne.success) {
            throw err;
          }
          setModalVisible(false);
          setCancelled(true);
          break;
        case "week":
          //TODO: remove day of week from event
          break;
        case "all":
          //delete entire event
          let cancelAll = await API.del("aventapi", "/aventapi/events", {
            body: {
              event_id: eventInfo.event_id,
            },
          });

          if (!cancelAll.success) {
            throw err;
          }
          navigation.goBack();

          break;
        default:
          break;
      }

      //TODO: Notify followers
      notifyFollowers("CancelEvent");
    } catch (e) {
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to cancel this event. Please try again later."
      );
    }
  };

  if (!eventInfo) {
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
      <Header leftIcon="arrow-back" leftOnPress={() => navigation.goBack()} />
      <View style={{ paddingBottom: 50 }}>
        <ScrollView
          style={{ backgroundColor: "white" }}
          contentContainerStyle={{ paddingBottom: 50 }}
        >
          <Modal
            animationType={"slide"}
            transparent={true}
            visible={modalVisible}
            onRequestClose={() => {
              setModalVisible(!modalVisible);
            }}
          >
            <View style={styles.centeredView}>
              <View style={styles.modalView}>
                <Text style={[styles.inputTextHover]}>
                  Cancel Recurring Event
                </Text>
                <View>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                    }}
                  >
                    <RadioButton
                      value="one"
                      status={cancelType === "one" ? "checked" : "unchecked"}
                      onPress={() => setCancelType("one")}
                      color="yellow"
                    />
                    <TouchableOpacity onPress={() => setCancelType("one")}>
                      <Text style={{ fontSize: 16 }}>This Event</Text>
                    </TouchableOpacity>
                  </View>
                  {/* <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                    }}
                  >
                    <RadioButton
                      value="week"
                      status={cancelType === "week" ? "checked" : "unchecked"}
                      onPress={() => setCancelType("week")}
                      color="yellow"
                    />
                    <TouchableOpacity onPress={() => setCancelType("week")}>
                      <Text style={{ fontSize: 16 }}>
                        All occurences on ???
                      </Text>
                    </TouchableOpacity>
                  </View> */}
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                    }}
                  >
                    <RadioButton
                      value="all"
                      status={cancelType === "all" ? "checked" : "unchecked"}
                      onPress={() => setCancelType("all")}
                      color="yellow"
                    />
                    <TouchableOpacity onPress={() => setCancelType("all")}>
                      <Text style={{ fontSize: 16 }}>
                        All Instances of this event
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <View
                  style={{
                    flexDirection: "row",
                    width: "100%",
                    alignContent: "center",
                    marginVertical: 5,
                    marginHorizontal: 5,
                    justifyContent: "space-between",
                  }}
                >
                  <SmallButton
                    text="Cancel"
                    type="secondary"
                    fgColor="black"
                    onPress={() => {
                      setModalVisible(false);
                      setCancelType("one");
                    }}
                  ></SmallButton>
                  <SmallButton
                    text="Continue"
                    type="primary"
                    fgColor="black"
                    onPress={() => cancelEvent()}
                  ></SmallButton>
                </View>
              </View>
            </View>
          </Modal>

          <ImageBackground
            style={{
              width: "100%",
              height: Dimensions.get("window").height / 2.5,
              resizeMode: "cover",
            }}
            source={{ uri: eventInfo.picture_uri }}
          >
            <LinearGradient
              // Button Linear Gradient
              colors={["transparent", "rgba(0,0,0,1)"]}
              style={{
                height: "100%",
                width: "100%",
                justifyContent: "flex-end",
              }}
              start={{ x: 0.5, y: 0.5 }}
            >
              <View style={{ marginBottom: 5 }}>
                <Text style={[{ color: "white" }, styles.eventTitle]}>
                  {eventInfo.event_name}
                </Text>
                {(eventInfo.status == "ACTIVE" ||
                  eventInfo.status == "CLOSED" ||
                  eventInfo.status == "SOON" ||
                  cancelled) && (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      marginLeft: 15,
                    }}
                  >
                    <View
                      style={{
                        height: 10,
                        width: 10,
                        borderRadius: 100,
                        backgroundColor: cancelled
                          ? "#ff0000"
                          : eventInfo.status == "ACTIVE"
                          ? "#00fa00"
                          : eventInfo.status == "SOON"
                          ? global.primaryColor
                          : "#ff0000",
                        marginRight: 5,
                      }}
                    ></View>
                    <Text
                      style={{
                        fontStyle: "italic",
                        fontWeight: "400",
                        color: "white",
                      }}
                    >
                      {cancelled
                        ? "Cancelled"
                        : eventInfo.status == "ACTIVE"
                        ? "Active"
                        : eventInfo.status == "SOON"
                        ? "Starting Soon!"
                        : "Ended"}
                    </Text>
                  </View>
                )}
              </View>
            </LinearGradient>
          </ImageBackground>
          <View style={styles.eventInformation}>
            <Text style={styles.eventHeader}>Host</Text>
            <View
              style={{
                flexDirection: "row",
              }}
            >
              <TouchableOpacity
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginTop: 10,
                }}
                onPress={() => {
                  const pushAction = StackActions.push("OtherProfile", {
                    userId: eventInfo.host_id,
                    userTypeId: global.businessUserId,
                    fromMain: false,
                  });
                  navigation.dispatch(pushAction);
                }}
              >
                <Image
                  style={{
                    borderRadius: 50 / 2,
                    // aspectRatio: 2/2,
                    width: 50,
                    height: 50,
                    marginRight: 5,
                    resizeMode: "cover",
                  }}
                  source={{ uri: eventInfo.host_picture_uri }}
                />
                <Text style={styles.eventHost}>{eventInfo.host_username}</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.eventHeader}>Details</Text>
            <View
              style={{ flexDirection: "row", marginTop: 10, marginLeft: 5 }}
            >
              <View style={{ width: "10%", alignItems: "center" }}>
                <Icon name="calendar" size={20} style={{ marginTop: 4 }} />
              </View>
              <View>
                <Text style={styles.eventInfoMain}>{eventInfo.date}</Text>
                <Text style={styles.eventInfoSecondary}>
                  {eventInfo.startTime} - {eventInfo.endTime}
                </Text>
              </View>
            </View>
            {eventInfo.is_recurring == 1 && (
              <View
                style={{ flexDirection: "row", marginTop: 10, marginLeft: 5 }}
              >
                <View style={{ width: "10%", alignItems: "center" }}>
                  <MaterialIcon name="loop" size={25} />
                </View>
                <View>
                  <Text style={styles.eventInfoMain}>
                    Every{" "}
                    {getRecurrenceString(eventInfo.recurrence_days.split(","))}
                  </Text>
                </View>
              </View>
            )}

            <View
              style={{ flexDirection: "row", marginTop: 10, marginLeft: 5 }}
            >
              <View style={{ width: "10%", alignItems: "center" }}>
                <Icon name="map-marker" size={25} />
              </View>
              <View style={{ width: "80%", marginRight: 20 }}>
                <Text
                  style={[styles.eventInfoMain, { flex: 1, flexWrap: "wrap" }]}
                >
                  {eventInfo.location}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    const scheme = Platform.select({
                      ios: "maps://0,0?q=",
                      android: "geo:0,0?q=",
                    });
                    const latLng = `${eventInfo.latitude},${eventInfo.longitude}`;
                    const label = eventInfo.event_name;
                    const url = Platform.select({
                      ios: `${scheme}${label}@${latLng}`,
                      android: `${scheme}${latLng}(${label})`,
                    });
                    Linking.openURL(url);
                  }}
                >
                  <Text style={styles.getDirections}>Get Directions</Text>
                </TouchableOpacity>
              </View>
            </View>
            {eventInfo.status != "UPCOMING" && (
              <View
                style={{ flexDirection: "row", marginTop: 10, marginLeft: 5 }}
              >
                <View style={{ width: "10%", alignItems: "center" }}>
                  <Ionicon name="people" size={25} />
                </View>
                {eventInfo.status == "SOON" || eventInfo.status == "ACTIVE" ? (
                  <Text style={styles.eventInfoMain}>
                    {eventInfo.check_in_count}
                    {eventInfo.check_in_count == 1
                      ? " Person is checked in"
                      : " People are checked in"}
                  </Text>
                ) : (
                  <Text style={styles.eventInfoMain}>
                    {eventInfo.attended_count}
                    {eventInfo.attended_count == 1
                      ? " Person attended this event"
                      : " People attended this event"}
                  </Text>
                )}
              </View>
            )}

            {eventInfo.ticketRequired && (
              <View
                style={{ flexDirection: "row", marginTop: 10, marginLeft: 5 }}
              >
                <View style={{ width: "10%", alignItems: "center" }}>
                  <Icon name="ticket" size={25} />
                </View>
                <View>
                  <Text style={styles.eventInfoMain}>
                    ${eventInfo.ticketPrice.toFixed(2)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      if (eventInfo.ticketUrl.startsWith("https://")) {
                        Linking.openURL(eventInfo.ticketUrl);
                      } else {
                        let tempUrl = "https://" + eventInfo.ticketUrl;
                        Linking.openURL(tempUrl);
                      }
                    }}
                  >
                    <Text style={styles.getDirections}>Get Tickets</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            <Text style={styles.eventHeader}>About</Text>
            <Text style={styles.eventDescription}>{eventInfo.description}</Text>
            <View style={{ flexDirection: "row", marginTop: 5 }}>
              {eventInfo.tags
                ? eventInfo.tags.split(",").map((tag, index) => {
                    return (
                      <View
                        style={{
                          alignItems: "center",
                          justifyContent: "center",
                          borderRadius: 100,
                          backgroundColor: "#EBEFF2",
                          paddingHorizontal: 15,
                          paddingVertical: 5,
                        }}
                        key={index}
                      >
                        <Text>{tag}</Text>
                      </View>
                    );
                  })
                : ""}
            </View>
            <View style={styles.hr} />
          </View>
        </ScrollView>
      </View>

      {eventInfo.status != "CLOSED" &&
      global.currentUserId &&
      currentUser.user_type_id == global.personalUserId ? (
        <View style={styles.bottomView}>
          <View style={{ marginHorizontal: 15 }}>
            <View style={{ flexDirection: "row" }}>
              <View style={[{ width: "100%", marginVertical: 10 }]}>
                <SmallButton
                  disabled={buttonClicked}
                  paddingTop={15}
                  paddingBottom={15}
                  text={
                    eventInfo.status == "UPCOMING"
                      ? eventInfo.isPlanned
                        ? "Added To Calendar"
                        : "Add to Calendar"
                      : eventInfo.isCheckedIn
                      ? "Checked In"
                      : "Check In"
                  }
                  type={
                    eventInfo.isCheckedIn || eventInfo.isHost
                      ? "primary"
                      : "secondary"
                  }
                  fgColor="black"
                  onPress={() => {
                    if (eventInfo.status == "UPCOMING") {
                      addToPlans();
                    } else if (
                      eventInfo.status == "SOON" ||
                      eventInfo.status == "ACTIVE"
                    ) {
                      if (!eventInfo.isHost && eventInfo.isCheckedIn) {
                        checkIn();
                      } else {
                        checkIn();
                      }
                    }
                  }}
                />
              </View>

              {/* <View style={{ width: "4%" }}></View>
              <View style={{ width: "48%", marginVertical: 10 }}>
                <SmallButton text="Share" type="secondary" fgColor="black" />
              </View> */}
            </View>
          </View>
        </View>
      ) : eventInfo.isHost &&
        (eventInfo.status == "UPCOMING" || eventInfo.status == "SOON") ? (
        <View style={styles.bottomView}>
          <View style={{ marginHorizontal: 15 }}>
            <View style={{ flexDirection: "row" }}>
              <View style={[{ width: "48%", marginVertical: 10 }]}>
                <SmallButton
                  disabled={buttonClicked}
                  paddingTop={15}
                  paddingBottom={15}
                  text={"Edit"}
                  type={"primary"}
                  fgColor="black"
                  onPress={() => {
                    navigation.navigate("PromoteEvent", {
                      eventEdit: eventInfo,
                      previousScreenKey: props.route.key,
                    });
                  }}
                />
              </View>
              <View style={{ width: "4%" }}></View>
              <View style={{ width: "48%", marginVertical: 10 }}>
                <SmallButton
                  paddingTop={15}
                  paddingBottom={15}
                  text={cancelled ? "Cancelled" : "Cancel"}
                  type={cancelled ? "secondary" : "danger"}
                  fgColor="black"
                  onPress={() => {
                    if (cancelled) {
                      confirmUncancelEvent();
                    } else {
                      if (eventInfo.is_recurring) {
                        setModalVisible(true);
                      } else {
                        confirmCancelSpecialEvent();
                      }
                    }
                  }}
                />
              </View>
            </View>
          </View>
        </View>
      ) : (
        <View></View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  bottomView: {
    width: "100%",
    height: 75,
    backgroundColor: "white",
    justifyContent: "center",
    alignItems: "center",
    position: "absolute",
    bottom: 0,
  },
  eventTitle: {
    fontSize: 30,
    marginLeft: 15,
    fontWeight: "bold",
    color: "white",
  },
  hostedBy: {
    fontSize: 20,
  },
  eventHost: {
    fontSize: 20,
    color: "black",
  },
  eventInfoMain: {
    fontSize: 18,
    color: "black",
  },
  eventInfoSecondary: {
    fontSize: 14,
  },
  getDirections: {
    fontSize: 14,
    color: "blue",
  },
  eventHeader: {
    marginTop: 10,
    fontSize: 22,
    color: "black",
    fontWeight: "bold",
  },
  eventHeaderPosts: {
    fontSize: 22,
    color: "black",
    fontWeight: "bold",
    marginLeft: 15,
  },
  eventDescription: {
    fontSize: 18,
    color: "black",
  },
  hr: {
    borderBottomColor: "black",
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginTop: 15,
    marginBottom: 15,
  },
  eventInformation: {
    marginLeft: 15,
    marginRight: 15,
  },
  inlineDiv: {
    backgroundColor: "white",
    flexDirection: "row",
    alignItems: "center",
  },
  smallButton: {
    color: "black",
  },
  noPosts: {
    alignSelf: "center",
    fontSize: 16,
    paddingBottom: 25,
    marginHorizontal: 10,
    color: "black",
    textAlign: "center",
  },
  pb15: {
    paddingBottom: 15,
  },
  modalStyle: {
    justifyContent: "center",
  },
  centeredView: {
    flex: 1,
    justifyContent: "center",
  },
  modalView: {
    marginHorizontal: 20,
    backgroundColor: "white",
    borderRadius: 20,
    padding: 15,
    alignItems: "left",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalItems: {
    flexDirection: "row",
    alignItems: "center",
    padding: 5,
    borderWidth: 1,
    borderRadius: 5,
    height: 50,
    flex: 1,
    borderColor: "#ADD8E6",
    marginTop: 10,
  },
  imageStyle: {
    borderRadius: 50 / 2,
    // aspectRatio: 2/2,
    width: 50,
    height: 50,
    marginLeft: 10,
    resizeMode: "cover",
  },
  topText: {
    paddingTop: 10,
    fontWeight: "bold",
  },
  finalButton: {
    marginTop: 20,
    alignSelf: "center",
    flex: 1,
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 5,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  box: {
    backgroundColor: "white",
    flexDirection: "row",
    alignItems: "center",
    // textAlignVertical: 'middle',
    paddingHorizontal: 10,
    borderRadius: 5,
    height: 50,
    width: "100%",
    marginBottom: 8,
  },
  descriptionBox: {
    marginTop: 5,
    textAlignVertical: "top",
    height: 50,
  },
  inputTextHover: {
    marginVertical: 5,
    color: "black",
    fontWeight: "bold",
    alignSelf: "stretch",
    fontSize: 20,
  },
  infoCard: {
    backgroundColor: "white",
    borderRadius: 8,
    paddingVertical: 5,
    paddingHorizontal: 10,
    width: "50%",
    height: 75,
    marginVertical: 10,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.23,
    shadowRadius: 2.62,

    elevation: 4,
  },
});

export default EventPage;
