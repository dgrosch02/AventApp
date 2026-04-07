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
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/core";
import React, { useState } from "react";
import { API } from "aws-amplify";
import Header from "../../components/Header";
import CustomButton from "../../components/CustomButton";
import * as ImagePicker from "expo-image-picker";
import { Amplify, Storage } from "aws-amplify";
import config from "../../aws-exports.js";

const EditProfileScreen = (props) => {
  const {
    aws_user_files_s3_bucket_region: region,
    aws_user_files_s3_bucket: bucket,
  } = config;
  const navigation = useNavigation();
  const [userInfo, setUserInfo] = useState(props.route.params?.userInfo);

  //business info
  const [businessType, setBusinessType] = useState(
    props.route.params?.userInfo.business_type
  );
  const [address, setAddress] = useState(props.route.params?.userInfo.address);
  const [url, setUrl] = useState(props.route.params?.userInfo.website_url);

  const [name, setName] = useState(props.route.params?.userInfo.name);
  //general info
  const [bio, setBio] = useState(props.route.params?.userInfo.bio);

  const [pictureId, setPictureId] = useState(
    props.route.params?.userInfo.pictureUri
  );

  const originalPictureId = props.route.params?.userInfo.pictureUri;

  const pickImage = async () => {
    // No permissions request is necessary for launching the image library
    let result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled) {
      setPictureId(result.assets[0].uri);
    }
  };

  const storeFileInS3 = async (fileUri, awsKey = null, access = "public") => {
    const blob = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.onload = function () {
        resolve(xhr.response);
      };
      xhr.onerror = function () {
        reject(new TypeError("Network request failed"));
      };
      xhr.responseType = "blob";
      xhr.open("GET", fileUri, true);
      xhr.send(null);
    });
    const { name, type } = blob._data;
    const options = {
      level: access,
      contentType: type,
      Acl: "public-read",
    };
    const key = awsKey || name;
    try {
      const result = await Storage.put(key, blob, options);
      return {
        access,
        key: result.key,
      };
    } catch (err) {
      throw err;
    }
  };

  const editUser = async () => {
    try {
      let originalFilename = originalPictureId
        .substring(
          originalPictureId.lastIndexOf("/") + 1,
          originalPictureId.length
        )
        .split("?")[0];
      let newPictureUrl = `images/${originalFilename}`;

      //If picture has changed, upload the new picture and delete the old one
      if (originalPictureId != pictureId) {
        //If not default image, delete old image
        if (originalFilename != "default-profile-picture.png") {
          await Storage.remove("images/" + originalFilename);
        }

        let filename = pictureId.substring(
          pictureId.lastIndexOf("/") + 1,
          pictureId.length
        );

        let key = `images/${filename}`;
        if (
          config.oauth.domain &&
          config.oauth.domain.split("-")[1].split(".")[0] == "prod"
        ) {
          key = `images/test/${filename}`;
        }

        let uploadResult = storeFileInS3(pictureId, key);
        newPictureUrl = key;
      }
      if (global.currentUser.user_type_id == global.personalUserId) {
        const sqlResult = await API.post("aventapi", "/aventapi/users-update", {
          body: {
            user_id: global.currentUserId,
            picture_key: newPictureUrl,
            name: name,
            bio: bio,
          },
        });
      } else if (global.currentUser.user_type_id == global.businessUserId) {
        const sqlResult = await API.post(
          "aventapi",
          "/aventapi/businesses-update",
          {
            body: {
              business_id: global.currentUserId,
              picture_key: newPictureUrl,
              business_type: businessType,
              bio: bio,
              website_url: url,
            },
          }
        );
      }
      navigation.goBack();
    } catch (e) {
      Alert.alert(
        "Oops! Something went wrong",
        "We were unable edit your account. Please try again later."
      );
      console.error(e);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "white" }}>
      <View style={{ flex: 1, backgroundColor: "white" }}>
        <Header
          leftIcon="arrow-back"
          title="Edit Profile"
          leftOnPress={() => navigation.goBack()}
        />
        <KeyboardAwareScrollView
          style={{
            marginHorizontal: 15,
            marginTop: 15,
          }}
          behavior="position"
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 15,
            }}
          >
            <Image
              style={{
                borderRadius: 500,
                width: 50,
                height: 50,
                resizeMode: "cover",
              }}
              source={{ uri: pictureId }}
            />
            <View>
              <Text style={{ marginLeft: 5, fontSize: 22, color: "black" }}>
                {userInfo.isBusiness
                  ? userInfo.username
                  : "@" + userInfo.username}
              </Text>
              <TouchableOpacity onPress={pickImage}>
                <Text style={{ marginLeft: 5, fontSize: 14, color: "#3366CC" }}>
                  Update Profile Picture
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          {userInfo.isBusiness ? (
            <View>
              <Text style={styles.inputLabel}>Business Type</Text>
              <TextInput
                style={styles.textInput}
                value={businessType}
                onChangeText={setBusinessType}
              />
              {/* <Text style={styles.inputLabel}>Primary Location</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate("LocationSearch")}
              >
                <TextInput
                  style={styles.textInput}
                  value={address}
                  onChangeText={setAddress}
                />
              </TouchableOpacity> */}
              <Text style={styles.inputLabel}>Website</Text>
              <TextInput
                style={styles.textInput}
                value={url}
                onChangeText={setUrl}
              />
              <Text style={styles.inputLabel}>Bio</Text>
              <TextInput
                multiline={true}
                // numberOfLines={4}
                style={styles.textArea}
                value={bio}
                onChangeText={setBio}
              />
            </View>
          ) : (
            <View>
              <Text style={styles.inputLabel}>Name</Text>
              <TextInput
                style={styles.textInput}
                value={name}
                onChangeText={setName}
              />
              <Text style={styles.inputLabel}>Bio</Text>
              <TextInput
                multiline={true}
                numberOfLines={4}
                style={styles.textArea}
                value={bio}
                onChangeText={setBio}
              />
            </View>
          )}
          <CustomButton
            text="Save"
            padding={8}
            borderRadius={100}
            onPress={editUser}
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
});

export default EditProfileScreen;
