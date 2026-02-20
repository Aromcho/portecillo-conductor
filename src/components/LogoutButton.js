import { logout } from '../utils/auth';
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export default function LogoutButton({ navigation }) {
  return (
    <TouchableOpacity style={styles.button} onPress={() => logout(navigation)}>
      <Text style={styles.text}>Cerrar sesión</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#bb72ce',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    marginTop: 24,
  },
  text: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
