import { View, Text, ScrollView, FlatList } from "react-native";
import React from "react";
import SmallButton from "../../components/SmallButton";
import UserListItem from "../../components/UserListItem";
import { format } from "date-fns";
import moment from "moment";
import { useNavigation } from "@react-navigation/core";
import { StackActions } from "@react-navigation/native";
import { Tabs } from "react-native-collapsible-tab-view";

const PastEventsScreen = ({
  pastEvents,
  isUser,
  username,
  onEndReached,
  showSpinner,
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
        <Text>You have no past events</Text>
      </View>
    ) : (
      <View
        style={{
          alignItems: "center",
          justifyContent: "center",
          marginTop: "50%",
        }}
      >
        <Text>{username} has no past events</Text>
      </View>
    );
  };

  return (
    <Tabs.FlatList
      ListEmptyComponent={<ListEmpty />}
      style={{ marginTop: 5 }}
      data={pastEvents}
      ListFooterComponent={
        showSpinner && (
          <SafeAreaView style={{ flex: 1 }}>
            <ActivityIndicator color={global.primaryColor} size="large" />
          </SafeAreaView>
        )
      }
      onEndReached={onEndReached}
      renderItem={({ item, index }) => (
        <UserListItem
          text={item["eventName"]}
          secondaryText={
            moment(item["date"]).format("MMMM Do YYYY") +
            " - " +
            moment(moment.utc(item.startTime, "HH:mm:ss").toDate())
              .format("hh:mm A")
              .replace(/^0(?:0:0?)?/, "")
          }
          onPress={() => {
            const pushAction = StackActions.push("Event", {
              eventId: item["id"],
            });
            navigation.dispatch(pushAction);
          }}
          profilePicture={item["pictureId"]}
          button1={isUser && <SmallButton type="danger" text="Remove" />}
          marginBottom={index == Object.keys(pastEvents).length - 1 ? 90 : 5}
        />
      )}
    />
  );
};

export default PastEventsScreen;
