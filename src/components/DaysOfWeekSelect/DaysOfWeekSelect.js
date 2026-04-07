import {
  View,
  Text,
  Image,
  Dimensions,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import EvilIcon from "react-native-vector-icons/EvilIcons";
import Reaction from "../../components/Reaction";

import React, { useState } from "react";

const DaysOfWeekSelect = ({ daysOfWeek, setDaysOfWeek }) => {
  const [daysSelected, setDaysSelected] = useState("");
  const [isActive, setIsActive] = useState(false);

  const daySelect = (index) => {
    const alterDays = [...daysOfWeek];
    if (alterDays[index].selected == false) {
      alterDays[index].selected = true;
    } else {
      alterDays[index].selected = false;
    }

    setDaysOfWeek(alterDays);
  };

  return (
    <View style={[{ flexDirection: "row" }]}>
      {daysOfWeek.map((item, index) => (
        <TouchableOpacity
          key={index}
          style={[
            styles.daysOfWeek,
            { backgroundColor: item.selected ? global.primaryColor : "white" },
          ]} //, {backgroundColor: isActive ? "yellow" : "white"}]}
          onPress={() => {
            daySelect(index);
          }}
        >
          <Text key={index} name={item.day}>
            {item.day}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  daysOfWeek: {
    flex: 1,
    marginHorizontal: 1,
    alignItems: "center",
    justifyContent: "center",
    width: 44,
    height: 44,
    borderRadius: 44 / 2,
    marginBottom: 8,
    // borderColor: 'black',
    // borderWidth: 3,
  },
});

export default DaysOfWeekSelect;
