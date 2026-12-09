import type { Resource } from '../types';

export function formatDate(dateVal: Date | string | number | undefined): string {
  if (!dateVal) return '-';
  const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('ms-MY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatFileSize(bytes: number): string {
  if (!bytes) return '0 KB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function getFileExtension(nameOrUrl: string): string {
  if (!nameOrUrl) return '';
  const clean = nameOrUrl.split('?')[0].split('#')[0];
  const parts = clean.split('.');
  return parts.length > 1 ? (parts.pop() || '').toUpperCase() : '';
}

export function getYouTubeEmbedUrl(url: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (parsed.pathname.includes('/embed/')) return url;
    }
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '');
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function getGoogleDrivePreviewUrl(url: string): string | null {
  if (!url) return null;
  if (url.includes('drive.google.com/file/d/')) {
    const match = url.match(/\/file\/d\/([^/?]+)/);
    if (match?.[1]) {
      return `https://drive.google.com/file/d/${match[1]}/preview`;
    }
  }
  if (url.includes('drive.google.com/uc')) {
    try {
      const parsed = new URL(url);
      const id = parsed.searchParams.get('id');
      if (id) {
        return `https://drive.google.com/file/d/${id}/preview`;
      }
    } catch {
      return null;
    }
  }
  if (url.includes('docs.google.com/forms/')) {
    return url.includes('embedded=true')
      ? url
      : `${url}${url.includes('?') ? '&' : '?'}embedded=true`;
  }
  return null;
}

export interface PreviewInfo {
  mode: 'iframe' | 'image' | 'video' | 'external';
  url: string;
  label: string;
}

export function getPreviewInfo(resource: Resource): PreviewInfo {
  const targetUrl = resource.fileUrl || resource.externalUrl || '';
  const ext = getFileExtension(resource.fileName || resource.fileUrl || resource.externalUrl);

  const ytEmbed = getYouTubeEmbedUrl(resource.externalUrl);
  if (ytEmbed) return { mode: 'iframe', url: ytEmbed, label: 'Video YouTube' };

  const gdriveEmbed =
    getGoogleDrivePreviewUrl(resource.externalUrl) ||
    getGoogleDrivePreviewUrl(resource.fileUrl);
  if (gdriveEmbed) return { mode: 'iframe', url: gdriveEmbed, label: 'Pratonton Google' };

  if (ext === 'PDF' || targetUrl.toLowerCase().includes('.pdf')) {
    return { mode: 'iframe', url: targetUrl, label: 'Dokumen PDF' };
  }

  if (['JPG', 'JPEG', 'PNG', 'WEBP', 'GIF'].includes(ext)) {
    return { mode: 'image', url: targetUrl, label: 'Imej' };
  }

  if (['MP4', 'WEBM'].includes(ext)) {
    return { mode: 'video', url: targetUrl, label: 'Video' };
  }

  return { mode: 'external', url: targetUrl, label: ext || 'Pautan Luar' };
}
