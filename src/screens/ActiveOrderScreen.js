import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, ScrollView, Dimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import useDriverTracking from '../hooks/useDriverTracking';
import { API_URL } from '../constants/api';

const { width, height } = Dimensions.get('window');

export default function ActiveOrderScreen({ navigation }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [driverId, setDriverId] = useState(null);
  const [updating, setUpdating] = useState(false);
  
  const { 
    trackingData, 
    isConnected, 
    error, 
    startLocationTracking, 
    stopLocationTracking 
  } = useDriverTracking(order?._id);

  useEffect(() => {
    const fetchDriver = async () => {
      const id = await AsyncStorage.getItem('driverId');
      setDriverId(id);
    };
    fetchDriver();
  }, []);

  const fetchActiveOrder = async () => {
    if (!driverId) return;
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/orders?driverId=${driverId}`);
      
      const active = res.data.find(o => 
        (o.driver === driverId || (o.driver && o.driver._id === driverId)) && 
        !['completed', 'cancelled'].includes(o.status)
      );
      
      setOrder(active || null);
    } catch (err) {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!driverId) return;
    fetchActiveOrder();
    
    // Recargar cada 30 segundos para mantener datos actualizados
    const interval = setInterval(fetchActiveOrder, 30000);
    return () => clearInterval(interval);
  }, [driverId]);

  useEffect(() => {
    if (order && ['accepted', 'driver_on_way', 'in_progress'].includes(order.status)) {
      if (!trackingData.isTracking) {
        startLocationTracking();
      }
    } else {
      if (trackingData.isTracking) {
        stopLocationTracking();
      }
    }
  }, [order?.status, order?._id, trackingData.isTracking]);

  const updateStatus = async (newStatus) => {
    if (!order) return;
    setUpdating(true);
    try {
      await axios.put(`${API_URL}/orders/${order._id}/status`, { status: newStatus });
      setOrder({ ...order, status: newStatus });
      Alert.alert('✅ Actualizado', `Estado: ${newStatus}`);
    } catch (err) {
      Alert.alert('Error', 'No se pudo actualizar');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusInfo = (status) => {
    const map = {
      pending: { text: 'Pendiente', icon: 'time', color: '#FFA500' },
      accepted: { text: 'Aceptado', icon: 'checkmark-circle', color: '#4CAF50' },
      driver_on_way: { text: 'En camino al origen', icon: 'car', color: '#2196F3' },
      arrived_pickup: { text: 'Llegué al origen', icon: 'location', color: '#9C27B0' },
      in_progress: { text: 'En camino al destino', icon: 'navigate', color: '#FF5722' },
      arrived_delivery: { text: 'Llegué al destino', icon: 'flag', color: '#F44336' },
      completed: { text: 'Completado', icon: 'checkmark-done', color: '#4CAF50' },
    };
    return map[status] || map.pending;
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#20B2AA" />
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.center}>
        <Ionicons name="clipboard-outline" size={80} color="#ccc" />
        <Text style={styles.emptyTitle}>No tienes órdenes activas</Text>
        <TouchableOpacity style={styles.refreshBtn} onPress={fetchActiveOrder}>
          <Ionicons name="refresh" size={24} color="#fff" />
          <Text style={styles.refreshText}>Actualizar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const info = getStatusInfo(order.status);
  
  // Obtener coordenadas - manejar tanto formato anidado como plano
  const pickupCoords = order.pickupCoords || (order.latitude && order.longitude ? {
    latitude: order.latitude,
    longitude: order.longitude,
  } : null);

  const deliveryCoords = order.deliveryCoords || (order.deliveryLatitude && order.deliveryLongitude ? {
    latitude: order.deliveryLatitude,
    longitude: order.deliveryLongitude,
  } : null);

  // Validar que existan coordenadas
  if (!pickupCoords || !deliveryCoords) {
    return (
      <View style={styles.center}>
        <Ionicons name="map-outline" size={80} color="#ccc" />
        <Text style={styles.emptyTitle}>Error: Coordenadas no disponibles</Text>
        <Text style={styles.emptySubtitle}>Esta orden no tiene coordenadas guardadas</Text>
        <Text style={styles.debugText}>
          pickupCoords: {JSON.stringify(order.pickupCoords || order.latitude)}{'\n'}
          deliveryCoords: {JSON.stringify(order.deliveryCoords || order.deliveryLatitude)}{'\n'}
          Orden ID: {order._id}
        </Text>
        <Text style={styles.infoText}>
          Para que funcione correctamente, necesitas crear una nueva orden desde la app del usuario.
        </Text>
        <TouchableOpacity 
          style={styles.retryBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.retryBtnText}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const initialRegion = {
    latitude: (pickupCoords.latitude + deliveryCoords.latitude) / 2,
    longitude: (pickupCoords.longitude + deliveryCoords.longitude) / 2,
    latitudeDelta: Math.abs(pickupCoords.latitude - deliveryCoords.latitude) * 2.5 || 0.05,
    longitudeDelta: Math.abs(pickupCoords.longitude - deliveryCoords.longitude) * 2.5 || 0.05,
  };

  return (
    <View style={styles.container}>
      {/* Mapa - Reducido */}
      <MapView
        style={styles.map}
        initialRegion={initialRegion}
        showsUserLocation={true}
        showsMyLocationButton={false}
        followsUserLocation={trackingData.isTracking}
      >
        {/* Marcador de origen */}
        <Marker
          coordinate={pickupCoords}
          title="Origen"
          description={order.pickupAddress}
        >
          <View style={styles.originMarker}>
            <Ionicons name="location" size={24} color="#fff" />
          </View>
        </Marker>

        {/* Marcador de destino */}
        <Marker
          coordinate={deliveryCoords}
          title="Destino"
          description={order.deliveryAddress}
        >
          <View style={styles.destinationMarker}>
            <Ionicons name="flag" size={24} color="#fff" />
          </View>
        </Marker>

        {/* Línea de ruta */}
        <Polyline
          coordinates={[pickupCoords, deliveryCoords]}
          strokeColor="#20B2AA"
          strokeWidth={3}
          lineDashPattern={[10, 5]}
        />
      </MapView>

      {/* Estado y conexión - Sobre el mapa */}
      <View style={styles.statusBar}>
        <View style={[styles.statusBadge, { backgroundColor: info.color }]}>
          <Ionicons name={info.icon} size={14} color="#fff" />
          <Text style={styles.statusText}>{info.text}</Text>
        </View>
        <View style={styles.connectionIndicator}>
          <View style={[styles.dot, { backgroundColor: isConnected ? '#4CAF50' : '#f44336' }]} />
          <Text style={styles.connectionText}>
            {trackingData.isTracking ? 'GPS' : 'GPS off'}
          </Text>
        </View>
      </View>

      {/* Información compacta del pedido */}
      <View style={styles.content}>
        <View style={styles.compactCard}>
          {/* Direcciones */}
          <View style={styles.addressesRow}>
            <View style={styles.addressItem}>
              <View style={styles.addressIcon}>
                <Ionicons name="location" size={16} color="#4CAF50" />
              </View>
              <View style={styles.addressText}>
                <Text style={styles.addressLabel}>Origen</Text>
                <Text style={styles.addressValue} numberOfLines={1}>{order.pickupAddress}</Text>
              </View>
            </View>
            
            <View style={styles.addressItem}>
              <View style={styles.addressIcon}>
                <Ionicons name="flag" size={16} color="#f44336" />
              </View>
              <View style={styles.addressText}>
                <Text style={styles.addressLabel}>Destino</Text>
                <Text style={styles.addressValue} numberOfLines={1}>{order.deliveryAddress}</Text>
              </View>
            </View>
          </View>

          {/* Info rápida */}
          <View style={styles.quickInfo}>
            <View style={styles.quickInfoItem}>
              <Ionicons name="cash-outline" size={18} color="#20B2AA" />
              <Text style={styles.quickInfoValue}>€{order.price}</Text>
            </View>
            {order.distance && (
              <View style={styles.quickInfoItem}>
                <Ionicons name="navigate-outline" size={18} color="#2196F3" />
                <Text style={styles.quickInfoValue}>{order.distance} km</Text>
              </View>
            )}
            {order.notes && (
              <TouchableOpacity style={styles.quickInfoItem}>
                <Ionicons name="document-text-outline" size={18} color="#FF9800" />
                <Text style={styles.quickInfoValue}>Notas</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Botón de acción principal */}
        <View style={styles.actionContainer}>
          {order.status === 'accepted' && (
            <TouchableOpacity 
              style={[styles.actionBtn, { backgroundColor: '#2196F3' }]} 
              onPress={() => updateStatus('driver_on_way')}
              disabled={updating}
            >
              <Ionicons name="car" size={22} color="#fff" />
              <Text style={styles.actionBtnText}>Iniciar viaje</Text>
            </TouchableOpacity>
          )}
          {order.status === 'driver_on_way' && (
            <TouchableOpacity 
              style={[styles.actionBtn, { backgroundColor: '#4CAF50' }]} 
              onPress={() => updateStatus('arrived_pickup')}
              disabled={updating}
            >
              <Ionicons name="location" size={22} color="#fff" />
              <Text style={styles.actionBtnText}>Llegué al origen</Text>
            </TouchableOpacity>
          )}
          {order.status === 'arrived_pickup' && (
            <TouchableOpacity 
              style={[styles.actionBtn, { backgroundColor: '#FF9800' }]} 
              onPress={() => updateStatus('in_progress')}
              disabled={updating}
            >
              <Ionicons name="cube-outline" size={22} color="#fff" />
              <Text style={styles.actionBtnText}>Paquete recogido</Text>
            </TouchableOpacity>
          )}
          {order.status === 'in_progress' && (
            <TouchableOpacity 
              style={[styles.actionBtn, { backgroundColor: '#9C27B0' }]} 
              onPress={() => updateStatus('arrived_delivery')}
              disabled={updating}
            >
              <Ionicons name="flag" size={22} color="#fff" />
              <Text style={styles.actionBtnText}>Llegué al destino</Text>
            </TouchableOpacity>
          )}
          {order.status === 'arrived_delivery' && (
            <TouchableOpacity 
              style={[styles.actionBtn, { backgroundColor: '#4CAF50' }]} 
              onPress={() => updateStatus('completed')}
              disabled={updating}
            >
              <Ionicons name="checkmark-done-circle" size={22} color="#fff" />
              <Text style={styles.actionBtnText}>Completar entrega</Text>
            </TouchableOpacity>
          )}
          {updating && <ActivityIndicator style={{ marginTop: 8 }} color="#20B2AA" />}
        </View>

        {error && (
          <View style={styles.errorCard}>
            <Ionicons name="warning" size={16} color="#f44336" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f5f5f5',
    paddingTop: 40,
  },
  map: {
    width: width,
    height: height * 0.35,
  },
  statusBar: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
  },
  connectionIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  connectionText: {
    fontSize: 11,
    color: '#333',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  compactCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 12,
  },
  addressesRow: {
    gap: 12,
  },
  addressItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  addressIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressText: {
    flex: 1,
  },
  addressLabel: {
    fontSize: 11,
    color: '#999',
    fontWeight: '500',
    marginBottom: 2,
  },
  addressValue: {
    fontSize: 13,
    color: '#333',
    fontWeight: '600',
  },
  quickInfo: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  quickInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quickInfoValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '700',
  },
  actionContainer: {
    marginBottom: 16,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderRadius: 16,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  actionBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  errorCard: {
    backgroundColor: '#FFEBEE',
    padding: 12,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#f44336',
    flex: 1,
    fontWeight: '500',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    paddingTop: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 16,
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
  emptySubtitle: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  debugText: {
    fontSize: 11,
    color: '#666',
    marginTop: 12,
    padding: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    fontFamily: 'monospace',
    maxWidth: '90%',
  },
  infoText: {
    fontSize: 13,
    color: '#555',
    marginTop: 12,
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 20,
  },
  retryBtn: {
    marginTop: 20,
    backgroundColor: '#20B2AA',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  originMarker: {
    backgroundColor: '#4CAF50',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  destinationMarker: {
    backgroundColor: '#f44336',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
});
