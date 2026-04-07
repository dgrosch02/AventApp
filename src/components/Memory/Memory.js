import {
  View,
  Text,
  Image,
  Dimensions,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import EvilIcon from "react-native-vector-icons/EvilIcons";
import Reaction from "../../components/Reaction";
import UserListItem from "../../components/UserListItem";
import React, { useState, useEffect } from "react";
import { Amplify, Storage } from "aws-amplify";
import * as VideoThumbnails from "expo-video-thumbnails";

const Memory = ({ item, atEnd = false, onPress }) => {
  const [contentUrl, setContentUrl] = useState(undefined);

  const getImage = async () => {
    if (item.key) {
      let pictureUrl = await Storage.get(item.key);

      if (item.postType == "VIDEO") {
        const { uri } = await VideoThumbnails.getThumbnailAsync(pictureUrl, {
          time: 0,
        });
        setContentUrl(uri);
      } else {
        setContentUrl(pictureUrl);
      }
    }
  };

  useEffect(() => {
    getImage();
  }, []);

  return (
    <TouchableOpacity
      style={[
        {
          width: Dimensions.get("screen").width / 3 - 2,
          margin: 1,
        },
        atEnd ? { marginBottom: 85 } : {},
      ]}
      onPress={onPress}
    >
      {item.postType == "PICTURE" || item.postType == "VIDEO" ? (
        <Image
          style={{
            width: "100%",
            height: 125,
            resizeMode: "cover",
          }}
          source={{ uri: contentUrl }}
        />
      ) : item.postType == "TEXT" ? (
        <View
          style={{
            height: 125,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "white",
          }}
        >
          <Text>{item.text}</Text>
        </View>
      ) : (
        <View></View>
      )}
    </TouchableOpacity>
  );
};

export default Memory;
