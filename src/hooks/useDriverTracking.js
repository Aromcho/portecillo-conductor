import { useEffect, useState, useRef } from 'react';
import io from 'socket.io-client';
import { SOCKET_URL } from '../constants/api';
import * as Location from 'expo-location';

/**
 * Hook para conductores - Envía ubicación en tiempo real
 */
export const useDriverTracking = (orderId) => {
  const [trackingData, setTrackingData] = useState({
    status: 'pending',
    isTracking: false,
    lastUpdate: null,
  });
  
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  const socketRef = useRef(null);
  const locationIntervalRef = useRef(null);

  useEffect(() => {
    if (!orderId) return;

    // Conectar al namespace de tracking
    const socket = io(`${SOCKET_URL}/tracking`, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      setError(null);
      socket.emit('join-order', { orderId, userType: 'driver' });
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      setError('Error de conexión');
      setIsConnected(false);
    });

    socket.on('order-status-update', (data) => {
      setTrackingData(prev => ({
        ...prev,
        status: data.status,
        lastUpdate: data.timestamp,
      }));
    });

    socket.on('location-requested', () => {
      sendCurrentLocation();
    });

    return () => {
      stopLocationTracking();
      if (socket.connected) {
        socket.emit('leave-order', orderId);
      }
      socket.disconnect();
    };
  }, [orderId]);

  const sendCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Permiso de ubicación denegado');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const locationData = {
        orderId,
        location: {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        },
        heading: location.coords.heading || 0,
        speed: location.coords.speed ? location.coords.speed * 3.6 : 0, // m/s a km/h
      };

      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.emit('driver-location-update', locationData);

        setTrackingData(prev => ({
          ...prev,
          lastUpdate: new Date(),
        }));
      }
    } catch (err) {
      setError('Error obteniendo ubicación');
    }
  };

  const startLocationTracking = async () => {
    if (locationIntervalRef.current) {
      return;
    }

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setError('Permiso de ubicación denegado');
      return;
    }

    setTrackingData(prev => ({ ...prev, isTracking: true }));

    // Enviar ubicación inmediatamente
    await sendCurrentLocation();

    // Luego cada 5 segundos
    locationIntervalRef.current = setInterval(async () => {
      await sendCurrentLocation();
    }, 5000);
  };

  const stopLocationTracking = () => {
    if (locationIntervalRef.current) {
      clearInterval(locationIntervalRef.current);
      locationIntervalRef.current = null;
      setTrackingData(prev => ({ ...prev, isTracking: false }));
    }
  };

  return {
    trackingData,
    isConnected,
    error,
    startLocationTracking,
    stopLocationTracking,
    sendCurrentLocation,
  };
};

export default useDriverTracking;
