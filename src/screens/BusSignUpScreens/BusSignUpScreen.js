import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  Alert,
  TouchableOpacity,
  TextInput,
} from "react-native";
import Logo from "../../../assets/images/walkingLogo.png";
import LogoAvent from '../../../assets/aventIconTrans.png';
import CustomInput from "../../components/CustomInput";
import CustomButton from "../../components/CustomButton";
import { useNavigation } from "@react-navigation/core";
import { useForm } from "react-hook-form";
import { API } from "aws-amplify";
import * as Location from "expo-location";
import { GooglePlacesAutocomplete } from "react-native-google-places-autocomplete";
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { Controller } from "react-hook-form";
import Icon from "react-native-vector-icons/FontAwesome";

const BusSignUpScreen = (props) => {
  // const [username, setUsername] = useState('');
  // const [email, setEmail] = useState('');
  // const [password, setPassword] = useState('');
  // const [passwordRepeat, setPasswordRequest] = useState('');
  const email_regex =
    /^[a-zA-Z0-9.!#$%&’*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
  //This regex is different than the business username
  const username_regex = /^[A-Za-z0-9]+(?:[ _-][A-Za-z0-9]+)*$/;

  ///^[\w](?!.*?\.{2})[\w.]{1,28}[\w]$/;
  const [coords, setCoords] = useState({ latitude: null, longitude: null });
  const [invalidAWSRules, setInvalidAWSRules] = useState(false)

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    mode: "onSubmit",
    reValidateMode: "onSubmit",
    defaultValues: {
      //This can be useful for forms where you have to edit data and where you already have information
      // username: 'Default Username'
    },
  });
  const pwd = watch("password");
  const { height } = useWindowDimensions();

  const navigation = useNavigation();

  useEffect(() => {
    if (props.route.params?.location) {
      setCoords({
        latitude: props.route.params?.latitude,
        longitude: props.route.params?.longitude,
      });
      setValue("busAddress", props.route.params?.location);
      // setLatitude(props.route.params?.latitude);
      // setLongitude(props.route.params?.longitude);
    }
  }, [props.route.params?.location]);

  const onRegisterPressed = async (data) => {
    const { username, password, email, name } = data;
    try {
      const user = {
        email: data.busEmail.trim(),
        username: data.busName.trim(),
        // firstName: String
        // lastName: String
        address: data.busAddress,
        latitude: coords.latitude,
        longitude: coords.longitude,
        user_type_id: 2,
        phone_num: data.busPhone,
        picture_key: "images/default-profile-picture.png",
        // url: AWSURL //No idea what this is
        accepted: false, //Is this if the account has been accepted?
        // notifications: {},
        search_field: data.busName.toLowerCase(), // username.toLowerCase()
      };
      try {
        const newUser = await API.post("aventapi", "/aventapi/businesses", {body: user});
        const sendCodeResponse = await API.post("aventapi", "/aventapi/users-email-begin-verify", {body: {email: user.email}});
        navigation.navigate("ConfirmEmail", {
          userEmail: user.email,
        });
      } catch (e) {
        console.log(e);
      }
      

      // navigation.navigate('BusConfirm', {
      //     username: data.busName})
    } catch (e) {
      if(e.code==="InvalidPasswordException"){
        setInvalidAWSRules(true)
      }
      else{
          Alert.alert("Error", e.message)
      }
    }
  };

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
    return true;
  };

  const onTermsOfUsePressed = () => {
    navigation.navigate("Terms")
  };
  const onPrivacyPolicyPressed = () => {
    console.warn("Privacy Policy Pressed");
  };

  const onBusSignInPressed = () => {
    navigation.navigate("SignIn");
  };

  return (
    <KeyboardAwareScrollView style={{ backgroundColor: '#FFDF47' }} keyboardShouldPersistTaps='handled'>
      <View>
        <View style={styles.root}>
          <Image
            source={LogoAvent}
            style={[styles.logo, { height: height * 0.25 }, styles.root]}
            resizeMode="contain"
          />
          <Text style={styles.title}>Avent Business</Text>
          <Text>Register for an account to promote your Business</Text>

          <Text style={styles.inputTextHover}>Business Name</Text>
          <CustomInput
            name="busName"
            placeholder="Enter your business name"
            control={control}
            rules={{
              required: "business name is required",
              pattern: {
                value: username_regex,
                message:
                  "Username can only contain letters, numbers, (.), and underscores",
              },
              validate: (value) =>
                emailUserValidation(value, "username") ||
                "Username is taken. Try another.",
            }}
          />
          <Text style={styles.inputTextHover}>Business Email</Text>
          <CustomInput
            name="busEmail"
            placeholder="Enter your business email"
            control={control}
            rules={{
              required: "Email is required",
              pattern: { value: email_regex, message: "Email is invalid" },
              validate: (value) =>
                emailUserValidation(value, "email") ||
                "Email is taken. Try another.",
            }}
          />
          <Text style={styles.inputTextHover}>Business Phone Number</Text>
          <CustomInput
            name="busPhone"
            placeholder="Enter your business phone number"
            control={control}
            rules={{
              required: "business phone number is required",
            }}
          />
          <Text style={styles.inputTextHover}>Business Address</Text>
          <Controller
            control={control}
            name="busAddress"
            rules={{
              required: "business address is required",
            }}
            render={({
              field: { value, onChange, onBlur },
              fieldState: { error },
            }) => (
              <>
                {/* <View style={[styles.container, {borderColor: error ? 'red' : '#e8e8e8'}]}> */}
                <TouchableOpacity
                  style={[
                    styles.box,
                    { borderColor: error ? "red" : "#e8e8e8", borderWidth: 1 },
                  ]}
                  onPress={() =>
                    navigation.navigate("LocationSearch", {
                      LocationReasion: "SignUp",
                    })
                  }
                >
                  <Icon name={"location-arrow"} color="black" size={25} />
                  {/* TODO - need to place a way to pick location` on map when clicking the box here, right now it'll just be text*/}
                  <View pointerEvents={"none"}>
                    <TextInput
                      style={[styles.input]}
                      placeholder={"Enter your business location"}
                      value={value}
                      onChange={onChange}
                      onBlur={onBlur}
                    ></TextInput>
                  </View>
                </TouchableOpacity>
                {error && (
                  <Text style={{ color: "red", alignSelf: "stretch" }}>
                    {error.message || "Error"}
                  </Text>
                )}
              </>
            )}
          />

          <CustomButton
            onPress={handleSubmit(onRegisterPressed)}
            text="Register"
          />

          <Text style={styles.text}>
            By registering, you confirm that you accept our
            <Text style={styles.link} onPress={() => navigation.navigate("Terms")}> Terms of Use</Text> and 
            <Text style={styles.link} onPress={() => navigation.navigate("Privacy")}> Privacy Policy</Text>

          </Text>

          <CustomButton
            onPress={onBusSignInPressed}
            text="Have an account? Sign In"
            type="tertiary"
            shadowStyle={false}
          />
        </View>
      </View>
    </KeyboardAwareScrollView>
  );
};

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "black",
    margin: 10,
  },
  text: {
    color: "gray",
    marginVertical: 10,
  },
  link: {
    color: "#FDB075",
  },
  inputTextHover: {
    paddingTop: 5,
    color: "black",
    fontWeight: "bold",
    alignSelf: "stretch",
  },
  box: {
    backgroundColor: "white",
    flexDirection: "row",
    alignItems: "center",
    // textAlignVertical: 'middle',
    paddingHorizontal: 10,
    borderRadius: 15,
    height: 50,
    width: "100%",
    marginBottom: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    justifyContent: "flex-start",
    left: 8,
  },
});
export default BusSignUpScreen;
