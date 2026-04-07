import React, {useState} from 'react';
import { View, Text, Image, StyleSheet, ScrollView, useWindowDimensions, Alert } from 'react-native';
// import { Auth } from 'aws-amplify';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import SignInScreen from '../SignInScreens';
import SignUpScreen from '../SignUpScreens';
import BusSignUpScreen from '../BusSignUpScreens';
import BusConfirmScreen from '../BusConfirmScreens';
import ConfirmEmailScreen from "../ConfirmEmailScreens";
import ForgotPasswordScreen from "../ForgotPasswordScreens";
import NewPasswordScreen from "../NewPasswordScreen";
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';


import { createNativeStackNavigator } from '@react-navigation/native-stack';



const Tab = createMaterialTopTabNavigator();
const SignInStack = createNativeStackNavigator();
const BusSignInStack = createNativeStackNavigator();





function SignInStackScreen() {
  return (
    <SignInStack.Navigator screenOptions={{headerShown: false}}>
      <SignInStack.Screen
        name="SignUp"
        component={SignUpScreen}
      />
    </SignInStack.Navigator>
  );
}
function SignUpTabScreen() {
    return (
        <Tab.Navigator 
            initialRouteName="Sign In"
            screenOptions={{
                tabBarLabelStyle: { fontSize: 12 },
                tabBarStyle: { backgroundColor: '#D7D8D8' },
        }}>
            <Tab.Screen name="Sign Up" component={SignInStackScreen}/>
            <Tab.Screen name="Businesses" component={BusSignInStackScreen}/>
        </Tab.Navigator>
    );
  }

function BusSignInStackScreen() {
    return (
        <BusSignInStack.Navigator screenOptions={{headerShown: false}}>
            <BusSignInStack.Screen
                name="BusSignUp"
                component={BusSignUpScreen}
            />
        </BusSignInStack.Navigator>
    );
  }




  const SignScreen = () => {
    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: "#D7D8D8"}}>
            <SignInStack.Navigator screenOptions={{headerShown: false}}>
                <SignInStack.Screen
                    name="SignIn"
                    component={SignInScreen}
                />
                <SignInStack.Screen
                    name="SignUp"
                    component={SignUpTabScreen}
                />
                <SignInStack.Screen name="BusConfirm" component={BusConfirmScreen} />
                <SignInStack.Screen name="ConfirmEmail" component={ConfirmEmailScreen} style={styles.root} />
                <SignInStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} style={styles.root} />
                <SignInStack.Screen name="NewPassword" component={NewPasswordScreen} style={styles.root} />
            </SignInStack.Navigator>
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    root: {
        alignItems: 'center',
        padding: 20,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color:'black',
        margin: 10,
    },
    text: {
        color: 'gray',
        marginVertical: 10,
    },
    link: {
        color: '#FDB075',
    },
    inputTextHover: {
        color: 'black',
        fontWeight: 'bold',
        alignSelf: 'stretch'
    }
    
});
export default SignScreen