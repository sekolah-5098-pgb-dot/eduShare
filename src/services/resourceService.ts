import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
  increment,
  type QueryDocumentSnapshot,
  type DocumentData,
} from 'firebase/firestore';
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import type { User } from 'firebase/auth';
import {
  db,
  storage,
  isFirebaseConfigured,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { DEFAULT_SUBJECTS } from '../constants/appConfig';
import { DEMO_RESOURCES } from '../constants/demoData';
import { normalizeExternalUrl } from '../utils/validators';
import { getDriveAccessToken, connectGoogleDriveSession } from './authService';
import {
  uploadFileToGoogleDrive,
  deleteFileFromGoogleDrive,
  isGasUploadEnabled,
  uploadFileViaAppsScript,
  type GasUploadMetadata,
} from './driveService';
import type { Resource, ResourceFormValues } from '../types';

export const FIRESTORE_FILE_PREFIX = 'firestore-file://';
const FIRESTORE_STORAGE_PATH_PREFIX = 'firestore-file:';
const GDRIVE_STORAGE_PATH_PREFIX = 'gdrive:';
const MAX_FIRESTORE_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const CHUNK_RAW_BYTES = 450_000; // ~600 KB base64 (< 1 MiB batas Firestore)

const resolvedBlobUrlCache = new Map<string, string>();

const EXTENSION_MIME_MAP: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  mp4: 'video/mp4',
  webm: 'video/webm',
};

function inferMimeType(file: File): string {
  if (file.type && file.type !== 'application/octet-stream') {
    return file.type;
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  return EXTENSION_MIME_MAP[ext] || 'application/octet-stream';
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const blockSize = 0x8000;
  for (let i = 0; i < bytes.length; i += blockSize) {
    const slice = bytes.subarray(i, i + blockSize);
    binary += String.fromCharCode.apply(null, Array.from(slice));
  }
  return btoa(binary);
}

function base64ToUint8(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function isFirestoreFileUrl(url?: string | null): boolean {
  return Boolean(url && url.startsWith(FIRESTORE_FILE_PREFIX));
}

export function extractFirestoreFileId(urlOrPath: string): string {
  if (urlOrPath.startsWith(FIRESTORE_FILE_PREFIX)) {
    return urlOrPath.slice(FIRESTORE_FILE_PREFIX.length);
  }
  if (urlOrPath.startsWith(FIRESTORE_STORAGE_PATH_PREFIX)) {
    return urlOrPath.slice(FIRESTORE_STORAGE_PATH_PREFIX.length);
  }
  return urlOrPath;
}

function normalizeTimestamp(val: unknown): Date {
  if (!val) return new Date();
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate();
  }
  if (val instanceof Date) return val;
  return new Date(val as string | number);
}

function mapResourceDoc(docSnap: QueryDocumentSnapshot<DocumentData>): Resource {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    title: data.title || '',
    description: data.description || '',
    subjectId: data.subjectId || '',
    form: Number(data.form) || 1,
    category: data.category || 'Digital',
    resourceType: data.resourceType || '',
    fileName: data.fileName || '',
    fileUrl: data.fileUrl || '',
    storagePath: data.storagePath || '',
    externalUrl: data.externalUrl || '',
    ownerUid: data.ownerUid || '',
    ownerName: data.ownerName || '',
    status: data.status || 'published',
    downloadCount: Number(data.downloadCount) || 0,
    createdAt: normalizeTimestamp(data.createdAt),
    updatedAt: normalizeTimestamp(data.updatedAt),
  };
}

function sortByCreatedAtDesc(items: Resource[]): Resource[] {
  return [...items].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function getResources({
  pageSize = 60,
}: {
  pageSize?: number;
  lastDoc?: QueryDocumentSnapshot<DocumentData> | null;
} = {}) {
  if (!isFirebaseConfigured || !db) {
    return {
      items: DEMO_RESOURCES,
      lastVisible: null,
      hasMore: false,
    };
  }

  try {
    const q = query(
      collection(db, 'resources'),
      where('status', '==', 'published'),
      limit(pageSize)
    );

    const snapshot = await getDocs(q);
    const items = sortByCreatedAtDesc(snapshot.docs.map(mapResourceDoc));
    const lastVisible = snapshot.docs[snapshot.docs.length - 1] || null;

    return {
      items,
      lastVisible,
      hasMore: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'resources');
  }
}

export async function getAllPublishedResourcesForAnalytics(): Promise<Resource[]> {
  if (!isFirebaseConfigured || !db) {
    return DEMO_RESOURCES;
  }

  try {
    const q = query(
      collection(db, 'resources'),
      where('status', '==', 'published')
    );
    const snapshot = await getDocs(q);
    return sortByCreatedAtDesc(snapshot.docs.map(mapResourceDoc));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'resources');
  }
}

