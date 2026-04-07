import {
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  StyleSheet
} from "react-native";

import React, { useState, useEffect } from "react";
import Header from "../../components/Header";
import { useNavigation } from "@react-navigation/core";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

const CreateAccountScreen = (props) => {
  const navigation = useNavigation();
  const [needBackArrow, setNeedBackArrow] = useState(false);

  useEffect(() => {
    if (props.route.params?.searchFocused) {
      setNeedBackArrow(true)
    }
  }, [props.route.params?.searchFocused])

  return (
    <SafeAreaView style={{ height: "100%", backgroundColor: "white" }}>

      {needBackArrow ?
        <Header leftIcon="arrow-back" leftOnPress={() => navigation.goBack()} />
        :
        <Header
        // firstIcon="search"
        // secondIcon="filter"
        // firstIconOnPress={() => {
        //   navigation.navigate("SearchScreen");
        // }}
        />
      }
      <View
        style={{
          alignItems: "center",
          justifyContent: "center",
          flex: 1,
          marginBottom: 20,
        }}
      >
        <TouchableOpacity
          style={[
            styles.createAccountButton,
            { backgroundColor: global.primaryColor },
          ]} //, {backgroundColor: isActive ? "yellow" : "white"}]}
          onPress={() => {
            navigation.navigate("SignIn")
          }}
        >
          <Text>
            Sign In to View More!
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  createAccountButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 44 / 2,
    borderColor: 'black',
    padding: 10,
    borderWidth: 2,
  },
});

export default CreateAccountScreen;
