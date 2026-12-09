import {
  GOOGLE_DRIVE_FOLDER_ID,
  GOOGLE_DRIVE_FOLDER_NAME,
  GOOGLE_APPS_SCRIPT_WEBHOOK_URL,
} from '../constants/appConfig';

export interface DriveUploadResult {
  fileId: string;
  fileName: string;
  fileUrl: string;
  viewUrl: string;
  storagePath: string;
  usedFallbackFolder: boolean;
}

export interface GasUploadMetadata {
  title?: string;
  subjectId?: string;
  form?: number;
  ownerName?: string;
}

interface DriveFileResponse {
  id: string;
  name?: string;
  mimeType?: string;
  webViewLink?: string;
  webContentLink?: string;
}

interface GasUploadResponse {
  ok?: boolean;
  fileId?: string;
  fileName?: string;
  fileUrl?: string;
  viewUrl?: string;
  error?: string;
}

const MAX_GAS_UPLOAD_BYTES = 25 * 1024 * 1024;

export function getGasWebhookUrl(): string {
  return (import.meta.env.VITE_GAS_WEBHOOK_URL || GOOGLE_APPS_SCRIPT_WEBHOOK_URL || '').trim();
}

export function isGasUploadEnabled(): boolean {
  return Boolean(getGasWebhookUrl());
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export async function uploadFileViaAppsScript(
  file: File,
  mimeType: string,
  meta?: GasUploadMetadata,
  onProgress?: (progress: number) => void
): Promise<DriveUploadResult> {
  const webhookUrl = getGasWebhookUrl();
  if (!webhookUrl) {
    throw new Error('URL Google Apps Script (VITE_GAS_WEBHOOK_URL) belum dikonfigurasi.');
  }

  if (file.size > MAX_GAS_UPLOAD_BYTES) {
    throw new Error(
      'Saiz fail melebihi had maksimum 25 MB untuk muat naik terus melalui Google Apps Script. Sila pilih fail lebih kecil atau gunakan pautan URL luar.'
    );
  }

  if (onProgress) onProgress(10);
  const buffer = await file.arrayBuffer();
  if (buffer.byteLength === 0) {
    throw new Error('Fail yang dipilih kosong (0 bytes).');
  }

  if (onProgress) onProgress(25);
  const base64Data = uint8ArrayToBase64(new Uint8Array(buffer));
  if (onProgress) onProgress(45);

  let response: Response;
  try {
    response = await fetch(webhookUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        fileName: file.name,
        mimeType,
        base64Data,
        title: meta?.title || '',
        subjectId: meta?.subjectId || '',
        form: meta?.form ?? '',
        ownerName: meta?.ownerName || '',
      }),
    });
  } catch {
    throw new Error(
      'Gagal menghubungi Google Apps Script. Sila semak sambungan internet dan pastikan URL Web App adalah tepat.'
    );
  }

  if (onProgress) onProgress(85);

  const rawText = await response.text();
  let parsed: GasUploadResponse;
  try {
    parsed = JSON.parse(rawText) as GasUploadResponse;
  } catch {
    throw new Error(
      'Respons Google Apps Script tidak sah. Pastikan Web App dideploy dengan tetapan "Execute as: Me" dan "Who has access: Anyone".'
    );
  }

  if (!response.ok || !parsed.ok || !parsed.fileId) {
    throw new Error(
      parsed.error || `Gagal memuat naik fail ke folder ${GOOGLE_DRIVE_FOLDER_NAME} melalui Apps Script.`
    );
  }

  if (onProgress) onProgress(100);

  return {
    fileId: parsed.fileId,
    fileName: parsed.fileName || file.name,
    fileUrl: parsed.fileUrl || `https://drive.google.com/uc?export=download&id=${parsed.fileId}`,
    viewUrl: parsed.viewUrl || `https://drive.google.com/file/d/${parsed.fileId}/view`,
    storagePath: `gdrive:${parsed.fileId}`,
    usedFallbackFolder: false,
  };
}

