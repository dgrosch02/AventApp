import React, { useState } from "react";
import { View, Text, Button } from "react-native";
import SmallButton from "../../components/SmallButton";

class ErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, errorInrfo) {
    console.warn("An error occurred:", error);
  }

  handleReload = () => {
    // This function will be called when the user clicks the reload button
    this.setState({
      error: null,
    });
  };

  render() {
    const { error } = this.state;

    const { children, fallback } = this.props;
    if (error) {
      return fallback ? (
        fallback
      ) : (
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <Text
            style={{ fontSize: 18, fontWeight: "bold", textAlign: "center" }}
          >
            Oops! Something went wrong.
          </Text>
          <Text style={{ marginVertical: 10 }}>Please try again later.</Text>
          <SmallButton text="Reload" onPress={this.handleReload} />
        </View>
      );
    }

    return children;
  }
}

export default ErrorBoundary;
