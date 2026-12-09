import React, { useState, useEffect, useCallback, useMemo } from 'react';
import type { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import { ToastProvider, useToast } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { OfflineProvider, useOffline } from './context/OfflineContext';
import ErrorBoundary from './components/common/ErrorBoundary';
import AppLayout from './components/layout/AppLayout';
import ToastContainer from './components/common/ToastContainer';
import PreviewModal from './components/resources/PreviewModal';

import DashboardPage from './pages/DashboardPage';
import CatalogPage from './pages/CatalogPage';
import SubjectsPage from './pages/SubjectsPage';
import FormsPage from './pages/FormsPage';
import UploadPage from './pages/UploadPage';
import MyResourcesPage from './pages/MyResourcesPage';
import AnalyticsPage from './pages/AnalyticsPage';

import {
  getSubjects,
  addSubject,
  toggleSubjectActive,
  seedDefaultSubjects,
} from './services/subjectService';
import {
  getResources,
  getAllPublishedResourcesForAnalytics,
  getMyResources,
  createResource,
  updateResource,
  deleteResource,
  recordDownload,
  isFirestoreFileUrl,
  fetchFirestoreFileBlob,
} from './services/resourceService';
import { formatFirebaseErrorForUser } from './services/firebase';
import { computeAnalytics } from './services/analyticsService';
import {
  saveCatalogCache,
  getCatalogCache,
  openOfflineFile,
} from './services/offlineService';
import type {
  CatalogFilters,
  PageId,
  Resource,
  ResourceFormValues,
  Subject,
} from './types';

const DEFAULT_FILTERS: CatalogFilters = {
  keyword: '',
  subjectId: '',
  form: '',
  category: '',
  resourceType: '',
};

function openExternalLinkSafely(url: string, fileName?: string) {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  if (fileName) {
    anchor.download = fileName;
  }
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

function HubApplication() {
  const { user, isFirebaseConfigured } = useAuth();
  const { showToast } = useToast();
  const { isOnline, isFileCached } = useOffline();

  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [allResources, setAllResources] = useState<Resource[]>([]);
  const [myResources, setMyResources] = useState<Resource[]>([]);

  const [lastVisibleDoc, setLastVisibleDoc] =
    useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMoreServer, setHasMoreServer] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [loadingMyResources, setLoadingMyResources] = useState(false);

  const [filters, setFilters] = useState<CatalogFilters>(DEFAULT_FILTERS);
  const [previewResource, setPreviewResource] = useState<Resource | null>(null);

  const loadInitialData = useCallback(async () => {
    setLoadingCatalog(true);

    if (!navigator.onLine) {
      const cached = getCatalogCache();
      if (cached) {
        setSubjects(cached.subjects);
        setResources(cached.resources);
        setAllResources(cached.resources);
        showToast('Memaparkan katalog daripada simpanan offline terakhir.', 'info');
      }
      setLoadingCatalog(false);
      return;
    }

    try {
      const [subjList, resPage, allPub] = await Promise.all([
        getSubjects(),
        getResources({ pageSize: 30 }),
        getAllPublishedResourcesForAnalytics(),
      ]);

      setSubjects(subjList);
      setResources(resPage.items);
      setLastVisibleDoc(resPage.lastVisible);
      setHasMoreServer(resPage.hasMore);
      setAllResources(allPub);

      saveCatalogCache(allPub, subjList);
    } catch (err: unknown) {
      showToast(
        formatFirebaseErrorForUser(err, 'Gagal memuatkan data daripada pelayan.'),
        'error'
      );
      const cached = getCatalogCache();
      if (cached) {
        setSubjects(cached.subjects);
        setResources(cached.resources);
        setAllResources(cached.resources);
      }
    } finally {
      setLoadingCatalog(false);
    }
  }, [showToast]);

  const loadUserResources = useCallback(async () => {
    if (!user?.uid || !isFirebaseConfigured || !navigator.onLine) {
      setMyResources([]);
      return;
    }
    setLoadingMyResources(true);
    try {
      const items = await getMyResources(user.uid);
      setMyResources(items);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal memuatkan bahan anda.';
      showToast(msg, 'error');
    } finally {
      setLoadingMyResources(false);
    }
  }, [user, isFirebaseConfigured, showToast]);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    void loadUserResources();
  }, [loadUserResources]);

  useEffect(() => {
    if (
      isFirebaseConfigured &&
      user?.uid &&
      !loadingCatalog &&
      subjects.length === 0 &&
      navigator.onLine
    ) {
      void seedDefaultSubjects()
        .then(async (count) => {
          if (count > 0) {
            const updated = await getSubjects();
            setSubjects(updated);
          }
        })
        .catch(() => {
          // Boleh dimuatkan secara manual di halaman Mata Pelajaran
        });
    }
  }, [isFirebaseConfigured, user, loadingCatalog, subjects.length]);

  const handleLoadMoreServer = async () => {
    if (!lastVisibleDoc || !hasMoreServer) return;
    try {
      const next = await getResources({ pageSize: 30, lastDoc: lastVisibleDoc });
      setResources((prev) => [...prev, ...next.items]);
      setLastVisibleDoc(next.lastVisible);
      setHasMoreServer(next.hasMore);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal memuatkan bahan seterusnya.';
      showToast(msg, 'error');
    }
  };

  const handleDownload = async (resource: Resource) => {
    const targetUrl = resource.fileUrl || resource.externalUrl;
    if (!targetUrl) {
      showToast('Tiada fail atau pautan dilampirkan pada bahan ini.', 'warning');
      return;
    }

    if (!isOnline) {
      if (resource.fileUrl && isFileCached(resource.fileUrl)) {
        try {
          await openOfflineFile(resource.fileUrl, resource.fileName);
          showToast('Fail dibuka daripada simpanan offline.', 'success');
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Gagal membuka fail offline.';
          showToast(msg, 'error');
        }
      } else {
        showToast(
          'Bahan ini belum dicache. Sambungkan ke internet untuk mengaksesnya.',
          'error'
        );
      }
      return;
    }

    if (isFirestoreFileUrl(targetUrl)) {
      try {
        const { blob, fileName } = await fetchFirestoreFileBlob(targetUrl);
        const objectUrl = URL.createObjectURL(blob);
        openExternalLinkSafely(objectUrl, resource.fileName || fileName);
        setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);
      } catch (err: unknown) {
        showToast(
          formatFirebaseErrorForUser(err, 'Gagal memuat turun fail bahan.'),
          'error'
        );
        return;
      }
    } else {
      openExternalLinkSafely(targetUrl, resource.fileName || undefined);
    }

    if (isFirebaseConfigured && !resource.isDemo) {
      try {
        await recordDownload(resource.id, user);
        setResources((prev) =>
          prev.map((r) =>
            r.id === resource.id ? { ...r, downloadCount: (r.downloadCount || 0) + 1 } : r
          )
        );
        setAllResources((prev) =>
          prev.map((r) =>
            r.id === resource.id ? { ...r, downloadCount: (r.downloadCount || 0) + 1 } : r
          )
        );
      } catch {
        // Jangan halang pengguna membuka fail jika log kiraan gagal
      }
    }
  };

  const handleCreateResource = async (
    formData: ResourceFormValues,
    file: File | null,
    onProgress: (progress: number) => void
  ) => {
    if (!user) return;
    try {
      const result = await createResource(formData, file, user, onProgress);
      if (file && result.usedFallbackFolder) {
        showToast(
          'Bahan diterbitkan! Fail disimpan dalam folder e-MMI EduShare di Drive anda kerana akaun belum diberi akses Editor pada folder BAHAN MMI.',
          'warning'
        );
      } else if (file) {
        showToast('Bahan berjaya dimuat naik ke folder Drive BAHAN MMI dan diterbitkan!', 'success');
      } else {
        showToast('Bahan berjaya diterbitkan!', 'success');
      }
      await Promise.all([loadInitialData(), loadUserResources()]);
    } catch (err: unknown) {
      const friendly = formatFirebaseErrorForUser(err, 'Muat naik bahan gagal.');
      showToast(friendly, 'error');
      throw new Error(friendly);
    }
  };

  const handleUpdateResource = async (
    resource: Resource,
    updatedFields: ResourceFormValues,
    newFile: File | null,
    onProgress: (progress: number) => void
  ) => {
    if (!user) return;
    try {
      const result = await updateResource(resource, updatedFields, newFile, user, onProgress);
      if (newFile && result.usedFallbackFolder) {
        showToast(
          'Bahan dikemas kini! Fail baharu disimpan di Drive peribadi kerana tiada akses Editor pada folder BAHAN MMI.',
          'warning'
        );
      } else {
        showToast('Bahan berjaya dikemas kini.', 'success');
      }
      await Promise.all([loadInitialData(), loadUserResources()]);
    } catch (err: unknown) {
      const friendly = formatFirebaseErrorForUser(err, 'Kemas kini bahan gagal.');
      showToast(friendly, 'error');
      throw new Error(friendly);
    }
  };

  const handleDeleteResource = async (resource: Resource) => {
    if (!user) return;
    try {
      await deleteResource(resource, user);
      showToast('Bahan berjaya dipadam.', 'success');
      await Promise.all([loadInitialData(), loadUserResources()]);
    } catch (err: unknown) {
      const friendly = formatFirebaseErrorForUser(err, 'Pemadaman bahan gagal.');
      showToast(friendly, 'error');
      throw new Error(friendly);
    }
  };

  const handleAddSubject = async (name: string) => {
    try {
      await addSubject(name);
      showToast(`Mata pelajaran "${name}" berjaya ditambah.`, 'success');
      const updated = await getSubjects();
      setSubjects(updated);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menambah mata pelajaran.';
      showToast(msg, 'error');
      throw err;
    }
  };

  const handleToggleSubject = async (subjectId: string, active: boolean) => {
    try {
      await toggleSubjectActive(subjectId, active);
      showToast('Status mata pelajaran dikemas kini.', 'success');
      const updated = await getSubjects();
      setSubjects(updated);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengemas kini status subjek.';
      showToast(msg, 'error');
    }
  };

  const handleSeedSubjects = async () => {
    try {
      const count = await seedDefaultSubjects();
      showToast(`${count} mata pelajaran asas KSSM berjaya dimuatkan.`, 'success');
      const updated = await getSubjects();
      setSubjects(updated);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal memuatkan subjek asas.';
      showToast(msg, 'error');
    }
  };

  const handleQuickFilter = (partial: Partial<CatalogFilters>) => {
    setFilters({ ...DEFAULT_FILTERS, ...partial });
    setActivePage('catalog');
  };

  const analytics = useMemo(
    () => computeAnalytics(allResources, subjects),
    [allResources, subjects]
  );

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s.name])),
    [subjects]
  );

  return (
    <AppLayout activePage={activePage} onNavigate={setActivePage}>
      {activePage === 'dashboard' && (
        <DashboardPage
          resources={allResources}
          subjects={subjects}
          analytics={analytics}
          onNavigate={setActivePage}
          onQuickFilter={handleQuickFilter}
          onPreview={setPreviewResource}
          onDownload={handleDownload}
        />
      )}

      {activePage === 'catalog' && (
        <CatalogPage
          resources={resources}
          subjects={subjects}
          loading={loadingCatalog}
          filters={filters}
          onFilterChange={(field, val) => setFilters((prev) => ({ ...prev, [field]: val }))}
          onResetFilters={() => setFilters(DEFAULT_FILTERS)}
          onPreview={setPreviewResource}
          onDownload={handleDownload}
          hasMoreServer={hasMoreServer}
          onLoadMoreServer={handleLoadMoreServer}
        />
      )}

      {activePage === 'subjects' && (
        <SubjectsPage
          subjects={subjects}
          resources={allResources}
          onAddSubject={handleAddSubject}
          onToggleSubject={handleToggleSubject}
          onSeedSubjects={handleSeedSubjects}
          onSelectSubject={(subjectId) => handleQuickFilter({ subjectId })}
        />
      )}

      {activePage === 'forms' && (
        <FormsPage
          resources={allResources}
          subjects={subjects}
          onPreview={setPreviewResource}
          onDownload={handleDownload}
          onNavigate={setActivePage}
        />
      )}

      {activePage === 'upload' && (
        <UploadPage
          subjects={subjects}
          onCreateResource={handleCreateResource}
          onSuccessNavigate={() => setActivePage('my-resources')}
        />
      )}

      {activePage === 'my-resources' && (
        <MyResourcesPage
          myResources={myResources}
          subjects={subjects}
          loading={loadingMyResources}
          onPreview={setPreviewResource}
          onDownload={handleDownload}
          onUpdateResource={handleUpdateResource}
          onDeleteResource={handleDeleteResource}
          onNavigate={setActivePage}
        />
      )}

      {activePage === 'analytics' && <AnalyticsPage analytics={analytics} />}

      <PreviewModal
        resource={previewResource}
        subjectName={previewResource ? subjectMap.get(previewResource.subjectId) : ''}
        onClose={() => setPreviewResource(null)}
        onDownload={handleDownload}
      />

      <ToastContainer />
    </AppLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <OfflineProvider>
            <HubApplication />
          </OfflineProvider>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
