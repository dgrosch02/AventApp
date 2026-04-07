import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import Checkbox from "expo-checkbox";
import { RadioButton } from "react-native-paper";
import { useNavigation } from "@react-navigation/core";
import { useForm } from "react-hook-form";
import Icon from "react-native-vector-icons/FontAwesome";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import CustomRecurrence from "../../components/CustomRecurrence";
import DateModalDarius from "../../components/DateModalDarius";
import UserListItem from "../../components/UserListItem";
import SmallButton from "../../components/SmallButton";
import PillTags from "../../components/PillTags";
import Header from "../../components/Header";
import * as ImagePicker from "expo-image-picker";
import { KeyboardAwareFlatList } from "react-native-keyboard-aware-scroll-view";
import { API } from "aws-amplify";
import * as Location from "expo-location";
import config from "../../aws-exports.js";
import { Storage } from "aws-amplify";
import { CommonActions } from "@react-navigation/native";
import moment from "moment-timezone";
import {
  getRecurrenceString,
  calculateNextDate,
} from "../../helperFunctions.js";
import DaysOfWeekSelect from "../../components/DaysOfWeekSelect";

const PromoteEventScreen = (props) => {
  const { height } = useWindowDimensions();
  const [isFirstLoad, setIsFirstLoad] = useState(true);
  const [isBus, setIsBus] = useState(false);
  const [eventId, setEventId] = useState("");
  const [date, setDate] = useState(new Date());
  const [descriptionText, setDescriptionText] = useState("");
  const [eventName, setEventName] = useState("");
  const [location, setLocation] = useState("");
  const [startTime, setStartTime] = useState(new Date());
  const [endTime, setEndTime] = useState(new Date());
  const [recurEndDate, setRecurEndDate] = useState(new Date());
  const [dateModalVis, setDateModalVis] = useState(false);
  const [startModalVis, setStartModalVis] = useState(false);
  const [endModalVis, setEndModalVis] = useState(false);
  const [recurModalVisible, setRecurModalVisible] = useState(false);
  const [useRecur, setUseRecur] = React.useState("no");
  const [startTimeSet, setStartTimeSet] = useState(false);
  const [endTimeSet, setEndTimeSet] = useState(false);
  const [latitude, setLatitude] = useState();
  const [longitude, setLongitude] = useState(0);
  const [ticketRequired, setTicketRequired] = useState(false);
  const [ticketPrice, setTicketPrice] = useState(null);
  const [ticketUrl, setTicketUrl] = useState("");
  const [ticketPriceError, setTicketPriceError] = useState("");
  const [ticketUrlError, setTicketUrlError] = useState("");
  const [eventType, setEventType] = useState("weekly");
  const morningThreshold = moment("04:01:00", "HH:mm:ss"); // Adjust this threshold as needed

  const [recurrenceString, setRecurrenceString] = useState(
    "No recurrence selected"
  );
  const [daysOfWeek, setDaysOfWeek] = useState([
    {
      day: "S",
      value: 0,
      selected: false,
    },
    {
      day: "M",
      value: 1,
      selected: false,
    },
    {
      day: "Tu",
      value: 2,
      selected: false,
    },
    {
      day: "W",
      value: 3,
      selected: false,
    },
    {
      day: "Th",
      value: 4,
      selected: false,
    },
    {
      day: "F",
      value: 5,
      selected: false,
    },
    {
      day: "S",
      value: 6,
      selected: false,
    },
  ]);
  const [tags, setTags] = useState([
    {
      tag: "Food Deals",
      selected: 0,
      value: 1,
    },
    {
      tag: "Drink Deals",
      selected: 0,
      value: 2,
    },
    {
      tag: "Live Music",
      selected: 0,
      value: 3,
    },
    {
      tag: "Trivia",
      selected: 0,
      value: 4,
    },
    {
      tag: "Karaoke",
      selected: 0,
      value: 5,
    },
    {
      tag: "Bar Tours",
      selected: 0,
      value: 6,
    },
    {
      tag: "DJ",
      selected: 0,
      value: 7,
    },
    {
      tag: "Brunch",
      selected: 0,
      value: 8,
    },
    {
      tag: "Dancing",
      selected: 0,
      value: 9,
    },
    {
      tag: "Open Mic",
      selected: 0,
      value: 10,
    },
  ]);
  let tagDict = {
    "Food Deals": 1,
    "Drink Deals": 2,
    "Live Music": 3,
    Trivia: 4,
    Karaoke: 5,
    "Bar Tours": 6,
    DJ: 7,
    Brunch: 8,
    Dancing: 9,
    "Open Mic": 10,
  };
  const [repeatsNum, setRepeatsNum] = useState("");
  const [repeatType, setRepeatType] = useState("day");
  const [afterOccur, setAfterOccur] = useState("");
  const [checked, setChecked] = useState("Never");
  const [repeatChecked, setRepeatChecked] = useState("On");
  const [user, setUser] = useState(props.route.params?.user);
  const [friendsList, setFriendsList] = useState([]);
  const [invited, setInvited] = useState([]);
  const [searchFriend, setSearchFriend] = useState("");
  const [inviteAll, setInviteAll] = useState(false);
  //TODO - set this to "". Have it set to user profile pic for testing
  const [pictureId, setPictureId] = useState("");
  const [s3Key, setS3Key] = useState(null);
  const [originalPictureId, setOriginalPictureId] = useState("");
  const {
    aws_user_files_s3_bucket_region: region,
    aws_user_files_s3_bucket: bucket,
  } = config;
  //Errors
  const [nameError, setNameError] = useState("");
  const [pictureError, setPictureError] = useState("");
  const [dateError, setDateError] = useState("");
  const [locationError, setLocationError] = useState("");
  const [timeError, setTimeError] = useState("");
  const [recurringError, setRecurringError] = useState("");

  const navigation = useNavigation();

  const pickImage = async () => {
    // No permissions request is necessary for launching the image library
    let result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      quality: 1,
    });
    if (!result.canceled) {
      setPictureId(result.assets[0].uri);
    }
  };

  const getDate = (currDate) => {
    let tempDate = currDate.toString().split(" ");
    return currDate !== ""
      ? `${tempDate[0]} ${tempDate[1]} ${tempDate[2]} ${tempDate[3]}`
      : "";
  };
  const getDateInGoodFormat = (dateObj) => {
    return moment(dateObj).format("YYYY-MM-DD");
  };

  const getTime = (time) => {
    let finalTime = moment(time, "HH:mm:ss")
      .format("hh:mm A")
      .replace(/^0(?:0:0?)?/, "");
    return `${finalTime}`;
  };

  const getAWSTime = (time) => {
    //convert to utc time
    let finalTime = moment(time, "HH:mm:ss").utc().format("HH:mm:ss");
    return `${finalTime}`;
  };

  const getDateTime = (date, time, addDay = false) => {
    let dateString = moment(date).utc().format("YYYY-MM-DD");
    let timeString = moment(time).format("HH:mm:ss");

    let dateTimeString = dateString + "T" + timeString;
    let dateTimeMoment = moment(dateTimeString);
    if (addDay) {
      dateTimeMoment = moment(dateTimeString).add(1, "days");
    }
    let dateTime = dateTimeMoment.utc().format();
    return dateTime;
  };

  const changeInvitedStatus = (index, invite) => {
    const newInvited = [...invited];
    newInvited[index]["invited"] = invite;
    setInvited(newInvited);
  };

  const compareTimes = (firstTime, secondTime) => {
    if (firstTime.getHours() >= secondTime.getHours()) {
      if (firstTime.getMinutes() >= secondTime.getMinutes()) {
        return true;
      }
    }
    return false;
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

  const recurrErrorCheck = (recurringDetails, currentDate, eventDate) => {
    let recurrError = "";
    let hasErrors = false;

    if (eventType == "weekly" && recurringDetails.repeatOnDays.length == 0) {
      hasErrors = true;
      recurrError = "Days of Week are required";
    }
    setRecurringError(recurrError);
    return hasErrors;
  };

  const errorCheck = (recurringDetails) => {
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    // currentDate = (currentDate.toISOString().split("T"))[0]
    let currentTime = new Date();
    let formDate = date;
    formDate.setHours(0, 0, 0, 0);
    let isFilled = true;

    if (eventName.length <= 0) {
      setNameError("Event name is required");
      isFilled = false;
    } else {
      setNameError("");
    }
    if (pictureId == "") {
      setPictureError("Picture is required");
    } else {
      setPictureError("");
    }
    if (eventType == "special" && formDate < currentDate) {
      setDateError("Date cannot be in the past");
      isFilled = false;
    } else {
      setDateError("");
    }

    if (!startTimeSet && !endTimeSet) {
      setTimeError("Start time and end time are required");
      isFilled = false;
    } else {
      if (
        formDate == currentDate &&
        compareTimes(currentTime, endTime) &&
        compareTimes(currentTime, startTime)
      ) {
        setTimeError("Time is required to be in the future");
        isFilled = false;
      } else if (!checkEndTimeWarning(endTime, startTime)) {
        setTimeError("Start Time is required to be before End Time");
        isFilled = false;
      } else {
        setTimeError("");
      }
    }
    if (location == "") {
      setLocationError("Location is required");
      isFilled = false;
    } else {
      setLocationError("");
    }

    if (recurrErrorCheck(recurringDetails, currentDate, formDate)) {
      isFilled = false;
    }

    // Ticket validation
    if (ticketRequired) {
      if (ticketPrice == null || ticketPrice == "") {
        setTicketPriceError("Must enter a ticket price");
        isFilled = false;
      } else if (ticketPrice < 0) {
        setTicketPriceError("Ticket price cannot be less than 0");
        isFilled = false;
      } else {
        setTicketPriceError("");
      }

      if (ticketUrl == "") {
        setTicketUrlError("Must enter a url that people can buy tickets from");
        isFilled = false;
      } else {
        try {
          let testUrl;
          if (ticketUrl.startsWith("https://")) {
            testUrl = new URL(ticketUrl);
          } else {
            let tempUrl = "https://" + ticketUrl;
            testUrl = new URL(tempUrl);
            setTicketUrl(tempUrl);
          }
          setTicketUrlError("");
        } catch (e) {
          setTicketUrlError("Invalid URL");
          isFilled = false;
        }
      }
    }

    return isFilled;
  };

  const addEvent = async () => {
    try {
      const eventTags = [];
      const invitedFinal = [];
      const recurrDays = [];
      for (let x = 0; x < tags.length; x++) {
        if (tags[x].selected == 2 || tags[x].selected == 1) {
          eventTags.push(tags[x].tag.toString());
        }
      }
      for (let x = 0; x < invited.length; x++) {
        if (invited["invited"] || inviteAll) {
          invitedFinal.push(invited["userID"]);
        }
      }
      let recurringDetails = { isRecurring: false };
      if (eventType == "weekly") {
        for (let x = 0; x < daysOfWeek.length; x++) {
          if (daysOfWeek[x].selected) {
            recurrDays.push(daysOfWeek[x].value);
          }
        }

        recurringDetails = {
          isRecurring: true,
          repeats: repeatChecked,
          repeatEveryType: null, //This is the type "day,week,month,year" if they pick "repeat every"
          repeatEveryNum: null, //this is the number if they choose "repeat every"
          repeatOnDays: recurrDays, //This is the days of the week
          ends: checked,
          endOnDate: null,
          endOccurencesNum: null,
        };
      }
      let newPictureUrl = originalPictureId;

      // let filename = pictureId.substring(
      //   pictureId.lastIndexOf("/") + 1,
      //   pictureId.length
      // );

      // const key = `images/${filename}`;

      // let uploadResult = storeFileInS3(pictureId, key);
      // let newPictureUrl = key;
      if (errorCheck(recurringDetails)) {
        let tagValues = [];
        for (const item in eventTags) {
          tagValues.push(tagDict[eventTags[item]]);
        }

        let finalEventDate = getDateInGoodFormat(date);

        if (eventType == "weekly") {
          //calculate next start date time
          let startDayIndex = null;
          let currentDayIndex = moment().day();

          for (let dayIndex of recurrDays) {
            if (dayIndex >= currentDayIndex) {
              startDayIndex = dayIndex;
              break;
            }
          }

          if (!startDayIndex) {
            startDayIndex = recurrDays[0];
          }

          let tempDate = calculateNextDate(startDayIndex);
          finalEventDate = getDateInGoodFormat(tempDate);
        }

        //Check if end time spans into next day
        let endTimeMoment = moment(endTime);
        let startTimeMoment = moment(startTime);
        let addDay = false;

        if (endTimeMoment.isBefore(startTimeMoment)) {
          addDay = true;
        }

        const eventDetails = {
          description: descriptionText,
          event_name: eventName,
          host_id: global.currentUserId,
          is_recurring: eventType == "weekly" ? 1 : 0,
          latitude: latitude,
          location: location,
          longitude: longitude,
          date: finalEventDate,
          start_date_time: getDateTime(finalEventDate, startTime),
          end_date_time: getDateTime(finalEventDate, endTime, addDay),
          ticket_price: ticketPrice,
          ticket_required: ticketRequired,
          ticket_url: ticketUrl,
          timezone: moment.tz.guess(true),
          tagList: tagValues,
          dayList: recurrDays,
          search_field:
            eventName.toLowerCase() + ":::" + descriptionText.toLowerCase(),
        };

        if (originalPictureId != pictureId) {
          let originalFilename = originalPictureId
            .substring(
              originalPictureId.lastIndexOf("/") + 1,
              originalPictureId.length
            )
            .split("?")[0];

          //If not default image, delete old image
          // if (originalFilename != "default-profile-picture.png") {
          //   await Storage.remove("images/" + originalFilename);
          // }

          let filename = pictureId.substring(
            pictureId.lastIndexOf("/") + 1,
            pictureId.length
          );

          let key = `images/${filename}`;
          if (config.oauth.domain) {
            if (config.oauth.domain.split("-")[1].split(".")[0] == "prod") {
              key = `images/test/${filename}`;
            }
          }
          let uploadResult = storeFileInS3(pictureId, key);
          newPictureUrl = key;
          eventDetails["picture_key"] = newPictureUrl;
        } else {
          eventDetails["picture_key"] = s3Key;
        }
        if (eventId != "") {
          eventDetails["event_id"] = eventId;
          const newEvent = await API.post(
            "aventapi",
            "/aventapi/event-update",
            {
              body: eventDetails,
            }
          );
          //go to this event screen and figure out how to get rid of previous one
          navigation.dispatch((state) => {
            // Remove the last 2 routes from current list of routes
            const routes = state.routes.slice(0, -2);
            routes.push({
              name: "Event",
              params: { eventId: newEvent.data[5]["insertId"] },
            });
            // Reset the state to the new state with updated list of routes
            return CommonActions.reset({
              ...state,
              index: routes.length - 1,
              routes,
            });
          });

          //Notify Followers
          notifyFollowers("UpdateEvent", eventName, eventType, finalEventDate);
        } else {
          const newEvent = await API.post("aventapi", "/aventapi/event", {
            body: eventDetails,
          });

          navigation.replace("Event", {
            eventId: newEvent.data[3]["insertId"],
          });

          notifyFollowers("CreateEvent", eventName, eventType, finalEventDate);
        }
      }
    } catch (e) {
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable to create this event. Please try again later."
      );
      console.log(e);
      // navigation.navigate("Map");
    }
  };

  const notifyFollowers = async (notifType, event_name, eventType, date) => {
    pushData = {};

    let username = global.currentUser.username;
    pushData = {
      username: username,
      id: currentUserId,
      type: notifType,
      event_name: event_name,
      event_type: eventType,
      date: date,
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

  useEffect(() => {
    if (
      global.currentUser.email == "boozebrothersphilly@aventonline.com" ||
      global.currentUser.email == "contact@boozebrothersphilly.com" ||
      global.currentUser.email.includes("@boozebrothersphilly.com")
    ) {
      let tempTags = tags;
      setTags([...tempTags, { tag: "Bar Tour", selected: true }]);
    }
  }, []);

  useEffect(() => {
    if (props.route.params?.location) {
      setLocation(props.route.params?.location);
      setLatitude(props.route.params?.latitude);
      setLongitude(props.route.params?.longitude);
    }
  }, [props.route.params?.location]);

  useEffect(() => {
    setUser(global.currentUser);

    if (props.route.params?.eventEdit) {
      const eventLoad = props.route.params?.eventEdit;
      setEventId(eventLoad.event_id);
      setS3Key(eventLoad.S3Key);
      setUser(global.currentUser);
      let alterTags = [...tags];
      if (
        global.currentUser.email == "boozebrothersphilly@aventonline.com" ||
        global.currentUser.email == "contact@boozebrothersphilly.com" ||
        global.currentUser.email.includes("@boozebrothersphilly.com")
      ) {
        alterTags = [...alterTags, { tag: "Bar Tour", selected: true }];
      }
      for (let x = 0; x < alterTags.length; x++) {
        if (
          eventLoad.tags &&
          eventLoad.tags.split(",").indexOf(alterTags[x].tag) > -1
        ) {
          alterTags[x].selected = 1;
        }
      }

      if (eventLoad.ticket_required) {
        setTicketRequired(true);
        setTicketPrice(eventLoad.ticket_price.toString());
        setTicketUrl(eventLoad.ticket_url);
      }

      setDate(moment(eventLoad.start_date_time).toDate());
      setDescriptionText(eventLoad.description);
      setEndTime(
        moment(
          moment(moment.utc(eventLoad.end_date_time).toDate())
            .format("hh:mm A")
            .replace(/^0(?:0:0?)?/, ""),
          "hh:mm A"
        ).toDate()
      );
      setStartTime(
        moment(
          moment(moment.utc(eventLoad.start_date_time).toDate())
            .format("hh:mm A")
            .replace(/^0(?:0:0?)?/, ""),
          "hh:mm A"
        ).toDate()
      );
      setStartTimeSet(true);
      setEndTimeSet(true);
      setEventName(eventLoad.event_name);
      setTags(alterTags);
      setLocation(eventLoad.location);
      setLatitude(eventLoad.latitude);
      setLongitude(eventLoad.longitude);
      setPictureId(eventLoad.picture_key);
      setOriginalPictureId(eventLoad.picture_key);
      if (eventLoad.is_recurring) {
        if (eventLoad.recurrence_days.split(",").length > 0) {
          const updateDaysOfWeek = [...daysOfWeek];
          for (let x = 0; x < updateDaysOfWeek.length; x++) {
            if (
              eventLoad.recurrence_days
                .split(",")
                .indexOf(updateDaysOfWeek[x].value.toString()) > -1
            ) {
              updateDaysOfWeek[x].selected = true;
            }
          }

          setDaysOfWeek(updateDaysOfWeek);
        }
        // if (eventLoad.recurring.endOnDate) {
        //   setRecurEndDate(
        //     new Date(
        //       eventLoad.recurring.endOnDate.replace(/(\d+)(st|nd|rd|th)/, "$1")
        //     )
        //   );
        // }

        // eventLoad.recurring.repeatEveryNum &&
        //   setRepeatsNum(eventLoad.recurring.repeatEveryNum.toString());
        // setRepeatType(eventLoad.recurring.repeatEveryType);
        // eventLoad.recurring.repeatEveryNum &&
        //   setAfterOccur(eventLoad.recurring.endOccurencesNum.toString());
        // setChecked(eventLoad.recurring.ends);
        // setRepeatChecked(eventLoad.recurring.repeats);
        setEventType("weekly");
      } else {
        setEventType("special");
      }
    }
  }, [props.route.params?.eventEdit]);

  useEffect(() => {
    let newInvited = [];
    if (friendsList != undefined && friendsList.length != 0) {
      for (let x = 0; x < friendsList.length; x++) {
        if (friendsList[x].status == "ACCEPTED" && friendsList[x].otherUser) {
          const current = {
            userID: friendsList[x].otherUserID,
            username: friendsList[x].otherUser.username,
            pictureId: friendsList[x].otherUser.pictureId,
            invited: false,
          };
          newInvited.push(current);
        }
      }
    }
    setInvited(newInvited);
    setIsFirstLoad(false);
  }, [friendsList]);

  useEffect(() => {
    if (user != undefined) {
      if (user.user_type_id == 2) {
        setIsBus(true);
        if (eventId == "") {
          setLocation(user.address);
          //TODO - need to get actuall laitude and longitude of the business address.
          if (user.latitude != null && user.longitude != null) {
            setLatitude(user.latitude);
            setLongitude(user.longitude);
          } else {
            // setLatitude(39.9999)
            // setLongitude(-79.5656)
            const getLatLong = async () => {
              // let { status } = await Location.requestForegroundPermissionsAsync();
              // if (status !== "granted") {
              //   setErrorMsg("Permission to access location was denied");
              //   return;
              // }
              let { status } =
                await Location.requestForegroundPermissionsAsync();
              if (status !== "granted") {
                setErrorMsg("Permission to access location was denied");
                return;
              }
              try {
                let businessCoord = await Location.geocodeAsync(user.address);
                // this.setState({ location });
                setLatitude(businessCoord[0].latitude);
                setLongitude(businessCoord[0].longitude);
              } catch (e) {
                console.log(e);
                setLatitude(39.9999);
                setLongitude(-79.5555);
              }
            };
            getLatLong();
          }
        }
      } else {
        setIsBus(false);
        if (user) {
          if (user.Friends) {
            if (user.Friends.items != undefined) {
              setFriendsList(user.Friends.items);
            }
          }
        }
      }
    }
  }, [user]);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const updateRecurrenceString = () => {
    let tempDays = [];

    for (let x = 0; x < daysOfWeek.length; x++) {
      if (daysOfWeek[x].selected) {
        tempDays.push(daysOfWeek[x].value);
      }
    }

    let tempString = getRecurrenceString(tempDays);

    if (tempString == "" || tempString == undefined) {
      tempString = "No recurrence selected";
    } else {
      tempString = "Recurring every " + tempString;
    }
    setRecurrenceString(tempString);
  };

  const checkEndTimeWarning = (endTime, startTime) => {
    let status = false;
    let endTimeMoment = moment(endTime);
    let startTimeMoment = moment(startTime);

    if (
      endTimeMoment.isBefore(startTimeMoment) &&
      endTimeMoment.isBefore(morningThreshold)
    ) {
      // If end time is before start time, consider it as spanning into the next day
      status = true;
    } else {
      return endTimeMoment.isAfter(startTimeMoment);
    }
    return status;
  };

  if (!user) {
    return (
      <SafeAreaView
        style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
      >
        <ActivityIndicator color={global.primaryColor} size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#D7D8D7" }}>
      <Header
        leftIcon="arrow-back"
        title={isBus ? "Promote Event" : "Host Event"}
        bigFont={true}
        bgColor="#D7D8D7"
        leftOnPress={() => {
          navigation.goBack();
        }}
      />

      {user && user.accepted ? (
        <>
          <KeyboardAwareFlatList
            style={{ backgroundColor: "#D7D8D7" }}
            keyExtractor={(item, index) => "key" + index}
            data={invited}
            initialNumToRender={3}
            ListHeaderComponent={
              <View style={styles.root}>
                <Text style={{ marginBottom: 5 }}>
                  Include the details to your event before promoting
                </Text>

                <Text style={styles.inputTextHover}>Title</Text>
                <View
                  style={[
                    styles.box,
                    {
                      borderColor: nameError != "" ? "red" : "white",
                      borderWidth: 1,
                    },
                  ]}
                >
                  <TextInput
                    style={[styles.input]}
                    placeholder={"Name of Event"}
                    value={eventName}
                    onChangeText={setEventName}
                  ></TextInput>
                </View>
                {nameError != "" && (
                  <View
                    style={{
                      backgroundColor: "#FFCCCC",
                      width: "100%",
                      padding: 10,
                    }}
                  >
                    <Text style={{ color: "red" }}>{nameError}</Text>
                  </View>
                )}
                <Text style={styles.inputTextHover}>Event Type</Text>
                <View
                  style={{
                    width: "100%",
                    flexDirection: "row",
                    justifyContent: "flex-start",
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      width: "50%",
                    }}
                  >
                    <RadioButton
                      value="one"
                      status={eventType == "weekly" ? "checked" : "unchecked"}
                      onPress={() => setEventType("weekly")}
                      color="yellow"
                    />
                    <TouchableOpacity onPress={() => setEventType("weekly")}>
                      <Text style={{ fontSize: 16 }}>Weekly Event</Text>
                    </TouchableOpacity>
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                    }}
                  >
                    <RadioButton
                      value="one"
                      status={eventType == "special" ? "checked" : "unchecked"}
                      onPress={() => setEventType("special")}
                      color="yellow"
                    />
                    <TouchableOpacity onPress={() => setEventType("special")}>
                      <Text style={{ fontSize: 16 }}>Special Event</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                {eventType == "weekly" ? (
                  <View style={{ width: "100%" }}>
                    <Text style={styles.inputTextHover}>Days of Week</Text>
                    <DaysOfWeekSelect
                      daysOfWeek={daysOfWeek}
                      setDaysOfWeek={setDaysOfWeek}
                    />
                    {recurringError != "" && (
                      <View
                        style={{
                          backgroundColor: "#FFCCCC",
                          width: "100%",
                          padding: 10,
                        }}
                      >
                        <Text style={{ color: "red" }}>{recurringError}</Text>
                      </View>
                    )}
                  </View>
                ) : (
                  <View style={{ width: "100%" }}>
                    <Text style={styles.inputTextHover}>Date</Text>
                    <TouchableOpacity
                      style={[
                        styles.box,
                        {
                          borderColor: dateError != "" ? "red" : "white",
                          borderWidth: 1,
                        },
                      ]}
                      onPress={() => setDateModalVis(true)}
                    >
                      <Icon name={"calendar"} color="black" size={25} />
                      <View pointerEvents={"none"}>
                        <TextInput
                          style={[styles.input]}
                          dataDetectorTypes="calendarEvent"
                          value={getDate(date)}
                        ></TextInput>
                      </View>
                    </TouchableOpacity>
                    {dateError != "" && (
                      <View
                        style={{
                          backgroundColor: "#FFCCCC",
                          width: "100%",
                          padding: 10,
                        }}
                      >
                        <Text style={{ color: "red" }}>{dateError}</Text>
                      </View>
                    )}
                  </View>
                )}

                {dateModalVis && (
                  <DateModalDarius
                    modalVisible={dateModalVis}
                    setModalVisible={setDateModalVis}
                    onDate={date}
                    setOnDate={setDate}
                    mode={"date"}
                  />
                )}

                <Text style={styles.inputTextHover}>Location</Text>
                <TouchableOpacity
                  style={[
                    styles.box,
                    {
                      borderColor: locationError != "" ? "red" : "white",
                      borderWidth: 1,
                    },
                  ]}
                  onPress={() =>
                    navigation.navigate("LocationSearch", {
                      LocationReason: "Promote",
                    })
                  }
                >
                  <Icon name={"location-arrow"} color="black" size={25} />
                  {/* TODO - need to place a way to pick location` on map when clicking the box here, right now it'll just be text*/}
                  <View pointerEvents={"none"} style={{ width: "92%" }}>
                    <TextInput
                      style={[styles.input]}
                      placeholder={"Enter location here"}
                      value={location}
                      // onChange={setLocation}
                    ></TextInput>
                  </View>
                </TouchableOpacity>
                {locationError != "" && (
                  <View
                    style={{
                      backgroundColor: "#FFCCCC",
                      width: "100%",
                      padding: 10,
                    }}
                  >
                    <Text style={{ color: "red" }}>{locationError}</Text>
                  </View>
                )}
                <View style={{ flexDirection: "row" }}>
                  <Text style={[styles.inputTextHover, { flex: 1 }]}>
                    Start Time
                  </Text>
                  <Text style={[styles.inputTextHover, { flex: 1 }]}>
                    End Time
                  </Text>
                </View>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <TouchableOpacity
                    style={[
                      styles.box,
                      styles.dateInputBox,
                      {
                        borderColor: timeError != "" ? "red" : "white",
                        borderWidth: 1,
                      },
                    ]}
                    onPress={() => {
                      setStartModalVis(true);
                    }}
                  >
                    <Icon name={"clock-o"} color="black" size={25} />
                    <View pointerEvents={"none"}>
                      <TextInput
                        type="time"
                        style={[styles.input]}
                        dataDetectorTypes="calendarEvent"
                        defaultValue={"Set Time"}
                        // onChange={getTime(startTime)}
                        value={
                          startTimeSet ? getTime(startTime) : "Set Start Time"
                        }
                        pointerEvents="none"
                      ></TextInput>
                    </View>
                  </TouchableOpacity>
                  {startModalVis && (
                    <DateModalDarius
                      modalVisible={startModalVis}
                      setModalVisible={setStartModalVis}
                      onDate={startTime}
                      setOnDate={setStartTime}
                      setTimeSet={setStartTimeSet}
                      mode={"time"}
                      checkEndTimeWarning={checkEndTimeWarning}
                    />
                  )}

                  <TouchableOpacity
                    style={[
                      styles.box,
                      styles.dateInputBox,
                      {
                        borderColor: timeError != "" ? "red" : "white",
                        borderWidth: 1,
                      },
                    ]}
                    onPress={() => {
                      setEndModalVis(true);
                    }}
                  >
                    <Icon name={"clock-o"} color="black" size={25} />
                    <View pointerEvents={"none"}>
                      <TextInput
                        type="time"
                        style={[styles.input]}
                        dataDetectorTypes="calendarEvent"
                        value={endTimeSet ? getTime(endTime) : "Set End Time"}
                        pointerEvents="none"
                      ></TextInput>
                    </View>
                  </TouchableOpacity>
                  {endModalVis && (
                    <DateModalDarius
                      modalVisible={endModalVis}
                      setModalVisible={setEndModalVis}
                      onDate={endTime}
                      setOnDate={setEndTime}
                      setTimeSet={setEndTimeSet}
                      mode={"time"}
                      checkEndTimeWarning={checkEndTimeWarning}
                    />
                  )}
                </View>
                {timeError != "" && (
                  <View
                    style={{
                      backgroundColor: "#FFCCCC",
                      width: "100%",
                      padding: 10,
                    }}
                  >
                    <Text style={{ color: "red" }}>{timeError}</Text>
                  </View>
                )}
                <Text style={styles.inputTextHover}>Event Image</Text>
                {pictureId != "" && (
                  <Image
                    style={{
                      width: "100%",
                      height: 200,
                      resizeMode: "cover",
                    }}
                    source={{ uri: pictureId }}
                  />
                )}
                <View style={[styles.root, { width: "100%" }]}>
                  <TouchableOpacity
                    style={styles.imageButton}
                    onPress={pickImage}
                  >
                    <Text style={{ fontWeight: "bold" }}>Pick Event Image</Text>
                  </TouchableOpacity>
                </View>
                {pictureError != "" && (
                  <View
                    style={{
                      backgroundColor: "#FFCCCC",
                      width: "100%",
                      padding: 10,
                    }}
                  >
                    <Text style={{ color: "red" }}>{pictureError}</Text>
                  </View>
                )}
                <Text style={[styles.inputTextHover]}>Description</Text>
                <TextInput
                  multiline={true}
                  style={[styles.box, styles.descriptionBox]}
                  placeholder={"Enter Description for Event: "}
                  value={descriptionText}
                  onChangeText={setDescriptionText}
                ></TextInput>
                {(global.currentUser.email ==
                  "boozebrothersphilly@aventonline.com" ||
                  global.currentUser.email ==
                    "contact@boozebrothersphilly.com") && (
                  <View style={{ width: "100%" }}>
                    <Text style={[styles.inputTextHover]}>Tickets</Text>
                    <Text style={{ alignSelf: "center" }}>
                      Does this event require a ticket?
                    </Text>
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "center",
                        alignItems: "center",
                        padding: 10,
                      }}
                    >
                      <View
                        style={{
                          flex: 1,
                          flexDirection: "row",
                          justifyContent: "center",
                          alignItems: "center",
                        }}
                      >
                        <Text>Yes</Text>
                        <RadioButton.Android
                          value={true}
                          status={ticketRequired ? "checked" : "unchecked"}
                          color="yellow"
                          onPress={() => {
                            setTicketRequired(true);
                          }}
                        />
                      </View>
                      <View
                        style={{
                          flex: 1,
                          flexDirection: "row",
                          justifyContent: "center",
                          alignItems: "center",
                        }}
                      >
                        <Text>No</Text>
                        <RadioButton.Android
                          value={false}
                          status={!ticketRequired ? "checked" : "unchecked"}
                          color="yellow"
                          onPress={() => setTicketRequired(false)}
                        />
                      </View>
                    </View>
                  </View>
                )}

                {ticketRequired && (
                  <View style={{ width: "100%" }}>
                    <Text style={[styles.inputTextHover]}>Price</Text>
                    <View
                      style={[
                        styles.box,
                        {
                          borderColor: ticketPriceError != "" ? "red" : "white",
                          borderWidth: 1,
                        },
                      ]}
                    >
                      <TextInput
                        inputMode="numeric"
                        style={[styles.input]}
                        placeholder={"Enter a Price"}
                        value={ticketPrice}
                        onChangeText={setTicketPrice}
                      ></TextInput>
                    </View>
                    {ticketPriceError != "" && (
                      <View
                        style={{
                          backgroundColor: "#FFCCCC",
                          width: "100%",
                          padding: 10,
                        }}
                      >
                        <Text style={{ color: "red" }}>{ticketPriceError}</Text>
                      </View>
                    )}
                    <Text style={[styles.inputTextHover]}>
                      URL to Purchase Tickets
                    </Text>
                    <View
                      style={[
                        styles.box,
                        {
                          borderColor: ticketUrlError != "" ? "red" : "white",
                          borderWidth: 1,
                        },
                      ]}
                    >
                      <TextInput
                        inputMode="url"
                        style={[styles.input]}
                        placeholder={"Enter a valid url"}
                        value={ticketUrl}
                        onChangeText={setTicketUrl}
                      ></TextInput>
                    </View>
                    {ticketUrlError != "" && (
                      <View
                        style={{
                          backgroundColor: "#FFCCCC",
                          width: "100%",
                          padding: 10,
                        }}
                      >
                        <Text style={{ color: "red" }}>{ticketUrlError}</Text>
                      </View>
                    )}
                  </View>
                )}

                <Text style={styles.inputTextHover}>
                  {isBus ? "Select Tags" : "Select Friends"}{" "}
                </Text>
                {isBus ? (
                  <PillTags tags={tags} setTags={setTags} />
                ) : (
                  <View style={styles.friendsContainer}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        margin: 5,
                        width: "100%",
                      }}
                    >
                      <Checkbox
                        style={styles.checkbox}
                        value={inviteAll}
                        onValueChange={setInviteAll}
                        color={inviteAll ? global.primaryColor : undefined}
                      />
                      <Text style={styles.paragraph}>Invite All Friends</Text>
                    </View>
                    {!inviteAll && (
                      <TouchableOpacity
                        style={[styles.box]}
                        onPress={() =>
                          navigation.navigate("FriendSearch", {
                            invited: invited,
                          })
                        }
                      >
                        <Icon name={"user"} color="black" size={25} />
                        <TextInput
                          style={[styles.input]}
                          placeholder={"Search for friends"}
                          pointerEvents="none"
                        ></TextInput>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            }
            renderItem={({ item, index }) =>
              !inviteAll &&
              item.invited &&
              (searchFriend === "" ? (
                <View key={index}>
                  <UserListItem
                    //TODO - need to set correct profile picture here
                    profilePicture={item.pictureId}
                    text={item.username}
                    notifications={true}
                    button1={
                      <SmallButton
                        text={item.invited == false ? "Invite" : "Uninvite"}
                        type="secondary"
                        bgColor={item.invited == false ? "white" : "#FFCCCC"}
                        fgColor="black"
                        onPress={() => {
                          item.invited == false
                            ? changeInvitedStatus(index, true)
                            : changeInvitedStatus(index, false);
                        }}
                      />
                    }
                  />
                </View>
              ) : (
                item.username
                  .toUpperCase()
                  .includes(
                    searchFriend.toUpperCase().trim().replace(/\s/g, "")
                  ) && (
                  <View>
                    <UserListItem
                      profilePicture={item.pictureId}
                      text={item.username}
                      notifications={true}
                      button1={
                        <SmallButton
                          text={item.invited == false ? "Invite" : "Uninvite"}
                          type="secondary"
                          bgColor={item.invited == false ? "white" : "#FFCCCC"}
                          fgColor="black"
                          onPress={() => {
                            item.invited == false
                              ? changeInvitedStatus(index, true)
                              : changeInvitedStatus(index, false);
                          }}
                        />
                      }
                    />
                  </View>
                )
              ))
            }
            ListFooterComponent={<></>}
            ListFooterComponentStyle={{ marginBottom: 60 }}
            // innerRef={(ref) => {
            //   scroll = ref;
            // }}
            enableOnAndroid
            enableAutomaticScroll={true}
            extraScrollHeight={150}
          />
          <View style={styles.bottomView}>
            <View style={{ marginHorizontal: 15 }}>
              <View style={{ flexDirection: "row" }}>
                <View style={{ width: "100%", marginVertical: 10 }}>
                  <TouchableOpacity
                    style={styles.finalButton}
                    onPress={addEvent}
                  >
                    <Text style={{ fontWeight: "bold" }}>Promote</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </>
      ) : (
        <View>
          <Text
            style={{
              marginVertical: 10,
              paddingHorizontal: 10,
              textAlign: "center",
              fontWeight: "bold",
            }}
          >
            Unfortunately your account is still being verified. Once
            verification process is complete you will be able to Promote Events!
            Please contact us at customer-support@aventonline.com if you have
            any questions
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  bottomView: {
    width: "100%",
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    position: "absolute",
    bottom: 10,
  },
  root: {
    alignItems: "center",
    flexDirection: "column",
    padding: 20,
  },
  logo: {
    width: "70%",
    maxWidth: 300,
    maxHeight: 200,
  },
  input: {
    flex: 1,
    fontSize: 16,
    justifyContent: "flex-start",
    left: 8,
  },
  inputTextHover: {
    marginVertical: 5,
    color: "black",
    fontWeight: "bold",
    alignSelf: "stretch",
  },
  box: {
    backgroundColor: "white",
    flexDirection: "row",
    alignItems: "center",
    // textAlignVertical: 'middle',
    paddingHorizontal: 10,
    borderRadius: 15,
    height: 50,
    width: "100%",
    marginBottom: 8,
  },
  dateInputBox: {
    flex: 2,
    marginHorizontal: 5,
  },
  descriptionBox: {
    textAlignVertical: "top",
    height: 100,
  },
  imageButton: {
    backgroundColor: global.primaryColor,
    width: "100%",
    height: 50,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    marginTop: 10,
  },
  finalButton: {
    backgroundColor: global.primaryColor,
    width: "100%",
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    marginTop: 10,
  },
  textInput: {
    width: "100%",
    fontSize: 20,
    backgroundColor: "white",
    borderRadius: 15,
    marginVertical: 10,
    padding: 10,
  },
  friendsContainer: {
    width: "100%",
    marginBottom: 20,
  },
  section: {
    flexDirection: "row",
    alignItems: "center",
  },
  paragraph: {
    fontSize: 15,
  },
  checkbox: {
    margin: 8,
  },
});
export default PromoteEventScreen;
