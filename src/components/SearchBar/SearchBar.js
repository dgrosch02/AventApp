import React, { Component, useRef, useEffect } from "react";
import {
  StyleSheet,
  TextInput,
  View,
  Keyboard,
  Button,
  Text,
  TouchableOpacity,
} from "react-native";
import { Feather, Entypo } from "@expo/vector-icons";
import debounce from "lodash.debounce";

// https://blog.logrocket.com/create-react-native-search-bar-from-scratch/

const SearchBar = ({
  searchIcon = true,
  clicked,
  scrollItem = null,
  backgroundColor = "#d9dbda",
  searchPhrase,
  setSearchPhrase,
  setClicked,
  hintText,
}) => {
  // onChange = (e) => { // 5
  //   console.warn(e)
  //   // const value = e
  //   // this.handleFilter(value)
  // }
  // handleFilter = debounce((val) => { // 6
  //   setSearchPhrase(val)
  // }, 250)
  const searchRef = useRef();
  const debouncedSave = useRef(
    debounce((nextValue) => setSearchPhrase(nextValue), 250)
  ).current;

  const handleChange = (event) => {
    // if(event.length>=2){
    debouncedSave(event);
    // }
    // else if(event.length<=1){
    //   debouncedSave("")
    // }
  };

  return (
    <TouchableOpacity
      style={[
        clicked ? styles.searchBar__clicked : styles.searchBar__unclicked,
        { backgroundColor: backgroundColor },
      ]}
      onPress={() => searchRef.current.focus()}
      activeOpacity={1}
    >
      {/* search Icon */}
      {searchIcon && (
        <Feather
          name="search"
          size={20}
          color="black"
          style={{ marginLeft: Platform.OS == "ios" ? 1 : 5 }}
        />
      )}
      {/* Input field */}
      <TextInput
        ref={searchRef}
        style={styles.input}
        // minLength={2}
        placeholder={hintText}
        // autoFocus={true}
        // autoComplete={false}
        autoCorrect={false}
        // enablesReturnKeyAutomatically
        // value={searchPhrase}
        onChangeText={handleChange}
        autoCapitalize="none"
        marginRight={"5%"}
        // onFocus={(event) => {
        //   // setClicked();
        // }}
      />
      {/* cross Icon, depending on whether the search bar is clicked or not */}
    </TouchableOpacity>
  );
};

// styles
const styles = StyleSheet.create({
  searchBar__unclicked: {
    padding: Platform.OS === "ios" ? 10 : 5,
    flex: 8,
    flexDirection: "row",
    width: "90%",
    marginRight: 15,
    borderRadius: 15,
    alignItems: "center",
  },
  searchBar__clicked: {
    padding: Platform.OS === "ios" ? 10 : 5,
    flex: 8,
    flexDirection: "row",
    width: "90%",
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "space-evenly",
  },
  input: {
    fontSize: 15,
    marginLeft: 10,
    width: "90%",
  },
});

export default SearchBar;
