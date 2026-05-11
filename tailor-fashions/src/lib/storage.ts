import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

type StorageLike = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

const memoryStore = new Map<string, string>();

function getWebStorage(): StorageLike {
  return {
    async getItem(key) {
      try {
        return globalThis.localStorage?.getItem(key) ?? memoryStore.get(key) ?? null;
      } catch {
        return memoryStore.get(key) ?? null;
      }
    },
    async setItem(key, value) {
      try {
        globalThis.localStorage?.setItem(key, value);
      } catch {
        // Ignore localStorage failures and fall back to memory.
      }
      memoryStore.set(key, value);
    },
    async removeItem(key) {
      try {
        globalThis.localStorage?.removeItem(key);
      } catch {
        // Ignore localStorage failures and fall back to memory.
      }
      memoryStore.delete(key);
    },
  };
}

function getNativeStorage(): StorageLike {
  return {
    async getItem(key) {
      try {
        return (await SecureStore.getItemAsync(key)) ?? memoryStore.get(key) ?? null;
      } catch {
        return memoryStore.get(key) ?? null;
      }
    },
    async setItem(key, value) {
      try {
        await SecureStore.setItemAsync(key, value);
      } catch {
        // Ignore secure store failures and fall back to memory.
      }
      memoryStore.set(key, value);
    },
    async removeItem(key) {
      try {
        await SecureStore.deleteItemAsync(key);
      } catch {
        // Ignore secure store failures and fall back to memory.
      }
      memoryStore.delete(key);
    },
  };
}

const storage = Platform.OS === 'web' ? getWebStorage() : getNativeStorage();

export async function storageGetItem(key: string) {
  return storage.getItem(key);
}

export async function storageSetItem(key: string, value: string) {
  await storage.setItem(key, value);
}

export async function storageRemoveItem(key: string) {
  await storage.removeItem(key);
}
