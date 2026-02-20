import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, Image } from 'react-native';
import axios from 'axios';
import { API_URL } from '../constants/api';

const vehicleTypes = [
  { key: 'mini', label: 'Mini', image: require('../../assets/van/van-uno.png') },
  { key: 'medium', label: 'Mediana', image: require('../../assets/van/van-dos.png') },
  { key: 'large', label: 'Grande', image: require('../../assets/van/van-tres.png') },
];

export default function RegisterScreen({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [vehicleType, setVehicleType] = useState('medium');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name || !email || !password || !vehicleType) {
      Alert.alert('Error', 'Por favor completa todos los campos obligatorios');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API_URL}/auth/register-driver`, { 
        name, 
        email, 
        phone, 
        password,
        vehicle: vehicleType
      });
      Alert.alert('Registro exitoso', 'Ahora puedes iniciar sesión.');
      navigation.replace('Login');
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Error al registrarse');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.title}>Registro de Conductor</Text>
      
      <TextInput
        style={styles.input}
        placeholder="Nombre completo *"
        value={name}
        onChangeText={setName}
        placeholderTextColor="#aaa"
      />
      <TextInput
        style={styles.input}
        placeholder="Email *"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        placeholderTextColor="#aaa"
      />
      <TextInput
        style={styles.input}
        placeholder="Teléfono"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        placeholderTextColor="#aaa"
      />
      
      <Text style={styles.label}>Tipo de vehículo *</Text>
      <View style={styles.vehicleContainer}>
        {vehicleTypes.map((vehicle) => (
          <TouchableOpacity
            key={vehicle.key}
            style={[
              styles.vehicleCard,
              vehicleType === vehicle.key && styles.vehicleCardSelected
            ]}
            onPress={() => setVehicleType(vehicle.key)}
          >
            <View style={styles.imageContainer}>
              <Image 
                source={vehicle.image} 
                style={[
                  styles.vehicleImage,
                  vehicle.key === 'mini' && styles.vehicleImageSmall,
                  vehicle.key === 'large' && styles.vehicleImageLarge
                ]} 
                resizeMode="contain" 
              />
            </View>
            <Text style={[
              styles.vehicleLabel,
              vehicleType === vehicle.key && styles.vehicleLabelSelected
            ]}>
              {vehicle.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      
      <TextInput
        style={styles.input}
        placeholder="Contraseña *"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholderTextColor="#aaa"
      />
      
      <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Registrando...' : 'Registrarme'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={styles.link}>¿Ya tienes cuenta? Inicia sesión</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  contentContainer: {
    padding: 32,
    paddingTop: 60,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#20B2AA',
    marginBottom: 24,
    textAlign: 'center',
  },
  label: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 8,
  },
  input: {
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    fontSize: 16,
    color: '#333',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  vehicleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 10,
  },
  vehicleCard: {
    flex: 1,
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e0e0e0',
  },
  vehicleCardSelected: {
    backgroundColor: '#fff5f0',
    borderColor: '#20B2AA',
  },
  imageContainer: {
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  vehicleImage: {
    width: 50,
    height: 50,
  },
  vehicleImageSmall: {
    width: 40,
    height: 40,
  },
  vehicleImageLarge: {
    width: 60,
    height: 60,
  },
  vehicleLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  vehicleLabelSelected: {
    color: '#20B2AA',
    fontWeight: 'bold',
  },
  button: {
    backgroundColor: '#20B2AA',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  link: {
    color: '#20B2AA',
    textAlign: 'center',
    marginTop: 18,
    fontSize: 15,
  },
});