export async function getMyResources(ownerUid: string): Promise<Resource[]> {
  if (!isFirebaseConfigured || !db || !ownerUid) {
    return [];
  }

  try {
    const q = query(
      collection(db, 'resources'),
      where('ownerUid', '==', ownerUid)
    );
    const snapshot = await getDocs(q);
    return sortByCreatedAtDesc(snapshot.docs.map(mapResourceDoc));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'resources');
  }
}

async function ensureSubjectExists(subjectId: string): Promise<void> {
  if (!db || !subjectId) return;
  try {
    const subjectRef = doc(db, 'subjects', subjectId);
    const existing = await getDoc(subjectRef);
    if (existing.exists()) return;

    const defaultMatch = DEFAULT_SUBJECTS.find((s) => s.id === subjectId);
    if (defaultMatch) {
      await setDoc(subjectRef, {
        id: defaultMatch.id,
        name: defaultMatch.name,
        active: defaultMatch.active,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `subjects/${subjectId}`);
  }
}

async function uploadFileToFirestore(
  file: File,
  mimeType: string,
  ownerUid: string,
  onProgress?: (progress: number) => void
): Promise<{ fileName: string; fileUrl: string; storagePath: string }> {
  if (!db) {
    throw new Error('Pangkalan data Firestore belum dikonfigurasi.');
  }

  if (file.size > MAX_FIRESTORE_FILE_BYTES) {
    throw new Error(
      'Storan awan Firebase Storage belum diaktifkan untuk projek ini, jadi muat naik fail terus terhad kepada maksimum 5 MB. Sila pilih fail lebih kecil atau masukkan pautan Google Drive / YouTube.'
    );
  }

  const buffer = await file.arrayBuffer();
  const totalBytes = buffer.byteLength;
  if (totalBytes === 0) {
    throw new Error('Fail yang dipilih kosong (0 bytes).');
  }

  const chunkCount = Math.ceil(totalBytes / CHUNK_RAW_BYTES);
  const fileId = `f_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

  if (onProgress) onProgress(5);

  try {
    await setDoc(doc(db, 'resource_files', fileId), {
      fileName: file.name.slice(0, 255),
      mimeType: mimeType.slice(0, 128),
      size: totalBytes,
      chunkCount,
      ownerUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `resource_files/${fileId}`);
  }

  for (let i = 0; i < chunkCount; i += 1) {
    const start = i * CHUNK_RAW_BYTES;
    const end = Math.min(start + CHUNK_RAW_BYTES, totalBytes);
    const chunkBytes = new Uint8Array(buffer.slice(start, end));
    const encoded = uint8ToBase64(chunkBytes);

    try {
      await setDoc(doc(db, 'resource_files', fileId, 'chunks', String(i)), {
        index: i,
        data: encoded,
        ownerUid,
      });
    } catch (error) {
      // Bersihkan rekod induk jika muat naik serpihan terhenti
      try {
        await deleteDoc(doc(db, 'resource_files', fileId));
      } catch {
        // Abaikan ralat pembersihan
      }
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `resource_files/${fileId}/chunks/${i}`
      );
    }

    if (onProgress) {
      const pct = Math.min(100, Math.round(((i + 1) / chunkCount) * 95) + 5);
      onProgress(pct);
    }
  }

  return {
    fileName: file.name,
    fileUrl: `${FIRESTORE_FILE_PREFIX}${fileId}`,
    storagePath: `${FIRESTORE_STORAGE_PATH_PREFIX}${fileId}`,
  };
}

export async function uploadResourceFile(
  file: File,
  _ownerUid: string,
  onProgress?: (progress: number) => void,
  meta?: GasUploadMetadata
): Promise<{
  fileName: string;
  fileUrl: string;
  storagePath: string;
  viewUrl?: string;
  usedFallbackFolder?: boolean;
}> {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase belum dikonfigurasi.');
  }

  const mimeType = inferMimeType(file);

  if (isGasUploadEnabled()) {
    const gasResult = await uploadFileViaAppsScript(file, mimeType, meta, onProgress);
    return {
      fileName: gasResult.fileName,
      fileUrl: gasResult.fileUrl,
      storagePath: gasResult.storagePath,
      viewUrl: gasResult.viewUrl,
      usedFallbackFolder: gasResult.usedFallbackFolder,
    };
  }

  let accessToken = getDriveAccessToken();

  if (!accessToken) {
    accessToken = await connectGoogleDriveSession();
  }

  try {
    const result = await uploadFileToGoogleDrive(file, mimeType, accessToken, onProgress);
    return {
      fileName: result.fileName,
      fileUrl: result.fileUrl,
      storagePath: result.storagePath,
      viewUrl: result.viewUrl,
      usedFallbackFolder: result.usedFallbackFolder,
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'DRIVE_AUTH_EXPIRED') {
      const refreshedToken = await connectGoogleDriveSession();
      const retryResult = await uploadFileToGoogleDrive(
        file,
        mimeType,
        refreshedToken,
        onProgress
      );
      return {
        fileName: retryResult.fileName,
        fileUrl: retryResult.fileUrl,
        storagePath: retryResult.storagePath,
        viewUrl: retryResult.viewUrl,
        usedFallbackFolder: retryResult.usedFallbackFolder,
      };
    }
    throw err;
  }
}

export async function fetchFirestoreFileBlob(
  fileUrlOrId: string
): Promise<{ blob: Blob; fileName: string; mimeType: string }> {
  if (!db) {
    throw new Error('Firestore belum dikonfigurasi.');
  }

  const fileId = extractFirestoreFileId(fileUrlOrId);
  const metaPath = `resource_files/${fileId}`;

  let metaSnap;
  try {
    metaSnap = await getDoc(doc(db, 'resource_files', fileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, metaPath);
  }

  if (!metaSnap.exists()) {
    throw new Error('Fail tidak dijumpai dalam pangkalan data.');
  }

  const meta = metaSnap.data() as {
    fileName?: string;
    mimeType?: string;
    chunkCount?: number;
  };
  const chunkCount = Number(meta.chunkCount) || 0;
  const mimeType = meta.mimeType || 'application/octet-stream';
  const fileName = meta.fileName || 'bahan-mmi';

  const parts: BlobPart[] = [];
  for (let i = 0; i < chunkCount; i += 1) {
    const chunkPath = `resource_files/${fileId}/chunks/${i}`;
    try {
      const chunkSnap = await getDoc(doc(db, 'resource_files', fileId, 'chunks', String(i)));
      if (!chunkSnap.exists()) {
        throw new Error(`Serpihan fail ke-${i + 1} hilang.`);
      }
      const encoded = String(chunkSnap.data()?.data || '');
      const decoded = base64ToUint8(encoded);
      const copy = new Uint8Array(decoded.byteLength);
      copy.set(decoded);
      parts.push(copy.buffer);
    } catch (error) {
      if (error instanceof Error && error.message.includes('Serpihan fail')) {
        throw error;
      }
      handleFirestoreError(error, OperationType.GET, chunkPath);
    }
  }

  return {
    blob: new Blob(parts, { type: mimeType }),
    fileName,
    mimeType,
  };
}

export async function resolveResourcePreviewUrl(url: string): Promise<string> {
  if (!isFirestoreFileUrl(url)) {
    return url;
  }

  const cached = resolvedBlobUrlCache.get(url);
  if (cached) return cached;

  const { blob } = await fetchFirestoreFileBlob(url);
  const objectUrl = URL.createObjectURL(blob);
  resolvedBlobUrlCache.set(url, objectUrl);
  return objectUrl;
}

async function deleteStoredFile(storagePath: string): Promise<void> {
  if (!storagePath) return;

  if (storagePath.startsWith(GDRIVE_STORAGE_PATH_PREFIX)) {
    await deleteFileFromGoogleDrive(storagePath, getDriveAccessToken());
    return;
  }

  if (storagePath.startsWith(FIRESTORE_STORAGE_PATH_PREFIX)) {
    if (!db) return;
    const fileId = extractFirestoreFileId(storagePath);
    try {
      const metaSnap = await getDoc(doc(db, 'resource_files', fileId));
      const chunkCount = metaSnap.exists() ? Number(metaSnap.data()?.chunkCount) || 0 : 0;
      for (let i = 0; i < chunkCount; i += 1) {
        try {
          await deleteDoc(doc(db, 'resource_files', fileId, 'chunks', String(i)));
        } catch {
          // Teruskan pembersihan serpihan lain
        }
      }
      if (metaSnap.exists()) {
        await deleteDoc(doc(db, 'resource_files', fileId));
      }
    } catch {
      // Jangan halang pemadaman dokumen utama jika metadata fail telah tiada
    }
    return;
  }

  if (storage) {
    try {
      await deleteObject(ref(storage, storagePath));
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code !== 'storage/object-not-found') {
        throw err;
      }
    }
  }
}

export interface ResourceSaveResult {
  resource: Resource;
  usedFallbackFolder: boolean;
}

export async function createResource(
  formData: ResourceFormValues,
  file: File | null,
  user: User,
  onProgress?: (progress: number) => void
): Promise<ResourceSaveResult> {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      'Firebase belum dikonfigurasi. Upload tidak boleh dijalankan dalam Mod Pratonton (DEMO).'
    );
  }
  if (!user?.uid) {
    throw new Error('Anda mesti log masuk menggunakan Google sebelum memuat naik bahan.');
  }

  await ensureSubjectExists(formData.subjectId);

  let fileMeta: {
    fileName: string;
    fileUrl: string;
    storagePath: string;
    viewUrl?: string;
    usedFallbackFolder?: boolean;
  } = {
    fileName: '',
    fileUrl: '',
    storagePath: '',
  };

  if (file) {
    fileMeta = await uploadResourceFile(file, user.uid, onProgress, {
      title: formData.title.trim(),
      subjectId: formData.subjectId,
      form: Number(formData.form),
      ownerName: formData.ownerName.trim(),
    });
  }

  const normalizedExternalUrl =
    normalizeExternalUrl(formData.externalUrl || '') || fileMeta.viewUrl || '';

  const payload = {
    title: formData.title.trim(),
    description: formData.description.trim(),
    subjectId: formData.subjectId,
    form: Number(formData.form),
    category: formData.category,
    resourceType: formData.resourceType,
    fileName: fileMeta.fileName,
    fileUrl: fileMeta.fileUrl,
    storagePath: fileMeta.storagePath,
    externalUrl: normalizedExternalUrl,
    ownerUid: user.uid,
    ownerName: formData.ownerName.trim(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    status: 'published' as const,
    downloadCount: 0,
  };

  try {
    const docRef = await addDoc(collection(db, 'resources'), payload);
    return {
      resource: {
        ...payload,
        id: docRef.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      usedFallbackFolder: Boolean(fileMeta.usedFallbackFolder),
    };
  } catch (error) {
    if (fileMeta.storagePath) {
      await deleteStoredFile(fileMeta.storagePath);
    }
    handleFirestoreError(error, OperationType.CREATE, 'resources');
  }
}

export async function updateResource(
  resource: Resource,
  updatedFields: ResourceFormValues,
  newFile: File | null,
  user: User,
  onProgress?: (progress: number) => void
): Promise<ResourceSaveResult> {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase belum dikonfigurasi.');
  }
  if (!user?.uid || resource.ownerUid !== user.uid) {
    throw new Error('Anda hanya dibenarkan mengedit bahan milik anda sendiri.');
  }

  await ensureSubjectExists(updatedFields.subjectId);

  let fileMeta: {
    fileName: string;
    fileUrl: string;
    storagePath: string;
    viewUrl?: string;
    usedFallbackFolder?: boolean;
  } = {
    fileName: resource.fileName || '',
    fileUrl: resource.fileUrl || '',
    storagePath: resource.storagePath || '',
  };

  if (newFile) {
    const uploaded = await uploadResourceFile(newFile, user.uid, onProgress, {
      title: updatedFields.title.trim(),
      subjectId: updatedFields.subjectId,
      form: Number(updatedFields.form),
      ownerName: updatedFields.ownerName.trim(),
    });
    if (resource.storagePath) {
      try {
        await deleteStoredFile(resource.storagePath);
      } catch {
        // Abaikan jika fail lama tiada dalam storan
      }
    }
    fileMeta = uploaded;
  }

  const normalizedExternalUrl =
    normalizeExternalUrl(updatedFields.externalUrl || '') ||
    (newFile ? fileMeta.viewUrl || '' : '');

  const payload = {
    title: updatedFields.title.trim(),
    description: updatedFields.description.trim(),
    subjectId: updatedFields.subjectId,
    form: Number(updatedFields.form),
    category: updatedFields.category,
    resourceType: updatedFields.resourceType,
    externalUrl: normalizedExternalUrl,
    ownerName: updatedFields.ownerName.trim(),
    fileName: fileMeta.fileName,
    fileUrl: fileMeta.fileUrl,
    storagePath: fileMeta.storagePath,
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'resources', resource.id), payload);
    return {
      resource: { ...resource, ...payload, updatedAt: new Date() },
      usedFallbackFolder: Boolean(fileMeta.usedFallbackFolder),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `resources/${resource.id}`);
  }
}

export async function deleteResource(resource: Resource, user: User): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase belum dikonfigurasi.');
  }
  if (!user?.uid || resource.ownerUid !== user.uid) {
    throw new Error('Anda hanya dibenarkan memadam bahan milik anda sendiri.');
  }

  if (resource.storagePath) {
    await deleteStoredFile(resource.storagePath);
  }

  try {
    await deleteDoc(doc(db, 'resources', resource.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `resources/${resource.id}`);
  }
}

export async function recordDownload(resourceId: string, user: User | null): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    return;
  }

  try {
    await addDoc(collection(db, 'downloads'), {
      resourceId,
      uid: user?.uid || 'anonymous',
      downloadedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'resources', resourceId), {
      downloadCount: increment(1),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `resources/${resourceId}`);
  }
}
