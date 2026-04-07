import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  props,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  FlatList,
  TouchableOpacity,
} from "react-native";

import React, { useState, useEffect } from "react";
import Header from "../../components/Header";
import { useNavigation } from "@react-navigation/core";
import List from "../../components/List";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import FloatingEventItem from "../../components/FloatingEventItem";
import { API, Storage } from "aws-amplify";
import * as Location from "expo-location";
import { useFocusEffect } from "@react-navigation/native";
import moment from "moment";
import Constants from "expo-constants";
import { Skeleton } from "@rneui/themed";
import { calculateEventStatus } from "../../helperFunctions";

const ListScreen = () => {
  const navigation = useNavigation();
  const [refreshing, setRefreshing] = useState(false);
  const [listCreated, setListCreated] = useState(false);
  const [updateEvents, setUpdateEvents] = useState(false);
  const [events, setEvents] = useState({ events: null, locations: null });
  const statusBarHeight = Constants.statusBarHeight;
  const [originalEvents, setOriginalEvents] = useState({
    events: [],
    locations: [],
  });
  const [showFilter, setShowFilter] = useState(true);
  const [tagsSelected, setTagsSelected] = useState(0);
  const [coords, setCoords] = useState({
    latitude: null,
    longitude: null,
    latitudeDelta: null,
    longitudeDelta: null,
  });
  const [tags, setTags] = useState([
    // {
    //   tag: "Friends",
    //   selected: 0,
    // },
    // {
    //   tag: "Businesses",
    //   selected: 0,
    // },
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
      tag: "Bar Tour",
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
    {
      tag: "Bar Tour",
      selected: 0,
    },
  ]);
  const eventCoordBox = 0.3;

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
      setUpdateEvents(true);
    };
    getLocation();
  }, []);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const localNow = new Date();
        localNow.setHours(23);
        localNow.setMinutes(59);
        localNow.setSeconds(59);
        const utcEndDay = moment(localNow).utc().format("YYYY-MM-DD HH:mm:ss");
        const utcCurrentTime = moment().utc().format("YYYY-MM-DD HH:mm:ss");
        badEventStatus = "CLOSED";

        const eventDetails = {
          start_date_time: utcCurrentTime,
          end_date_time: utcEndDay,
          status: 4,
          latitudeSub: coords.latitude - eventCoordBox,
          latitudeAdd: coords.latitude + eventCoordBox,
          longitudeSub: coords.longitude - eventCoordBox,
          longitudeAdd: coords.longitude + eventCoordBox,
          // latitudeSub: 39,
          // latitudeAdd: 42,
          // longitudeSub: -76,
          // longitudeAdd: -75
        };

        const eventResults = await API.get(
          "aventapi",
          "/aventapi/events-today",
          {
            queryStringParameters: eventDetails,
          }
        );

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

            return item;
          })
        );

        if (currentEvents) {
          let finalList = await sortByDistanceFromUser(currentEvents, coords);
          setOriginalEvents({ events: finalList });
          if (tagsSelected != 0) {
            setEvents({
              events: displayEvents(tags, tagsSelected, finalList),
            });
          } else {
            setEvents({ events: finalList });
          }
        } else {
          setEvents({
            events: [],
          });
        }
      } catch (e) {
        console.log(e);
        setEvents({
          events: [],
          eventError: true,
        });
      }
      setListCreated(true);
    };
    if (updateEvents) {
      fetchPosts();
      setUpdateEvents(false);
    }
  }, [updateEvents]);

  const displayEvents = (tags, tagCount, filterEvents) => {
    // const updateEvents=events.events
    let tagsSelected = [];
    let userTypeSelected = [];
    let newEvents = [];
    if (tagCount != 0) {
      tags.forEach((element) => {
        if (element.tag == "Friends" && element.selected) {
          userTypeSelected.push("PERSONAL");
        } else if (element.tag == "Businesses" && element.selected) {
          userTypeSelected.push("BUSINESS");
        } else {
          if (element.selected) {
            tagsSelected.push(element.tag);
          }
        }
      });
    }

    for (let x = 0; x < originalEvents.events.length; x++) {
      if (tagCount == 0) {
        // filterEvents[x].display = true;
        newEvents.push(originalEvents.events[x]);
      } else {
        if (userTypeSelected.length > 0) {
          userTypeSelected;
          if (
            userTypeSelected.includes(originalEvents.events[x].host.userType)
          ) {
            if (tagsSelected.length > 0) {
              if (
                originalEvents.events[x]["GROUP_CONCAT(tag)"]
                  .split(",")
                  .some((item) => tagsSelected.includes(item))
              ) {
                newEvents.push(originalEvents.events[x]);
                originalEvents.events[x].display = true;
              } else {
                originalEvents.events[x].display = false;
              }
            } else {
              newEvents.push(originalEvents.events[x]);
              originalEvents.events[x].display = true;
            }
          } else {
            originalEvents.events[x].display = false;
          }
        } else {
          if (
            originalEvents.events[x]["GROUP_CONCAT(tag)"]
              .split(",")
              .some((item) => tagsSelected.includes(item))
          ) {
            newEvents.push(originalEvents.events[x]);
            originalEvents.events[x].display = true;
          } else {
            originalEvents.events[x].display = false;
          }
        }
      }
    }
    return newEvents;
  };

  const sortByDistanceFromUser = async (events, coords) => {
    // let currLocation = await Location.getCurrentPositionAsync({
    //   accuracy: Location.Accuracy.Balanced,
    // });
    let finalResult = events.sort((a, b) => {
      const distanceA = calculateDistance(
        a.latitude,
        a.longitude,
        coords.latitude,
        coords.longitude
      );
      const distanceB = calculateDistance(
        b.latitude,
        b.longitude,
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

  const deg2rad = (deg) => {
    return deg * (Math.PI / 180);
  };

  const getAWSTime = (time) => {
    let finalTime = "";
    if (time != undefined && time != "") {
      let hours = time.getHours();
      let minutes = time.getMinutes();

      if (hours < 10) {
        hours = "0" + hours;
      }
      if (minutes < 10) {
        minutes = "0" + minutes;
      }
      finalTime = "" + hours + ":" + minutes + ":00.0000";
    }
    return `${finalTime}`;
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setUpdateEvents(true);
    setRefreshing(false);
  };

  const tagSelect = (index) => {
    const alterTags = [...tags];
    let currentTagCount = 0;
    if (alterTags[index].selected == 0) {
      alterTags[index].selected = 1;
      currentTagCount = tagsSelected + 1;
      setTagsSelected(currentTagCount);
    } else {
      alterTags[index].selected = 0;
      currentTagCount = tagsSelected - 1;
      setTagsSelected(currentTagCount);
    }
    setEvents({
      events: displayEvents(alterTags, currentTagCount, events.events),
    });
    setTags(alterTags);
  };

  if (!events.events) {
    return (
      <SafeAreaView style={{ height: "100%", backgroundColor: "white" }}>
        <Header 
          firstIcon="map"
          firstIconOnPress={() => navigation.navigate("Map")} 
          secondIcon="search" 
          secondIconOnPress={() => {
            navigation.navigate("SearchScreen", {
              user: global.currentUser,
              coords: coords,
            });
          }}
        />
        <View style={[styles.tagList, { top: statusBarHeight + 50 }]}>
          <FlatList
            horizontal={true}
            showsHorizontalScrollIndicator={false}
            scrollEnabled={false}
            data={[1, 2, 3, 4]}
            renderItem={({ item, index }) => (
              <Skeleton
                key={index}
                height={40}
                width={95}
                style={{ marginHorizontal: 5 }}
                circle={true}
              />
            )}
          />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ marginTop: showFilter ? "15%" : 0 }}>
            <FlatList
              data={[1, 2, 3, 4, 5]}
              showsVerticalScrollIndicator={false}
              scrollEnabled={false}
              renderItem={({ item, index }) => (
                <Skeleton
                  key={index}
                  height={150}
                  width={Dimensions.get("window").width - 20}
                  style={{
                    marginBottom: 10,
                    marginHorizontal: 10,
                    borderRadius: 10,
                  }}
                />
              )}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ height: "100%", backgroundColor: "white" }}>
      <Header
        firstIcon="map"
        firstIconOnPress={() => navigation.navigate("Map")}
        secondIcon="search"
        secondIconOnPress={() => {
          navigation.navigate("SearchScreen", {
            user: global.currentUser,
            coords: coords,
          });
        }}
      />

      <View style={[styles.tagList, { top: statusBarHeight + 50 }]}>
        <FlatList
          horizontal={true}
          showsHorizontalScrollIndicator={false}
          data={tags}
          scrollEnabled={true}
          renderItem={({ item, index }) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.pillStyle,
                {
                  backgroundColor:
                    item.selected == 1 || item.selected == 2
                      ? global.primaryColor
                      : "#EBEFF2",
                  borderWidth: item.selected == 2 ? 3 : 2,
                  padding: item.selected == 2 ? 12 : 10,
                  marginHorizontal: 5,
                },
              ]}
              onPress={() => {
                tagSelect(index);
              }}
            >
              <Text key={index} name={item.tag}>
                {item.tag}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      <View style={{ flex: 1 }}>
        {events.events.length == 0 ? (
          <View
            style={{
              alignItems: "center",
              justifyContent: "center",
              flex: 1,
              marginBottom: 20,
            }}
          >
            <TouchableOpacity
              style={{
                backgroundColor: global.primaryColor,
                borderRadius: 20,
                padding: 10,
                borderColor: "grey",
                borderWidth: 2,
              }}
              onPress={() => {
                setUpdateEvents(true);
              }}
            >
              {events.eventError ? (
                <Text>Error loading events {"\n"} Tap to try again</Text>
              ) : (
                <Text>No events near you</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ marginTop: showFilter ? "15%" : 0 }}>
            <FlatList
              data={events.events}
              // ListHeaderComponentStyle={}
              scrollEnabled={true}
              ListEmptyComponent={
                <SafeAreaView
                  style={{
                    flex: 1,
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <ActivityIndicator color={global.primaryColor} size="large" />
                </SafeAreaView>
              }
              renderItem={
                (event) => (
                  <List
                    event={event.item}
                    status={calculateEventStatus(
                      event.item.start_date_time,
                      event.item.end_date_time
                    )}
                  />
                )

                // events.events[location.item].display && (
                //     <Text>
                //       Hello There
                //     </Text>
                // )
              }
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                />
              }
              // ListHeaderComponent={
              //   showFilter && (
              //     <View style={[styles.tagList]}>
              //       <FlatList
              //         horizontal={true}
              //         showsHorizontalScrollIndicator={false}
              //         data={tags}
              //         renderItem={({ item, index }) => (
              //           <TouchableOpacity
              //             key={index}
              //             style={[
              //               styles.pillStyle,
              //               {
              //                 backgroundColor:
              //                   item.selected == 1 || item.selected == 2
              //                     ? "yellow"
              //                     : "#EBEFF2",
              //                 borderWidth: item.selected == 2 ? 3 : 2,
              //                 padding: item.selected == 2 ? 12 : 10,
              //                 marginHorizontal: 5,
              //               },
              //             ]}
              //             onPress={() => {
              //               tagSelect(index);
              //             }}
              //           >
              //             <Text key={index} name={item.tag}>
              //               {item.tag}
              //             </Text>
              //           </TouchableOpacity>
              //         )}
              //       />
              //     </View>
              //   )
              // }
              ListFooterComponent={<View style={{ height: 130 }}></View>}
            />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flatListContent: {
    paddingBottom: 20,
    // alignItems: "center",
  },
  bar: {},
  eventList: {
    bottom: 60,
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  expandEventList: {
    bottom: 170,
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  tagList: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 20,
  },
  pillStyle: {
    // marginVertical: 15,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 44 / 2,
  },
  container: {
    flex: 1,
  },
  map: {
    width: "100%",
    height: "100%",
  },
  addStyle: {
    position: "absolute",
    height: 50,
    width: 50,
    right: 10,
    borderRadius: 50 / 2,
    borderWidth: 2,
    marginLeft: "auto",
    alignItems: "center",
    justifyContent: "center",
    borderColor: "black",
    zIndex: 20,
  },
});

export default ListScreen;
