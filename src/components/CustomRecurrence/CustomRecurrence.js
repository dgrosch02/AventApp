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
  Platform,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import EvilIcon from "react-native-vector-icons/EvilIcons";
import Reaction from "../../components/Reaction";
import ModalDropdown from "react-native-modal-dropdown";
import DaysOfWeekSelect from "../../components/DaysOfWeekSelect";
import DateModalDarius from "../../components/DateModalDarius";
import DateTimePicker from "@react-native-community/datetimepicker";

const CustomRecurrence = ({
  modalVisible,
  setModalVisible,
  onDate,
  setOnDate,
  daysOfWeek,
  setDaysOfWeek,
  checked,
  setChecked,
  repeatChecked,
  setRepeatChecked,
  repeatsNum,
  setRepeatsNum,
  repeatType,
  setRepeatType,
  afterOccur,
  setAfterOccur,
  updateRecurrenceString,
}) => {
  const getDate = (currDate) => {
    let tempDate = currDate.toString().split(" ");
    return currDate !== ""
      ? `${tempDate[0]} ${tempDate[1]} ${tempDate[2]} ${tempDate[3]}`
      : "";
  };

  const [openOnDate, setOpenOnDate] = useState(false);
  const [dateModalVis, setDateModalVis] = useState(false);
  const typeList = ["day", "week", "month", "year"];

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={modalVisible}
      onRequestClose={() => {
        setModalVisible(!modalVisible);
      }}
    >
      <View style={styles.centeredView}>
        <View style={styles.modalView}>
          {/* <View style={styles.section}>
            <View
              style={[
                { flexDirection: "row", marginRight: 30, alignItems: "center" },
              ]}
            >
              <RadioButton.Android
                value="Every"
                status={repeatChecked === "Every" ? "checked" : "unchecked"}
                color="yellow"
                onPress={() => setRepeatChecked("Every")}
              />
              <Text style={[styles.textStyle, { flex: 1 }]}>Repeat Every</Text>
              <TextInput
                style={[styles.inputText, { flex: 1, marginRight: 10 }]}
                onChangeText={setRepeatsNum}
                value={repeatsNum}
              ></TextInput>

              <ModalDropdown
                defaultValue={repeatType}
                style={styles.dropdown}
                dropdownTextStyle={{ color: "black", fontSize: 18 }}
                dropdownTextHighlightStyle={{ fontWeight: "bold" }}
                textStyle={styles.dropdownText}
                dropdownStyle={styles.dropdownFall}
                options={typeList}
                onSelect={(value) => setRepeatType(typeList[value])}
              />
            </View>
          </View> */}
          <View style={styles.section}>
            <Text
              style={[
                styles.modalText,
                { fontWeight: "bold", fontSize: 18, paddingBottom: 10 },
              ]}
            >
              Custom Recurrence
            </Text>
            {/* <View style={[{ flexDirection: "row", alignItems: "center" }]}>
              <RadioButton.Android
                value="On"
                status={repeatChecked === "On" ? "checked" : "unchecked"}
                color="yellow"
                onPress={() => setRepeatChecked("On")}
              />
              <Text style={[styles.textStyle, { paddingBottom: 5 }]}>
                Repeat On
              </Text>
            </View> */}
            <DaysOfWeekSelect
              daysOfWeek={daysOfWeek}
              setDaysOfWeek={setDaysOfWeek}
            />
          </View>
          {/* <View style={styles.section}>
            <Text style={[styles.textStyle, { paddingBottom: 5 }]}>Ends</Text>
            <View style={[styles.radioView]}>
              <RadioButton.Android
                value="Never"
                status={checked === "Never" ? "checked" : "unchecked"}
                color="yellow"
                onPress={() => setChecked("Never")}
              />
              <Text style={[styles.textStyle]}>Never</Text>
            </View>
            <View style={[styles.radioView]}>
              <RadioButton.Android
                value="On"
                status={checked === "On" ? "checked" : "unchecked"}
                color="yellow"
                onPress={() => setChecked("On")}
              />
              <Text style={[styles.textStyle]}>On</Text>
              <TouchableOpacity
                style={[styles.customDateInputBox]}
                onPress={() => {
                  setDateModalVis(true);
                }}
              >
                <Icon name={"calendar"} color="black" size={25} />
                <View pointerEvents={"none"}>
                  <TextInput
                    style={[styles.input]}
                    dataDetectorTypes="calendarEvent"
                    value={getDate(onDate)}
                  ></TextInput>
                </View>
              </TouchableOpacity>
              {openOnDate ? (
                <DateTimePicker
                  modal
                  open={openOnDate}
                  mode={"date"}
                  date={onDate}
                  onConfirm={(onDate) => {
                    setOpenOnDate(false);
                    setOnDate(onDate);
                  }}
                  onCancel={() => {
                    setOpenOnDate(false);
                  }}
                />
              ) : null}
              {dateModalVis ? (
                <DateModalDarius
                  modalVisible={dateModalVis}
                  setModalVisible={setDateModalVis}
                  onDate={onDate}
                  setOnDate={setOnDate}
                  mode={"date"}
                />
              ) : null}
            </View>
            <View style={[styles.radioView]}>
              <RadioButton.Android
                value="After"
                status={checked === "After" ? "checked" : "unchecked"}
                color="yellow"
                onPress={() => setChecked("After")}
              />
              <Text style={[styles.textStyle]}>After</Text>
              <TextInput
                style={[styles.inputText, { marginRight: 10, width: 50 }]}
                value={afterOccur}
                onChangeText={setAfterOccur}
              ></TextInput>

              <Text style={[styles.textStyle]}>Occurences</Text>
            </View>
          </View> */}
          <TouchableOpacity
            style={styles.finalButton}
            onPress={() => {
              setModalVisible(false);
              updateRecurrenceString();
            }}
          >
            <Text style={{ fontWeight: "bold" }}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  section: {
    marginBottom: 10,
  },
  inputText: {
    backgroundColor: "#EBEFF2",
    borderRadius: 5,
    fontSize: 18,
    height: 40,
    left: 5,
    textAlignVertical: "center",
  },
  customDateInputBox: {
    left: 5,
    backgroundColor: "#EBEFF2",
    flex: 1,
    flexDirection: "row",
    borderColor: "#e8e8e8",
    borderWidth: 1,
    borderRadius: 5,
    paddingTop: 0,
    paddingBottom: 0,
    paddingHorizontal: 10,
    marginVertical: 5,
    textAlignVertical: "middle",
    alignItems: "center",
  },
  input: {
    fontSize: 16,
    height: 40,
    left: 8,
  },
  centeredView: {
    flex: 1,
    justifyContent: "center",
  },
  modalView: {
    flexDirection: "column",
    justifyContent: "space-between",
    margin: 20,
    backgroundColor: "white",
    borderRadius: 20,
    padding: 15,
    // alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  textStyle: {
    fontSize: 16,
  },
  dropdown: {
    justifyContent: "center",
    alignSelf: "center",
    width: 80,
    fontSize: 18,
    borderWidth: 2,
    borderRadius: 5,
    height: 40,
    backgroundColor: "#EBEFF2",
  },
  dropdownText: {
    paddingLeft: 10,
    fontSize: 16,
    color: "black",
    alignSelf: "center",
    textAlign: "center",
    textAlignVertical: "center",
  },
  dropdownFall: {
    borderColor: "cornflowerblue",
    borderWidth: 2,
    borderRadius: 3,
  },
  radioView: {
    flexDirection: "row",
    alignItems: "center",
    textAlignVertical: "center",
  },
  finalButton: {
    backgroundColor: "yellow",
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

export default CustomRecurrence;
