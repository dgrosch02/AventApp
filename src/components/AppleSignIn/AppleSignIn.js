import { Alert } from "react-native";
import * as AppleAuthentication from 'expo-apple-authentication';
import { API } from "aws-amplify";
import { View, StyleSheet } from 'react-native';
import { useUserCon } from '../../UserContext'
import { useFocusEffect, useNavigation } from "@react-navigation/core";

const AppleSignIn = ({}) => {

    const navigation = useNavigation();

    const { updateUserCon } = useUserCon();

  return (
    <View style={[styles.container, styles.shadowContainer]}>
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
        cornerRadius={14}
        style={styles.button}
        onPress={async () => {
          try {
            const credential = await AppleAuthentication.signInAsync({
              requestedScopes: [
                AppleAuthentication.AppleAuthenticationScope.EMAIL
                // AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
              ],
            });
            // console.log(credential)
            const userEmail = credential.identityToken;
            const appleUser = await API.get("aventapi", "/aventapi/users-apple-email", {
                queryStringParameters: {
                    identityToken: userEmail,
                },
            });
            const userResult = await API.get("aventapi", "/aventapi/getUser", {
                queryStringParameters: {
                    email: appleUser.appleEmail,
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
                navigation.navigate("SocialUsername", {newUser: { email: appleUser.appleEmail}})
            }
                // console.log(userEmail)

            // let thisString = AppleAuthentication.getCredentialStateAsync(userEmail)
            // console.log(thisString)
            // const decodedToken = jwtDecode(userEmail);

            // Access the email from the decoded token
            // const userEmail2 = decodedToken?.email;
            // console.log(userEmail2)
            // signed in
          } catch (e) {
            Alert.alert("Error", "There was an error connecting to Apple. Please try again.")
            if (e.code === 'ERR_REQUEST_CANCELED') {
                console.log("error request cancelled")
              // handle that the user canceled the sign-in flow
            } else {
                console.log("some random apple error")
              // handle other errors
            }
          }
        }}
      />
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
    marginVertical: 5,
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

export default AppleSignIn;