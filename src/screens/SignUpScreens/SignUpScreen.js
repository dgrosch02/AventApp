import React, {useState} from 'react';
import { View, Text, Image, StyleSheet, useWindowDimensions, Alert } from 'react-native';
import LogoAvent from '../../../assets/aventIconTrans.png';
import CustomInput from '../../components/CustomInput'
import CustomButton from '../../components/CustomButton'
import { useNavigation } from '@react-navigation/core';
import { useForm } from 'react-hook-form';
import { Auth, API } from "aws-amplify";
import GoogleSignIn from '../../components/GoogleSignIn';
import AppleSignIn from '../../components/AppleSignIn';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'


const SignUpScreen = () => {
    // const [username, setUsername] = useState('');
    // const [email, setEmail] = useState('');
    // const [password, setPassword] = useState('');
    // const [passwordRepeat, setPasswordRequest] = useState('');
    const email_regex =  /^[a-zA-Z0-9.!#$%&’*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
    const username_regex = /^[\w](?!.*?\.{2})[\w.]{1,28}[\w]$/;
    const [invalidAWSRules, setInvalidAWSRules] = useState(false)
    const[isRegistering, setIsRegistering] = useState(false)
    
    const {
        control, 
        handleSubmit, 
        watch,
        formState: {errors},
    } = useForm({
        mode: "onSubmit",
        reValidateMode: "onSubmit",
        defaultValues: {
            //This can be useful for forms where you have to edit data and where you already have information
            // username: 'Default Username'
        }
    });
    const pwd = watch('password')


    const {height} = useWindowDimensions();

    const navigation = useNavigation();

    const onRegisterPressed = async(data) => {
        setIsRegistering(true)
        try{
            const response = await Auth.signUp({
                username: data.email, 
                password: data.password,
                attributes: {
                    name: data.username.trim()
                }
            });
            if(response){
                const user= {
                    email: data.email,
                    username: data.username.toLowerCase().trim(),
                    user_type_id: 1,
                    // phoneNum: data.phone,
                    picture_key: "images/default-profile-picture.png",
                    // url: AWSURL //No idea what this is
                    // notifications: {},
                    search_field: data.username.toLowerCase() // username.toLowerCase()
                }
                try {
                    const newUser = await API.post("aventapi", "/aventapi/users", {body: user});
                    navigation.navigate('ConfirmEmail', {
                        userEmail: user.email,
                        userInfoSec: data.password
                    })
                } catch (e) {
                    
                    //TODO - delete username from Auth if creating them in table didn't work and send error.
                    console.log(e);
                }
            }
            
        }catch(e){
            if(e.code==="InvalidPasswordException"){
                setInvalidAWSRules(true)
            }
            else{
                Alert.alert("Error", "There was a problem signing in. Please try again later")
            }
            // Alert.alert("Error", e.message);
        }        
        setIsRegistering(false)
    }

    const emailUserValidation = async(data, type) => {
        if(type=="email"){
            const userResult = await API.get("aventapi", "/aventapi/getUserByEmail", {
                queryStringParameters: {
                  email: data,
                },
              });
            if(userResult.data.length!=0){
                return "Email is taken. Please try another."
            }
        }
        else{
            const userResult = await API.get("aventapi", "/aventapi/getUserByUsername", {
                queryStringParameters: {
                  username: data,
                },
              });
            if(userResult.data.length!=0){
                return "Username is taken. Please try another."
            }
        }
        return true
    }

    const onSignUpEmail = () => {
        navigation.navigate("SignUpEmail")
    };

    const onSignUpPhone = () => {
        navigation.navigate("SignUpPhone")
    };


    const onSignInPressed = () => {
        navigation.navigate('SignIn')
    }
    
    return (
        <KeyboardAwareScrollView style={{backgroundColor: '#FFDF47'}} keyboardShouldPersistTaps='handled'>
            <View>
                <View style={styles.root}>
                        <Image source={LogoAvent} style={[styles.logo, {height: height*0.25}, styles.root]} resizeMode="contain"/>
                        <Text style={styles.title}>Welcome to Avent</Text>
                        <Text style={{textAlign: 'center', fontSize: 14}}>Register for an account to see whats happening in your area!</Text>
                        <View style={{marginVertical: 15, alignItems: 'center', justifyContent: 'center', width: "100%"}}>
                            <CustomButton
                                onPress={onSignUpEmail}
                                text="Sign Up with Email"
                                bgColor="white"
                                fgColor="black"
                                borderRadius={15}
                                fontSize={17}
                            />
                            <CustomButton
                                onPress={onSignUpPhone}
                                icon="phone"
                                iconColor="black"
                                text="Sign Up with Phone Number"
                                bgColor="white"
                                fgColor="black"
                                borderRadius={15}
                                fontSize={17}
                            />
                            {/* <AppleSignIn/> */}
                            <GoogleSignIn/>
                        </View>
                        <Text style={styles.text}>
                            By registering, you confirm that you accept our 
                            <Text style={styles.link} onPress={() => navigation.navigate("Terms")}> Terms of Use</Text> and 
                            <Text style={styles.link} onPress={() => navigation.navigate("Privacy")}> Privacy Policy</Text>
                        </Text>            


                        <CustomButton onPress={onSignInPressed} text="Have an account? Sign In" type="tertiary" shadowStyle={false} />

                </View>
            </View>
        </KeyboardAwareScrollView>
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
        paddingTop: 5,
        color: 'black',
        fontWeight: 'bold',
        alignSelf: 'stretch'
    }
});
export default SignUpScreen