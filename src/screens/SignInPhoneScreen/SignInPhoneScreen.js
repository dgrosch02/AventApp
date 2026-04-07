import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  useWindowDimensions,
  Alert,
} from "react-native";
import LogoAvent from "../../../assets/aventIconTrans.png";
import CustomInput from "../../components/CustomInput";
import CustomButton from "../../components/CustomButton";
import { useNavigation } from "@react-navigation/core";
import { useForm } from "react-hook-form";
import { Auth, API } from "aws-amplify";
import { SafeAreaView } from "react-native-safe-area-context";
import "../../globals.js";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";

const SignInPhoneScreen = () => {
  const { height } = useWindowDimensions();
  const navigation = useNavigation();
  const [loading, setLoading] = useState(false);
  const [notConfirmedUser, setNotConfirmedUser] = useState("");

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const sendSignUp = async (data) => {
    try {
      await Auth.resendSignUp(data);
    } catch (e) {
      Alert.alert(
        "Error",
        "There was an problem sending confirmation code. Please try again later."
      );
    }
  };

  useEffect(() => {
    navigation.addListener("focus", () => {
      // setUpdateEvents(true);
    });
  }, []);

  useEffect(() => {
    if (notConfirmedUser != "") {
      sendSignUp(notConfirmedUser);
    }
  }, [notConfirmedUser]);

  const sendErrorMessage = async (errCode) => {
    Alert.alert("Error signing in. Please try again");
    await Auth.signOut();
  };

  // const setGlobalUser = async (username) => {
  //     const userResult = await API.get("aventapi", "/aventapi/getUser", {
  //         queryStringParameters: {
  //             email: username.trim(),
  //         },
  //         });
  //     if(userResult.data.length>0){
  //         global.currentUser = userResult.data[0];
  //         global.currentUserId = userResult.data[0].id;
  //         return userResult.data[0]
  //     }
  //     else{
  //         const userResult = await API.get("aventapi", "/aventapi/getUser", {
  //             queryStringParameters: {
  //                 email: username.toLowerCase().trim(),
  //             },
  //             });
  //         if(userResult.data.length>0){
  //             global.currentUser = userResult.data[0];
  //             global.currentUserId = userResult.data[0].id;
  //             return userResult.data[0]
  //         }
  //         else if(userResult.data.length==0){
  //             Alert.alert("User does not exist", "Not account associated with this username.")

  //         }
  //         else{
  //             Alert.alert("Trouble Signing In", "There was a problem signing in.")

  //         }
  //         return 0
  //             // await sendErrorMessage(userResult.errCode)
  //     }

  // }

  const onLogInPressed = async (data) => {
    if (loading) {
      return;
    }
    setLoading(true);
    let phoneNumber = data.phone;
    if (phoneNumber[0] != "+") {
      phoneNumber = "+1" + phoneNumber;
    }
    try {
      const userResult = await API.get(
        "aventapi",
        "/aventapi/getUserByPhoneNum",
        {
          queryStringParameters: {
            phone_num: phoneNumber,
          },
        }
      );
      if (userResult.data.length == 0) {
        Alert.alert("Error", "No account with this phone number");
      } else {
        const newUser = await API.post(
          "aventapi",
          "/aventapi/users-phone-begin-verify",
          { body: { phone_num: phoneNumber } }
        );
        if (newUser) {
          navigation.navigate("ConfirmPhone", {
            userPhone: phoneNumber,
          });
        }
      }
    } catch (e) {
      Alert.alert(
        "Trouble Signing In",
        "There was a problem signing in with this account"
      );
      global.currentUserId = null;
      global.currentUser = null;
    }
    setLoading(false);
  };

  // const skipSignIn = () => {
  //     navigation.navigate("UnAuthHome", { screen: 'MapMain' });
  // };

  const onSignUpPressed = () => {
    navigation.navigate("SignUp");
  };
  const goBackPressed = () => {
    navigation.goBack();
  };
  const onForgotPressed = () => {
    navigation.navigate("ForgotPassword");
  };

  const onLogInBusinesses = () => {
    navigation.navigate("BusSignIn");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFDF47" }}>
      <KeyboardAwareScrollView
        style={{ backgroundColor: "#FFDF47" }}
        keyboardShouldPersistTaps="handled"
      >
        <View>
          <View style={styles.root}>
            <Image
              source={LogoAvent}
              style={[styles.logo, { height: height * 0.3 }, styles.root]}
              resizeMode="contain"
            />
            <Text style={styles.title}>Welcome to Avent</Text>
            <Text style={{ marginBottom: 40 }}>Log in to join the fun</Text>
            
            <Text style={styles.inputTextHover}>Phone Number</Text>
            <CustomInput
              name="phone"
              placeholder="Enter your Phone Number"
              control={control}
              rules={{
                required: "Phone Number is required",
                minLength: {
                  value: 10,
                  message: "Phone number must have a length of 10 digits",
                },
                maxLength: {
                  value: 12,
                  message: "Phone number must have a length of 10 digits",
                },
              }}
            />

            <CustomButton
              onPress={handleSubmit(onLogInPressed)}
              text={loading ? "Loggin In..." : "Log In"}
            />

            <CustomButton
              onPress={goBackPressed}
              text="Go Back to Sign In"
              type="tertiary"
              shadowStyle={false}
            />

            <CustomButton
              onPress={onSignUpPressed}
              text="Don't have an account? Sign Up"
              type="tertiary"
              shadowStyle={false}
            />
          </View>
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    padding: 20,
    marginTop: 10,
  },
  logo: {
    width: "70%",
    maxWidth: 300,
    maxHeight: 200,
  },
  inputTextHover: {
    color: "black",
    fontWeight: "bold",
    alignSelf: "stretch",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "black",
    margin: 10,
  },
  inputText: {
    textAlign: "center",
    backgroundColor: "red",
  },
});
export default SignInPhoneScreen;