function parseDriveErrorSync(responseText: string): {
  status?: number;
  reason?: string;
  message?: string;
} {
  try {
    const parsed = JSON.parse(responseText) as {
      error?: {
        code?: number;
        message?: string;
        errors?: Array<{ reason?: string }>;
      };
    };
    return {
      status: parsed?.error?.code,
      reason: parsed?.error?.errors?.[0]?.reason,
      message: parsed?.error?.message,
    };
  } catch {
    return { message: responseText };
  }
}

function formatDriveErrorMessage(status: number | undefined, reason: string | undefined, message: string | undefined): string {
  const lowerReason = (reason || '').toLowerCase();
  const lowerMsg = (message || '').toLowerCase();

  if (lowerReason === 'accessnotconfigured' || lowerMsg.includes('drive api has not been used')) {
    return 'Google Drive API belum diaktifkan di Google Cloud Console bagi projek e-MMI EduShare.';
  }
  if (lowerReason === 'insufficientpermissions' || lowerMsg.includes('insufficient authentication scopes')) {
    return 'Kebenaran akses Google Drive belum diberikan. Sila klik "Sambung Google Drive" dan tandakan kebenaran akses Google Drive.';
  }
  if (lowerReason === 'storagequotaexceeded') {
    return 'Ruang storan Google Drive telah penuh. Sila kosongkan ruang atau gunakan pautan URL luar.';
  }
  if (status === 403 || lowerReason === 'insufficientfilepermissions') {
    return `Akaun anda tiada akses Editor pada folder Google Drive ${GOOGLE_DRIVE_FOLDER_NAME}.`;
  }
  if (status === 404 || lowerReason === 'notfound') {
    return `Folder Google Drive ${GOOGLE_DRIVE_FOLDER_NAME} tidak dijumpai atau belum dikongsi kepada akaun anda.`;
  }
  return message || 'Gagal memuat naik fail ke Google Drive. Sila cuba lagi.';
}

async function findOrCreateAppFolder(accessToken: string): Promise<string | null> {
  try {
    const query = encodeURIComponent(
      "name = 'e-MMI EduShare' and mimeType = 'application/vnd.google-apps.folder' and trashed = false"
    );
    const searchRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)&pageSize=1`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (searchRes.ok) {
      const searchJson = (await searchRes.json()) as { files?: Array<{ id: string }> };
      if (searchJson.files && searchJson.files.length > 0) {
        return searchJson.files[0].id;
      }
    }

    const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'e-MMI EduShare',
        mimeType: 'application/vnd.google-apps.folder',
      }),
    });
    if (createRes.ok) {
      const created = (await createRes.json()) as { id?: string };
      return created.id || null;
    }
  } catch {
    // Jika gagal mencipta folder peribadi, fail akan dimuat naik ke root Drive
  }
  return null;
}

function uploadMultipartXhr(
  file: File,
  mimeType: string,
  accessToken: string,
  parentId: string | null,
  onProgress?: (progress: number) => void
): Promise<DriveFileResponse> {
  return new Promise((resolve, reject) => {
    const boundary = `emmi_boundary_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    const metadata: Record<string, unknown> = {
      name: file.name,
      mimeType,
    };
    if (parentId) {
      metadata.parents = [parentId];
    }

    const metadataPart =
      `--${boundary}\r\n` +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: ${mimeType}\r\n\r\n`;

    const closingPart = `\r\n--${boundary}--`;
    const bodyBlob = new Blob([metadataPart, file, closingPart]);

    const xhr = new XMLHttpRequest();
    xhr.open(
      'POST',
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,mimeType,webViewLink,webContentLink'
    );
    xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    xhr.setRequestHeader('Content-Type', `multipart/related; boundary=${boundary}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(90, Math.max(5, Math.round((event.loaded / event.total) * 90)));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText) as DriveFileResponse;
          resolve(data);
        } catch {
          reject(new Error('Respons Google Drive tidak sah.'));
        }
        return;
      }

      const error = new Error(xhr.responseText || `HTTP ${xhr.status}`) as Error & {
        status?: number;
      };
      error.status = xhr.status;
      reject(error);
    };

    xhr.onerror = () => {
      reject(new Error('Ralat rangkaian semasa memuat naik fail ke Google Drive.'));
    };

    xhr.send(bodyBlob);
  });
}

