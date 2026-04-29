import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';

import type {AppMode} from '../types/tracking';

type Props = {
  value: AppMode;
  onChange: (value: AppMode) => void;
};

const MODES: AppMode[] = ['delivery', 'customer'];

export function ModeSwitch({value, onChange}: Props) {
  return (
    <View style={styles.container}>
      {MODES.map(mode => {
        const selected = value === mode;

        return (
          <Pressable
            key={mode}
            onPress={() => onChange(mode)}
            style={[styles.option, selected && styles.optionSelected]}>
            <Text style={[styles.label, selected && styles.labelSelected]}>
              {mode === 'delivery' ? 'Delivery App' : 'Customer App'}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
    flexDirection: 'row',
    padding: 4,
  },
  option: {
    alignItems: 'center',
    borderRadius: 6,
    flex: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
  },
  optionSelected: {
    backgroundColor: '#FFFFFF',
  },
  label: {
    color: '#475467',
    fontSize: 14,
    fontWeight: '600',
  },
  labelSelected: {
    color: '#111827',
  },
});
