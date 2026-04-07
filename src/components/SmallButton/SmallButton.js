import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TouchableOpacity,
} from "react-native";
import React from "react";

const SmallButton = ({
  onPress,
  disabled,
  text,
  type = "primary",
  bgColor,
  fgColor,
  paddingHorizontal = 10,
  paddingTop = 5,
  paddingBottom = 5,
  borderRadius = 5,
}) => {
  return (
    <TouchableOpacity
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.container,
        { paddingTop: paddingTop },
        { paddingBottom: paddingBottom },
        styles[`container_${type}`],
        { paddingHorizontal: paddingHorizontal },
        bgColor ? { backgroundColor: bgColor } : {},
        { borderRadius: borderRadius },
      ]}
    >
      <Text
        style={[
          styles.text,
          styles[`text_${type}`],
          fgColor ? { color: fgColor } : {},
        ]}
      >
        {text}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: 5,
    paddingBottom: 5,
  },
  container_primary: {
    backgroundColor: global.primaryColor,
    borderWidth: 1,
    borderColor: global.primaryColor,
  },
  container_secondary: {
    borderColor: "black",
    borderWidth: 1,
  },
  container_danger: {
    borderColor: "#F46767",
    borderWidth: 1,
    backgroundColor: "#F46767",
  },
  container_tertiary: {},
  text: {
    fontWeight: "bold",
    color: "black",
    alignSelf: "center",
  },
  text_tertiary: {
    color: "gray",
  },
  text_secondary: {
    color: global.primaryColor,
  },
});

export default SmallButton;
