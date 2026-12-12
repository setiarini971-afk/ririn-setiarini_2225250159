// Pembungkus Capacitor Preferences (key-value). Di browser otomatis memakai localStorage.
import { Preferences } from '@capacitor/preferences';

export async function getJSON(key, fallback = null) {
  try {
    const { value } = await Preferences.get({ key });
    return value == null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

export async function setJSON(key, value) {
  await Preferences.set({ key, value: JSON.stringify(value) });
}

export async function remove(key) {
  await Preferences.remove({ key });
}
