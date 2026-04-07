import {
  View,
  Text,
  Image,
  Dimensions,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import EvilIcon from 'react-native-vector-icons/EvilIcons';
import Reaction from '../../components/Reaction';
import UserListItem from '../../components/UserListItem';

import React, { useState } from 'react';

const PillTags = ({ tags, setTags }) => {
  const [daysSelected, setDaysSelected] = useState('');
  const [isActive, setIsActive] = useState(false);
  const tagSelect = index => {
    const alterTags = [...tags];
    if (alterTags[index].selected == 0) {
      alterTags[index].selected = 1;
    }
    // } else if(alterTags[index].selected == 1){

    //   for(let x=0; x<alterTags.length; x++){

    //     if(alterTags[x].selected==2 && x!=index){
    //       alterTags[index].selected = 0;
    //       break;
    //     }
    //   }


    // } 
    else {
      alterTags[index].selected = 0;
    }

    setTags(alterTags);
  };

  return (
    <View style={styles.pillArea}>
      {(tags).map((item, index) => (
        <TouchableOpacity
          key={index}
          style={[
            styles.pillStyle,
            {
              backgroundColor: (item.selected == 1 || item.selected == 2) ? global.primaryColor : '#EBEFF2',
              borderWidth: item.selected == 2 ? 3 : 0,
              padding: item.selected == 2 ? 12 : 15,
              padding: 15,
              marginHorizontal: 10,

            },
          ]} //, {backgroundColor: isActive ? "yellow" : "white"}]}
          onPress={() => {
            tagSelect(index);
          }}>
          <Text key={index} name={item.tag}>
            {item.tag}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  pillArea: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  pillStyle: {
    marginBottom: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 44 / 2,
  },
});

export default PillTags;
