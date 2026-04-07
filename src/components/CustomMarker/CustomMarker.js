import { getNativeSourceAndFullInitialStatusForLoadAsync } from "expo-av/build/AV";
import React, { useState, useEffect, memo } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Image } from "react-native";
import { Marker } from "react-native-maps";
import "../../globals.js";

const eventTagsList = [
  {
    tag: "General",
    image: require("../../assets/icons/generalIcon.png"),
    color: "yellow",
  },
  {
    tag: "Trivia",
    image: require("../../assets/icons/bulbIcon.png"),
    color: "blue",
  },
  {
    tag: "Karaoke",
    image: require("../../assets/icons/micIcon.png"),
    color: "blue",
  },
  {
    tag: "Bar Tour",
    image: require("../../assets/icons/boozeBrothersIcon.png"),
    color: "purple",
  },
  {
    tag: "Live Music",
    image: require("../../assets/icons/guitarIcon.png"),
    color: "green",
  },
  {
    tag: "Open Mic",
    image: require("../../assets/icons/micIcon.png"),
    color: "green",
  },
  {
    tag: "DJ",
    image: require("../../assets/icons/djIcon.png"),
    color: "green",
  },
  {
    tag: "Brunch",
    image: require("../../assets/icons/pancakeIcon.png"),
    color: "green",
  },
  {
    tag: "Dancing",
    image: require("../../assets/icons/discoIcon.png"),
    color: "green",
  },
  {
    tag: "Drink Deals",
    image: require("../../assets/icons/beerIcon.png"),
    color: "green",
  },
  {
    tag: "Food Deals",
    image: require("../../assets/icons/burgerIcon.png"),
    color: "green",
  },
];

const generalImage = require("../../assets/icons/generalIcon.png");

const CustomMarker = (props) => {
  const { coordinate, eventTags, onPress, eventLength } = props;

  const tagOrder = [
    "Trivia",
    "Karaoke",
    "Live Music",
    "Open Mic",
    "DJ",
    "Brunch",
    "Dancing",
    "Drink Deals",
    "Food Deals",
  ];

  function getImage(eventTags) {
    for (let x = 0; x < eventTagsList.length; x++) {
      if (eventTags.includes(eventTagsList[x].tag)) {
        return eventTagsList[x].image;
      }
    }
    return generalImage;
  }

  return (

    <Marker
      coordinate={coordinate}
      onPress={onPress}
      tracksViewChanges={false}
      // icon={getImage(eventTags)}
    >
      <Image source={getImage(eventTags)} style={{height: 35, width:35 }}/>
    </Marker>
  );
};

export default memo(CustomMarker);
