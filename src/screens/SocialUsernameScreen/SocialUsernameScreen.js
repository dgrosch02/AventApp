import React, {useState} from 'react';
import { View, Text, Image, StyleSheet, Alert, useWindowDimensions } from 'react-native';
import CustomInput from '../../components/CustomInput'
import CustomButton from '../../components/CustomButton'
import { useNavigation } from '@react-navigation/core';
import { useForm } from 'react-hook-form';
import LogoAvent from '../../../assets/aventIconTrans.png';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API } from "aws-amplify";
import { useUserCon } from '../../UserContext'
import BirthdayInput from '../../components/BirthdayInput';
import Header from '../../components/Header';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import "../../globals.js";



const SocialUsernameScreen = ({ route }) => {

    const routeUser = route?.params.newUser;
    const username_regex = /^[\w](?!.*?\.{2})[\w.]{1,28}[\w]$/;
    const [isRegistering, setIsRegistering] = useState(false)
    const [errorBirth, setErrorBirth] = useState(false)

    const [currentIteration, setCurrentIteration] = useState(1)
    const {height} = useWindowDimensions();

    const { updateUserCon } = useUserCon();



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

    const navigation = useNavigation();

    const emailUserValidation = async(data, type) => {
        const user = await API.get("aventapi", "/aventapi/getUser", {
            queryStringParameters: {
              email: data,
            },
          });
        if(user.data.length!=0){
            if(type=="email"){
                return "Email is taken. Please try another."
            }
            else{
                return "Email is taken. Please try another."
            }
        }
        return true
    }

    const onUsernameCreated = async (data) => {
        let years18 = get18YearsAgo();
        let userDate = new Date(data.year, data.month, data.day)
        if(userDate>years18){
            setErrorBirth(true)
            return
        }
        const user= {
            email: routeUser.email,
            birthday: data.month+"/"+data.day+"/"+data.year,
            username: data.username.toLowerCase().trim(),
            user_type_id: 1,
            // phoneNum: data.phone,
            picture_key: "images/default-profile-picture.png",
            // url: AWSURL //No idea what this is
            // notifications: {},
            search_field: data.username.toLowerCase().trim() // username.toLowerCase()
        }
        try {
            const newUser = await API.post("aventapi", "/aventapi/users", {body: user});
            const userResult = await API.get("aventapi", "/aventapi/getUser", {
                queryStringParameters: {
                    email: user.email,
                },
            });
            if(userResult){
                if(userResult.data.length>0){
                    let userData = userResult.data[0];
                    global.currentUser = userResult.data[0];
                    global.currentUserId = userResult.data[0].id;
                    userData['firstTime']=false
                    updateUserCon(userData)
                }
                else{
                    global.currentUser = null;
                    global.currentUserId = null;
                    navigation.navigate('SignIn')
                }
            }
            // await API.post("aventapi", "/aventapi/users", {body: user});
            // const newUser = await API.get("aventapi", "/aventapi/getUser", {
            //     queryStringParameters: {
            //       email: user.email,
            //     },
            // });
            // global.currentUser=newUser.data[0];
            // global.currentUserId=newUser.data[0].id;
            // navigation.navigate("Home")
        } catch (e) {
            //TODO - delete username from Auth if creating them in table didn't work and send error.
            console.log(e);
            Alert.alert("Error", "There was a problem signing in with apple. Please try again.");
        }   
        
    }

    const handleGoBack = () => {
        if(currentIteration>1)
            setCurrentIteration(currentIteration-1)
        else
            navigation.goBack()
    }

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
    
    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFDF47'}}>
            <Header leftIcon="arrow-back" leftOnPress={() => handleGoBack()} />               
            <KeyboardAwareScrollView keyboardShouldPersistTaps='handled' style={{backgroundColor: '#FFDF47'}}>
                <View style={{flexDirection: "column"}}>
                
                    <View style={styles.root}>
                        <Image source={LogoAvent} style={[styles.logo, {height: height*0.2}, styles.root]} resizeMode="contain"/>
                        <Text style={styles.title}>Avent Personal</Text>
                        {currentIteration==1 &&
                            <View style={{width:"100%"}}>
                                <Text style={styles.inputTextHover}>Create Username</Text>
                                {/* <Text style={styles.inputTextHover}>Username</Text> */}
                                <CustomInput 
                                    name="username"
                                    placeholder="Enter your username"
                                    control={control}
                                    rules={{
                                        required: 'Username is required',
                                        pattern: {value: username_regex, message:"Username can only contain letters, numbers, (.), and underscores"}, 
                                        minLength: {value: 15, message: "username must be no larger than 15 characters"},
                                        minLength: {value: 6, message: "username must be at least 6 characters long"},
                                        validate: (value) => emailUserValidation(value, "username") || "Username is taken. Try another.",
                                    }}
                                />
                            </View>
                        }
                        {currentIteration==2 &&
                            <BirthdayInput control={control} errorBirth={errorBirth} />
                        }
                        </View>

                        {/* <CustomButton onPress={handleSubmit(onUsernameCreated)} text="Continue" bgColor={"white"} /> */}
                        <View style={{ marginHorizontal: 15 }}>
                            {currentIteration<2 ?
                                <CustomButton onPress={handleSubmit(handleContinue)} text={"Continue"} bgColor="white" />
                                :   <CustomButton onPress={!isRegistering && handleSubmit(onUsernameCreated)} text={isRegistering ? "Registering..." : "Register"} bgColor="white" />
                            }
                        </View>
                        {/* <CustomButton onPress={() => Auth.signOut()} text="Cancel" bgColor={"white"} /> */}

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
export default SocialUsernameScreen