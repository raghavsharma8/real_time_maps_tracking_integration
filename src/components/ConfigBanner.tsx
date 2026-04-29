import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

type Props = {
  messages: string[];
};

export function ConfigBanner({messages}: Props) {
  return (
    <View style={styles.container}>
      {messages.map(message => (
        <Text key={message} style={styles.message}>
          {message}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFF4E5',
    borderBottomColor: '#F2C46D',
    borderBottomWidth: 1,
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  message: {
    color: '#7A5210',
    fontSize: 12,
    lineHeight: 18,
  },
});
