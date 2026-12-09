import { FORMS } from '../constants/appConfig';
import type { AnalyticsSummaryData, Resource, Subject } from '../types';

export function computeAnalytics(
  resources: Resource[],
  subjects: Subject[]
): AnalyticsSummaryData {
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));

  const totalResources = resources.length;
  const totalDownloads = resources.reduce(
    (sum, item) => sum + (Number(item.downloadCount) || 0),
    0
  );

  let digitalCount = 0;
  let nonDigitalCount = 0;

  const bySubjectMap = new Map<string, { id: string; name: string; count: number }>();
  const byFormMap = new Map<number, number>(FORMS.map((f) => [f, 0]));
  const contributorMap = new Map<
    string,
    { name: string; count: number; downloads: number }
  >();

  resources.forEach((item) => {
    if (item.category === 'Digital') digitalCount += 1;
    else nonDigitalCount += 1;

    const subjectName = subjectMap.get(item.subjectId) || item.subjectId || 'Lain-lain';
    const existingSubj = bySubjectMap.get(item.subjectId) || {
      id: item.subjectId,
      name: subjectName,
      count: 0,
    };
    existingSubj.count += 1;
    bySubjectMap.set(item.subjectId, existingSubj);

    const formNum = Number(item.form);
    if (byFormMap.has(formNum)) {
      byFormMap.set(formNum, (byFormMap.get(formNum) || 0) + 1);
    }

    const contributorKey = item.ownerUid || item.ownerName;
    const prev = contributorMap.get(contributorKey) || {
      name: item.ownerName || 'Guru',
      count: 0,
      downloads: 0,
    };
    prev.count += 1;
    prev.downloads += Number(item.downloadCount) || 0;
    contributorMap.set(contributorKey, prev);
  });

  const bySubject = Array.from(bySubjectMap.values()).sort((a, b) => b.count - a.count);

  const byForm = Array.from(byFormMap.entries()).map(([form, count]) => ({
    form,
    label: `Tingkatan ${form}`,
    count,
  }));

  const topContributors = Array.from(contributorMap.values()).sort(
    (a, b) => b.count - a.count || b.downloads - a.downloads
  );

  return {
    totalResources,
    totalDownloads,
    digitalCount,
    nonDigitalCount,
    bySubject,
    byForm,
    topContributors,
  };
}
