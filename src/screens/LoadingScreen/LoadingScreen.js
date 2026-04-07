import React, {useState} from 'react';
import { View, Image, StyleSheet, useWindowDimensions} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import LogoAvent from '../../../assets/aventIconTrans.png';
import { SafeAreaView } from "react-native-safe-area-context";


const LoadingScreen = () => {

    const {height} = useWindowDimensions();

    return (
        <View style={styles.root}>
                <Image source={LogoAvent} style={[styles.logo, {height: height*0.25}]} resizeMode="contain"/>
        </View>
    )
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        backgroundColor: '#FFDF47'
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color:'black',
        margin: 10,
    },
    logo: {
        justifyContent: 'center',
        height: 175,
        width: 175
    }
});
export default LoadingScreen