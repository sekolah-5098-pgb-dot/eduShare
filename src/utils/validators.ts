import {
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_MB,
} from '../constants/appConfig';
import type { ResourceFormValues } from '../types';

export function normalizeExternalUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)) {
    return trimmed;
  }
  if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function isValidUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateFile(file: File | null): string | null {
  if (!file) return null;

  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasAllowedMime =
    !file.type || (ALLOWED_MIME_TYPES as readonly string[]).includes(file.type);

  if (!hasAllowedExt || !hasAllowedMime) {
    return `Jenis fail tidak disokong. Fail dibenarkan: ${ALLOWED_EXTENSIONS.join(', ')}`;
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `Saiz fail melebihi had maksimum ${MAX_FILE_SIZE_MB} MB.`;
  }

  return null;
}

export function validateResourceForm(
  data: ResourceFormValues,
  file: File | null,
  isEdit = false,
  existingHasFile = false
): Record<string, string> {
  const errors: Record<string, string> = {};

  const titleLen = data.title.trim().length;
  if (titleLen < 3 || titleLen > 180) {
    errors.title = 'Tajuk mestilah antara 3 hingga 180 aksara.';
  }
  if (!data.subjectId) {
    errors.subjectId = 'Sila pilih mata pelajaran.';
  }
  if (!data.form || ![1, 2, 3, 4, 5].includes(Number(data.form))) {
    errors.form = 'Sila pilih Tingkatan 1 hingga 5.';
  }
  if (!data.category) {
    errors.category = 'Sila pilih kategori bahan.';
  }
  if (!data.resourceType) {
    errors.resourceType = 'Sila pilih jenis bahan.';
  }

  const descLen = data.description.trim().length;
  if (descLen < 5 || descLen > 2000) {
    errors.description = 'Penerangan mestilah antara 5 hingga 2000 aksara.';
  }

  const ownerLen = data.ownerName.trim().length;
  if (ownerLen < 2 || ownerLen > 120) {
    errors.ownerName = 'Nama penyumbang mestilah antara 2 hingga 120 aksara.';
  }

  const normalizedUrl = normalizeExternalUrl(data.externalUrl || '');
  const hasUrl = Boolean(normalizedUrl);
  if (hasUrl) {
    if (normalizedUrl.length > 1000) {
      errors.externalUrl = 'Pautan URL terlalu panjang (maksimum 1000 aksara).';
    } else if (!isValidUrl(normalizedUrl)) {
      errors.externalUrl =
        'Format pautan URL tidak sah (mesti bermula dengan https:// atau http://).';
    }
  }

  if (file) {
    const fileError = validateFile(file);
    if (fileError) errors.file = fileError;
  }

  const hasAnySource = Boolean(file) || hasUrl || (isEdit && existingHasFile);
  if (!hasAnySource) {
    errors.source = 'Sila muat naik satu fail ATAU masukkan pautan URL luar yang sah.';
  }

  return errors;
}
