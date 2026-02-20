import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../constants/api';

export default function HistoryScreen() {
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

  useEffect(() => {
    if (!driverId) return;
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`${API_URL}/orders`);
        // Solo portes completados o cancelados del conductor
        const driverOrders = res.data.filter(o => {
          const isDriverOrder = o.driver === driverId || (o.driver && o.driver._id === driverId);
          const isCompleted = ['completed', 'cancelled'].includes(o.status);
          return isDriverOrder && isCompleted;
        });
        // Ordenar por fecha más reciente primero
        driverOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setOrders(driverOrders);
      } catch {
        setOrders([]);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [driverId]);

  const getStatusText = (status) => {
    return status === 'completed' ? '✅ Completado' : '❌ Cancelado';
  };

  if (loading) return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#20B2AA" />
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Historial de Portes</Text>
      <FlatList
        data={orders}
        keyExtractor={item => item._id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.vehicleType || 'medium'}</Text>
              </View>
              <Text style={styles.price}>€{item.price || '0'}</Text>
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

            <View style={styles.footer}>
              <Text style={styles.status}>{getStatusText(item.status)}</Text>
              <Text style={styles.date}>
                {new Date(item.createdAt).toLocaleDateString('es-ES', { 
                  day: '2-digit', 
                  month: '2-digit', 
                  year: 'numeric' 
                })}
              </Text>
            </View>
          </View>
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyText}>No hay portes en el historial</Text>
            <Text style={styles.emptySubtext}>Los portes completados o cancelados aparecerán aquí</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  title: { 
    fontSize: 26, 
    fontWeight: 'bold', 
    color: '#20B2AA', 
    marginBottom: 16,
    marginTop: 50,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  card: { 
    backgroundColor: '#fff', 
    borderRadius: 16, 
    padding: 20, 
    marginBottom: 16, 
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  cardHeader: {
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
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  status: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  date: {
    fontSize: 13,
    color: '#888',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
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
  },
});
