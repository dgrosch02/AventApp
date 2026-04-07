import {
    View,
    StyleSheet,
    TouchableOpacity,
    SafeAreaView,
    Dimensions,
    FlatList,
    Text,
    Image,
    ActivityIndicator,
    Alert,
    Modal,
} from "react-native";
import React, { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { useNavigation } from "@react-navigation/core";
import MapView from "react-native-map-clustering";
import BottomSheet, { BottomSheetFlatList } from '@gorhom/bottom-sheet';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Marker } from "react-native-maps";
import MapEventItem from "../../components/MapEventItem";
import Header from "../../components/Header";
import FontAwesome from "react-native-vector-icons/FontAwesome";
import Ionicons from "react-native-vector-icons/Ionicons";
import List from "../../components/List";
import * as Location from "expo-location";
import Constants from "expo-constants";
import moment from "moment-timezone";
import Geolocation from '@react-native-community/geolocation';
import { calculateEventStatus } from "../../helperFunctions";
import { Skeleton } from "@rneui/themed";
import { calculateNextDate, reformatAndAddDays } from "../../helperFunctions";

import { API, Storage } from "aws-amplify";

const customMarkerImage = require("../../../assets/customMarker.png"); // Replace with the actual path

const customMapStyle = [
{
    featureType: "poi",
    elementType: "labels",
    stylers: [
    {
        visibility: "off",
    },
    ],
  },
];
  
