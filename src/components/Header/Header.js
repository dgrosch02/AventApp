import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  NativeModules,
  StatusBar,
} from "react-native";
import Icon from "react-native-vector-icons/Ionicons";
import React, { useState, useEffect } from "react";
import { useNavigation } from "@react-navigation/core";
const { StatusBarManager } = NativeModules;
import Constants from "expo-constants";
import { useFocusEffect } from "@react-navigation/native";

const statusBarHeight = Constants.statusBarHeight;

const Header = ({
  leftIcon = null,
  leftOnPress,
  title = null,
  firstIcon = null,
  firstIconOnPress,
  secondIcon = null,
  secondIconOnPress,
  bigFont = false,
  bgColor = "white",
  absolute = false,
  iconColor = "black",
}) => {
  const [newNotifs, setNewNotifs] = useState(false);
  const navigation = useNavigation();

  useFocusEffect(
    React.useCallback(() => {
      setNewNotifs(global.unseenNotifs);
    }, [])
  );

  return (
    <View
      style={[
        {
          alignItems: "center",
          flexDirection: "row",
          width: "100%",
          zIndex: 20,
        },
        absolute
          ? {
              position: "absolute",
              marginTop: statusBarHeight + 20,

              // marginTop: statusBarHeight+20,
            }
          : {
              // position: "absolute",
              // marginTop: statusBarHeight+20,

              height: 40,
            },
      ]}
    >
      {leftIcon ? (
        <TouchableOpacity
          style={{ position: "absolute", left: 0, marginLeft: 10, zIndex: 30 }}
          onPress={leftOnPress}
        >
          <Icon name={leftIcon} size={30} color={iconColor} />
        </TouchableOpacity>
      ) : (
        <View
          style={{
            position: "absolute",
            left: 0,
            marginLeft: 15,
            paddingRight: 5,
            flexDirection: "row",
          }}
        >
          <Text
            style={{
              fontSize: 40,
              fontWeight: "bold",
              fontStyle: "italic",
              color: "black",
            }}
          >
            A
          </Text>
          <Text
            style={{
              fontSize: 20,
              fontWeight: "bold",
              marginBottom: 8,
              color: "black",
              alignSelf: "flex-end",
            }}
          >
            vent
          </Text>
        </View>
      )}
      {title && (
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: "black",
              fontWeight: "bold",
              fontSize: bigFont ? 28 : 18,
              alignSelf: "center",
            }}
          >
            {title}
          </Text>
        </View>
      )}
      <View
        style={{
          flexDirection: "row",
          position: "absolute",
          right: 0,
          marginRight: 5,
        }}
      >
        {firstIcon && (
          <TouchableOpacity onPress={firstIconOnPress}>
            <Icon
              style={{ marginRight: 15 }}
              name={firstIcon}
              size={30}
              color={iconColor}
            />
            {firstIcon == "notifications" && newNotifs && (
              <View
                style={{
                  position: "absolute",
                  top: 3,
                  right: 17,
                  width: 12,
                  height: 12,
                  borderRadius: 18, //half radius will make it cirlce,
                  backgroundColor: "red",
                }}
              ></View>
            )}
          </TouchableOpacity>
        )}
        {secondIcon && (
          <TouchableOpacity onPress={secondIconOnPress}>
            <Icon
              style={{ marginRight: 10, zIndex: 30 }}
              name={secondIcon}
              size={30}
              color={iconColor}
            />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export default Header;
