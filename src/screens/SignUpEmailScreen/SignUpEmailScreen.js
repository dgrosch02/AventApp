import React, {useState} from 'react';
import { View, Text, Image, StyleSheet, useWindowDimensions, Alert } from 'react-native';
import LogoAvent from '../../../assets/aventIconTrans.png';
import CustomInput from '../../components/CustomInput'
import CustomButton from '../../components/CustomButton'
import { useNavigation } from '@react-navigation/core';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { useForm } from 'react-hook-form';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API } from "aws-amplify";
import Header from "../../components/Header";
import BirthdayInput from '../../components/BirthdayInput';
import "../../globals.js";



const SignUpEmailScreen = ({ route }) => {

    const username_regex = /^[\w](?!.*?\.{2})[\w.]{1,28}[\w]$/;
    const email_regex =  /^[a-zA-Z0-9.!#$%&’*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
    // const [invalidAWSRules, setInvalidAWSRules] = useState(false)
    const [isRegistering, setIsRegistering] = useState(false)
    const [errorBirth, setErrorBirth] = useState(false)
    const [userInfo, setUserInfo] = useState({})

    const [currentIteration, setCurrentIteration] = useState(1)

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
        let years18 = get18YearsAgo();
        let userDate = new Date(data.year, data.month, data.day)
        if(userDate>years18){
            Alert.alert("User cannot pass")
            setErrorBirth(true)
            setIsRegistering(false)
            return
        }
        try{
            const user= {
                email: data.email,
                birthday: data.month+"/"+data.day+"/"+data.year,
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
                if(newUser){
                    const sendCodeResponse = await API.post("aventapi", "/aventapi/users-email-begin-verify", {body: {email: user.email}});
                    navigation.navigate('ConfirmEmail', {
                        userEmail: user.email,
                    })
                }
            } catch (e) {
                
                //TODO - delete username from Auth if creating them in table didn't work and send error.
                console.log(e);
            }
            
            
        }catch(e){
            Alert.alert("Error", "There was a problem signing in. Please try again later")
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

    const goBackPressed = () => {
        navigation.goBack();
    };

    const getCurrentDate = () => {
        const currentDate = new Date();
        return currentDate;
    };

    const get18YearsAgo = () => {
        const currentDate = getCurrentDate();
        const eighteenYearsAgo = new Date(currentDate.getFullYear() - 18, currentDate.getMonth(), currentDate.getDate());
        return eighteenYearsAgo;
    };
    

    const handleContinue = (data) => {
        setCurrentIteration(currentIteration+1)
    }
    const handleGoBack = () => {
        if(currentIteration>1)
            setCurrentIteration(currentIteration-1)
        else
            navigation.goBack()
    }

    
    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFDF47'}}>
            <Header leftIcon="arrow-back" leftOnPress={() => handleGoBack()} />           
            <KeyboardAwareScrollView keyboardShouldPersistTaps='handled' style={{backgroundColor: '#FFDF47'}}>
            <View style={{flexDirection: "column"}}>
                <View style={styles.root}>
                        <Image source={LogoAvent} style={[styles.logo, {height: height*0.2}, styles.root]} resizeMode="contain"/>
                        <Text style={styles.title}>Welcome to Avent</Text>
                        {currentIteration==1 &&
                            <View style={{width:"100%"}}>
                                <Text style={styles.inputTextHover}>Email</Text>
                                <CustomInput
                                    name="email"
                                    placeholder="Enter your email"
                                    control={control}
                                    rules={{
                                        required: 'Email is required', 
                                        pattern: {value: email_regex, message:"Email is invalid"},
                                        validate: (value) => emailUserValidation(value, "email") || "Email is taken. Try another",
                                    }}
                                />
                            </View>
                        }
                        {currentIteration==2 &&
                            <View style={{width:"100%"}}>
                                <Text style={styles.inputTextHover}>Username</Text>
                                <CustomInput 
                                    name="username"
                                    placeholder="Enter your username"
                                    control={control}
                                    rules={{
                                        required: 'Username is required',
                                        pattern: {value: username_regex, message:"Username can only contain letters, numbers, (.), and underscores"}, 
                                        maxLength: {value: 15, message: "username must be no larger than 15 characters"},
                                        minLength: {value: 3, message: "username must be at least 3 characters long"},
                                        validate: (value) => emailUserValidation(value, "username") || "Username is taken. Try another.",
                                    }}
                                />
                            </View>
                        }
                        {currentIteration==3 &&
                            <BirthdayInput control={control} errorBirth={errorBirth} />
                        }
                        {/* {currentIteration==4 &&
                            <View style={{width:"100%"}}>
                                <Text style={styles.inputTextHover}>Password</Text>
                                <CustomInput 
                                    name="password"
                                    placeholder="Enter your password"
                                    control={control}
                                    secureTextEntry
                                    rules={{
                                        required: 'Password is required', 
                                        minLength: {value: 6, message: "password must be at least 6 characters"}}}
                                />
                            </View>
                        }
                        {invalidAWSRules && (
                            <Text style={ {color:'red', alignSelf: 'stretch'} }>Password must include a lower case letter</Text>
                        )} */}
                        
                        
                        
                        


                    </View>
                    <View style={{ marginHorizontal: 15 }}>
                        {currentIteration<3 ?
                            <CustomButton onPress={handleSubmit(handleContinue)} text={"Continue"} bgColor="white" />
                            :   <CustomButton onPress={!isRegistering && handleSubmit(onRegisterPressed)} text={isRegistering ? "Registering..." : "Register"} bgColor="white" />
                        }
                    </View>
                </View>
            </KeyboardAwareScrollView>
            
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
        fontSize: 22,
        paddingVertical: 5,
        color: 'black',
        fontWeight: 'bold',
        alignSelf: 'stretch'
    },
    bottomView: {
        width: "100%",
        height: 75,
        backgroundColor: '#FFDF47',
        justifyContent: "center",
        alignItems: "center",
        position: "absolute",
        bottom: 0,
    },
    controllerStyle: {
        marginRight: 20,
    }
});
export default SignUpEmailScreen