const MapScreen = (props) => {
  const navigation = useNavigation();

    // Events are stored in three different ways:
    //Markers retireves all of the events so it can load it on the map-clustering
    const [events, setEvents] = useState({
      "markers": [],
      "listEvents": [],
      "iconEvent": null,
      "firstLoad": true
    })
    //closeMarkers only generates content when the user zooms in far enough. This information is used to generate the floating event items
    //List events is similar to closeMarkers but generates events for what's closest to the user. Doesn't matter where the map is viewing

    const [tagsSelected, setTagsSelected] = useState(0);
    const [flatListControl, setFlatListControl] = useState({"endOfList": false, "showSpinner": false, "offset": 0});

    // const [firstTransition, setFirstTransition] = useState({"isFirst": false, "region": {}});

  const { width } = Dimensions.get("window");

    // Determines if the list is being viewed or the floating event items.
    // Determines if map-clustering should cluster or not. Is turned on or off depending on zoom level of map.
    const [cluster, setCluster] = useState({
      "clustering": true,
      "firstTransition": {"isFirst": false, "region": {}, "index": 0},
      "listMode": true,
      "moveMapAllowed": false,
      "markerChosen": null
    })

  const [user, setUser] = useState(props.route.params);

  const [mapEventsLoadIndex, setMapEventsLoadIndex] = useState(0);

  // const previewCount = events.length;
  const itemWidth = width;
  const coordBoxTrigger = 0.15;
  const eventCoordBox = 0.3;
  const statusBarHeight = Constants.statusBarHeight;

    //Have to coordinates of where the map is in order to determine the box of when to generate more events.
    const [eventBoxCoordinates, setEventBoxCoordinates] = useState({
        latitude: 0,
        longitude: 0,
        latitudeDelta: 0,
        longitudeDelta: 0
    })

    const [daysOfWeek, setDaysOfWeek] = useState([]);

  const eventTagsList = [
    {
      tag: "General",
      image: require("../../assets/icons/generalIcon.png"),
      imageBig: require("../../assets/iconsBig/generalIcon.png"),
      color: "yellow",
    },
    {
      tag: "Trivia",
      image: require("../../assets/icons/bulbIcon.png"),
      imageBig: require("../../assets/iconsBig/bulbIcon.png"),
      color: "blue",
    },
    {
      tag: "Karaoke",
      image: require("../../assets/icons/micIcon.png"),
      imageBig: require("../../assets/iconsBig/micIcon.png"),
      color: "blue",
    },
    {
      tag: "Live Music",
      image: require("../../assets/icons/guitarIcon.png"),
      imageBig: require("../../assets/iconsBig/guitarIcon.png"),
      color: "green",
    },
    {
      tag: "Open Mic",
      image: require("../../assets/icons/micIcon.png"),
      imageBig: require("../../assets/iconsBig/micIcon.png"),
      color: "green",
    },
    {
      tag: "DJ",
      image: require("../../assets/icons/djIcon.png"),
      imageBig: require("../../assets/iconsBig/djIcon.png"),
      color: "green",
    },
    {
      tag: "Brunch",
      image: require("../../assets/icons/pancakeIcon.png"),
      imageBig: require("../../assets/iconsBig/pancakeIcon.png"),
      color: "green",
    },
    {
      tag: "Dancing",
      image: require("../../assets/icons/discoIcon.png"),
      imageBig: require("../../assets/iconsBig/discoIcon.png"),
      color: "green",
    },
    {
      tag: "Drink Deals",
      image: require("../../assets/icons/beerIcon.png"),
      imageBig: require("../../assets/iconsBig/beerIcon.png"),
      color: "green",
    },
    {
      tag: "Food Deals",
      image: require("../../assets/icons/burgerIcon.png"),
      imageBig: require("../../assets/iconsBig/burgerIcon.png"),
      color: "green",
    },
  ];

    const [tags, setTags] = useState([
      {
        tag: "Today",
        selected: 0,
      },
      {
        tag: "Food Deals",
        selected: 0,
      },
      {
        tag: "Drink Deals",
        selected: 0,
      },
      {
        tag: "Live Music",
        selected: 0,
      },
      {
        tag: "Trivia",
        selected: 0,
      },
      {
        tag: "Karaoke",
        selected: 0,
      },
      {
        tag: "Open Mic",
        selected: 0,
      },
      {
        tag: "DJ",
        selected: 0,
      },
      {
        tag: "Brunch",
        selected: 0,
      },
      {
        tag: "Dancing",
        selected: 0,
      },
    ]);

  const flatlist = useRef();
  const mapRef = useRef();

  const viewConfig = useRef({
    itemVisiblePercentThreshold: 80,
    minimumViewTime: 200,
  });

    // Where the user is
    const [initialRegion, setInitialRegion] = useState(null);
    const [filterModalVis, setFilterModalVis] = useState(false);

  const [currentRegion, setCurrentRegion] = useState({
    latitude: 0,
    longitude: 0,
    latitudeDelta: 0,
    longitudeDelta: 0,
  });

  // ref
  const bottomSheetRef = useRef(null);

    // variables
    const snapPoints = useMemo(() => ["20%", "45%", "80%"], []);

    const getRandomMarkers = () => {
      //topLeft: 48.6229, -120.187875
      //bottomLeft: 33.032396, -120.187875
      //topRight: 43.468879, -78.980199
      //bottomRight: 30.958929, -81.577826
      let top = 45.0;
      let bottom = 32.0;
      let right = -79.0;
      let left = -120.0;
      let coorindateList = [];
      for(let x=0; x<1000; x++){
        let randomLat = Math.random() * (top - bottom + 1) + bottom;
        let randomLong = Math.random() * (right - left + 1) + left;
        coorindateList.push({"latitude": randomLat, "longitude": randomLong})
      }
      return coorindateList
    }

  //callbacks
  const handleSheetChanges = useCallback((index: number) => {
    // console.log('handleSheetChanges', index);
  }, []);

    const animateToRegion = (event) => {
      // if(cluster.moveMapAllowed){
      const region = {
        latitude: event.latitude,
        longitude: event.longitude,
        latitudeDelta:
          currentRegion.latitudeDelta > 0.07 
            ? 0.05
            : currentRegion.latitudeDelta,
        longitudeDelta:
          currentRegion.longitudeDelta > 0.07
            ? 0.05
            : currentRegion.longitudeDelta,
      };
      mapRef.current.animateToRegion(region, 500);
    };

    const iconClick = (event) => {
      const index = Object.values(events.markers).flat().findIndex(
          (marker) => marker.event_id == event.event_id
      )

      setEvents(prevState => ({
        ...prevState,
        "iconEvent": events.markers[event.address] ? events.markers[event.address] : [event]
      }))
        // setIconEvent(event)
      if(cluster.listMode==true){
        setCluster(prevState => ({
          ...prevState,
          "listMode": false,
          "firstTransition": { "isFirst": true, "region": event, "index": index },
        }))
      }
      animateToRegion(event)

    };

    const onViewChanged = useRef(({ viewableItems }) => {
      if(viewableItems[0]){
        animateToRegion(viewableItems[0]["item"])
      }
    });

    const fetchFuturePosts = async (day_id=null) => {
      try {
        const week = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
          const localNow = new Date();
          const nextDay = new Date(localNow);
          nextDay.setDate(localNow.getDate() + day_id);
          // const nextDayBeginning = new Date(localNow);
          // nextDayBeginning.setDate(localNow.getDate() + day_id)
          nextDay.setHours(0);
          nextDay.setMinutes(0);
          nextDay.setSeconds(0);
          const utcCurrentTime = moment(nextDay).utc().format("YYYY-MM-DD HH:mm:ss");

          nextDay.setHours(23);
          nextDay.setMinutes(59);
          nextDay.setSeconds(59);
          const utcEndDay = moment(nextDay).utc().format("YYYY-MM-DD HH:mm:ss");
          const day_of_week = moment(utcCurrentTime).format('dddd');
          const weekDayNumber = week.indexOf(day_of_week)

          const eventResults = await API.get(
            "aventapi",
            "/aventapi/new-events-today-all",
            {
              queryStringParameters: {day_of_week_id: weekDayNumber},
            }
          );
          if(eventResults){
            let currentEvents = eventResults.data;
            //Get event images
            currentEvents = await Promise.all(
              currentEvents.map(async (item) => {
                let resizedImage;
                let resizedPictureKey = "300x300/" + item.picture_key;
                let tempImage = await Storage.get(resizedPictureKey);
                let checkImage = await fetch(tempImage);
    
                if (checkImage.ok) {
                  item.picture_key = tempImage;
                } else {
                  resizedImage = await API.get(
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
                item.hide_events=false;
                if (
                  (item.status_id == 4 || moment(item.start_date_time).day() != weekDayNumber)
                  && item.start_date_time!=null && item.end_date_time!=null
                ) {
                  // console.log("WHATS UP")
                  let next_date = calculateNextDate(weekDayNumber)
                  item.date = moment(next_date).format("MMMM Do YYYY");
                  item.start_date_time = (next_date.toISOString()).split("T")[0] + "T"+ item.start_date_time.split("T")[1]
                  item.end_date_time = (next_date.toISOString()).split("T")[0] + "T"+ item.end_date_time.split("T")[1]
                  item.changeDate = true;
                  // console.log(item.date)
                }
                else{
                  let next_date = calculateNextDate(weekDayNumber)
                  item.date = moment(next_date).format("MMMM Do YYYY");
                  item.changeDate=true
                }
                item.cancelled=false
                return item;
              })
            );

            const eventsByLocation = {}
            currentEvents.forEach(event => {
              event.hide_event=false
              if(!eventsByLocation[event["location"]]){
                  eventsByLocation[event["location"]] = []
              }
              eventsByLocation[event["location"]].push(event)
            })
            setEvents(prevState => ({
              ...prevState,
              "markers": eventsByLocation
            }))
          }
      }
      catch {
          console.log("Problem collecting event data FOR ALL");
      }
    }

    const fetchPosts = async (day_id=null) => {
      try {
          const localNow = new Date();
          // const nextDay = new Date(localNow);
          const utcCurrentTime = moment().utc().format("YYYY-MM-DD HH:mm:ss");
          localNow.setHours(4);
          localNow.setMinutes(1);
          localNow.setSeconds(0);
          const utcEndDay = moment(localNow).add(1, "days").utc().format("YYYY-MM-DD HH:mm:ss");

          const eventDetails = {
              start_date_time: utcCurrentTime,
              end_date_time: utcEndDay,
              status: 4,
          };
          const eventResults = await API.get(
              "aventapi",
              "/aventapi/events-today-all",
              {
                queryStringParameters: eventDetails,
              }
          );
          
          
          if(eventResults){
            let currentEvents = eventResults.data;
              
            //Get event images
            currentEvents = await Promise.all(
              currentEvents.map(async (item) => {
                let resizedImage;
                let resizedPictureKey = "300x300/" + item.picture_key;
                let tempImage = await Storage.get(resizedPictureKey);
                let checkImage = await fetch(tempImage);
    
                if (checkImage.ok) {
                  item.picture_key = tempImage;
                } else {
                  resizedImage = await API.get(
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
                item.hide_events=false;
                item.changeDate=false
                // item.cancelled = await checkEventCancelled(
                //   item.event_id,
                //   dateMoment.format("YYYY-MM-DD")
                // );
                return item;
              })
            );

            const eventsByLocation = {}
            currentEvents.forEach(event => {
              event.hide_event=false
              if(!eventsByLocation[event["location"]]){
                  eventsByLocation[event["location"]] = []
              }
              eventsByLocation[event["location"]].push(event)
            })
            setEvents(prevState => ({
              ...prevState,
              "markers": eventsByLocation
            }))
          }
      }
      catch {
          console.log("Problem collecting event data FOR ALL");
      }
    }

    useEffect(() => {
        const getLocation = async () => {
          try {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== "granted") {
              setErrorMsg("Permission to access location was denied");
              return;
            }

            Geolocation.getCurrentPosition(currLocation => {
              setInitialRegion({
                latitude: currLocation.coords.latitude,
                longitude: currLocation.coords.longitude,
                latitudeDelta: 0.05,
                longitudeDelta: 0.05,
              });

              fetchSpecificPosts({
                latitude: currLocation.coords.latitude,
                longitude: currLocation.coords.longitude,
                latitudeDelta: 0.05,
                longitudeDelta: 0.05,
              }, false);

              handleRegionChangeComplete({
                latitude: currLocation.coords.latitude,
                longitude: currLocation.coords.longitude,
                latitudeDelta: 0.05,
                longitudeDelta: 0.05,
              });
            });
          } catch (e) {
            console.log(e)
            Alert.alert(
              "Location Not Granted",
              "Avent was not given access to your location. To update please go to settings and give Avent access to help find avents in your area."
            );
            setInitialRegion({
              latitude: 39.952341,
              longitude: -75.148501,
              latitudeDelta: 0.05,
              longitudeDelta: 0.05,
            });
          }
        };
        sevenDays()
        getLocation();
        fetchPosts();
    }, []);

    const getEventImage = async (item) => {
      let resizedImage;
      let resizedPictureKey = "300x300/" + item.picture_key;
      let tempImage = await Storage.get(resizedPictureKey);
      let checkImage = await fetch(tempImage);

      if (checkImage.ok) {
        item.picture_key = tempImage;
      } else {
        resizedImage = await API.get("imageResizeApi", "/imageResizeApi", {
            queryStringParameters: {
              picture_key: item.picture_key,
              width: 300,
              height: 300,
            },
          }
        );

        item.picture_key = `data:image/jpeg;base64,${resizedImage}`;
      }
      item.hide_events=false;
      return item.picture_key;
      
    }

    const fetchFutureSpecificPosts = async (region, isMap, day_id=null) => {
      try {
        const week = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
        const localNow = new Date();
        const nextDay = new Date(localNow);
        nextDay.setDate(localNow.getDate() + day_id);
        nextDay.setHours(0);
        nextDay.setMinutes(0);
        nextDay.setSeconds(0);
        const utcCurrentTime = moment(nextDay).utc().format("YYYY-MM-DD HH:mm:ss");
        nextDay.setHours(23);
        nextDay.setMinutes(59);
        nextDay.setSeconds(59);
        const day_of_week = moment(utcCurrentTime).format('dddd');
        const weekDayNumber = week.indexOf(day_of_week)

        const eventResults = await API.get("aventapi", "/aventapi/new-events-today", {
            queryStringParameters: {
              day_of_week_id: weekDayNumber,
              latitudeSub: region.latitude - eventCoordBox,
              latitudeAdd: region.latitude + eventCoordBox,
              longitudeSub: region.longitude - eventCoordBox,
              longitudeAdd: region.longitude + eventCoordBox,
            },
          }
        );

        if(eventResults){
          let currentEvents = eventResults.data;
            
          //Get event images
          currentEvents = await Promise.all(
            currentEvents.map(async (item) => {
              let resizedImage;
              let resizedPictureKey = "300x300/" + item.picture_key;
              let tempImage = await Storage.get(resizedPictureKey);
              let checkImage = await fetch(tempImage);
  
              if (checkImage.ok) {
                item.picture_key = tempImage;
              } else {
                resizedImage = await API.get(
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
              item.hide_events=false;
              if (
                (item.status_id == 4 ||
                moment(item.start_date_time).day() != weekDayNumber)
                && item.start_date_time!=null && item.end_date_time!=null
              ) {
                let next_date = calculateNextDate(weekDayNumber)
                item.date = moment(next_date).format("MMMM Do YYYY");
                item.start_date_time = (next_date.toISOString()).split("T")[0] + "T"+ item.start_date_time.split("T")[1]
                item.end_date_time = (next_date.toISOString()).split("T")[0] + "T"+ item.end_date_time.split("T")[1]
                item.changeDate = true;
              }
              else{
                let next_date = calculateNextDate(weekDayNumber)
                item.date = moment(next_date).format("MMMM Do YYYY");
                item.changeDate=true
              }
              return item;
            })
          );
          const eventsByLocation = {}
          currentEvents.forEach(event => {
          if(!eventsByLocation[event["location"]]){
              eventsByLocation[event["location"]] = []
          }
          eventsByLocation[event["location"]].push(event)
          })
          let sortedKeys = sortByDistanceFromUser(Object.keys(eventsByLocation), eventsByLocation, region)
          const updatedEventList = {}
          sortedKeys["_j"].forEach(key => {
              updatedEventList[key] = eventsByLocation[key]
          })
          setEvents(prevState => ({
            ...prevState,
            "listEvents": eventsByLocation,
            "firstLoad": false
          }))
          setFlatListControl(prevState => ({
            ...prevState,
            "showSpinner": false,
            "endOfList": eventsByLocation.length>=flatListControl.offset ? false : true
          }))
        }
      }
      catch {
          console.log("Problem collecting event data");
      }


    }

    // TODO(Darius): Were getting all events from fetchPosts. Could just query from the already gotten data based off location. Probably faster than doing sql call
    const fetchSpecificPosts = async (region, isMap, day_id=null) => {
        try {
          const localNow = new Date();
          // const nextDay = new Date(localNow);
          const utcCurrentTime = moment().utc().format("YYYY-MM-DD HH:mm:ss");
          localNow.setHours(4);
          localNow.setMinutes(1);
          localNow.setSeconds(0);
          const utcEndDay = moment(localNow).add(1, "days").utc().format("YYYY-MM-DD HH:mm:ss");
          const eventDetails = {
              start_date_time: utcCurrentTime,
              end_date_time: utcEndDay,
              status: 4,
              latitudeSub: region.latitude - eventCoordBox,
              latitudeAdd: region.latitude + eventCoordBox,
              longitudeSub: region.longitude - eventCoordBox,
              longitudeAdd: region.longitude + eventCoordBox,
              offset: flatListControl.offset
          };

          const eventResults = await API.get(
              "aventapi",
              "/aventapi/events-today",
              {
                queryStringParameters: eventDetails,
              }
          );
          
          if(eventResults){
            let currentEvents = eventResults.data;
              
            //Get event images
            currentEvents = await Promise.all(
              currentEvents.map(async (item) => {
                let resizedImage;
                let resizedPictureKey = "300x300/" + item.picture_key;
                let tempImage = await Storage.get(resizedPictureKey);
                let checkImage = await fetch(tempImage);
    
                if (checkImage.ok) {
                  item.picture_key = tempImage;
                } else {
                  resizedImage = await API.get("imageResizeApi", "/imageResizeApi", {
                    queryStringParameters: {
                      picture_key: item.picture_key,
                      width: 300,
                      height: 300,
                    },
                  });
                  item.picture_key = `data:image/jpeg;base64,${resizedImage}`;
                }
                item.hide_events=false;
                return item;
              })
            );
            const eventsByLocation = {};
            currentEvents.forEach((event) => {
              if(!eventsByLocation[event["location"]]){
                eventsByLocation[event["location"]] = [];
              }
              eventsByLocation[event["location"]].push(event)
            })
            let sortedKeys = sortByDistanceFromUser(
              Object.keys(eventsByLocation),
              eventsByLocation,
              region)
            const updatedEventList = {}
            sortedKeys["_j"].forEach(key => {
                updatedEventList[key] = eventsByLocation[key]
            })
            setEvents(prevState => ({
              ...prevState,
              "listEvents": eventsByLocation,
              "firstLoad": false
            }))
            setFlatListControl(prevState => ({
              ...prevState,
              "showSpinner": false,
              "endOfList": eventsByLocation.length>=flatListControl.offset ? false : true
            }))
          }
      }
      catch {
          console.log("Problem collecting event data");
      }
    }

  const handleRegionChangeComplete = (region) => {
    // You can adjust this threshold based on your needs
    const deltaThreshold = 0.35;

        if(region.latitudeDelta<=.4 && region.longitudeDelta<=.4){
          if((eventBoxCoordinates.latitude==0 || eventBoxCoordinates.longitude==0 
            || eventBoxCoordinates.latitudeDelta==0 || eventBoxCoordinates.longitudeDelta==0)
            || (region.latitude > eventBoxCoordinates.latitude + coordBoxTrigger 
            || region.latitude < eventBoxCoordinates.latitude - coordBoxTrigger 
            || region.longitude > eventBoxCoordinates.longitude + coordBoxTrigger 
            ||region.longitude < eventBoxCoordinates.longitude - coordBoxTrigger)
          ){
            setEventBoxCoordinates({latitude: region.latitude, longitude: region.longitude, latitudeDelta: region.latitudeDelta, longitudeDelta: region.longitudeDelta})
          }
          setCluster(prevState => ({
            ...prevState,
            "clustering": false
          }))
        }
        else{
          if(eventBoxCoordinates.latitude!=0 && eventBoxCoordinates.longitude!=0){
            setEventBoxCoordinates({
              latitude: 0,
              longitude: 0,
              latitudeDelta: 0,
              longitudeDelta: 0})
            setCluster(prevState => ({
              ...prevState,
              "clustering": true
            }))
          }
        }
        setCurrentRegion({
          latitude: region.latitude,
          longitude: region.longitude,
          latitudeDelta: region.latitudeDelta,
          longitudeDelta: region.longitudeDelta})
          
    };

    const sortDataSelect = async (data, tag, tagCount) => {
      let currentEvents = data;
      Object.keys(currentEvents).map((item, itemIndex) => {
        currentEvents[item].map((locItem, index) => {
          if(currentEvents[item][index]["GROUP_CONCAT(tag)"]){
            if(tagCount==1){
              if(!currentEvents[item][index]["GROUP_CONCAT(tag)"].includes(tag)){
                currentEvents[item][index].hide_event=true
              }
            }
            else {
              if(currentEvents[item][index]["GROUP_CONCAT(tag)"].includes(tag)){
                currentEvents[item][index].hide_event=false
              }
            }
          }
        })
      })
      return currentEvents
    }

  const sortDataUnSelect = async (data, tag, tagCount) => {
    let currentEvents = data;
    Object.keys(currentEvents).map((item, itemIndex) => {
      currentEvents[item].map((locItem, index) => {
        if (tagCount > 0) {
          if (
            currentEvents[item][index]["GROUP_CONCAT(tag)"] &&
            currentEvents[item][index]["GROUP_CONCAT(tag)"].includes(tag)
          ) {
            currentEvents[item][index].hide_event = true;
          }
        } else {
          currentEvents[item][index].hide_event = false;
        }
      });
    });
    return currentEvents;
  };

    function getImage(eventTags) {
      if (!eventTags) {
        return eventTagsList[0].image;
      }
      try{
        for (let x = 0; x < eventTagsList.length; x++) {
          if (eventTags.includes(eventTagsList[x].tag)) {
            return eventTagsList[x].image;
          }
        }
      } catch(e){
        console.log("Error sorting through tags")
      }
      return eventTagsList[0].image

      // return require("../../assets/icons/burgerIcon.png")
    }

    const tagSelect = (index) => {
      const alterTags = [...tags];
      let currentTagCount = 0;
      let newMarkers = {};
      let newListEvents = {};
      if (alterTags[index].selected == 0) {
        alterTags[index].selected = 1;
        currentTagCount = tagsSelected + 1;
        setTagsSelected(currentTagCount);
        newMarkers = sortDataSelect(
          events.markers, 
          alterTags[index].tag, 
          currentTagCount
        );
        newListEvents = sortDataSelect(
          events.listEvents,
          alterTags[index].tag,
          currentTagCount
        );
      } else {
        alterTags[index].selected = 0;
        currentTagCount = tagsSelected - 1;
        setTagsSelected(currentTagCount);
        newMarkers = sortDataUnSelect(
          events.markers,
          alterTags[index].tag,
          currentTagCount
        );
        newListEvents = sortDataUnSelect(
          events.listEvents,
          alterTags[index].tag,
          currentTagCount
        );
      }
      setEvents({
        "markers": newMarkers["_j"],
        "listEvents": newListEvents["_j"]
      })

    setTags(alterTags);
  };

    const sortByDistanceFromUser = async (locations, events, coords) => {
        // let currLocation = await Location.getCurrentPositionAsync({
        //   accuracy: Location.Accuracy.Balanced,
        // });
        let finalResult = locations.sort((a, b) => {
            const distanceA = calculateDistance(
            events[a][0].latitude,
            events[a][0].longitude,
            coords.latitude,
            coords.longitude
            );
            const distanceB = calculateDistance(
            events[b][0].latitude,
            events[b][0].longitude,
            coords.latitude,
            coords.longitude
            );
            return distanceA - distanceB;
        });
        return finalResult;
    };
    
    const calculateDistance = (lat1, lon1, lat2, lon2) => {
        const R = 6371; // Radius of the earth in km
        const dLat = deg2rad(lat2 - lat1);
        const dLon = deg2rad(lon2 - lon1);
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(deg2rad(lat1)) *
            Math.cos(deg2rad(lat2)) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distance = R * c; // Distance in km
        return distance;
    };

    const sevenDays = () => {
      const getFormattedDate = (date) => {
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        return `${month}/${day}`;
      };
  
      const currentDate = new Date();
      const daysArray = [{"day": "Today", "selected": true}]
  
      for (let i = 1; i < 7; i++) {
        const nextDate = new Date(currentDate);
        nextDate.setDate(currentDate.getDate() + i);
        daysArray.push({"day": getFormattedDate(nextDate), "selected": false});
      }
      setDaysOfWeek(daysArray)
      // return daysArray
    }

    const deg2rad = (deg) => {
        return deg * (Math.PI / 180);
    };

    const daySelect = index => {
      const alterDays = [...daysOfWeek];
      const alterTags = [...tags];
      for(let x=0; x<alterDays.length; x++){
        if(x==index){
          if(alterDays[x].selected!=true){
            alterDays[x].selected = !alterDays[index].selected;
          }
        }
        else{
          if(alterDays[x].selected==true)
          alterDays[x].selected=false
        }
      }
      alterTags[0].tag=alterDays[index].day
      if(index>0){
        fetchFuturePosts(index)
        fetchFutureSpecificPosts(eventBoxCoordinates, false, index)
      }
      else{
        fetchPosts(index)
        fetchSpecificPosts(eventBoxCoordinates, false, index)
      }
      setDaysOfWeek(alterDays);
      setTags(alterTags)
    };

    const loadMore = async () => {
      if (!flatListControl.endOfList) {
        setFlatListControl(prevState => ({
          ...prevState,
          "showSpinner": true,
          "offset": flatListControl.offset+1
        }))
        for(let x=0; x<daysOfWeek.length; x++){
          // console.log(x)
          if(tags[0].tag==daysOfWeek[x].day && daysOfWeek[x].selected==true){
            await fetchSpecificPosts(eventBoxCoordinates, false, x);
          }
          else{
            await fetchSpecificPosts(eventBoxCoordinates, false);
          }
        }
        // await fetchSpecificPosts(eventBoxCoordinates, false, );
      }
    };
    
    if (!initialRegion) {
      return (
        <SafeAreaView
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <ActivityIndicator color={global.primaryColor} size="large" />
        </SafeAreaView>
      );
    }

    return (

      <GestureHandlerRootView style={styles.container}>
        <View style={styles.container}>
          <Header
            firstIcon="notifications"
            firstIconOnPress={() => navigation.navigate("Notifications")}
            absolute={true}
            secondIcon="search"
            secondIconOnPress={() => {
              global.currentUserId != null
                ? navigation.navigate("SearchScreen", {
                    user: user,
                    coords: initialRegion,
                  })
                : navigation.navigate("CreateAccountScreen", {
                    searchFocused: true,
                  });
            }}
          />
            <View style={[styles.tagList, { top: statusBarHeight + 35 }]}>
              <FlatList
                horizontal={true}
                showsHorizontalScrollIndicator={false}
                data={tags}
                renderItem={({ item, index }) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.pillStyle,
                      styles.shadowContainer,
                      {
                        backgroundColor:
                          item.selected == 1 || item.selected == 2
                            ? global.primaryColor
                            : "#EBEFF2",
                        borderColor: "#C8C8C8",
                        borderWidth: item.selected == 2 ? 2 : 1,
                        padding: item.selected == 2 ? 12 : 10,
                        marginHorizontal: 5,
                      },
                    ]}
                    onPress={() => {
                      if(index!=0){
                        tagSelect(index);
                      }
                      else{
                        setFilterModalVis(true)
                      }
                    }}
                  >
                    <View style={{flexDirection: "row", justifyContent: "center", alignContent: "center", alignItems: "center"}}>
                    {index == 0 &&
                      <Ionicons
                        name="filter"
                        size={18}
                        // color={focused ? global.primaryColor : "white"}
                      />
                    }
                    <Text key={index} name={item.tag}>
                      {item.tag}
                    </Text>
                    </View>
                  </TouchableOpacity>
                )}
              />
            </View>
            <Modal
              animationType={"slide"}
              transparent={true}
              visible={filterModalVis}
              onRequestClose={() => {
                setFilterModalVis(false);
              }}
              style={{height: 20, width: 20, backgroundColor: "yellow"}}
            >
              <View
                style={{
                  marginTop: Dimensions.get("window").height*.25,
                  padding: 10,
                  justifyContent: "center",
                  alignContent: "center",
                  alignSelf: "center",
                  // alignItems: "center",
                  height: 200,
                  width: Dimensions.get("window").width*.9,
                  marginBottom: "auto",
                  borderColor: "#C8C8C8",
                  borderWidth: 1,
                  backgroundColor: "white",
                  shadowColor: '#000',
                  shadowOffset: {
                    width: 0,
                    height: 2,
                  },
                  shadowOpacity: 0.25,
                  shadowRadius: 4,
                  elevation: 5,
                  borderRadius: 15,
                }}
              >
            <Text
              style={[
                { fontWeight: "bold", fontSize: 18, paddingBottom: 10 },
              ]}
            >
              Pick a day to view Events
            </Text>
            <View style={[{ flexDirection: 'row' }]}>
              {daysOfWeek.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.daysOfWeek,
                    { backgroundColor: item.selected ? global.primaryColor : '#EBEFF2' },
                  ]} //, {backgroundColor: isActive ? "yellow" : "white"}]}
                  onPress={() => {
                    daySelect(index);
                  }}>
                  <Text key={index} name={item.day}>
                    {item.day}
                  </Text>
                </TouchableOpacity>
              ))}
              
            </View>
              <TouchableOpacity
                style={[styles.shadowContainer, {alignContent: "center", justifyContent: "center", alignSelf: "center", padding: 10, borderRadius: 5, backgroundColor: global.primaryColor, width: 100, height: 50, marginTop: 15}]}
                onPress={() => {
                  setFilterModalVis(false);
                }}
              >
                <Text style={{ alignSelf: "center" }}>Close</Text>
              </TouchableOpacity>

            </View>
            </Modal>
              <MapView
                style={styles.map}
                ref={mapRef}
                customMapStyle={customMapStyle}
                mapType="standard"
                rotateEnabled={false}
                showsUserLocation
                // followsUserLocation
                zoomEnabled
                pitchEnabled
                showsIndoors
                initialRegion={initialRegion}
                clusterColor='#FF972E'
                onRegionChangeComplete={handleRegionChangeComplete}
                clusteringEnabled={cluster.clustering}
              >
              
              {Object.keys(events.markers).map((key) => (
                !events.markers[key][0].hide_event && 
                    <Marker
                      key={events.markers[key][0]["id"]}
                      coordinate={{ latitude: events.markers[key][0]["latitude"], longitude: events.markers[key][0]["longitude"] }}
                      onPress={() => iconClick(events.markers[key][0])}
                      style={[styles.shadowContainer]}
                    >
                      <Image
                        source={getImage(
                          events.markers[key][0]["GROUP_CONCAT(tag)"]
                        )}
                        style={
                          events.iconEvent && 
                          events.iconEvent[0].id == events.markers[key][0]["id"] 
                          ? { width: 45, height: 45, borderRadius: 45/2, borderColor: "#27D4FF", borderWidth: 3 } 
                          : { width: 35, height: 35 }}
                      />
                    </Marker>
              ))}
              
              </MapView>
                {cluster.listMode ? 
                  <BottomSheet
                    ref={bottomSheetRef}
                    index={1}
                    snapPoints={snapPoints}
                    onChange={handleSheetChanges}
                    style={styles.shadowContainer}
                  >
                  {
                    events.listEvents && Object.keys(events.listEvents).length>0?
                      <BottomSheetFlatList
                        data={Object.values(events.listEvents).flat()}
                        // keyExtractor={(i) => i}
                        onEndReached={() => {
                          !flatListControl.showSpinner && loadMore();
                        }}
                        onEndReachedThreshold={0.5}
                        renderItem={
                          (event) => (
                            !event.item.hide_event && (
                              <View style={styles.contentContainer}>
                                <List
                                  event={event.item}
                                  status={calculateEventStatus(
                                    event.item.start_date_time,
                                    event.item.end_date_time
                                  )}
                                />
                              </View>
                            )
                        )}
                        contentContainerStyle={styles.contentContainer}
                        ListFooterComponent={<View style={{ height: 130 }}></View>}
                      />
                      : 
                      events.firstLoad ?
                        <BottomSheetFlatList
                          data={[1, 2, 3]}
                          // keyExtractor={(i) => i}
                          renderItem={
                            (item) => (
                              <Skeleton
                                key={item}
                                height={150}
                                width={Dimensions.get("window").width - 20}
                                style={{
                                  marginBottom: 10,
                                  marginHorizontal: 10,
                                  borderRadius: 10,
                                }}
                              />
                            )
                          }
                          contentContainerStyle={styles.contentContainer}
                          // ListFooterComponent={<View style={{ height: 130 }}></View>}
                        />
                      :
                      <View style={styles.contentContainer}>
                        <TouchableOpacity style={styles.noListContent}>
                          <Text
                            style={{
                              flexWrap: "wrap",
                              textAlign: "center",
                              fontWeight: "bold",
                              fontSize: 18,
                              color: "white",
                            }}
                          >
                            There are no events in your area{'\n'}Look through the map to find the closest one.
                          </Text>
                        </TouchableOpacity>
                      </View>
                  }
                  </BottomSheet>
                  :
                  <View style={styles.eventList}>
                    <TouchableOpacity
                        style={[
                        styles.backList,
                        styles.shadowContainer,
                        {
                            // Platform.OS == "ios"
                            //   ? showFilter
                            //     ? 100
                            //     : 60
                            //   : showFilter
                            //   ? 130
                            //   : 100,
                            bottom: cluster.clustering ? 30 : 15,
                            backgroundColor: "white",
                            alignContent: "center",
                            justifyContent: "center",
                        },
                        ]}
                        onPress={() => {
                          setCluster(prevState => ({
                            ...prevState,
                            "listMode": true
                          }))
                        }}
                    >
                        <FontAwesome name="arrow-left" size={20} color="black" />
                    </TouchableOpacity>
                    {cluster.listMode == false && events.iconEvent!=null &&
                      <FlatList
                        ref={flatlist}
                        contentContainerStyle={styles.flatListContent}
                        decelerationRate={"fast"}
                        pagingEnabled={true}
                        horizontal={true}
                        bounces={true}
                        showsHorizontalScrollIndicator={false}
                        // snapToInterval={itemWidth-40}
                        // viewabilityConfig={viewConfig.current}
                        // onViewableItemsChanged={onViewChanged.current}
                        initialNumToRender={100}
                        // initialScrollIndex={mapEventsLoadIndex}
                        // onScrollToIndexFailed={handleScrollToIndexFailed}
                        data={events.iconEvent}
                        renderItem={(event, index) => 
                          <View style={[styles.flatListContent, events.iconEvent.length == 1 ? {width: itemWidth} : {marginLeft: 20}]}>
                              <MapEventItem
                                event={event.item}
                                status={calculateEventStatus(
                                  event.item.start_date_time,
                                  event.item.end_date_time
                                )}
                              />
                          </View>
                        }
                      />
                    }
                  </View>
              }
          </View>
        </GestureHandlerRootView>
    );
}
  
const styles = StyleSheet.create({
    map: {
      flex: 1,
    },
    container: {
      flex: 1,
    },
    flatListContent: {
      paddingBottom: 30,
      alignItems: "center",
    },
    contentContainer: {
      width: "100%",
      alignItems: 'center',
    },
    eventList: {
      bottom: 60,
      position: "absolute",
      alignItems: "center",
      justifyContent: "center",
    },
    backList: {
      height: 45,
      width: 45,
      left:30,
      borderRadius: 50 / 2,
      marginRight: "auto",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 20,
    },
    pillStyle: {
        marginVertical: 15,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 44 / 2,
    },
    tagList: {
        position: "absolute",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 20,
    },
    daysOfWeek: {
      flex: 1,
      marginLeft: 'auto',
      alignItems: 'center',
      justifyContent: 'center',
      width: 44,
      height: 44,
      borderRadius: 15,
    },
    shadowContainer: {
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
    noListContent: {
      height: 150,
      padding: 8,
      borderRadius: 10,
      backgroundColor: "#27D4FF",
      alignContent: "center",
      justifyContent: "center",
      marginHorizontal: 10,
      marginBottom: 10,
    },
});

export default MapScreen;
