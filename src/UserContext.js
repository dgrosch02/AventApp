import React, { createContext, useContext, useState, useEffect } from 'react';
import { API, Auth } from "aws-amplify";
import * as SecureStore from 'expo-secure-store'

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [userCon, setUserCon] = useState(null);

  const updateUserCon = async (newUser) => {
    await SecureStore.setItemAsync('user', JSON.stringify(newUser))
    setUserCon(newUser);
  };

  const logoutUserCon = async (userInfo) => {
    await SecureStore.deleteItemAsync('user');
    let userInfoNone={user: "none"}
    setUserCon(userInfoNone)
  }

  useEffect(() => {
    // Check for user info when the app loads
    const checkUser = async () => {
      const storedUser = await SecureStore.getItemAsync('user');
      if (storedUser) {
        let userInfo = JSON.parse(storedUser)
        if(userInfo.email!=null){
          const userResult = await API.get("aventapi", "/aventapi/getUser", {
            queryStringParameters: {
                email: userInfo.email,
            },
          });
          if(userResult.data.length>0){
            await SecureStore.setItemAsync('user', JSON.stringify(userResult.data[0]))
            setUserCon(userResult.data[0]);
          }
          else{
            let userInfo={user: "none"}
            setUserCon(userInfo)
          }
        }
        else{
          const userResult = await API.get("aventapi", "/aventapi/getUserByPhoneNum", {
            queryStringParameters: {
                phone_num: userInfo.phone_num,
            },
          });
          if(userResult.data.length>0){
            await SecureStore.setItemAsync('user', JSON.stringify(userResult.data[0]))
            setUserCon(userResult.data[0]);
          }
          else{
            let userInfo={user: "none"}
            setUserCon(userInfo)
          }
        }        
      }
      else{
        let userInfo={user: "none"}
        setUserCon(userInfo)
      }
    };

    checkUser();
  }, []);



  return (
    <UserContext.Provider value={{ userCon, updateUserCon, logoutUserCon }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUserCon = () => {
  return useContext(UserContext);
};