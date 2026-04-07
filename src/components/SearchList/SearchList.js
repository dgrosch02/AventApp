import { View, Text, Image, TouchableOpacity } from "react-native";

const UserListItem = (props) => {
  if (props.route.searchPhrase === "") {
    return <Item name={item.name} details={item.details} />;
  }
  // filter of the name
  if (props.route.item.name.toUpperCase().includes(searchPhrase.toUpperCase().trim().replace(/\s/g, ""))) {
    return <Item name={item.name} details={item.details} />;
  }
  // filter of the description
  if (props.route.item.details.toUpperCase().includes(searchPhrase.toUpperCase().trim().replace(/\s/g, ""))) {
    return <Item name={item.name} details={item.details} />;
  }
};

export default UserListItem;
