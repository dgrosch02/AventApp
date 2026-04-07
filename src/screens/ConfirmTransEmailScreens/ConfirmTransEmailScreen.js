import React, { useState } from "react";
import { View, Text, Image, StyleSheet, ScrollView, Alert } from "react-native";
import Logo from "../../../assets/images/walkingLogo.png";
import CustomInput from "../../components/CustomInput";
import CustomButton from "../../components/CustomButton";
import { useNavigation } from "@react-navigation/core";
import { useForm } from "react-hook-form";
import { useRoute } from "@react-navigation/native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";

const ConfirmTransEmailScreen = (props) => {
  const userInfo = props.route?.params;

  const route = useRoute();
  const {
    control,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm({ defaultValues: { username: route?.params?.user.email } });
  const navigation = useNavigation();

  const watchUser = watch("username");

  const onResendPressed = async (data) => {
    try {
      await Auth.resendSignUp(watchUser);
      Alert.alert(
        "Success",
        "Code was sent to the corresponding email address"
      );
    } catch (e) {
      Alert.alert(
        "Error",
        "There was an error sending the code please try again later"
      );
    }
  };

  const onConfirmPressed = async (data) => {
    try {
      const response = await Auth.confirmSignUp(
        data.username.trim(),
        data.confirmCode
      );
      if (response) {
        const result = await Auth.deleteUser();
      }
    } catch (e) {
      Alert.alert(
        "Error",
        "There was an error confirming account. Please try again later."
      );
    }
    // navigation.navigate('Home')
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
          <Text style={styles.title}>Confirm your email</Text>
          <Text>If you don't see the email, please check you spam</Text>
          <CustomInput
            style={styles.root}
            name="username"
            placeholder="Email"
            control={control}
            rules={{
              required: "Enter Email",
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

          <CustomButton
            onPress={handleSubmit(onConfirmPressed)}
            text="Confirm"
          />

          <CustomButton
            onPress={onResendPressed}
            text="Resend Code"
            type="secondary"
          />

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
export default ConfirmTransEmailScreen;
