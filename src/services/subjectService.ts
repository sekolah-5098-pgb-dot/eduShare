import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import {
  db,
  isFirebaseConfigured,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { DEFAULT_SUBJECTS } from '../constants/appConfig';
import { DEMO_SUBJECTS } from '../constants/demoData';
import type { Subject } from '../types';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export async function getSubjects(): Promise<Subject[]> {
  if (!isFirebaseConfigured || !db) {
    return DEMO_SUBJECTS;
  }

  try {
    const q = query(collection(db, 'subjects'), orderBy('name', 'asc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Subject, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'subjects');
  }
}

export async function seedDefaultSubjects(): Promise<number> {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase belum dikonfigurasi. Operasi ini memerlukan sambungan Firebase.');
  }
  const firestoreDb = db;

  let existingIds = new Set<string>();
  try {
    const existing = await getDocs(collection(firestoreDb, 'subjects'));
    existingIds = new Set(existing.docs.map((d) => d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'subjects');
  }

  const pending = DEFAULT_SUBJECTS.filter((s) => !existingIds.has(s.id));
  try {
    await Promise.all(
      pending.map((subject) =>
        setDoc(doc(firestoreDb, 'subjects', subject.id), {
          id: subject.id,
          name: subject.name,
          active: subject.active,
          createdAt: serverTimestamp(),
        })
      )
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'subjects');
  }

  return pending.length;
}

export async function addSubject(name: string): Promise<Subject> {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase belum dikonfigurasi. Tidak dapat menambah mata pelajaran.');
  }

  const trimmed = name.trim();
  if (trimmed.length < 2 || trimmed.length > 80) {
    throw new Error('Nama mata pelajaran mestilah antara 2 hingga 80 aksara.');
  }

  const baseId = slugify(trimmed) || `subjek-${Date.now()}`;

  let existingDocs;
  try {
    existingDocs = await getDocs(collection(db, 'subjects'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'subjects');
  }

  const duplicate = existingDocs.docs.find(
    (d) =>
      String(d.data().name || '').toLowerCase() === trimmed.toLowerCase() || d.id === baseId
  );

  if (duplicate) {
    throw new Error('Mata pelajaran ini sudah wujud dalam senarai.');
  }

  const subjectData = {
    id: baseId,
    name: trimmed,
    active: true,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'subjects', baseId), subjectData);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `subjects/${baseId}`);
  }

  return {
    id: baseId,
    name: trimmed,
    active: true,
    createdAt: new Date(),
  };
}

export async function toggleSubjectActive(subjectId: string, active: boolean): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase belum dikonfigurasi. Tidak dapat mengemas kini mata pelajaran.');
  }

  try {
    await updateDoc(doc(db, 'subjects', subjectId), { active });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `subjects/${subjectId}`);
  }
}
