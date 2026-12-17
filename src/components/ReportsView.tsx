import React, { useMemo, useState } from 'react';
import { BarChart3, FileSpreadsheet, ShieldAlert } from 'lucide-react';
import { exportPerformanceCsv, PerformanceReportRow } from '../services/storageService';
import {
  Advisor,
  AgendaTask,
  Customer,
  Demand,
  Property,
  RentalContract,
} from '../types';
import { formatCurrency } from '../utils/formatters';

interface ReportsViewProps {
  currentAdvisor: Advisor;
  advisors: Advisor[];
  specialtyTags: string[];
  properties: Property[];
  customers: Customer[];
  demands: Demand[];
  contracts: RentalContract[];
  tasks: AgendaTask[];
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

type PeriodFilter = 'ALL' | 'THIS_MONTH' | 'LAST_30' | 'THIS_YEAR';

const PERIOD_LABELS: Record<PeriodFilter, string> = {
  ALL: 'Tüm Zamanlar',
  THIS_MONTH: 'Bu Ay',
  LAST_30: 'Son 30 Gün',
  THIS_YEAR: 'Bu Yıl',
};

function isInPeriod(isoDate: string, period: PeriodFilter): boolean {
  if (period === 'ALL') return true;
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  if (period === 'THIS_MONTH') {
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }
  if (period === 'THIS_YEAR') {
    return d.getFullYear() === now.getFullYear();
  }
  if (period === 'LAST_30') {
    const diff = now.getTime() - d.getTime();
    return diff >= 0 && diff <= 30 * 24 * 60 * 60 * 1000;
  }
  return true;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  currentAdvisor,
  advisors,
  specialtyTags,
  properties,
  customers,
  demands,
  contracts,
  tasks,
  onNotify,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('ALL');
  const [tagFilter, setTagFilter] = useState<string>('ALL');

  const canAccess = currentAdvisor.role === 'Broker' || currentAdvisor.role === 'Yönetici';

  const reportRows: PerformanceReportRow[] = useMemo(() => {
    const targetAdvisors = advisors.filter(
      (a) => tagFilter === 'ALL' || a.tags.includes(tagFilter)
    );

    return targetAdvisors.map((adv) => {
      const advProps = properties.filter(
        (p) => p.createdById === adv.id && isInPeriod(p.createdAt, period)
      );
      const activeProperties = advProps.filter((p) => p.status === 'Aktif').length;
      const closedProperties = advProps.filter(
        (p) => p.status === 'Satıldı' || p.status === 'Kiralandı'
      ).length;
      const volumeTL = advProps
        .filter((p) => (p.status === 'Satıldı' || p.status === 'Kiralandı') && p.currency === 'TL')
        .reduce((sum, p) => sum + p.price, 0);

      const customersCount = customers.filter(
        (c) => c.createdById === adv.id && isInPeriod(c.createdAt, period)
      ).length;
      const demandsCount = demands.filter(
        (d) => d.createdById === adv.id && isInPeriod(d.createdAt, period)
      ).length;
      const contractsCount = contracts.filter(
        (ct) => ct.createdById === adv.id && isInPeriod(ct.createdAt, period)
      ).length;
      const completedTasks = tasks.filter(
        (t) => t.assignedToId === adv.id && t.completed && isInPeriod(t.updatedAt, period)
      ).length;

      return {
        advisorName: adv.name,
        role: adv.role,
        tags: adv.tags,
        totalProperties: advProps.length,
        activeProperties,
        closedProperties,
        volumeTL,
        customersCount,
        demandsCount,
        contractsCount,
        completedTasks,
      };
    });
  }, [advisors, tagFilter, properties, customers, demands, contracts, tasks, period]);

  const totals = useMemo(() => {
    return reportRows.reduce(
      (acc, r) => ({
        totalProperties: acc.totalProperties + r.totalProperties,
        closedProperties: acc.closedProperties + r.closedProperties,
        volumeTL: acc.volumeTL + r.volumeTL,
        customersAndDemands: acc.customersAndDemands + r.customersCount + r.demandsCount,
        contractsCount: acc.contractsCount + r.contractsCount,
      }),
      {
        totalProperties: 0,
        closedProperties: 0,
        volumeTL: 0,
        customersAndDemands: 0,
        contractsCount: 0,
      }
    );
  }, [reportRows]);

  if (!canAccess) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-lg mx-auto">
        <ShieldAlert className="w-8 h-8 text-amber-700 mx-auto" />
        <h2 className="mt-3 text-base font-semibold text-[#0F172A]">Yetki Sınırı</h2>
        <p className="mt-1 text-xs text-slate-600">
          Performans raporları yalnızca <strong>Broker</strong> ve <strong>Yönetici</strong> rolleri tarafından görüntülenebilir.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
            Performans Raporları
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Dönem ve uzmanlık etiketine göre danışman üretim özeti (Sadece Broker & Yönetici)
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            exportPerformanceCsv(
              reportRows,
              PERIOD_LABELS[period],
              tagFilter === 'ALL' ? 'Tüm Etiketler' : tagFilter
            );
            onNotify('success', 'Performans raporu Excel/CSV olarak indirildi.');
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <FileSpreadsheet className="w-4 h-4 text-[#C5A028]" />
          Excel / CSV Dışa Aktar
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {(Object.keys(PERIOD_LABELS) as PeriodFilter[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPeriod(key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                period === key ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-600'
              }`}
            >
              {PERIOD_LABELS[key]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-600">Uzmanlık Etiketi:</label>
          <select
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium"
          >
            <option value="ALL">Tüm Etiketler</option>
            {specialtyTags.map((tag) => (
              <option key={tag} value={tag}>
                [{tag}]
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Toplam Portföy</p>
          <p className="mt-1.5 text-2xl font-bold font-mono-num text-[#0F172A]">
            {totals.totalProperties}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Satılan / Kiralanan</p>
          <p className="mt-1.5 text-2xl font-bold font-mono-num text-emerald-700">
            {totals.closedProperties}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Kapanan Hacim (TL)</p>
          <p className="mt-1.5 text-xl font-bold font-mono-num text-[#0F172A] truncate">
            {formatCurrency(totals.volumeTL, 'TL')}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Müşteri + Talep</p>
          <p className="mt-1.5 text-2xl font-bold font-mono-num text-[#0F172A]">
            {totals.customersAndDemands}
          </p>
        </div>
        <div className="col-span-2 lg:col-span-1 bg-[#0F172A] text-white border border-[#0F172A] rounded-xl p-4">
          <p className="text-xs text-[#C5A028]">Kira Sözleşmesi</p>
          <p className="mt-1.5 text-2xl font-bold font-mono-num">{totals.contractsCount}</p>
        </div>
      </div>

      {/* Empty State */}
      {reportRows.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <BarChart3 className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="mt-3 text-sm font-semibold text-[#0F172A]">
            Seçili kritere uygun danışman kaydı bulunamadı
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Danışman & Rol</th>
                  <th className="py-3 px-4">Uzmanlık Etiketleri</th>
                  <th className="py-3 px-4 text-right">Portföy (Aktif/Top)</th>
                  <th className="py-3 px-4 text-right">Satılan / Kiralanan</th>
                  <th className="py-3 px-4 text-right">İşlem Hacmi (TL)</th>
                  <th className="py-3 px-4 text-right">Müşteri / Talep</th>
                  <th className="py-3 px-4 text-right">Sözleşme</th>
                  <th className="py-3 px-4 text-right">Tamamlanan Görev</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {reportRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0F172A]">{row.advisorName}</p>
                      <p className="text-slate-500">{row.role}</p>
                    </td>
                    <td className="py-3 px-4">
                      {row.tags.length > 0 ? (
                        <span className="text-[#9A7B16] font-medium">
                          {row.tags.map((t) => `[${t}]`).join(' ')}
                        </span>
                      ) : (
                        <span className="text-slate-400">Etiketsiz</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">
                      {row.activeProperties} / {row.totalProperties}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold text-emerald-700">
                      {row.closedProperties}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-[#0F172A]">
                      {formatCurrency(row.volumeTL, 'TL')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">
                      {row.customersCount} / {row.demandsCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">{row.contractsCount}</td>
                    <td className="py-3 px-4 text-right font-mono-num">{row.completedTasks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards (prevents horizontal table overflow on phones) */}
          <div className="md:hidden space-y-3">
            {reportRows.map((row, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">{row.advisorName}</p>
                    <p className="text-slate-500">{row.role}</p>
                    {row.tags.length > 0 && (
                      <p className="text-[#9A7B16] font-medium mt-0.5">
                        {row.tags.map((t) => `[${t}]`).join(' ')}
                      </p>
                    )}
                  </div>
                  <span className="font-mono-num font-bold text-[#0F172A]">
                    {formatCurrency(row.volumeTL, 'TL')}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                  <div>
                    <span className="text-slate-500">Portföy (Aktif/Top): </span>
                    <span className="font-mono-num font-semibold">
                      {row.activeProperties}/{row.totalProperties}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Kapanan: </span>
                    <span className="font-mono-num font-semibold text-emerald-700">
                      {row.closedProperties}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Müşteri/Talep: </span>
                    <span className="font-mono-num font-semibold">
                      {row.customersCount}/{row.demandsCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Sözleşme/Görev: </span>
                    <span className="font-mono-num font-semibold">
                      {row.contractsCount}/{row.completedTasks}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
