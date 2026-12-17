import React, { useMemo, useState } from 'react';
import { History, Search } from 'lucide-react';
import { ActivityLog, Advisor } from '../types';
import { formatDateTimeTR } from '../utils/formatters';

interface ActivitiesViewProps {
  activities: ActivityLog[];
  advisors: Advisor[];
  specialtyTags: string[];
}

const ENTITY_TYPES: ActivityLog['entityType'][] = [
  'Portföy',
  'Müşteri',
  'Talep',
  'Sözleşme',
  'Ajanda',
  'Duyuru',
  'Yetki & Ekip',
  'Sistem',
];

export const ActivitiesView: React.FC<ActivitiesViewProps> = ({
  activities,
  advisors,
  specialtyTags,
}) => {
  const [search, setSearch] = useState('');
  const [advisorFilter, setAdvisorFilter] = useState('ALL');
  const [tagFilter, setTagFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const advisorMap = useMemo(() => {
    const m = new Map<string, Advisor>();
    advisors.forEach((a) => m.set(a.id, a));
    return m;
  }, [advisors]);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    return activities.filter((act) => {
      if (advisorFilter !== 'ALL' && act.advisorId !== advisorFilter) return false;
      if (typeFilter !== 'ALL' && act.entityType !== typeFilter) return false;
      if (tagFilter !== 'ALL') {
        const adv = advisorMap.get(act.advisorId);
        if (!adv || !adv.tags.includes(tagFilter)) return false;
      }
      if (q) {
        const hay = `${act.advisorName} ${act.entityTitle} ${act.detail} ${act.entityType} ${act.action}`.toLocaleLowerCase(
          'tr-TR'
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activities, search, advisorFilter, tagFilter, typeFilter, advisorMap]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
          Kimin Ne Attığı (Canlı İşlem Geçmişi)
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Portföy, müşteri, talep, sözleşme ve rol/etiket değişikliklerinin tamamı
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Kayıt veya detay ara..."
            className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#0F172A]"
          />
        </div>

        <select
          value={advisorFilter}
          onChange={(e) => setAdvisorFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
        >
          <option value="ALL">Tüm Danışmanlar</option>
          {advisors.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} ({a.role})
            </option>
          ))}
        </select>

        <select
          value={tagFilter}
          onChange={(e) => setTagFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
        >
          <option value="ALL">Tüm Uzmanlık Etiketleri</option>
          {specialtyTags.map((t) => (
            <option key={t} value={t}>
              [{t}]
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
        >
          <option value="ALL">Tüm İşlem Türleri</option>
          {ENTITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Log List */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <History className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="mt-3 text-sm font-semibold text-[#0F172A]">
              İşlem geçmişi kaydı bulunamadı
            </p>
          </div>
        ) : (
          filtered.map((act) => {
            const adv = advisorMap.get(act.advisorId);
            return (
              <div key={act.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                    <span className="font-semibold text-[#0F172A]">{act.advisorName}</span>
                    {adv && (
                      <>
                        <span className="text-slate-400">({adv.role})</span>
                        {adv.tags.length > 0 && (
                          <span className="text-[#9A7B16] font-medium">
                            {adv.tags.map((t) => `[${t}]`).join(' ')}
                          </span>
                        )}
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{act.entityType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#9A7B16]">{act.action}</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#0F172A]">{act.entityTitle}</p>
                  {act.detail && <p className="mt-0.5 text-xs text-slate-600">{act.detail}</p>}
                </div>
                <span className="font-mono-num text-xs text-slate-500 shrink-0">
                  {formatDateTimeTR(act.timestamp)}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
