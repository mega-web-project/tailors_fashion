import * as FileSystem from 'expo-file-system';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { Platform } from 'react-native';

import { getFirebaseStorage, firebaseReady } from '@/src/lib/firebase';

function requireStorage() {
  const storage = getFirebaseStorage();
  if (!storage || !firebaseReady) {
    throw new Error('Firebase Storage is not configured.');
  }
  return storage;
}

async function uriToBlob(uri: string): Promise<Blob> {
  const response = await fetch(uri);
  return response.blob();
}

export async function uploadFile(
  path: string,
  uri: string,
  onProgress?: (progress: number) => void,
): Promise<string> {
  const storage = requireStorage();
  const fileRef = ref(storage, path);
  const blob = await uriToBlob(uri);
  const task = uploadBytesResumable(fileRef, blob);

  return await new Promise<string>((resolve, reject) => {
    task.on(
      'state_changed',
      (snapshot) => {
        const progress = snapshot.bytesTransferred / snapshot.totalBytes;
        onProgress?.(progress);
      },
      reject,
      async () => {
        resolve(await getDownloadURL(task.snapshot.ref));
      },
    );
  });
}

export async function uploadDocument(path: string, uri: string) {
  return uploadFile(path, uri);
}

export async function ensureImageOptimized(uri: string) {
  if (Platform.OS === 'web') {
    return uri;
  }

  try {
    const fileInfo = await FileSystem.getInfoAsync(uri);
    return fileInfo.exists ? uri : uri;
  } catch {
    return uri;
  }
}
