import AsyncStorage from '@react-native-async-storage/async-storage';

export const logout = async (navigation) => {
  await AsyncStorage.removeItem('token');
  await AsyncStorage.removeItem('driverId');
  navigation.replace('Login');
};
