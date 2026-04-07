import { View, TextInput, StyleSheet, Text } from 'react-native'
import React from 'react'
import { Controller } from 'react-hook-form'

const CustomInput = ({control, name, rules={}, placeholder, secureTextEntry, signIn=false}) => {

  return (
      <Controller
          control={control}
          name={name}
          rules={rules}
          render={({field: {value, onChange, onBlur}, fieldState: {error}}) => (
            <>
              <View style={[styles.container, {borderColor: error ? 'red' : '#e8e8e8'}]}>
                <TextInput
                    autoFocus={signIn ? true : false}
                    autoCapitalize='none'
                    autoCorrect={false}
                    value={value} 
                    onChangeText={onChange}
                    onBlur={onBlur}  
                    placeholder={placeholder}
                    style={styles.input}
                    secureTextEntry={secureTextEntry}
                />
              </View>
              {error && (
                <Text style={ {color:'red', alignSelf: 'stretch'} }>{error.message || 'Error'}</Text>
              )}
            </>
          )}
      />
  )
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: 'white',
        width: '100%',
        height: 50,
        borderColor: '#e8e8e8',
        borderWidth: 1,
        borderRadius: 15,
        paddingTop: 0,
        paddingBottom: 0,
        paddingHorizontal: 10,
        marginVertical: 5,
        textAlignVertical: 'middle',
        shadowOffset: {
          width: 0,
          height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3,
        elevation: 4,
    },
    input: {
      flex: 1,
      fontSize: 16,
      justifyContent: 'flex-start',

    },
})

export default CustomInput