async function ensureDriveFileShareable(fileId: string, accessToken: string): Promise<void> {
  const endpoint = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/permissions?supportsAllDrives=true`;

  try {
    const anyoneRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        role: 'reader',
        type: 'anyone',
      }),
    });

    if (anyoneRes.ok) return;

    // Jika polisi Workspace menyekat perkongsian awam, cuba perkongsian domain DELIMa KPM
    await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        role: 'reader',
        type: 'domain',
        domain: 'moe-dl.edu.my',
      }),
    });
  } catch {
    // Jangan gagalkan muat naik jika sekatan polisi perkongsian organisasi aktif
  }
}

export async function uploadFileToGoogleDrive(
  file: File,
  mimeType: string,
  accessToken: string,
  onProgress?: (progress: number) => void
): Promise<DriveUploadResult> {
  if (onProgress) onProgress(5);

  let uploaded: DriveFileResponse;
  let usedFallbackFolder = false;

  try {
    uploaded = await uploadMultipartXhr(
      file,
      mimeType,
      accessToken,
      GOOGLE_DRIVE_FOLDER_ID,
      onProgress
    );
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status;
    const rawMsg = err instanceof Error ? err.message : String(err || '');
    const parsed = parseDriveErrorSync(rawMsg);

    if (status === 401) {
      throw new Error('DRIVE_AUTH_EXPIRED');
    }

    const isApiDisabledOrScopeMissing =
      parsed.reason === 'accessNotConfigured' ||
      parsed.reason === 'insufficientPermissions' ||
      parsed.reason === 'dailyLimitExceeded' ||
      parsed.reason === 'storageQuotaExceeded';

    if (isApiDisabledOrScopeMissing) {
      throw new Error(formatDriveErrorMessage(status, parsed.reason, parsed.message));
    }

    // Jika guru belum mempunyai akses Editor pada folder BAHAN MMI (403/404), simpan dalam folder e-MMI EduShare di Drive guru tersebut
    if (
      status === 403 ||
      status === 404 ||
      parsed.reason === 'notFound' ||
      parsed.reason === 'insufficientFilePermissions'
    ) {
      usedFallbackFolder = true;
      try {
        const personalFolderId = await findOrCreateAppFolder(accessToken);
        uploaded = await uploadMultipartXhr(
          file,
          mimeType,
          accessToken,
          personalFolderId,
          onProgress
        );
      } catch (fallbackErr: unknown) {
        const fbStatus = (fallbackErr as { status?: number })?.status;
        const fbRaw =
          fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr || '');
        const fbParsed = parseDriveErrorSync(fbRaw);
        if (fbStatus === 401) {
          throw new Error('DRIVE_AUTH_EXPIRED');
        }
        throw new Error(formatDriveErrorMessage(fbStatus, fbParsed.reason, fbParsed.message));
      }
    } else {
      throw new Error(formatDriveErrorMessage(status, parsed.reason, parsed.message));
    }
  }

  if (onProgress) onProgress(95);
  await ensureDriveFileShareable(uploaded.id, accessToken);
  if (onProgress) onProgress(100);

  return {
    fileId: uploaded.id,
    fileName: file.name,
    fileUrl: `https://drive.google.com/uc?export=download&id=${uploaded.id}`,
    viewUrl: uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`,
    storagePath: `gdrive:${uploaded.id}`,
    usedFallbackFolder,
  };
}

export async function deleteFileFromGoogleDrive(
  storagePath: string,
  accessToken: string | null
): Promise<void> {
  if (!storagePath.startsWith('gdrive:') || !accessToken) return;
  const fileId = storagePath.slice('gdrive:'.length);
  if (!fileId) return;

  try {
    await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?supportsAllDrives=true`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
  } catch {
    // Abaikan jika fail sudah dipadam atau tiada akses Drive aktif
  }
}
