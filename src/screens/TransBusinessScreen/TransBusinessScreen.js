import React, {useState} from "react";
import { View, Text, StyleSheet, Alert } from "react-native";
import CustomInput from "../../components/CustomInput";
import CustomButton from "../../components/CustomButton";
import { useNavigation } from "@react-navigation/core";
import { useForm } from "react-hook-form";
import { useRoute } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useUserCon } from "../../UserContext";
import { API } from "aws-amplify";

const TransBusinessScreen = (props) => {
  const userInfo = props.route?.params;

  const [receivedCode, setReceivedCode] = useState(false);

  const { updateUserCon, logoutUserCon } = useUserCon();

  const email_regex =
    /^[a-zA-Z0-9.!#$%&’*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
  //This regex is different than the business username
  const username_regex = /^[A-Za-z0-9]+(?:[ _-][A-Za-z0-9]+)*$/;

  const route = useRoute();
  const {
    control,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm({
    defaultValues: { username: props?.route?.params?.oldUser.username },
  });
  const navigation = useNavigation();

  const watchUser = watch("username");

  const receiveCode = async(data) => {
    console.log(data)
    const sendCodeResponse = await API.post("aventapi", "/aventapi/users-email-begin-verify", {body: {email: data.email}});
    setReceivedCode(true)
  }

  const onConfirmPressed = async (data) => {
    console.log(data)
    let response=null;
    try{
      response = await API.post(
        "aventapi",
        "/aventapi/users-email-complete-verify",
        {
          body: {
            confirmation_code: data.confirmCode,
            email: data.email,
          },
        }
      );
    }
    catch (e){
      // Alert.alert("Error", "Please make sure you entered the correct confirmation code")
      console.log("Problems confirming email with confirmation code")
    }

    if (response!=null && response.status == "approved") {
      try {
        const user = {
          id: props?.route?.params?.oldUser.id,
          email: data.email.trim(),
          username: data.username.trim(),
          user_type_id: 2,
          phone_num: data.phone,
          accepted: true, //Is this if the account has been accepted?
          search_field: data.username.toLowerCase(), // username.toLowerCase()
        };
        try {
          const businessUpdate = await API.post("aventapi", "/aventapi/businesses-transfer", {body: user});
          // navigation.navigate("Home", {
          //   userEmail: user.email,
          // });
          const userResult = await API.get("aventapi", "/aventapi/getUser", {
            queryStringParameters: {
              email: data.email,
            },
          });
          if (response) {
            try {
              // if(userResult.data[0].user_type_id==1){
              try {
                if (userResult.data.length > 0) {
                  let userData = userResult.data[0];
                  global.currentUser = userResult.data[0];
                  global.currentUserId = userResult.data[0].id;
                  userData["firstTime"] = false;
                  updateUserCon(userData);
                } else {
                  global.currentUser = null;
                  global.currentUserId = null;
                  navigation.navigate("SignIn");
                }
              } catch (e) {
                global.currentUser = null;
                global.currentUserId = null;
                navigation.navigate("SignIn");
              }
            } catch (e) {
              console.log(e);
            }
          }
        } catch (e) {
          console.log(e);
        }
      } catch (e) {
        if(e.code==="InvalidPasswordException"){
          setInvalidAWSRules(true)
        }
        else{
            Alert.alert("Error", e.message)
        }
      }
    }
    else{
      Alert.alert("Error", "The confirmation code did not match the email. Please try again")
    }
  };

  const emailUserValidation = async (data, type) => {
    if (type == "email") {
      const userResult = await API.get("aventapi", "/aventapi/getUserByEmail", {
        queryStringParameters: {
          email: data,
        },
      });
      if (userResult.data.length != 0) {
        return "Email is taken. Please try another.";
      }
    } else {
      const userResult = await API.get(
        "aventapi",
        "/aventapi/getUserByUsername",
        {
          queryStringParameters: {
            username: data,
          },
        }
      );
      if (userResult.data.length != 0) {
        return "Username is taken. Please try another.";
      }
    }
    return true;
  };

  const goBackPressed = () => {
    logoutUserCon()
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FFDF47' }}>
      <KeyboardAwareScrollView
        style={{ backgroundColor: '#FFDF47' }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.root}>
          <Text style={styles.title}>Converting Business Account</Text>
          <Text>
            Fill this page out to take control of your business account! Update
            the username, email and create a password.
          </Text>
          <Text style={styles.inputTextHover}>Username</Text>
          <CustomInput
            style={styles.root}
            name="username"
            placeholder="Username for account"
            control={control}
            rules={{
              required: "business name is required",
              pattern: {
                value: username_regex,
                message:
                  "Username can only contain letters, numbers, (.), and underscores",
              },
              validate: (value) =>
                value==props?.route?.params?.oldUser.username ||
                emailUserValidation(value, "username") ||
                "Username is taken. Try another.",
            }}
          />
          <Text style={styles.inputTextHover}>Email</Text>
          <CustomInput
            style={styles.root}
            name="email"
            placeholder="Enter the new email for the account"
            control={control}
            rules={{
              required: "New email for the account is required",
              pattern: { value: email_regex, message: "Email is invalid" },
              validate: (value) =>
                emailUserValidation(value, "email") ||
                "Email is taken. Try another.",
            }}
          />
          
          {/* <Text style={styles.inputTextHover}>Phone Number</Text>
          <CustomInput
            style={styles.root}
            name="phone"
            placeholder="Enter the phone number for the account"
            control={control}
            rules={{
              required: "Business phone number is required",
              length: 10
            }}
          /> */}


          <CustomButton
            onPress={handleSubmit(receiveCode)}
            text="Continue"
          />
          

          {receivedCode &&
            <>
              <Text style={{paddingTop: 20, fontSize: 20}}>Confirm email</Text>
              <Text>If you don't see the email, please check you spam</Text>
              <CustomInput 
                  style={styles.root} 
                  name="confirmCode"
                  placeholder="Enter your confirmation code" 
                  control={control}
                  rules={{
                      required: "Enter confirmation code"
                  }}
              />
              <CustomButton
                onPress={handleSubmit(onConfirmPressed)}
                text="Confirm Account"
              />
            </>
          }

          <CustomButton
            onPress={goBackPressed}
            text="Back to Sign In"
            type="tertiary"
            shadowStyle={false}
          />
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
  inputTextHover: {
    paddingTop: 5,
    color: "black",
    fontWeight: "bold",
    alignSelf: "stretch",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#051C60",
    margin: 10,
  },
  text: {
    color: "gray",
    marginVertical: 10,
  },
  link: {
    color: "#FDB075",
  },
});
export default TransBusinessScreen;
