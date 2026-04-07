import {
  View,
  Text,
  Image,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Alert,
  Modal,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/core";
import React, { useState } from "react";
import { API, Auth } from "aws-amplify";
import Header from "../../components/Header";
import CustomButton from "../../components/CustomButton";
import { useUserCon } from '../../UserContext'

const SettingsScreen = (props) => {
  const navigation = useNavigation();
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [loading, setLoading] = useState(false);
  const { logoutUserCon } = useUserCon();


  const signOut = async () => {
    try {
      // Auth.signOut().then(() => {
      //   navigation.navigate('signedOut');
      // });
      let user = global.currentUser;
      let deviceToken = global.deviceToken;

      if (deviceToken) {
        let updateToken = await API.post(
          "aventapi",
          "/aventapi/notification_tokens-update-token",
          {
            body: {
              token: deviceToken,
              userId: null,
              businessId: null,
            },
          }
        );
      }
      try{
        await Auth.currentAuthenticatedUser();
        await Auth.signOut();
      } catch {
        logoutUserCon()
      }
      // if(user.email=="phonenum@aventonline.com"){
      // }
      // else{
      //   await Auth.signOut();
      // }
      // navigation.navigate("SignIn")
    } catch (error) {
      Alert.alert("error signing out: ", error);
    }

    // navigation.dispatch(StackActions.replace("Profile"));
    // navigation.goBack();
  };

  const cancelDelete = () => {
    setDeleteModalVisible(!deleteModalVisible);
    setDeleteText("");
  };

  const getIDs = (data) => {
    let idArray = [];
    for (let i of data) {
      idArray.push(i.id);
    }
  };

  const deleteAccount = async () => {
    if (deleteText == "Delete") {
      setLoading(true);
      try {
        let deviceToken = global.deviceToken;
        setLoading(false);
        setDeleteModalVisible(false);

        if(global.currentUser.user_type_id==1){
          const deletedUser = await API.del("aventapi", "/aventapi/user-id", {
            body: {
              id: global.currentUserId,
            },
          });
        }
        else{
          console.log(global.currentUser)
          const deletedUser = await API.del("aventapi", "/aventapi/business", {
            body: {
              email: global.currentUser.email,
            },
          });
          console.log(deletedUser)
        }
        logoutUserCon()
        
        // }
      } catch (e) {
        setLoading(false);
        Alert.alert(
          "Error",
          "There was an error trying to delete account. Try again or contact customer-support@aventonline.com"
        );
      }
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "white" }}>
      <View style={{ flex: 1, backgroundColor: "white" }}>
        <Header
          leftIcon="arrow-back"
          title="Settings"
          leftOnPress={() => navigation.goBack()}
        />

        <Modal
          animationType={"slide"}
          transparent={true}
          visible={deleteModalVisible}
          onRequestClose={() => {
            setDeleteModalVisible(!deleteModalVisible);
          }}
        >
          <View style={styles.centeredView}>
            <View style={styles.modalView}>
              <Text style={[styles.inputTextHover]}>
                Type "Delete" to delete account
              </Text>
              <TextInput
                style={[styles.box]}
                placeholder={"Delete"}
                value={deleteText}
                onChangeText={setDeleteText}
              ></TextInput>
              <View
                style={{
                  flexDirection: "row",
                  width: "80%",
                  alignContent: "center",
                  marginHorizontal: 5,
                  justifyContent: "center",
                }}
              >
                <TouchableOpacity
                  style={[styles.finalButton, { marginRight: 5 }]}
                  onPress={() => cancelDelete()}
                >
                  <Text style={{ fontWeight: "bold" }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.finalButton}
                  onPress={() => {
                    deleteAccount();
                  }}
                >
                  <Text style={{ fontWeight: "bold" }}>
                    {loading ? "Deleting..." : "Delete"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <KeyboardAwareScrollView
          style={{
            marginHorizontal: 15,
            marginTop: 15,
          }}
          // contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', flexDirection: 'column' }}
          behavior="position"
        >
          <CustomButton
            text="Terms of Service"
            padding={8}
            bgColor={global.primaryColor}
            fgColor={"grey"}
            borderRadius={100}
            onPress={() => navigation.navigate("Terms")}
          />
          <CustomButton
            text="Privacy Policy"
            padding={8}
            bgColor={global.primaryColor}
            fgColor={"grey"}
            borderRadius={100}
            onPress={() => navigation.navigate("Privacy")}
          />
          <CustomButton
            text="Contact Us"
            padding={8}
            bgColor={global.primaryColor}
            fgColor={"grey"}
            borderRadius={100}
            onPress={() => {
              Alert.alert(
                "Contact Us",
                "If you have any questions or concerns, you can contact us at customer-support@aventonline.com",
                [
                  {
                    text: "Close",
                    onPress: () => {},
                  },
                ]
              );
            }}
          />
          <CustomButton
            text="Delete Account"
            padding={8}
            bgColor={global.primaryColor}
            fgColor={"#E97451"}
            borderRadius={100}
            onPress={() => {
              setDeleteModalVisible(true);
            }}
          />
          <CustomButton
            text="Sign out"
            padding={8}
            borderRadius={80}
            onPress={signOut}
          />
        </KeyboardAwareScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  inputLabel: {
    fontWeight: "bold",
    color: "black",
    fontSize: 18,
  },
  textInput: {
    height: 40,
    marginBottom: 12,
    borderWidth: 1,
    padding: 10,
    fontSize: 16,
  },
  textArea: {
    height: 100,
    fontSize: 16,
    marginBottom: 12,
    borderWidth: 1,
    padding: 10,
    textAlignVertical: "top",
  },
  centeredView: {
    flex: 1,
    justifyContent: "center",
  },
  modalView: {
    marginHorizontal: 20,
    backgroundColor: "#EBEFF2",
    borderRadius: 20,
    padding: 15,
    alignItems: "center",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalItems: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    padding: 5,
    borderWidth: 1,
    borderRadius: 15,
    height: 50,
    width: "75%",
    borderColor: "#ADD8E6",
    marginTop: 20,
  },
  inputTextHover: {
    marginVertical: 5,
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
    borderRadius: 5,
    height: 50,
    width: "100%",
    marginBottom: 8,
  },
  finalButton: {
    backgroundColor: global.primaryColor,
    marginTop: 20,
    alignSelf: "center",
    width: "60%",
    height: 50,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
});

export default SettingsScreen;
