import React, { useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  useWindowDimensions,
  Alert,
} from "react-native";
import LogoAvent from '../../../assets/aventIconTrans.png';
import CustomInput from "../../components/CustomInput";
import CustomButton from "../../components/CustomButton";
import { useNavigation } from "@react-navigation/core";
import { useForm } from "react-hook-form";
import { API } from "aws-amplify";
import { SafeAreaView } from "react-native-safe-area-context";
import "../../globals.js";
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'

const SignInEmailScreen = () => {
  const { height } = useWindowDimensions();
  const navigation = useNavigation();
  const [loading, setLoading] = useState(false);
  const [notConfirmedUser, setNotConfirmedUser] = useState("");

    const {
        control,
        handleSubmit,
        formState: { errors },
    } = useForm();

    const sendErrorMessage = async (errCode) => {
        Alert.alert("Error signing in. Please try again")
    }

    const setGlobalUser = async (username) => {
        const userResult = await API.get("aventapi", "/aventapi/getUser", {
            queryStringParameters: {
                email: username.trim(),
            },
            });
        if(userResult.data.length>0){
            global.currentUser = userResult.data[0];
            global.currentUserId = userResult.data[0].id;
            return userResult.data[0]
        }
        else{
            const userResult = await API.get("aventapi", "/aventapi/getUser", {
                queryStringParameters: {
                    email: username.toLowerCase().trim(),
                },
                });
            if(userResult.data.length>0){
                global.currentUser = userResult.data[0];
                global.currentUserId = userResult.data[0].id;
                return userResult.data[0]
            }
            else if(userResult.data.length==0){
                Alert.alert("No User", "The username or email does not have an account on Avent")

            }
            else{
                Alert.alert("Trouble Signing In", "There was a problem signing in.")

            }
            return 0
                // await sendErrorMessage(userResult.errCode)
        }
        
        
    }

    const onLogInPressed = async(data) => {
        if(loading){
            return;
        }
        setLoading(true);
        let globalUser=null
        try{
            globalUser=await setGlobalUser(data.username)
            if(globalUser){
                const sendCodeResponse = await API.post("aventapi", "/aventapi/users-email-begin-verify", {body: {email: globalUser.email}});
                console.log(sendCodeResponse)
                navigation.navigate('ConfirmEmail', {user : globalUser, userEmail: globalUser.email})
            }
        }
        catch(e){
            if(e.code=="UserNotFoundException"){
                Alert.alert("User does not exit", "Create an account to find happy hours near you!")
            }
            else if(e.code=="UserNotConfirmedException"){
                if(globalUser){
                    navigation.navigate('ConfirmEmail', 
                    {user : globalUser})
                }
            }
            else{
                Alert.alert("Trouble Signing In", "There was a problem signing in with this account")
            }
            global.currentUserId = null;
            global.currentUser = null;
        }
        setLoading(false)
    }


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
        navigation.navigate("BusSignIn")
    }

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFDF47' }}>
            <KeyboardAwareScrollView style={{ backgroundColor: '#FFDF47' }} keyboardShouldPersistTaps='handled'>
              <View>
                <View style={styles.root}>
                    <Image
                    source={LogoAvent}
                    style={[styles.logo, { height: height * 0.3 }, styles.root]}
                    resizeMode="contain"
                    />
                    <Text style={styles.title}>Welcome to Avent</Text>
                    <Text style={{marginBottom: 40}}>Log in to join the fun</Text>


                    <Text style={styles.inputTextHover}>Username</Text>
                      <CustomInput
                      name="username"
                      placeholder="Enter your username/email"
                      control={control}
                      rules={{ required: "Username is required" }}
                      />
                    {/* <Text style={styles.inputTextHover}>Password</Text>
                    <CustomInput
                      name="password"
                      placeholder="Enter your password"
                      control={control}
                      secureTextEntry
                      rules={{
                          required: "Password is required",
                          minLength: {
                          value: 6,
                          message: "Password must be 6 characters long",
                          },
                      }}
                    /> */}
                    <CustomButton
                      onPress={handleSubmit(onLogInPressed)}
                      text={loading ? "Loggin In..." : "Log In"}
                    />
                    <CustomButton
                      onPress={onForgotPressed}
                      text="Forgot Password"
                      type="tertiary"
                      shadowStyle={false}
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
export default SignInEmailScreen;
