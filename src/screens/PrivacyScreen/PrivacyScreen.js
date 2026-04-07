import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
} from "react-native";
import React, { useState, useEffect } from "react";
import Header from "../../components/Header";
import { useNavigation } from "@react-navigation/core";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";


const PrivacyScreen = (props) => {
  const navigation = useNavigation();
  const eventId = props.route.params?.eventId;
  const currentUserId = global.currentUserId;
  const currentUser = global.currentUser;
  const spaces = "   ";

  return (
    <SafeAreaView style={{ backgroundColor: "white", alignContent: "center", alignSelf: "center" }}>
      <Header leftIcon="arrow-back" leftOnPress={() => navigation.goBack()} />
      <ScrollView
        style={{ backgroundColor: "white" }}
        contentContainerStyle={{ paddingBottom: 50 }}
        showsVerticalScrollIndicator={false}
        horizontal={false}

      >
        <View style={{ backgroundColor: "white", width: "95%", alignSelf: "center" }}>
          <Text style={[styles.headers, { fontSize: 25 }]}>
            Privacy Policy {"\n"}
          </Text>
          <Text>
            {spaces}AVENT TECHNOLOGIES LLC built the Avent - Happy Hour Locator app as a Free app. This SERVICE is provided by AVENT TECHNOLOGIES LLC at no cost and is intended for use as is. {"\n"}
            {spaces}This page is used to inform visitors regarding our policies with the collection, use, and disclosure of Personal Information if anyone decided to use our Service.{"\n"}
            {spaces}If you choose to use our Service, then you agree to the collection and use of information in relation to this policy. The Personal Information that we collect is used for providing and improving the Service. We will not use or share your information with anyone except as described in this Privacy Policy.{"\n"}
            {spaces}The terms used in this Privacy Policy have the same meanings as in our Terms and Conditions, which are accessible at Avent - Happy Hour Locator unless otherwise defined in this Privacy Policy.

          </Text>

          <Text style={styles.headers}>
            {"\n"}
            Information Collection and Use
          </Text>
          <Text>
            {spaces}For a better experience, while using our Service, we may require you to provide us with certain personally identifiable information, including but not limited to name, username, password, email. The information that we request will be retained by us and used as described in this privacy policy. {"\n"}
            {spaces}The app does use third-party services that may collect information used to identify you. {"\n"}
            {spaces}Link to the privacy policy of third-party service providers used by the app {"\n"}

          </Text>
          <View>
            <TouchableOpacity onPress={() => Linking.openURL("https://policies.google.com/terms")}>
              <Text style={styles.link}>
                - Google Play Services
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => Linking.openURL("https://firebase.google.com/terms/analytics")}>
              <Text style={styles.link}>
                - Google Analytics for Firebase
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => Linking.openURL("https://expo.dev/terms")}>
              <Text style={styles.link}>
                - Expo {"\n"}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.headers}>
            Log Data
          </Text>
          <Text>
            {spaces}We want to inform you that whenever you use our Service, in a case of an error in the app we collect data and information (through third-party products) on your phone called Log Data. This Log Data may include information such as your device Internet Protocol (“IP”) address, device name, operating system version, the configuration of the app when utilizing our Service, the time and date of your use of the Service, and other statistics.
          </Text>
          <Text style={styles.headers}>
            {"\n"}Cookies
          </Text>
          <Text>
            {spaces}Cookies are files with a small amount of data that are commonly used as anonymous unique identifiers. These are sent to your browser from the websites that you visit and are stored on your device's internal memory.{"\n"}
            {spaces}This Service does not use these “cookies” explicitly. However, the app may use third-party code and libraries that use “cookies” to collect information and improve their services. You have the option to either accept or refuse these cookies and know when a cookie is being sent to your device. If you choose to refuse our cookies, you may not be able to use some portions of this Service.{"\n"}
          </Text>
          <Text style={styles.headers}>
            {"\n"}Service Providers
          </Text>
          <Text>
            {spaces}We may employ third-party companies and individuals due to the following reasons:{"\n"} {"\n"}
            {spaces}-To facilitate our Service;{"\n"}
            {spaces}-To provide the Service on our behalf;{"\n"}
            {spaces}-To perform Service-related services; or{"\n"}
            {spaces}-To assist us in analyzing how our Service is used.{"\n"} {"\n"}
            {spaces}We want to inform users of this Service that these third parties have access to their Personal Information. The reason is to perform the tasks assigned to them on our behalf. However, they are obligated not to disclose or use the information for any other purpose. {"\n"}
          </Text>

          <Text style={styles.headers}>
            {"\n"}Security
          </Text>
          <Text>
            {spaces}We value your trust in providing us your Personal Information, thus we are striving to use commercially acceptable means of protecting it. But remember that no method of transmission over the internet, or method of electronic storage is 100% secure and reliable, and we cannot guarantee its absolute security.
          </Text>
          <Text style={styles.headers}>
            {"\n"}Links to Other Sites
          </Text>
          <Text>
            {spaces}This Service may contain links to other sites. If you click on a third-party link, you will be directed to that site. Note that these external sites are not operated by us. Therefore, we strongly advise you to review the Privacy Policy of these websites. We have no control over and assume no responsibility for the content, privacy policies, or practices of any third-party sites or services.
          </Text>
          <Text style={styles.headers}>
            {"\n"}Children’s Privacy
          </Text>
          <Text>
            {spaces}These Services do not address anyone under the age of 13. We do not knowingly collect personally identifiable information from children under 13 years of age. In the case we discover that a child under 13 has provided us with personal information, we immediately delete this from our servers. If you are a parent or guardian and you are aware that your child has provided us with personal information, please contact us so that we will be able to do the necessary actions.
          </Text>
          <Text style={styles.headers}>
            {"\n"}Changes to This Privacy Policy
          </Text>
          <Text>
            {spaces}We may update our Privacy Policy from time to time. Thus, you are advised to review this page periodically for any changes. We will notify you of any changes by posting the new Privacy Policy on this page. This policy is effective as of 2023-04-28
          </Text>
          <View>
            <Text style={styles.headers}>
              {"\n"}Contact Us
            </Text>
            <Text>
              If you have any questions or suggestions about our Privacy Policy, do not hesitate to contact us at customer-support@aventonline.com.
              This privacy policy page was created at <TouchableOpacity onPress={() => Linking.openURL("https://www.privacypolicytemplate.net/")}><Text style={styles.link}>privacypolicytemplate.net</Text></TouchableOpacity> and modified/generated by
              <TouchableOpacity onPress={() => Linking.openURL("https://app-privacy-policy-generator.nisrulz.com/")}><Text style={styles.link}> App Privacy Policy Generator</Text></TouchableOpacity>
            </Text>
          </View>
        </View>
        <View style={{ width: "100%", marginVertical: 10 }}>
          <TouchableOpacity
            style={styles.finalButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={{ fontWeight: "bold" }}>Done</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>


    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  headers: {
    fontWeight: "bold",
    alignContent: "center",
    alignSelf: "center",
    fontSize: 20,
  },
  smallHeader: {
    fontWeight: "bold",
    alignContent: "center",
    fontSize: 15
  },
  finalButton: {
    backgroundColor: global.primaryColor,
    width: "75%",
    height: 50,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    marginTop: 10,
  },
  link: {
    color: "blue",
  },
});

export default PrivacyScreen;
