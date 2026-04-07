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
import CustomButton from "../../components/CustomButton";
import { useNavigation } from "@react-navigation/core";
import { useForm } from "react-hook-form";
import { Auth, API } from "aws-amplify";
import { SafeAreaView } from "react-native-safe-area-context";
import "../../globals.js";
import GoogleSignIn from "../../components/GoogleSignIn";
import AppleSignIn from "../../components/AppleSignIn";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";

const SignInScreen = () => {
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

  const setGlobalUser = async (username) => {
    const userResult = await API.get("aventapi", "/aventapi/getUser", {
      queryStringParameters: {
        email: username.trim(),
      },
    });
    if (userResult.data.length > 0) {
      global.currentUser = userResult.data[0];
      global.currentUserId = userResult.data[0].id;
      return userResult.data[0];
    } else {
      const userResult = await API.get("aventapi", "/aventapi/getUser", {
        queryStringParameters: {
          email: username.toLowerCase().trim(),
        },
      });
      if (userResult.data.length > 0) {
        global.currentUser = userResult.data[0];
        global.currentUserId = userResult.data[0].id;
        return userResult.data[0];
      } else if (userResult.data.length == 0) {
        Alert.alert(
          "User does not exist",
          "Not account associated with this username."
        );
      } else {
        Alert.alert("Trouble Signing In", "There was a problem signing in.");
      }
      return 0;
      // await sendErrorMessage(userResult.errCode)
    }
  };

  const onLogInPressed = async (data) => {
    if (loading) {
      return;
    }
    setLoading(true);
    let globalUser = null;
    try {
      globalUser = await setGlobalUser(data.username);
      if (globalUser) {
        const response = await Auth.signIn(globalUser.email, data.password);
        if (response.attributes.email_verified == false) {
          navigation.navigate("ConfirmEmail", { user: globalUser });
        }
      }
    } catch (e) {
      if (e.code == "UserNotFoundException") {
        Alert.alert(
          "User does not exit",
          "Create an account to find happy hours near you!"
        );
      } else if (e.code == "UserNotConfirmedException") {
        if (globalUser) {
          navigation.navigate("ConfirmEmail", { user: globalUser });
        }
      } else {
        Alert.alert(
          "Trouble Signing In",
          "There was a problem signing in with this account"
        );
      }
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

  const signInWithEmail = () => {
    navigation.navigate("SignInEmail");
  };
  const signInWithPhone = () => {
    navigation.navigate("SignInPhone");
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
              style={[
                styles.logo,
                { height: height * 0.25, marginTop: 50 },
                styles.root,
              ]}
              resizeMode="contain"
            />
            <Text style={styles.title}>Avent</Text>
            <Text style={{ fontSize: 16 }}>Log in to join the fun</Text>

            <View
              style={{
                marginVertical: 15,
                alignItems: "center",
                justifyContent: "center",
                width: "100%",
              }}
            >
              <CustomButton
                onPress={signInWithEmail}
                text="Sign In with Email"
                bgColor="white"
                fgColor="black"
                borderRadius={15}
                fontSize={17}
              />
              <CustomButton
                onPress={signInWithPhone}
                icon="phone"
                iconColor="black"
                text="Sign In with Phone Number"
                bgColor="white"
                fgColor="black"
                borderRadius={15}
                fontSize={17}
              />

              {/* <AppleSignIn /> */}
              <GoogleSignIn />
            </View>
            <CustomButton
              onPress={onSignUpPressed}
              text="Don't have an account? Sign Up"
              type="tertiary"
              shadowStyle={false}
            />
            {/* <CustomButton 
                        onPress={onLogInBusinesses} 
                        text="Log In With Business Account"
                        bgColor="yellow"
                        fgColor="black"
                        borderRadius={15}
                    /> */}
            {/* <CustomButton
                        onPress={skipSignIn}
                        text="Skip Sign In"
                        type="tertiary"
                    /> */}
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
    fontSize: 30,
    fontWeight: "bold",
    color: "black",
    margin: 10,
  },
  inputText: {
    textAlign: "center",
    backgroundColor: "red",
  },
});
export default SignInScreen;
