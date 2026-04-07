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
import { Auth, API } from "aws-amplify";
import { useUserCon } from "../../UserContext";

const ConfirmEmailScreen = (props) => {
  const userInfo = props.route?.params;

  const { updateUserCon } = useUserCon();
  const route = useRoute();
  const {
    control,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm({ });
  const navigation = useNavigation();

  const watchUser = watch("username");

  const hideCharacters = (text, count) => {
    if (!text || text.length <= count) {
      return '*'.repeat(text?.length || 0); // Replace with any character you want
    }
    const visiblePart = text.slice(0, count);
    const hiddenPart = '*'.repeat(text.length-count); // Replace with any character you want
    // const secondVisiblePart = text.slice(text.length-count, text.length)
    return visiblePart + hiddenPart;
  };


  const hiddenUsername = hideCharacters(userInfo.userEmail, 5)

  const onResendPressed = async (data) => {
    try {
      const sendCodeResponse = await API.post(
        "aventapi",
        "/aventapi/users-email-begin-verify",
        { body: { email: userInfo.userEmail } }
      );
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
      // const response = await Auth.confirmSignUp(data.username.trim(), data.confirmCode)
      const response = await API.post(
        "aventapi",
        "/aventapi/users-email-complete-verify",
        {
          body: {
            confirmation_code: data.confirmCode,
            email: userInfo.userEmail,
          },
        }
      );
      if (response.status == "approved") {
        const userResult = await API.get("aventapi", "/aventapi/getUser", {
          queryStringParameters: {
            email: userInfo.userEmail,
          },
        });
        if (response) {
          try {
            // if(userResult.data[0].user_type_id==1){
            try {
              if (userResult.data.length > 0) {
                let userData = userResult.data[0];
                global.currentUser = userResult.data[0];
                global.currentUserId = userResult.data[0].id;
                userData["firstTime"] = false;
                updateUserCon(userData);
              } else {
                global.currentUser = null;
                global.currentUserId = null;
                navigation.navigate("SignIn");
              }
            } catch (e) {
              global.currentUser = null;
              global.currentUserId = null;
              navigation.navigate("SignIn");
            }
            // }
            // else{
            //     navigation.navigate('BusConfirm')
            // }
          } catch (e) {
            console.log(e);
          }
        }
      } else {
        Alert.alert(
          "Error",
          "Confirmation code was not approved. Please try again."
        );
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
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFDF47" }}>
      <KeyboardAwareScrollView
        style={{ backgroundColor: "#FFDF47" }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.root}>
          <Text style={styles.title}>Confirm email</Text>
          <Text>If you don't see the email, please check you spam</Text>
          <Text style={{fontSize: 20, marginTop: 5, textAlign: 'center'}}>A Confirmation Code has been sent to: </Text>
          <Text style={[styles.hiddenUsername]}>{hiddenUsername}</Text>
          {/* <CustomInput
            style={styles.root}
            name="username"
            placeholder="Email"
            control={control}
            rules={{
              required: "Enter Email",
            }}
          /> */}

                    <CustomInput 
                        style={styles.root} 
                        name="confirmCode"
                        placeholder="Enter your confirmation code" 
                        control={control}
                        rules={{
                            required: "Enter confirmation code"
                        }}
                    />
                    
                    <CustomButton onPress={handleSubmit(onConfirmPressed)} text="Confirm"/>
                    
                    <CustomButton onPress={onResendPressed} text="Resend Code" bgColor="white"/>

                    <CustomButton onPress={onSignInPressed} text="Back to Sign In" type="tertiary" />

                </View>
            </KeyboardAwareScrollView>
        </SafeAreaView>

    )
}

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
  hiddenUsername: {
    marginVertical: 10,
    fontWeight: "bold",
    fontSize: 20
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
export default ConfirmEmailScreen;
