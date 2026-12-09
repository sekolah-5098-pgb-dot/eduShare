import type { ResourceCategory, Subject } from '../types';

export const APP_NAME = 'e-MMI EduShare';
export const APP_SUBTITLE = 'Pusat Sumber Bahan Menggantikan Masa Instruksional (MMI)';
export const SCHOOL_LOGO_URL =
  'https://i.postimg.cc/mDxGNktt/logo-smkbb-removebg-preview-(2).png';
export const GOOGLE_DRIVE_FOLDER_ID = '1P81qnDoVko7Q4DKTBOdvBmd5JHLgUKzx';
export const GOOGLE_DRIVE_FOLDER_NAME = 'BAHAN MMI';
export const GOOGLE_DRIVE_FOLDER_URL = `https://drive.google.com/drive/folders/${GOOGLE_DRIVE_FOLDER_ID}`;
export const GOOGLE_APPS_SCRIPT_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbwDXxp72HGkjAIdTeuBBGPDdRnoIhI6Q_AsBRPa-3jc3WVKceqa8xtmooVBMUYm37AjPw/exec';

export const FORMS = [1, 2, 3, 4, 5] as const;

export const CATEGORIES: ResourceCategory[] = ['Digital', 'Bukan Digital'];

export const RESOURCE_TYPES = [
  'Lembaran Kerja',
  'Nota / Ringkasan',
  'Slaid Pembentangan',
  'Video Pengajaran',
  'Kuiz / Penilaian',
  'Modul / Aktiviti',
  'Bahan Interaktif',
  'Lain-lain',
] as const;

export const MAX_FILE_SIZE_MB = Number(import.meta.env.VITE_MAX_FILE_SIZE_MB) || 20;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export const ALLOWED_EXTENSIONS = [
  '.pdf',
  '.docx',
  '.pptx',
  '.xlsx',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.mp4',
  '.webm',
] as const;

export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/webm',
] as const;

export const DEFAULT_SUBJECTS: Subject[] = [
  { id: 'bahasa-melayu', name: 'Bahasa Melayu', active: true },
  { id: 'bahasa-inggeris', name: 'Bahasa Inggeris', active: true },
  { id: 'matematik', name: 'Matematik', active: true },
  { id: 'sains', name: 'Sains', active: true },
  { id: 'sejarah', name: 'Sejarah', active: true },
  { id: 'geografi', name: 'Geografi', active: true },
  { id: 'pendidikan-islam', name: 'Pendidikan Islam', active: true },
  { id: 'pendidikan-moral', name: 'Pendidikan Moral', active: true },
  { id: 'rbt', name: 'Reka Bentuk & Teknologi (RBT)', active: true },
  { id: 'ask', name: 'Asas Sains Komputer (ASK)', active: true },
  { id: 'psv', name: 'Pendidikan Seni Visual (PSV)', active: true },
  { id: 'pjpk', name: 'Pendidikan Jasmani & Kesihatan (PJPK)', active: true },
  { id: 'matematik-tambahan', name: 'Matematik Tambahan', active: true },
  { id: 'fizik', name: 'Fizik', active: true },
  { id: 'kimia', name: 'Kimia', active: true },
  { id: 'biologi', name: 'Biologi', active: true },
  { id: 'prinsip-perakaunan', name: 'Prinsip Perakaunan', active: true },
  { id: 'perniagaan', name: 'Perniagaan', active: true },
];
