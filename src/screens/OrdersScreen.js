import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import io from 'socket.io-client';
import axios from 'axios';
import { API_URL, SOCKET_URL } from '../constants/api';
import { COLORS } from '../constants/theme';


export default function OrdersScreen() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [driverId, setDriverId] = useState(null);

  useEffect(() => {
    const fetchDriver = async () => {
      const id = await AsyncStorage.getItem('driverId');
      setDriverId(id);
    };
    fetchDriver();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/orders`);
      // Solo portes sin driver asignado
      setOrders(res.data.filter(o => !o.driver));
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!driverId) return;
    const socket = io(SOCKET_URL);
    socket.on('new-porte', (order) => {
      setOrders((prev) => [order, ...prev]);
    });
    fetchOrders();
    return () => socket.disconnect();
  }, [driverId]);

  const handleAccept = async (orderId) => {
    try {
      await axios.put(`${API_URL}/orders/${orderId}`, { driver: driverId, status: 'accepted' });
      setOrders((prev) => prev.filter(o => o._id !== orderId));
      Alert.alert('Porte aceptado', 'Has aceptado el porte.');
    } catch {
      Alert.alert('Error', 'No se pudo aceptar el porte.');
    }
  };

  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} color="#20B2AA" />;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Solicitudes de Portes</Text>
      <FlatList
        data={orders}
        keyExtractor={item => item._id}
        renderItem={({ item }) => (
          <View style={styles.cardWrapper}>
            <LinearGradient
              colors={COLORS.ctaGradient}
              start={[0, 0]}
              end={[1, 1]}
              style={styles.cardGradient}
            >
              <View style={styles.card}>
                <View style={styles.header}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.vehicleType || 'medium'}</Text>
              </View>
              <Text style={styles.price}>€{item.price}</Text>
            </View>
            
            <View style={styles.locationContainer}>
              <View style={styles.locationRow}>
                <View style={styles.iconCircle}>
                  <Text style={styles.icon}>📍</Text>
                </View>
                <View style={styles.locationText}>
                  <Text style={styles.label}>Origen</Text>
                  <Text style={styles.address}>{item.pickupAddress}</Text>
                </View>
              </View>
              
              <View style={styles.divider} />
              
              <View style={styles.locationRow}>
                <View style={styles.iconCircle}>
                  <Text style={styles.icon}>🎯</Text>
                </View>
                <View style={styles.locationText}>
                  <Text style={styles.label}>Destino</Text>
                  <Text style={styles.address}>{item.deliveryAddress}</Text>
                </View>
              </View>
            </View>

            {item.notes && (
              <View style={styles.notesContainer}>
                <Text style={styles.notesLabel}>Notas:</Text>
                <Text style={styles.notes}>{item.notes}</Text>
              </View>
            )}
            
                <TouchableOpacity style={styles.acceptBtn} onPress={() => handleAccept(item._id)}>
                  <Text style={styles.acceptText}>Aceptar Porte</Text>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📦</Text>
            <Text style={styles.emptyText}>No hay solicitudes pendientes</Text>
            <Text style={styles.emptySubtext}>Te notificaremos cuando haya nuevos portes disponibles</Text>
            <TouchableOpacity style={styles.refreshBtn} onPress={fetchOrders}>
              <Ionicons name="refresh" size={24} color="#fff" />
              <Text style={styles.refreshText}>Actualizar</Text>
            </TouchableOpacity>
          </View>
        }
        contentContainerStyle={orders.length === 0 && styles.emptyList}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f5f5f5', 
    padding: 16,
    paddingTop: 50,
  },
  title: { 
    fontSize: 26, 
    fontWeight: 'bold', 
    color: '#20B2AA', 
    marginBottom: 20, 
    textAlign: 'center' 
  },
  cardWrapper: {
    borderRadius: 16,
    marginBottom: 16,
    padding: 2,
  },
  cardGradient: {
    borderRadius: 16,
    padding: 2,
  },
  card: { 
    backgroundColor: '#fff', 
    borderRadius: 14, 
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  badge: {
    backgroundColor: '#fff5f0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    color: '#20B2AA',
    fontWeight: '600',
    fontSize: 12,
    textTransform: 'capitalize',
  },
  price: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#20B2AA',
  },
  locationContainer: {
    marginBottom: 16,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f8f8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  icon: {
    fontSize: 20,
  },
  locationText: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
    fontWeight: '600',
  },
  address: {
    fontSize: 15,
    color: '#333',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: 12,
    marginLeft: 52,
  },
  notesContainer: {
    backgroundColor: '#f8f8f8',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  notesLabel: {
    fontSize: 12,
    color: '#888',
    fontWeight: '600',
    marginBottom: 4,
  },
  notes: {
    fontSize: 14,
    color: '#555',
  },
  acceptBtn: { 
    backgroundColor: '#20B2AA', 
    borderRadius: 12, 
    padding: 16, 
    alignItems: 'center', 
    marginTop: 8 
  },
  acceptText: { 
    color: '#fff', 
    fontWeight: 'bold', 
    fontSize: 16 
  },
  emptyList: {
    flex: 1,
    justifyContent: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 60,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    paddingHorizontal: 40,
    marginBottom: 24,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#20B2AA',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  refreshText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
    marginLeft: 8,
  },
});
