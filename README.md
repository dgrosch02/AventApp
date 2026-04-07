# Avent CLI

Switched from Expo to CLI

## Packages/Dependencies/Tools  
## React Native CLI Download:  
&ensp;* https://reactnative.dev/docs/environment-setup  
&ensp;* This tutorial will tell you to download a lot of the dependencies you need (Node, Watchman, etc)  

### Android Studio   
&ensp;* I am using Hedghegod 2023.1.1  
&ensp;* Needed to setup android simulator  
### XCode  
&ensp;* Needed if testing for ios simulator  
&ensp;* Will need to get a signing certificate for Avent Technologies in order to build/test on iOS  
&ensp;* Make sure you get added to the apple development group (Reach out to Darius)  
    
### MySQLWorkbench (or any other software you want to use to view the database)  
&ensp;* Reach out to Mike or Darius to get credentials for accessing the database  
  
### AWS  
&ensp;* Access to AWS  
 &ensp; Reach out to Mike or Darius to get access to these  
&ensp;* Amplify  
  &ensp; https://docs.amplify.aws/javascript/tools/cli/start/set-up-cli/  
 &ensp; Will need to setup amplify on your local machine  

  
## Clone this project and get it setup on your favorite IDE   
  &ensp;npm install  
### ios:    
&ensp;* pod install  
&ensp;* open Avent.xcworkspace (this opens it up on xcode)  
&ensp;* Will need to open it up on xcode and add signing capabilities  
&ensp;* At the top of XCode select device to run on  
  ### android:      
&ensp;Java --version (I am on: 11.0.2)  
    &ensp;Versioning (did you know)  
    &ensp;Java 1-8 had it versioned jdk 1.x where x was the actual version number  
    &ensp;Java 9 and upwards removed the "1." and just has the version number    
&ensp;Have jenv installed (You don't need to do this but I think it helps)  
    &ensp;Java global (lobal) 11.0.17 - swithces the global java version on your machine to the one you select  
    &ensp;Java versions to see the list of java available  
    &ensp;May have to directly update ~/.java-version file to the version number you want  
  
      
  
  ## Starting 
&ensp;Clicking build in the Xcode or Android studio console should start up a local server and build onto the device  
&ensp;If you want to run everything from your terminal/ide:  
  &ensp;Npx react-native start  
  &ensp;Npx react-native run-ios  
    



## Deploying on App Store: 
&ensp;https://reactnative.dev/docs/publishing-to-app-store#:~:text=You%20can%20also%20use%20the,follow%20along%20with%20this%20guide.

  
 
