import React, {
  useState,
  useEffect,
  useCallback,
  Component,
  memo,
  createContext,
  useContext,
} from "react";
import {
  StyleSheet,
  TextInput,
  View,
  Keyboard,
  Button,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import Icon from "react-native-vector-icons/Ionicons";
import { Storage } from "aws-amplify";
import { useNavigation } from "@react-navigation/core";
import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import { KeyboardAwareFlatList } from "react-native-keyboard-aware-scroll-view";
import { SafeAreaView } from "react-native-safe-area-context";
import moment from "moment";
import { useFocusEffect, useRoute } from "@react-navigation/native";

import SearchBar from "../../components/SearchBar";
import UserListItem from "../../components/UserListItem";
import { API } from "aws-amplify";
import SearchEventSkeleton from "./SearchEventSkeleton";
import SearchAccountSkeleton from "./SearchAccountSkeleton";

let typeVisits = [];
let searchItemOut = "";
let searchType = "";

const LoadingScreen = () => {
  return (
    <View
      style={{
        flexDirection: "row",
        flex: 1,
        flexGrow: 1,
        // alignItems: "center",
        // alignItems: 'center',
        alignContent: "center",
        paddingTop: 5,
      }}
    >
      <View
        style={{
          borderRadius: 50 / 2,
          width: 50,
          height: 50,
          marginLeft: 10,
          backgroundColor: "grey",
        }}
      ></View>
      <View style={{ marginLeft: 10, flex: 2, marginTop: 2 }}>
        <View
          style={{
            width: "25%",
            borderRadius: 10,
            height: 12,
            backgroundColor: "lightgrey",
            marginBottom: 3,
          }}
        ></View>
        <View
          style={{
            width: "75%",
            borderRadius: 10,
            height: 12,
            backgroundColor: "lightgrey",
            marginBottom: 3,
          }}
        ></View>
        <View
          style={{
            width: "75%",
            borderRadius: 10,
            height: 12,
            backgroundColor: "lightgrey",
          }}
        ></View>
      </View>
    </View>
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

const SearchScreenResultsEvents = (props) => {
  const navigation = useNavigation();
  const info = props;
  const [events, setEvents] = useState({
    events: [],
    nextToken: null,
    filter: null,
  });
  const [showSpinner, setShowSpinner] = useState(false);
  const [listEnd, setListEnd] = useState(false);

  const [isSearching, setIsSearching] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      const fetchPosts = async () => {
        setIsSearching(true);
        try {
          const eventCoordBox = 0.3;
          let startDate = moment().format("YYYY-MM-DD");
          let endDate = moment().add(7, "days").format("YYYY-MM-DD");
          let badEventStatus = "CLOSED";

          // let eventsFilter = { searchField: { contains: info.searchItem } };
          //TODO - add this in when we want to test searching for events that are close by.
          // and: {latitude: {between: [coords.latitude-eventCoordBox,coords.latitude+eventCoordBox,]}, longitude: {between: [coords.longitude-eventCoordBox,coords.longitude+eventCoordBox,]}}

          let eventsFilter = {
            filter: {
              latitude: {
                range: [
                  info.coords.latitude - eventCoordBox,
                  info.coords.latitude + eventCoordBox,
                ],
              },
              longitude: {
                range: [
                  info.coords.longitude - eventCoordBox,
                  info.coords.longitude + eventCoordBox,
                ],
              },
              or: [
                {
                  searchField: { match: info.searchItem },
                },
                {
                  searchField: { matchPhrasePrefix: info.searchItem },
                },
              ],
              date: {
                lte: endDate,
              },
              endDateTime: {
                gte: moment.utc(),
              },
              status: {
                ne: badEventStatus,
              },

              // or: {
              //   eventType: {eq: "BUSINESS"},
              //   invited: {contains: global.currentUserId}
              // }
            },
            sort: { field: "startDateTime", direction: "asc" },
            limit: 20,
          };

          // eventsFilter = {type: "Events", sortDirection: "ASC", searchField: {contains: searchItem}, date: { between: [startDate, endDate] }}
          const searchDetails = {
            search_field: info.searchItem,
            status: 4,
            id_offset: 0,
            latitudeSub: info.coords.latitude - eventCoordBox,
            latitudeAdd: info.coords.latitude + eventCoordBox,
            longitudeSub: info.coords.longitude - eventCoordBox,
            longitudeAdd: info.coords.longitude + eventCoordBox,
            endDateTime: endDate,
          };
          //TODO - Switch search for events to date vetween startDate and endDate
          const searchResults = await API.get(
            "aventapi",
            "/aventapi/events-search",
            { queryStringParameters: searchDetails }
          );

          //get user pictures
          searchResults.data = await Promise.all(
            searchResults.data.map(async (item) => {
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

              return item;
            })
          );

          searchResults.data.length < 30
            ? setListEnd(true)
            : (searchDetails["id_offset"] =
                searchResults.data[searchResults.data.length - 1]["id"]);
          setEvents({
            events: searchResults.data,
            searchDetails: searchDetails,
          });

        } catch (e) {
          console.log(e);
        }

        setIsSearching(false);
      };
      if (info.searchItem != "" && !typeVisits.includes("events")) {
        fetchPosts();
        typeVisits.push("events");
      } else if (info.searchItem == "") {
        setEvents({ events: [] });
      }
      info.setSearchType("events");
    }, [info])
  );

  const fetchNextPage = async () => {
    try {
      let newFilter = events.searchDetails;
      const searchResults = await API.get(
        "aventapi",
        "/aventapi/events-search",
        { queryStringParameters: searchDetails }
      );

      searchResults.data.searchEvents.nextToken == undefined
        ? setListEnd(true)
        : (searchDetails["id_offset"] =
            searchResults.data[searchResults.data.length - 1]["id"]);
      setEvents({
        events: [...events.events, ...searchResults.data.searchEvents.items],
        filter: events.filter,
      });
      setShowSpinner(false);
    } catch (e) {
      console.log(e);
      setShowSpinner(false);
    }
  };

  const loadMore = async () => {
    if (!listEnd && !showSpinner) {
      setShowSpinner(true);
      await fetchNextPage();
    }
  };

  //https://reactnavigation.org/docs/function-after-focusing-screen
  return isSearching ? (
    <SearchEventSkeleton />
  ) : typeVisits.includes("events") && events.events.length <= 0 ? (
    <View
      style={{
        marginTop: "5%",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Text style={{ color: "grey" }}>No Events Found</Text>
    </View>
  ) : (
    <KeyboardAwareFlatList
      style={{ paddingTop: 5 }}
      data={events.events}
      // maxToRenderPerBatch={25}
      onEndReached={() => {
        !showSpinner && loadMore();
      }}
      onEndReachedThreshold={0.5}
      keyboardShouldPersistTaps="handled"
      onScrollBeginDrag={() => Keyboard.dismiss()}
      keyExtractor={(item, index) => "key" + index}
      renderItem={({ item, index }) => (
        <UserListItem
          profilePicture={item.picture_key}
          text={item.event_name}
          dateText={moment(item.start_date_time).format("MMM DD")}
          secondaryText={item.description}
          numberOfLinesInput={2}
          onPress={() =>
            navigation.navigate({
              name: "Event",
              params: { eventId: item.id },
            })
          }
        />
      )}
      ListFooterComponent={showSpinner && loadingFooter}
    />
  );
};

const SearchScreenResultsBusinesses = (props) => {
  const navigation = useNavigation();
  const info = props;
  const [businesses, setBusinesses] = useState({
    businesses: [],
    offset: 0,
  });
  const [showSpinner, setShowSpinner] = useState(false);
  const [listEnd, setListEnd] = useState(false);

  const [isSearching, setIsSearching] = useState(false);
  const loadLimit = 20;

  useFocusEffect(
    React.useCallback(() => {
      const fetchPosts = async () => {
        setIsSearching(true);
        try {
          const searchDetails = {
            id: global.currentUserId,
            search_field: info.searchItem,
            offset: 0,
            limit: loadLimit,
          };
          //TODO - Switch search for events to date vetween startDate and endDate
          const searchResults = await API.get(
            "aventapi",
            "/aventapi/businesses-search",
            { queryStringParameters: searchDetails }
          );

          searchResults.data = await Promise.all(
            searchResults.data.map(async (item) => {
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

              return item;
            })
          );

          setBusinesses({
            businesses: searchResults.data,
            offset: businesses.offset + loadLimit,
          });
          if (searchResults.data.length < loadLimit) {
            setListEnd(true);
            setShowSpinner(false);
          }
        } catch (e) {
          console.log(e);
        }
        setIsSearching(false);
      };
      if (info.searchItem != "" && !typeVisits.includes("businesses")) {
        fetchPosts();
        typeVisits.push("businesses");
      } else if (info.searchItem == "") {
        setBusinesses({ businesses: [], offset: 0 });
      }
      info.setSearchType("businesses");
    }, [info])
  );

  const fetchNextPage = async () => {
    try {
      const searchDetails = {
        id: global.currentUserId,
        search_field: info.searchItem,
        offset: businesses.offset,
        limit: loadLimit,
      };
      //TODO - Switch search for events to date vetween startDate and endDate
      const searchResults = await API.get(
        "aventapi",
        "/aventapi/businesses-search",
        { queryStringParameters: searchDetails }
      );

      searchResults.data = await Promise.all(
        searchResults.data.map(async (item) => {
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

          return item;
        })
      );

      if (searchResults.data.length < loadLimit) {
        setListEnd(true);
        setShowSpinner(false);
      }
      setBusinesses({
        businesses: [...businesses.businesses, ...searchResults.data],
        offset: businesses.offset + loadLimit,
      });
    } catch (e) {
      console.log(e);
      setShowSpinner(false);
    }
  };

  const loadMore = async () => {
    if (!listEnd) {
      setShowSpinner(true);
      await fetchNextPage();
    }
  };

  //https://reactnavigation.org/docs/function-after-focusing-screen

  return isSearching ? (
    <SearchAccountSkeleton />
  ) : typeVisits.includes("businesses") && businesses.businesses.length <= 0 ? (
    <View
      style={{
        marginTop: "5%",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Text style={{ color: "grey" }}>No Businesses Found</Text>
    </View>
  ) : (
    <KeyboardAwareFlatList
      style={{ paddingTop: 5 }}
      data={businesses.businesses}
      onEndReached={() => {
        loadMore();
      }}
      // maxToRenderPerBatch={25}
      keyboardShouldPersistTaps="handled"
      onScrollBeginDrag={() => Keyboard.dismiss()}
      keyExtractor={(item, index) => "key" + index}
      renderItem={({ item, index }) => (
        <UserListItem
          profilePicture={item.picture_key}
          text={item.username}
          onPress={() =>
            navigation.navigate({
              name: "OtherProfile",
              params: { userId: item.id, userTypeId: item.user_type_id },
            })
          }
        />
      )}
      ListFooterComponent={showSpinner && loadingFooter}
    />
  );
};

const SearchScreenResultsUsers = (props) => {
  const navigation = useNavigation();
  const route = useRoute();
  const info = props;
  const [users, setUsers] = useState({
    users: [],
    offset: 0,
  });
  const [showSpinner, setShowSpinner] = useState(false);
  const [listEnd, setListEnd] = useState(false);

  const [isSearching, setIsSearching] = useState(false);

  const loadLimit = 20;

  useFocusEffect(
    React.useCallback(() => {
      const fetchPosts = async () => {
        setIsSearching(true);
        try {
          const searchDetails = {
            id: global.currentUserId,
            search_field: info.searchItem,
            offset: 0,
            limit: loadLimit,
          };

          const searchResults = await API.get(
            "aventapi",
            "/aventapi/users-search",
            { queryStringParameters: searchDetails }
          );

          searchResults.data = await Promise.all(
            searchResults.data.map(async (item) => {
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

              return item;
            })
          );

          setUsers({
            users: searchResults.data,
            offset: users.offset + loadLimit,
          });
          if (searchResults.data.length < loadLimit) {
            setListEnd(true);
            setShowSpinner(false);
          }
        } catch (e) {
          console.log(e);
        }
        setIsSearching(false);
      };
      if (info.searchItem != "" && !typeVisits.includes("users")) {
        fetchPosts();
        typeVisits.push("users");
      } else if (info.searchItem == "") {
        setUsers({ users: [], offset: 0 });
      }
      info.setSearchType("users");
    }, [info])
  );

  const fetchNextPage = async () => {
    try {
      const searchDetails = {
        id: global.currentUserId,
        search_field: info.searchItem,
        offset: users.offset,
        limit: loadLimit,
      };
      const searchResults = await API.get(
        "aventapi",
        "/aventapi/users-search",
        { queryStringParameters: searchDetails }
      );

      searchResults.data = await Promise.all(
        searchResults.data.map(async (item) => {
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

          return item;
        })
      );

      if (searchResults.data.length < loadLimit) {
        setListEnd(true);
        setShowSpinner(false);
      }
      setUsers({
        users: [...users.users, ...searchResults.data],
        offset: users.offset + loadLimit,
      });
    } catch (e) {
      console.log(e);
      setShowSpinner(false);
    }
  };

  const loadMore = async () => {
    if (!listEnd) {
      setShowSpinner(true);
      await fetchNextPage();
    }
  };

  //https://reactnavigation.org/docs/function-after-focusing-screen

  return isSearching ? (
    <SearchAccountSkeleton />
  ) : typeVisits.includes("users") && users.users.length <= 0 ? (
    <View
      style={{
        marginTop: "5%",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Text style={{ color: "grey" }}>No Users Found</Text>
    </View>
  ) : (
    <KeyboardAwareFlatList
      style={{ paddingTop: 5 }}
      keyboardShouldPersistTaps="handled"
      onScrollBeginDrag={() => Keyboard.dismiss()}
      data={users.users}
      onEndReached={() => {
        loadMore();
      }}
      // maxToRenderPerBatch={25}
      keyExtractor={(item, index) => "key" + index}
      renderItem={({ item, index }) => (
        <UserListItem
          profilePicture={item.picture_key}
          text={item.username}
          onPress={() =>
            navigation.navigate({
              name: "OtherProfile",
              params: { userId: item.id },
            })
          }
        />
      )}
      ListFooterComponent={showSpinner && loadingFooter}
    />
  );
};

const SearchScreen = (props) => {
  const mainScreenInfo = props;
  const navigation = useNavigation();
  const [searchItem, setSearchItem] = useState("");
  const [prevSearchItem, setPrevSearchItem] = useState("");
  const [searchType, setSearchType] = useState("events");
  const eventCoordBox = 0.5;
  const Tab = createMaterialTopTabNavigator();
  const memoizedSearchBar = useCallback((searchText) => {
    typeVisits = [];
    setSearchItem(searchText);
  }, []);

  useFocusEffect(
    useCallback(() => {
      typeVisits = [];
    }, [])
  );

  const getDateInGoodFormat = (dateObj) => {
    return moment(dateObj).format("YYYY-MM-DD");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "white" }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          marginTop: 5,
          marginRight: 5,
        }}
      >
        <TouchableOpacity
          style={{ marginHorizontal: 5 }}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-back" size={30} color="black" />
        </TouchableOpacity>
        <SearchBar
          hintText={
            searchType == "users"
              ? "Search Username"
              : searchType == "businesses"
              ? "Search Businesses"
              : "Search Events"
          }
          searchPhrase={searchItem}
          setSearchPhrase={memoizedSearchBar}
          // backgroundColor="white"
        />
      </View>
      <Tab.Navigator
        initialRouteName={
          props.route.params?.initialRoute
            ? props.route.params?.initialRoute
            : "Events"
        }
        screenOptions={{
          tabBarLabelStyle: { fontSize: 12 },
          tabBarStyle: {
            backgroundColor: "white",
          },
          tabBarIndicatorStyle: {
            backgroundColor: global.primaryColor,
            height: 3,
          },
        }}
      >
        <Tab.Screen name="Events">
          {() => (
            <SearchScreenResultsEvents
              searchItem={searchItem}
              setSearchType={setSearchType}
              coords={mainScreenInfo.route.params.coords}
            />
          )}
        </Tab.Screen>
        <Tab.Screen name="Users">
          {() => (
            <SearchScreenResultsUsers
              searchItem={searchItem}
              setSearchType={setSearchType}
            />
          )}
        </Tab.Screen>
        <Tab.Screen name="Businesses">
          {() => (
            <SearchScreenResultsBusinesses
              searchItem={searchItem}
              setSearchType={setSearchType}
            />
          )}
        </Tab.Screen>
      </Tab.Navigator>
    </SafeAreaView>
  );
};

export default SearchScreen;
