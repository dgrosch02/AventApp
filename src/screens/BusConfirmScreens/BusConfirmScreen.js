import React, {useState} from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  Alert,
  useWindowDimensions,
} from 'react-native';
import Logo from '../../../assets/images/walkingLogo.png';
import CustomInput from '../../components/CustomInput';
import CustomButton from '../../components/CustomButton';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import {useNavigation} from '@react-navigation/core';
import {useForm} from 'react-hook-form';
import {useRoute} from '@react-navigation/native';

const BusConfirmScreen = () => {
  const {height} = useWindowDimensions();
  const route = useRoute();
  const {
    control,
    handleSubmit,
    formState: {errors},
    watch,
  } = useForm({defaultValues: {username: route?.params?.username}});

  const watchUser = watch('username');

  const navigation = useNavigation();

  const onFinishPressed = async data => {
    try {
      navigation.navigate('SignIn');
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  return (
    <KeyboardAwareScrollView style={{backgroundColor: '#FFDF47'}} keyboardShouldPersistTaps='handled'>
      <View style={styles.root}>
        <Image
          source={Logo}
          style={[styles.logo, {height: height * 0.3}, styles.root]}
          resizeMode="contain"
        />
        <Text style={styles.title}>Avent Business</Text>
        <Text style={[styles.text]}>
          Register for a business account to promote events you are having
        </Text>
        <Text style={[styles.text, {fontWeight: 'bold'}]}>
          Thank you for submitting an Avent business account! Your submission is
          currently under review. If you have any questions about our review
          process please contact mdonahue@aventonline.com
        </Text>

        <CustomButton onPress={handleSubmit(onFinishPressed)} text="Finish" />
      </View>
    </KeyboardAwareScrollView>
  );
};

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    padding: 20,
  },

  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#051C60',
    margin: 10,
  },
  text: {
    marginVertical: 10,
    textAlign: 'center',
  },
  link: {
    color: '#FDB075',
  },
});
export default BusConfirmScreen;
