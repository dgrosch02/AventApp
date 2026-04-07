import React, {useState} from 'react';
import { View, Text, Image, StyleSheet, ScrollView, Alert } from 'react-native';
import Logo from '../../../assets/images/walkingLogo.png';
import CustomInput from '../../components/CustomInput'
import CustomButton from '../../components/CustomButton'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { useNavigation } from '@react-navigation/core';
import { useForm } from 'react-hook-form';
import { Auth } from 'aws-amplify';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';


const ForgotPasswordScreen = () => {
    const email_regex =  /^[a-zA-Z0-9.!#$%&’*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;

    const {
        control, 
        handleSubmit, 
        formState: {errors},
    } = useForm();

    const navigation = useNavigation();


    const onSendPressed = async(data) => {
        try{
            const response = await Auth.forgotPassword(data.email)
            if(response){
                navigation.navigate("NewPassword", {"email": data.email})
            }
            else{
                Alert.alert("Error", "Hello There");
            }
            // Auth.forgotPassword(data.email)
            // .then((data) => navigation.navigate("NewPassword", {"email": data.email}))
            // .catch((err) => Alert.alert("User does not exist"));
        } catch(e){
            if(e.code=="UserNotFoundException"){
                Alert.alert("Error", "Not account associated with this email");
            }
            else if(e.code=="LimitExceededException"){
                Alert.alert("Error", "Account temporarily locked, please try again later")
            }
            else{
                Alert.alert("Error", e.message);
            }
            console.log(e)
        }
    }

    const onSignInPressed = () => {
        navigation.navigate('SignIn')
    }
    
    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFDF47'}}>            
            <KeyboardAwareScrollView style={{backgroundColor: '#FFDF47'}} keyboardShouldPersistTaps='handled'>
                <View style={styles.root}>
                    <Text style={styles.title}>Reset Your Password</Text>
                    <Text style={{textAlign: "center"}}>Enter the email associated with you account to receive a code</Text>
                    
                    <CustomInput 
                        style={styles.root} 
                        name="email"
                        placeholder="Email"
                        control={control}
                        rules={{
                            required: 'Email is required', 
                            pattern: {value: email_regex, message:"Email is invalid"},
                        }}
                    />
                    
                    <CustomButton onPress={handleSubmit(onSendPressed)} text="SEND" bgColor={"#FFBF00"} />

                    <CustomButton onPress={onSignInPressed} text="Back to Sign In" type="tertiary" shadowStyle={false} />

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
    inputTextHover: {
        color: 'black',
        fontWeight: 'bold',
        // alignContent: 'flex-start',
        // alignItems: 'stretch',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color:'#051C60',
        margin: 10,
    },
    text: {
        color: 'gray',
        marginVertical: 10,
    },
    link: {
        color: '#FDB075',
    }
});
export default ForgotPasswordScreen