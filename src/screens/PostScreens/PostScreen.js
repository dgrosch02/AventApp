import { Camera, CameraType } from "expo-camera";
import { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
  SafeAreaView,
  StatusBar,
  Pressable,
  ActivityIndicator,
  Modal,
  TextInput,
} from "react-native";
import SmallButton from "../../components/SmallButton";
import { Video, AVPlaybackStatu, Audio } from "expo-av";
import CustomButton from "../../components/CustomButton";
import Header from "../../components/Header";
import { API } from "aws-amplify";
import { manipulateAsync, FlipType, SaveFormat } from "expo-image-manipulator";
import { useNavigation } from "@react-navigation/core";
import Icon from "react-native-vector-icons/Ionicons";
import CommunityIcon from "react-native-vector-icons/MaterialCommunityIcons";
import * as MediaLibrary from "expo-media-library";
import { Amplify, Storage } from "aws-amplify";
import config from "../../aws-exports.js";
const PostScreen = (props) => {
  const {
    aws_user_files_s3_bucket_region: region,
    aws_user_files_s3_bucket: bucket,
  } = config;
  const currentUserId = global.currentUserId;
  const eventId = props.route.params?.eventId;
  const navigation = useNavigation();
  let videoRef = useRef(null);
  let cameraRef = useRef();
  const [type, setType] = useState(CameraType.back);
  const [hasCameraPermission, setCameraPermission] = useState();

  const [photo, setPhoto] = useState();
  const [video, setVideo] = useState();
  const [videoReady, setVideoReady] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTakingPicture, setIsTakingPicture] = useState(false);
  const [buttonPressed, toggleButtonPressed] = useState(false);
  const [downloadingMedia, setDownloadingMedia] = useState(false);
  const [downloadedMedia, setDownloadedMedia] = useState(false);
  const [captionModalVisible, setCaptionModalVisible] = useState(false);
  const [caption, setCaption] = useState("");
  const [newCaption, setNewCaption] = useState("");
  const [pictureMode, setPictureMode] = useState(true);

  useEffect(() => {
    (async () => {
      const cameraPermission = await Camera.requestCameraPermissionsAsync();
      const audioPermission = await Camera.requestMicrophonePermissionsAsync();
      setCameraPermission(
        cameraPermission.status === "granted" &&
        audioPermission.status === "granted"
      );
    })();
  }, []);

  useEffect(
    () =>
      navigation.addListener("beforeRemove", (e) => {
        if (!photo && !video) {
          return;
        }

        e.preventDefault();
        setPhoto(undefined);
        setVideo(undefined);
        setIsTakingPicture(false);
        setDownloadedMedia(false);
      }),
    [navigation, photo, video]
  );

  if (hasCameraPermission === undefined) {
    return <Text>Requesting Permissions ...</Text>;
  } else if (!hasCameraPermission) {
    return (
      <Text>
        Permission for camera not granted. Please change this in settings.
      </Text>
    );
  }

  let downloadMedia = async () => {
    const mediaLibraryPermission = await MediaLibrary.requestPermissionsAsync();

    let media = null;
    if (photo) {
      media = photo;
    } else if (video) {
      media = video;
    }

    if (mediaLibraryPermission.status === "granted" && media) {
      setDownloadingMedia(true);
      MediaLibrary.saveToLibraryAsync(media).then(() => {
        setDownloadedMedia(true);
        setDownloadingMedia(false);
      });
    }
  };

  let reverseCamera = () => {
    setType((current) =>
      current === CameraType.back ? CameraType.front : CameraType.back
    );
  };

  let takeVideo = async () => {
    if (cameraRef) {
      setIsTakingPicture(true);
      setIsRecording(true);
      let video = await cameraRef.current.recordAsync({ maxDuration: 5 });
      setIsRecording(false);
      setVideo(video.uri);
    }
  };

  let stopVideo = () => {
    if (isRecording) {
      setIsRecording(false);
      cameraRef.current.stopRecording();
    }
  };

  let takePic = async () => {
    setIsTakingPicture(true);
    let savePicture = async (picture) => {
      // if (type === CameraType.front) {
      //   picture = await manipulateAsync(
      //     picture.uri,
      //     [{ rotate: 180 }, { flip: FlipType.Vertical }],
      //     { compress: 1, format: SaveFormat.PNG }
      //   );
      // }

      setPhoto(image.uri);
    };

    if (cameraRef) {
      // let newPhoto = cameraRef.current.takePictureAsync({
      //   onPictureSaved: savePicture,
      // });

      let image = await new Promise(async (resolve) => {
        await cameraRef.current.takePictureAsync({
          // skipProcessing: false,
          onPictureSaved: resolve,
        });
        cameraRef.current.pausePreview();
      });
      cameraRef.current.resumePreview();
      // image is available here
      setPhoto(image.uri);
    }
  };

  if (photo || video) {
    let postPic = async () => {
      //add logic to upload picture to db
      let postType = "VIDEO";
      let tempUrl = video;
      let storageDir = "videos";
      if (photo) {
        postType = "PICTURE";
        tempUrl = photo;
        storageDir = "images";
      }

      let filename = tempUrl.substring(
        tempUrl.lastIndexOf("/") + 1,
        tempUrl.length
      );

      const key = `${storageDir}/${filename}`;

      let uploadResult = storeFileInS3(tempUrl, key);

      setPhoto(undefined);
      setVideo(undefined);
      navigation.goBack();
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

    let discardPic = () => {
      setPhoto(undefined);
      setVideo(undefined);
      setIsTakingPicture(false);
      setDownloadedMedia(false);
    };

    let saveCaption = () => {
      setCaptionModalVisible(false);
    };

    return (
      <SafeAreaView style={styles.container}>
        {photo && <Image style={styles.preview} source={{ uri: photo }} />}
        {video && (
          <Video
            style={styles.preview}
            source={{
              uri: video,
            }}
            useNativeControls
            shouldPlay
            resizeMode="cover"
            isLooping
          />
        )}
        <Header
          absolute={true}
          leftIcon="close"
          leftOnPress={discardPic}
          iconColor="white"
        />

        <Modal
          animationType={"slide"}
          transparent={true}
          visible={captionModalVisible}
          onRequestClose={() => {
            setCaptionModalVisible(!captionModalVisible);
          }}
        >
          <View style={styles.centeredView}>
            <View style={styles.modalView}>
              <Text style={[styles.inputTextHover]}>Add Caption</Text>
              <TextInput
                multiline={true}
                style={[styles.box, styles.descriptionBox]}
                placeholder={"Write a caption for your post (Optional):  "}
                value={caption}
                onChangeText={setCaption}
              ></TextInput>
              <TouchableOpacity
                style={styles.finalButton}
                onPress={() => setCaptionModalVisible(false)}
              >
                <Text style={{ fontWeight: "bold" }} onPress={postPic}>
                  Post
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
        <View
          style={[
            styles.previewButtonContainer,
            { bottom: 70, justifyContent: "center" },
          ]}
        >
          <View
            style={{
              position: "absolute",
              flexDirection: "row",
            }}
          >
            <TouchableOpacity
              style={styles.previewActionButton}
              onPress={downloadMedia}
              disabled={downloadedMedia ? true : false}
            >
              {downloadingMedia ? (
                <ActivityIndicator />
              ) : downloadedMedia ? (
                <Icon name="checkmark" size={20} color="black" />
              ) : (
                <Icon name="download-outline" size={20} color="black" />
              )}
              <Text>
                {downloadingMedia
                  ? "Downloading"
                  : downloadedMedia
                    ? "Done"
                    : "Download"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.previewActionButton}
              onPress={discardPic}
            >
              <Icon name="camera-outline" size={20} color="black" />
              <Text>ReTake</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={[styles.previewButtonContainer, { padding: 10 }]}>
          <CustomButton
            text="Post"
            borderRadius={100}
            onPress={() => setCaptionModalVisible(true)}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <Camera style={styles.container} ref={cameraRef} ratio="16:9" type={type}>
      <Header
        absolute={true}
        leftIcon="arrow-back"
        leftOnPress={() => navigation.goBack()}
        iconColor="white"
      />
      <View style={styles.buttonContainer}>
        <View style={{ flexDirection: "row" }}>
          {isRecording ? (
            <View style={{ width: 55 }}></View>
          ) : (
            <View style={{ alignSelf: "center" }}>
              <TouchableOpacity
                style={styles.reverseButton}
                onPress={reverseCamera}
              >
                <Icon name="camera-reverse-outline" size={30} color="black" />
              </TouchableOpacity>
            </View>
          )}
          <View style={{ width: 5 }}></View>
          <View style={{ alignSelf: "center" }}>
            <Pressable
              onPress={
                pictureMode ? takePic : isRecording ? stopVideo : takeVideo
              }
            >
              <View
                style={[
                  styles.captureButton,
                  !pictureMode
                    ? { borderColor: "red" }
                    : { borderColor: "gray" },
                  isTakingPicture
                    ? {
                      backgroundColor: "rgba(52, 52, 52, 0.4)",
                    }
                    : {},
                ]}
              ></View>
            </Pressable>
          </View>
          <View style={{ width: 55 }}></View>
        </View>
        <View
          style={{
            flexDirection: "row",
            marginTop: 5,
            backgroundColor: "black",
            borderRadius: 200,
          }}
        >
          <Pressable onPress={() => setPictureMode(true)}>
            <Text
              style={[
                {
                  fontSize: 18,
                  color: "white",
                  borderRadius: 200,
                  paddingVertical: 10,
                  paddingHorizontal: 10,
                },
                pictureMode
                  ? { backgroundColor: global.primaryColor, color: "black" }
                  : {},
              ]}
            >
              Camera
            </Text>
          </Pressable>
          <Pressable onPress={() => setPictureMode(false)}>
            <Text
              style={[
                {
                  fontSize: 18,
                  color: "white",
                  borderRadius: 200,
                  paddingVertical: 10,
                  paddingHorizontal: 10,
                },
                !pictureMode
                  ? { backgroundColor: global.primaryColor, color: "black" }
                  : {},
              ]}
            >
              Video
            </Text>
          </Pressable>
        </View>
      </View>
    </Camera>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  buttonContainer: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    padding: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  previewButtonContainer: {
    position: "absolute",
    bottom: 0,
    flexDirection: "row",
    width: "100%",
    padding: 20,
    alignItems: "center",
  },
  preview: {
    alignSelf: "stretch",
    flex: 1,
  },
  captureButton: {
    width: 70,
    height: 70,
    bottom: 0,
    borderRadius: 50,
    backgroundColor: "#fff",
    borderWidth: 2,
  },
  reverseButton: {
    width: 50,
    height: 50,
    bottom: 0,
    borderRadius: 50,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  previewActionButton: {
    backgroundColor: "gray",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 100,
    flexDirection: "row",
    alignItems: "center",
    marginRight: 5,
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
  descriptionBox: {
    textAlignVertical: "top",
    height: 100,
  },
  inputTextHover: {
    marginVertical: 5,
    color: "black",
    fontWeight: "bold",
    alignSelf: "stretch",
  },
});

export default PostScreen;
