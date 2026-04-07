import {
  GoogleSignin,
  GoogleSigninButton,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { Alert } from "react-native";
import React, {useState, useEffect} from 'react';
import { API } from "aws-amplify";
import CustomButton from '../../components/CustomButton'
import { View, StyleSheet } from 'react-native';
import { useUserCon } from '../../UserContext';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google'
import AsyncStorage from "@react-native-async-storage/async-storage"
import { useFocusEffect, useNavigation } from "@react-navigation/core";

// ios: 992009785925-90ee6fkmdhis3osndjc0r4rbh1ntjhag.apps.googleusercontent.com
// android: 992009785925-8tr8fbdhtikivkoahhua7ao5tvegbmic.apps.googleusercontent.com
// expo: 992009785925-a00imt0obaoej4ge7t8sa10v9skdd1ha.apps.googleusercontent.com


// WebBrowser.maybeCompleteAuthSession();
GoogleSignin.configure({
  iosClientId: "992009785925-90ee6fkmdhis3osndjc0r4rbh1ntjhag.apps.googleusercontent.com",
  webClientId: "992009785925-a00imt0obaoej4ge7t8sa10v9skdd1ha.apps.googleusercontent.com"
})


const GoogleSignIn = ({}) => {
    const navigation = useNavigation();

    const { updateUserCon } = useUserCon();

    signIn = async () => {
      try {
        await GoogleSignin.hasPlayServices();
        await GoogleSignin.signOut();
        console.log("here?")
        const userInfo = await GoogleSignin.signIn();
        // setState({ userInfo });
        //const user = await response.json();
        console.log(userInfo["user"]["email"])
        const user = userInfo["user"]
        if(user["email"]){
          const userResult = await API.get("aventapi", "/aventapi/getUser", {
            queryStringParameters: {
                email: user["email"],
            },
          });
          if(userResult.data.length>0){
              let userData = userResult.data[0];
              global.currentUser = userResult.data[0];
              global.currentUserId = userResult.data[0].id;
              userData['firstTime']=false
              updateUserCon(userData)
          }
          else{
              navigation.navigate("SocialUsername", {newUser: { email: user["email"]}})
          }
        }
        else{
          Alert.alert("Error", "There was a problem connecting to Google. Please try again.")
        }
      } catch (error) {
        console.log(error)
        console.log(statusCodes)
        Alert.alert("Error with Google", "There was a problem connecting to Google Services. Please try again.")
        if (error.code === statusCodes.SIGN_IN_CANCELLED) {
          console.log("hey1")
          // user cancelled the login flow
        } else if (error.code === statusCodes.IN_PROGRESS) {
          console.log("hey2")
          // operation (e.g. sign in) is in progress already
        } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          console.log("hey3")
          // play services not available or outdated
        } else {
          console.log("hey4")
          // some other error happened
        }
      }
    };

    // const user = await GoogleSignin.addScopes({
    //   scopes: ['https://www.googleapis.com/auth/user.gender.read'],
    // });

    getCurrentUser = async () => {
      const currentUser = await GoogleSignin.getCurrentUser();
      setState({ currentUser });
    };


  return (
    <View style={[styles.container, styles.shadowContainer]}>

      {/* <GoogleSigninButton
        size={GoogleSigninButton.Size.Wide}
        color={GoogleSigninButton.Color.Dark}
        onPress={this._signIn}
        // disabled={this.state.isSigninInProgress}
      /> */}
      <CustomButton 
        text={"Continue With Google"} 
        icon="google"
        iconColor="red"
        bgColor="#FAE9EA"
        fgColor="#DD4D44"
        borderRadius={15}
        fontSize={17}
        onPress={() => signIn()}/>
        {/* onPress={() => promptAsync({projectNameForProxy: "@buzzzevents/Avent"})}/> */}
    </View>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 'row',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: "100%",
    // marginVertical: 2,
  },
  button: {
    width: "100%",
    height: 48,
    fontSize: 5,
  },
  shadowContainer: {
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.20,
    shadowRadius: 2,
    elevation: 3,
  },
});

export default GoogleSignIn;