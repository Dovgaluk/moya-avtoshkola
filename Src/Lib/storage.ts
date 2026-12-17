import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'moya-avtoshkola-local-v1';
export async function loadLocal<T>(fallback: T): Promise<T> {
  try { const raw = await AsyncStorage.getItem(KEY); return raw ? JSON.parse(raw) as T : fallback; }
  catch { return fallback; }
}
export async function saveLocal<T>(value: T): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(value));
}
