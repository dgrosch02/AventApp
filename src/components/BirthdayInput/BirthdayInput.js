import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TouchableOpacity,
  TextInput
} from "react-native";
import React, {useState, useEffect} from 'react';
import { useForm, Controller } from 'react-hook-form';
import { TextInputMask } from 'react-native-masked-text';
import FontAwesome from "react-native-vector-icons/FontAwesome";

const BirthdayInput = ({ control, errorBirth }) => {
  // const [errorBirth, setErrorBirth] = useState(false)

  return (
    <View>
      <Text style={styles.inputTextHover}>Date of Birth</Text>
      <View style={{width:"80%", flexDirection: 'row'}}>
          <Controller
              control={control}
              name={"month"}
              style={styles.controllerStyle}
              // rules={rules}
              render={({field: {value, onChange, onBlur}}) => (
                  <>
                  <View style={[styles.birthContainer, {borderColor: errorBirth ? 'red' : '#e8e8e8', flex: 1}]}>
                      <TextInputMask
                          type={'only-numbers'}
                          autoFocus={true}
                          maxLength={2}
                          autoCapitalize='none'
                          textAlign={'center'}
                          autoCorrect={false}
                          value={value} 
                          onChangeText={onChange}
                          onBlur={onBlur}  
                          placeholder={"MM"}
                          style={styles.birthInput}
                      />
                  </View>
                  </>
              )}
          />
          <Controller
              control={control}
              name={"day"}
              // rules={rules}
              render={({field: {value, onChange, onBlur}}) => (
                  <>
                  <View style={[styles.birthContainer, {borderColor: errorBirth ? 'red' : '#e8e8e8', flex: 1}]}>
                      <TextInput
                        keyboardType="numeric"
                        // type={'only-numbers'}
                        maxLength={2}
                        autoCapitalize='none'
                        textAlign={'center'}
                        autoCorrect={false}
                        value={value} 
                        onChangeText={onChange}
                        onBlur={onBlur}  
                        placeholder={"DD"}
                        style={styles.birthInput}
                      />
                  </View>
                  </>
              )}
          />
          <Controller
              control={control}
              name={"year"}
              // rules={rules}
              render={({field: {value, onChange, onBlur}}) => (
                  <>
                  <View style={[styles.birthContainer, {borderColor: errorBirth ? 'red' : '#e8e8e8', flex: 2}]}>
                      <TextInputMask
                          type={'only-numbers'}
                          maxLength={4}
                          autoCapitalize='none'
                          textAlign={'center'}
                          autoCorrect={false}
                          value={value} 
                          onChangeText={onChange}
                          onBlur={onBlur}  
                          placeholder={"YYYY"}
                          style={styles.birthInput}
                      />
                  </View>
                  </>
              )}
          />
      </View>
      {errorBirth && (
          <Text style={ {color:'red', alignSelf: 'stretch', marginTop: 10, fontSize: 15} }>Only users 18+ can create an account</Text>
      )}
      <Text style={{paddingTop: 5}}>Why do we collect date of birth? To ensure all our users are 18+</Text>

  </View>
  );
};

const styles = StyleSheet.create({
  inputTextHover: {
    fontSize: 22,
    paddingVertical: 5,
    color: 'black',
    fontWeight: 'bold',
    alignSelf: 'stretch'
  },
  birthContainer: {
    backgroundColor: 'white',
    width: '20%',
    height: 50,
    borderColor: '#e8e8e8',
    borderWidth: 1,
    borderRadius: 15,
    marginHorizontal: 10,
    // marginVertical: 5,
    textAlignVertical: 'middle',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 4,
},
birthInput: {
    flex: 1,
    fontSize: 22,
    // justifyContent: 'center'
},
controllerStyle: {
    marginRight: 20,
}
});

export default BirthdayInput;
