import React, { useState } from "react";
import {
  View,
  Text,
  Image,
  Dimensions,
  StyleSheet,
  Modal,
  TextInput,
  Button,
  TouchableOpacity,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import EvilIcon from "react-native-vector-icons/EvilIcons";
import Reaction from "../Reaction";
import ModalDropdown from "react-native-modal-dropdown";
import DaysOfWeekSelect from "../DaysOfWeekSelect";
import DateTimePicker from "@react-native-community/datetimepicker";

const DateModalDarius = ({
  modalVisible,
  setModalVisible,
  onDate, //This is the time or date the user sent through.
  setOnDate, //This is setting the time or date
  setTimeSet, //This determines if the textbox should say "Set Time"(false) or show the time set (true)
  mode,
  checkEndTimeWarning,
}) => {
  const onChangeDateIOS = (event, selectedDate) => {
    setOnDate(selectedDate);
  };
  const onChangeTimeIOS = (event, selectedDate) => {
    setOnDate(selectedDate);
    setTimeSet(true);
  };

  const onChangeDate = (event, selectedDate) => {
    if (selectedDate != undefined) {
      setOnDate(selectedDate);
    }
    setModalVisible(false);
  };
  const onChangeTime = (event, selectedDate) => {
    if (selectedDate != undefined) {
      setOnDate(selectedDate);
      setTimeSet(true);
    }
    setModalVisible(false);
  };

  return Platform.OS === "ios" ? (
    <Modal animationType="slide" transparent={true} onRequestClose={() => {}}>
      <View
        style={{
          height: "50%",
          marginTop: "auto",
          backgroundColor: "grey",
          borderTopLeftRadius: "15",
          borderTopRightRadius: "15",
        }}
      >
        {/* //IOS */}
        <DateTimePicker
          modal
          display={"spinner"}
          testID="dateTimePicker"
          value={onDate}
          mode={mode}
          is24Hour={false}
          onChange={
            mode.toLowerCase() == "time" ? onChangeTimeIOS : onChangeDateIOS
          }
        />
        <TouchableOpacity
          style={styles.finalButton}
          onPress={() => {
            setOnDate(onDate);
            mode.toLowerCase() == "time" ? setTimeSet(true) : null;
            setModalVisible(false);
          }}
        >
          <Text style={{ fontWeight: "bold" }}>Done</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  ) : (
    <DateTimePicker
      modal
      value={onDate}
      mode={mode}
      is24Hour={false}
      onChange={mode.toLowerCase() == "time" ? onChangeTime : onChangeDate}
    />
  );
};

const styles = StyleSheet.create({
  finalButton: {
    backgroundColor: global.primaryColor,
    marginTop: 20,
    alignSelf: "center",
    width: "60%",
    height: 50,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
});

export default DateModalDarius;
