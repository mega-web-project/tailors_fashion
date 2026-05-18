import { getDownloadURL, getMetadata, ref } from 'firebase/storage';
import * as FileSystem from 'expo-file-system/legacy';

import { env } from '@/src/config/env';
import { getFirebaseAuth, getFirebaseStorage, firebaseReady } from '@/src/lib/firebase';

function requireStorage() {
  const storage = getFirebaseStorage();
  if (!storage || !firebaseReady) {
    throw new Error('Firebase Storage is not configured.');
  }
  return storage;
}

function inferContentType(path: string) {
  const lower = path.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.heic')) return 'image/heic';
  return 'image/jpeg';
}

function normalizeBase64(input: string) {
  const stripped = input.replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
  const standard = stripped.replace(/-/g, '+').replace(/_/g, '/');
  const remainder = standard.length % 4;

  if (remainder === 0) {
    return standard;
  }

  return standard + '='.repeat(4 - remainder);
}

export function toDataUrl(base64Data: string, contentType = 'image/jpeg') {
  const normalizedBase64 = normalizeBase64(base64Data);
  return `data:${contentType};base64,${normalizedBase64}`;
}

function buildStorageUploadUrl(path: string, bucket: string) {
  if (!bucket) {
    throw new Error('Firebase Storage bucket is not configured.');
  }

  return `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o?name=${encodeURIComponent(path)}&uploadType=media`;
}

function getStorageBuckets() {
  const buckets = [env.firebaseStorageBucket];
  const projectId = env.firebaseProjectId;

  if (projectId) {
    const alternateBucket = env.firebaseStorageBucket.includes('firebasestorage.app')
      ? `${projectId}.appspot.com`
      : `${projectId}.firebasestorage.app`;

    if (!buckets.includes(alternateBucket)) {
      buckets.push(alternateBucket);
    }
  }

  return buckets.filter(Boolean);
}

async function uploadToStorage(path: string, fileUri: string, contentType = inferContentType(path)): Promise<string> {
  requireStorage();
  const storage = getFirebaseStorage()!;
  const fileRef = ref(storage, path);
  const auth = getFirebaseAuth();
  const user = auth?.currentUser;
  if (!user) {
    throw new Error('You must be signed in to upload files.');
  }

  console.log('[storage.service] uploadToStorage start', {
    path,
    contentType,
    fileUri,
  });

  const token = await user.getIdToken();
  const buckets = getStorageBuckets();
  let uploadResult = null;
  let lastStatus = null;

  for (const bucket of buckets) {
    const uploadUrl = buildStorageUploadUrl(path, bucket);
    uploadResult = await FileSystem.uploadAsync(uploadUrl, fileUri, {
      httpMethod: 'POST',
      uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      headers: {
        'Content-Type': contentType,
        Authorization: `Bearer ${token}`,
      },
    });

    lastStatus = uploadResult.status;
    if (uploadResult.status >= 200 && uploadResult.status < 300) {
      break;
    }

    if (uploadResult.status !== 404) {
      break;
    }
  }

  if (!uploadResult || lastStatus == null || lastStatus < 200 || lastStatus >= 300) {
    throw new Error(`Storage upload failed with status ${lastStatus ?? 'unknown'}.`);
  }

  const metadata = await getMetadata(fileRef);
  const downloadUrl = await getDownloadURL(fileRef);

  console.log('[storage.service] uploadToStorage success', {
    path,
    status: uploadResult.status,
    size: metadata.size,
    contentType: metadata.contentType,
    downloadUrl,
  });

  return downloadUrl;
}

export async function uploadBase64File(
  path: string,
  base64Data: string,
  contentType = inferContentType(path),
): Promise<string> {
  const normalizedBase64 = normalizeBase64(base64Data);
  const tempFileUri = `${FileSystem.cacheDirectory ?? ''}${path.replace(/[\\/]/g, '_')}_${Date.now()}.jpg`;

  await FileSystem.writeAsStringAsync(tempFileUri, normalizedBase64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return uploadToStorage(path, tempFileUri, contentType);
}

export async function uploadFile(path: string, uri: string) {
  return uploadToStorage(path, uri, inferContentType(path));
}

export async function uploadDocument(path: string, uri: string) {
  return uploadFile(path, uri);
}
