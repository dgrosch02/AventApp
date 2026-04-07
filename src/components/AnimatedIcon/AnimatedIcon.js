import { getNativeSourceAndFullInitialStatusForLoadAsync } from "expo-av/build/AV";
import React, { useState, useEffect, memo } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Image, TouchableWithoutFeedback } from "react-native";
import { Marker } from "react-native-maps";
import Ionicons from "react-native-vector-icons/Ionicons";
import Reanimated, { Easing, useSharedValue, withSpring, withTiming, runOnJS } from 'react-native-reanimated';
import "../../globals.js";


const AnimatedIcon = (props) => {
  // const scale = useSharedValue(1);

  const { name, size, color } = props;

  const handlePress = () => {
    // Animate the scale property
    scale.value = withSpring(1.2, {}, isFinished => {
      if (isFinished) {
        // Reset the scale to 1 after the animation completes
        scale.value = withTiming(1, { duration: 200 });
      }
    });
  };

  return (
    <TouchableWithoutFeedback onPress={handlePress}>
      <Reanimated.View style={[styles.iconContainer, { transform: 1 }]}>
        <Ionicons
          name={name}
          size={size}
          color={color}
        />
        {/* Your icon component goes here */}
        {/* <Text style={styles.iconText}>🚀</Text> */}
      </Reanimated.View>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: {
    fontSize: 40,
  },
});

export default AnimatedIcon;