import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TouchableOpacity,
} from "react-native";
import FontAwesome from "react-native-vector-icons/FontAwesome";
import "../../globals.js";
import React from "react";

const CustomButton = ({
  onPress,
  text,
  icon="none",
  iconColor="white",
  type = "primary",
  bgColor,
  fgColor,
  fontSize = null,
  padding = 15,
  borderRadius = 5,
  absolute = false,
  shadowStyle = true
}) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.container,
        shadowStyle && styles.shadowContainer,
        styles[`container_${type}`],
        { padding: padding },
        { borderRadius: borderRadius },
        bgColor ? { backgroundColor: bgColor } : {},
        absolute ? { bottom: 0, position: "absolute" } : {},
      ]}
    >
      <View style={{flexDirection: 'row', alignItems: 'center'}}>
      {icon!="none" &&
      <FontAwesome name={icon} size={20} color={iconColor} />
      }
      <Text
        style={[
          styles.text,
          styles[`text_${type}`],
          fgColor ? { color: fgColor } : {},
          fontSize ? { fontSize: fontSize } : {},
          icon!="none" && {marginLeft: 10}
        ]}
      >
        {text}
      </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
    marginVertical: 5,
    alignItems: "center",
  },
  shadowContainer: {
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.20,
    shadowRadius: 2,
    elevation: 3,
  },
  container_primary: {
    backgroundColor: global.primaryColor,
  },
  container_secondary: {
    borderColor: "black",
    borderWidth: 1,
  },
  container_tertiary: {},
  text: {
    fontWeight: "bold",
    color: "black",
  },
  text_tertiary: {
    color: "gray",
  },
  text_secondary: {
    color: global.primaryColor,
  },
});

export default CustomButton;
