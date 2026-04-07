import React from "react";
import {
  StyleSheet,
  TextInput,
  View,
  Keyboard,
  Button,
  Text,
  FlatList,
  TouchableOpacity,
} from "react-native";
import IonIcons from "react-native-vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/core";
import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import { SafeAreaView } from "react-native-safe-area-context";
import { GooglePlacesAutocomplete } from "react-native-google-places-autocomplete";
import Header from '../../components/Header';
import UserListItem from "../../components/UserListItem";
import SmallButton from "../../components/SmallButton";

const LocationSearchScreen = (props) => {
  const navigation = useNavigation();
  const Tab = createMaterialTopTabNavigator();

  return (
     <SafeAreaView style={{backgroundcolor: "#D7D8D7"}}>
      <Header
        leftIcon="arrow-back"
        title={"Search Location"}
        bigFont={true}
        bgColor="#D7D8D7"
        leftOnPress={() => navigation.goBack()}
      />
      <View style={styles.container}>
      <GooglePlacesAutocomplete
        minLength={3}
        // suppressDefaultStyles={true}
        // enablePoweredByContainer={false}
        returnKeyType={"done"}
        placeholder='Search location'
        // currentLocation={true}
        // currentLocationLabel='Current location'
        onPress={(data, details = null) => {
          // 'details' is provided when fetchDetails = true
          //lat and lng come from data
          navigation.navigate({
              name: props.route.params.LocationReason=="Promote"? "PromoteEvent" : "Businesses",
              params: {location: data.description, latitude: details.geometry.location.lat, longitude: details.geometry.location.lng},
              merge: true,
            });
          
        }}
        fetchDetails
        keepResultsAfterBlur={true}
        keyboardShouldPersistTaps={'always'}
        styles={{
          row: {
            // borderRadius: 10,
            // https://www.npmjs.com/package/react-native-google-places-autocomplete
          },
          textInput: styles.textInput,
        }}
        query={{
          key: '***REMOVED***',
          language: 'en',
        }}
        // suppressDefaultStyles
        //lat and lng
        renderRow={(item, index) => 
          <View style={styles.row} key={index}>
            <IonIcons name={"location-outline"} style={styles.iconContainer}/>
            <Text style={styles.locationText}>{item.description}</Text>
          </View>
        }
      />
    </View>
 </SafeAreaView>

  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    height: '100%',
  },
  textInput: {
    fontSize: 20,
  },
  row: {
    alignItems: 'center',
    paddingVertical: 10,
    flexDirection: 'row',
  },
  iconContainer: {
    paddingRight: 10,
  },
});

export default LocationSearchScreen;