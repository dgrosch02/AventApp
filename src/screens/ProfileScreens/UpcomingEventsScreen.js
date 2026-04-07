import {
  View,
  Text,
  ScrollView,
  FlatList,
  ActivityIndicator,
} from "react-native";
import React from "react";
import SmallButton from "../../components/SmallButton";
import UserListItem from "../../components/UserListItem";
import { format } from "date-fns";
import { useNavigation } from "@react-navigation/core";
import moment from "moment";
import { StackActions } from "@react-navigation/native";
import { Tabs } from "react-native-collapsible-tab-view";
import { calculateEventStatus } from "../../helperFunctions";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

const UpcomingEventsScreen = ({
  upcomingEvents,
  isUser,
  username,
  onEndReached,
  showSpinner,
  deleteEvent,
}) => {
  const navigation = useNavigation();
  const ListEmpty = () => {
    return isUser ? (
      <View
        style={{
          alignItems: "center",
          justifyContent: "center",
          marginTop: "50%",
        }}
      >
        <Text>You have no upcoming special events</Text>
      </View>
    ) : (
      <View
        style={{
          alignItems: "center",
          justifyContent: "center",
          marginTop: "50%",
        }}
      >
        <Text>{username} has no upcoming special events</Text>
      </View>
    );
  };

  return (
    <Tabs.FlatList
      ListEmptyComponent={<ListEmpty />}
      style={{ marginTop: 5 }}
      data={upcomingEvents}
      onEndReached={() => {
        onEndReached();
      }}
      onEndReachedThreshold={0.5}
      ListFooterComponent={
        showSpinner && (
          <SafeAreaView style={{ flex: 1 }}>
            <ActivityIndicator color={global.primaryColor} size="large" />
          </SafeAreaView>
        )
      }
      renderItem={({ item, index }) => (
        <UserListItem
          onPress={() => {
            const pushAction = StackActions.push("Event", {
              eventId: item.event_id,
            });
            navigation.dispatch(pushAction);
          }}
          profilePicture={item.picture_key}
          text={item.event_name}
          secondaryText={moment(item.start_date_time).format("MMMM Do YYYY")}
          button1={
            <View>
              <Text>
                {moment(moment.utc(item.start_date_time).toDate())
                  .format("hh:mm A")
                  .replace(/^0(?:0:0?)?/, "")}
              </Text>
            </View>
          }
          // button1={
          //   isUser && (
          //     <SmallButton
          //       text="Edit"
          //       type="secondary"
          //       bgColor="yellow"
          //       fgColor="black"
          //       paddingHorizontal={20}
          //       onPress={() => {
          //         navigation.navigate({
          //           name: "PromoteEvent",
          //           params: { eventEdit: item },
          //           merge: true,
          //         });
          //       }}
          //     />
          //   )
          // }
          // button2={
          //   isUser && (
          //     <SmallButton
          //       type="secondary"
          //       bgColor="white"
          //       fgColor="black"
          //       text="Cancel"
          //     />
          //   )
          // }
          marginBottom={
            index == Object.keys(upcomingEvents).length - 1 ? 90 : 5
          }
        />
      )}
    />
  );
};

export default UpcomingEventsScreen;
