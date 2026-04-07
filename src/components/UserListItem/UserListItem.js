import { View, Text, TouchableOpacity } from "react-native";
import { Amplify, Storage } from "aws-amplify";
import React, { memo } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { Image } from "expo-image";

const UserListItem = ({
  profilePicture = null,
  text,
  dateText = null,
  secondaryText = null,
  button1 = null,
  button2 = null,
  marginBottom = 5,
  numberOfLinesInput = null,
  onPress = null,
  cancelledEvent = false,
  disabled = false,
}) => {
  const blurhash =
    "|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[";
  const defaultPicture = require("../../../assets/images/default-profile-picture.jpg");

  return (
    <View
      style={{
        flexDirection: "row",
        flex: 1,
        flexGrow: 1,
        alignItems: "center",
        marginBottom: marginBottom,
      }}
    >
      <View style={{ flex: 2 }}>
        <TouchableOpacity
          onPress={onPress}
          disabled={onPress == null || disabled ? true : false}
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {profilePicture != null && (
            <Image
              style={{
                borderRadius: 50 / 2,
                // aspectRatio: 2/2,
                width: 50,
                height: 50,
                marginLeft: 10,
              }}
              resizeMethod={"resize"}
              source={profilePicture == "" ? defaultPicture : profilePicture}
              contentFit="cover"
              cachePolicy={"memory-disk"}
            />
          )}
          <View style={{ marginLeft: 10, flex: 2 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "center",
                alignContent: "center",
              }}
            >
              <Text style={{ fontSize: 16, color: "black" }} numberOfLines={2}>
                {text}
              </Text>
              <Text style={{ marginLeft: "auto", color: "grey" }}>
                {dateText}
              </Text>
            </View>
            {secondaryText && (
              <Text
                style={[
                  { color: "#808080" },
                  cancelledEvent ? { textDecorationLine: "line-through" } : {},
                ]}
                numberOfLines={numberOfLinesInput}
              >
                {secondaryText}
              </Text>
            )}
          </View>
        </TouchableOpacity>
      </View>
      <View
        style={{
          marginRight: 5,
          flexDirection: "row",
        }}
      >
        {button1 && <View>{button1}</View>}
        {button2 && <View>{button2}</View>}
      </View>
    </View>
  );
};

export default UserListItem;
