import {
  View,
  Text,
  ScrollView,
  FlatList,
  ActivityIndicator,
  SectionList,
  StyleSheet,
} from "react-native";
import React from "react";
import SmallButton from "../../components/SmallButton";
import UserListItem from "../../components/UserListItem";
import { format } from "date-fns";
import { useNavigation } from "@react-navigation/core";
import moment from "moment";
import { StackActions } from "@react-navigation/native";
import { Tabs } from "react-native-collapsible-tab-view";
import { calculateEventStatus, calculateNextDate } from "../../helperFunctions";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

const WeeklyEventsView = ({ events, isUser, username }) => {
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
        <Text>You have no weekly events</Text>
      </View>
    ) : (
      <View
        style={{
          alignItems: "center",
          justifyContent: "center",
          marginTop: "50%",
        }}
      >
        <Text>{username} has no weekly events</Text>
      </View>
    );
  };

  return (
    <Tabs.SectionList
      ListEmptyComponent={<ListEmpty />}
      style={{ marginTop: 5 }}
      sections={events}
      stickySectionHeadersEnabled={false}
      keyExtractor={(item, index) => item + index}
      renderItem={({ item, index, section }) => (
        <UserListItem
          onPress={() => {
            const pushAction = StackActions.push("Event", {
              eventId: item.event_schedule_id,
              changeDate: item.changeDate,
              newDate: item.date,
              cancelled: item.cancelled,
            });
            navigation.dispatch(pushAction);
          }}
          profilePicture={item.picture_uri}
          text={item.event_name}
          marginBottom={
            index == Object.keys(section.data).length - 1 &&
            section.title == "Saturday"
              ? 90
              : 5
          }
          secondaryText={item.date}
          button1={
            item.cancelled ? (
              <View>
                <Text style={{ color: "red", fontStyle: "italic" }}>
                  Cancelled
                </Text>
              </View>
            ) : (
              <View>
                <Text>{item.start_time}</Text>
              </View>
            )
          }
          cancelledEvent={item.cancelled}
          disabled={item.cancelled && !isUser}
        />
      )}
      renderSectionHeader={({ section }) => {
        if (section.data.length == 0) {
          return (
            <View>
              <Text style={styles.header}>{section.title} </Text>
              <Text style={{ alignSelf: "center", marginVertical: 20 }}>
                No events for {section.title}
              </Text>
            </View>
          );
        }
        return <Text style={styles.header}>{section.title} </Text>;
      }}
    />
  );
};

const styles = StyleSheet.create({
  item: {
    backgroundColor: "#f9c2ff",
    padding: 20,
    marginVertical: 8,
  },
  header: {
    fontSize: 20,
    fontWeight: "bold",
    alignSelf: "center",
  },
  title: {
    fontSize: 24,
  },
});

export default WeeklyEventsView;
