import React from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../constants/theme';

export default function GradientButton({ text, onPress, disabled = false, style }) {
  return (
    <TouchableOpacity 
      onPress={onPress} 
      style={[styles.container, style]} 
      disabled={disabled}
    >
      <LinearGradient
        colors={COLORS.ctaGradient}
        start={[0, 0]}
        end={[1, 1]}
        style={styles.gradient}
      >
        <Text style={styles.text}>{text}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  gradient: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 16,
  },
  text: {
    color: '#fff',
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 15,
  },
});
