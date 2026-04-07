import React, { useState, useEffect } from "react";
import { View, Text, Image, StyleSheet, ScrollView, Alert } from "react-native";
import Logo from "../../../assets/images/walkingLogo.png";
import CustomInput from "../../components/CustomInput";
import CustomButton from "../../components/CustomButton";
import { useNavigation } from "@react-navigation/core";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useForm } from "react-hook-form";
import { Auth } from "aws-amplify";
import { useRoute } from "@react-navigation/native";
import "../../globals.js";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

const NewPasswordScreen = (props) => {
  const route = useRoute();
  const {
    control,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm({ defaultValues: { email: props.route.params.email } });

  const watchUser = watch("email");

  const navigation = useNavigation();

  // useEffect(() => {
  //     console.log(props)
  //     console.log(route)
  // }, [])

  const onSubmitPressed = async (data) => {
    try {
      await Auth.forgotPasswordSubmit(
        data.email,
        data.confirmCode,
        data.password
      );
      navigation.navigate("SignIn");
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  const onSignInPressed = () => {
    navigation.navigate("SignIn");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#D7D8D7" }}>
      <KeyboardAwareScrollView
        style={{ backgroundColor: "#D7D8D7" }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.root}>
          <Text style={styles.title}>Reset Your Password</Text>

          <CustomInput
            style={styles.root}
            name="email"
            placeholder="Email"
            control={control}
            rules={{
              required: "Enter email that received code",
            }}
          />
          <CustomInput
            style={styles.root}
            name="confirmCode"
            placeholder="Enter your confirmation code"
            control={control}
            rules={{
              required: "Enter confirmation code",
            }}
          />
          <CustomInput
            style={styles.root}
            name="password"
            placeholder="Enter your new password"
            control={control}
            secureTextEntry
            rules={{
              required: "Password is required",
              minLength: {
                value: 6,
                message: "password must be at least 6 characters",
              },
            }}
          />

          <CustomButton onPress={handleSubmit(onSubmitPressed)} text="Submit" />

          <CustomButton
            onPress={onSignInPressed}
            text="Back to Sign In"
            type="tertiary"
            shadowStyle={false}
          />
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    padding: 20,
  },
  inputTextHover: {
    color: "black",
    fontWeight: "bold",
    // alignContent: 'flex-start',
    // alignItems: 'stretch',
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#051C60",
    margin: 10,
  },
  text: {
    color: "gray",
    marginVertical: 10,
  },
  link: {
    color: "#FDB075",
  },
});
export default NewPasswordScreen;
