export type ResourceCategory = 'Digital' | 'Bukan Digital';

export type ResourceStatus = 'published' | 'draft';

export type PageId =
  | 'dashboard'
  | 'catalog'
  | 'subjects'
  | 'forms'
  | 'upload'
  | 'my-resources'
  | 'analytics';

export interface Subject {
  id: string;
  name: string;
  active: boolean;
  createdAt?: Date;
}

export interface Resource {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  form: number;
  category: ResourceCategory;
  resourceType: string;
  fileName: string;
  fileUrl: string;
  storagePath: string;
  externalUrl: string;
  ownerUid: string;
  ownerName: string;
  createdAt: Date;
  updatedAt: Date;
  status: ResourceStatus;
  downloadCount: number;
  isDemo?: boolean;
}

export interface ResourceFormValues {
  title: string;
  subjectId: string;
  form: number;
  category: ResourceCategory;
  resourceType: string;
  description: string;
  externalUrl: string;
  ownerName: string;
}

export interface CatalogFilters {
  keyword: string;
  subjectId: string;
  form: string;
  category: string;
  resourceType: string;
}

export interface AnalyticsSummaryData {
  totalResources: number;
  totalDownloads: number;
  digitalCount: number;
  nonDigitalCount: number;
  bySubject: { id: string; name: string; count: number }[];
  byForm: { form: number; label: string; count: number }[];
  topContributors: { name: string; count: number; downloads: number }[];
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}
