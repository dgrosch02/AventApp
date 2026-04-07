import { View, Text, TouchableOpacity } from "react-native";
import React, { useState } from "react";

const Reaction = ({ num, hasReacted = false, emoji, onPress }) => {
  return num != 0 ? (
    <TouchableOpacity
      // onPress={userReacted ? decrementReactions : incrementReactions}
      onPress={onPress}
      style={[
        { borderRadius: 5, borderWidth: 1, marginLeft: 3 },
        hasReacted
          ? {
              borderColor: "#F9FE19",
              borderWidth: 3,
              backgroundColor: "#fafad2",
            }
          : { borderColor: "black" },
      ]}
    >
      <Text
        style={[
          {
            fontSize: 20,
            color: "black",
            paddingHorizontal: 5,
          },
        ]}
      >
        {num} {emoji}
      </Text>
    </TouchableOpacity>
  ) : (
    <></>
  );
};

export default Reaction;
