import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  ImageBackground,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { useNavigation } from "@react-navigation/core";
import { memo } from "react";

const FEED_ITEM_HEIGHT = 250;

const FeedItem = ({ item, finalItem }) => {
  const navigation = useNavigation();
  const currentUserId = global.currentUserId;

  return (
    <TouchableOpacity
      style={[styles.content, finalItem ? { marginBottom: 100 } : {}]}
      onPress={() =>
        navigation.navigate({
          name: "Event",
          params: { eventId: item.event_schedule_id },
        })
      }
    >
      <ImageBackground
        style={styles.imageBackground}
        source={{ uri: item.event_picture }}
      >
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.8)"]}
          style={styles.textContainer}
        >
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate({
                  name: "OtherProfile",
                  params: { userId: item.user_id },
                })
              }
            >
              <Image
                source={{ uri: item.user_profile_picture }}
                contentFit="cover"
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: 25,
                  borderColor: "white",
                  borderWidth: 2,
                }}
              />
            </TouchableOpacity>
            <View style={{ paddingHorizontal: 20, width: 290 }}>
              <Text style={{ color: "white", fontSize: 24 }}>
                {item.user_id == currentUserId ? "You" : item.user_username}
              </Text>
              <Text style={{ color: "white" }}>
                Checked-in @{" "}
                <Text style={{ fontWeight: 700 }}>
                  {item.business_username}
                </Text>
              </Text>
              <Text style={{ color: "white", fontSize: 16 }}>
                {item.event_name}
              </Text>
            </View>
          </View>
        </LinearGradient>
      </ImageBackground>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  content: {
    flexDirection: "row",
    height: FEED_ITEM_HEIGHT,
    borderRadius: 10,
    backgroundColor: "#edebe1",
    marginHorizontal: 10,
    marginBottom: 10,
    position: "relative",
    overflow: "hidden",
  },
  imageBackground: {
    height: FEED_ITEM_HEIGHT,
    width: "100%",
    position: "absolute",
  },
  textContainer: {
    height: FEED_ITEM_HEIGHT,
    justifyContent: "flex-end",
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
});

export default memo(FeedItem);
