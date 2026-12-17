import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Megaphone,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  ActivityLog,
  Advisor,
  AgendaTask,
  Announcement,
  AppSection,
  Demand,
  Property,
  RentalContract,
} from '../types';
import { daysUntil, formatCurrency, formatDateTR, formatDateTimeTR } from '../utils/formatters';

interface DashboardViewProps {
  currentAdvisor: Advisor;
  advisors: Advisor[];
  specialtyTags: string[];
  properties: Property[];
  demands: Demand[];
  contracts: RentalContract[];
  tasks: AgendaTask[];
  announcements: Announcement[];
  activities: ActivityLog[];
  onNavigate: (section: AppSection) => void;
  onAddAnnouncement: (data: { title: string; message: string; priority: Announcement['priority'] }) => void;
  onDeleteAnnouncement: (id: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  currentAdvisor,
  advisors,
  specialtyTags,
  properties,
  demands,
  contracts,
  tasks,
  announcements,
  activities,
  onNavigate,
  onAddAnnouncement,
  onDeleteAnnouncement,
}) => {
  const [activityAdvisorFilter, setActivityAdvisorFilter] = useState<string>('ALL');
  const [activityTagFilter, setActivityTagFilter] = useState<string>('ALL');
  const [showAnnForm, setShowAnnForm] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annPriority, setAnnPriority] = useState<Announcement['priority']>('Acil Arayış');

  const advisorMap = useMemo(() => {
    const m = new Map<string, Advisor>();
    advisors.forEach((a) => m.set(a.id, a));
    return m;
  }, [advisors]);

  const kpis = useMemo(() => {
    const activePortfolios = properties.filter((p) => p.status === 'Aktif' || p.status === 'Opsiyonlu').length;
    const activeDemands = demands.filter((d) => d.status !== 'Tamamlandı').length;
    const upcomingTasks = tasks.filter((t) => !t.completed).length;
    const closedCount = properties.filter((p) => p.status === 'Satıldı' || p.status === 'Kiralandı').length;
    const activeContracts = contracts.filter((c) => c.status !== 'Sona Erdi').length;

    const monthlyContractRentSum = contracts
      .filter((c) => c.status !== 'Sona Erdi' && c.currency === 'TL')
      .reduce((acc, c) => acc + c.monthlyRent, 0);

    return {
      activePortfolios,
      activeDemands,
      upcomingTasks,
      closedCount,
      activeContracts,
      monthlyContractRentSum,
    };
  }, [properties, demands, tasks, contracts]);

  const expiringContracts = useMemo(() => {
    return contracts
      .filter((c) => c.status !== 'Sona Erdi')
      .map((c) => ({ contract: c, remainingDays: daysUntil(c.endDate) }))
      .filter((item) => item.remainingDays <= 30)
      .sort((a, b) => a.remainingDays - b.remainingDays);
  }, [contracts]);

  const overdueOrTodayTasks = useMemo(() => {
    return tasks
      .filter((t) => !t.completed)
      .map((t) => ({ task: t, days: daysUntil(t.dueDate) }))
      .filter((item) => item.days <= 3)
      .sort((a, b) => a.days - b.days);
  }, [tasks]);

  const filteredActivities = useMemo(() => {
    return activities
      .filter((act) => {
        if (activityAdvisorFilter !== 'ALL' && act.advisorId !== activityAdvisorFilter) {
          return false;
        }
        if (activityTagFilter !== 'ALL') {
          const adv = advisorMap.get(act.advisorId);
          if (!adv || !adv.tags.includes(activityTagFilter)) return false;
        }
        return true;
      })
      .slice(0, 12);
  }, [activities, activityAdvisorFilter, activityTagFilter, advisorMap]);

  const handleCreateAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;
    onAddAnnouncement({
      title: annTitle.trim(),
      message: annMessage.trim(),
      priority: annPriority,
    });
    setAnnTitle('');
    setAnnMessage('');
    setShowAnnForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Kolaybakı Altın Emlak · {currentAdvisor.role}
            {currentAdvisor.tags.length > 0 && (
              <span className="text-[#9A7B16] ml-1.5">
                {currentAdvisor.tags.map((t) => `[${t}]`).join(' ')}
              </span>
            )}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] mt-0.5 text-balance">
            Hoş geldiniz, {currentAdvisor.name}
          </h2>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <UserCheck className="w-4 h-4 text-[#C5A028]" />
          <span>Ofis Ekibi: {advisors.filter((a) => a.isActive).length} aktif kullanıcı</span>
        </div>
      </div>

      {/* 5 Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('portfolio')}
          className="text-left bg-white border border-slate-200 hover:border-[#C5A028] rounded-xl p-4 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500">Aktif Portföy</p>
          <p className="mt-2 text-2xl font-bold text-[#0F172A] font-mono-num">
            {kpis.activePortfolios}
          </p>
          <p className="mt-1 text-xs text-slate-500">Yayında & Opsiyonlu</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('demands')}
          className="text-left bg-white border border-slate-200 hover:border-[#C5A028] rounded-xl p-4 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500">Aktif Talep</p>
          <p className="mt-2 text-2xl font-bold text-[#0F172A] font-mono-num">
            {kpis.activeDemands}
          </p>
          <p className="mt-1 text-xs text-slate-500">Eşleştirme bekleyen</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('agenda')}
          className="text-left bg-white border border-slate-200 hover:border-[#C5A028] rounded-xl p-4 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500">Yaklaşan Randevu</p>
          <p className="mt-2 text-2xl font-bold text-[#0F172A] font-mono-num">
            {kpis.upcomingTasks}
          </p>
          <p className="mt-1 text-xs text-slate-500">Bekleyen görevler</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('contracts')}
          className="text-left bg-white border border-slate-200 hover:border-[#C5A028] rounded-xl p-4 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500">Kira Sözleşmeleri</p>
          <p className="mt-2 text-xl sm:text-2xl font-bold text-[#0F172A] font-mono-num truncate">
            {kpis.activeContracts}
          </p>
          <p className="mt-1 text-xs text-slate-500 truncate">
            {kpis.monthlyContractRentSum > 0
              ? `Aylık: ${formatCurrency(kpis.monthlyContractRentSum, 'TL')}`
              : 'Aktif sözleşme'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('portfolio')}
          className="col-span-2 lg:col-span-1 text-left bg-[#0F172A] text-white border border-[#0F172A] rounded-xl p-4 transition-colors hover:bg-slate-800"
        >
          <p className="text-xs font-medium text-[#C5A028]">Satılan / Kiralanan</p>
          <p className="mt-2 text-2xl font-bold font-mono-num">{kpis.closedCount}</p>
          <p className="mt-1 text-xs text-slate-300">Kapanan işlemler</p>
        </button>
      </div>

      {/* 30-Day Contract Expiration Warning */}
      {expiringContracts.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-amber-950">
                  Sözleşme Bitiş Uyarısı ({expiringContracts.length} Kira Sözleşmesi 30 Gün İçinde Doluyor)
                </h3>
                <div className="mt-1.5 space-y-1 text-xs text-amber-900">
                  {expiringContracts.map(({ contract, remainingDays }) => (
                    <p key={contract.id}>
                      <span className="font-semibold">{contract.propertyTitle}</span> · Kiracı:{' '}
                      {contract.tenantName} ·{' '}
                      <span className="font-mono-num font-semibold">
                        {remainingDays < 0
                          ? `${Math.abs(remainingDays)} gün gecikti`
                          : remainingDays === 0
                          ? 'Bugün bitiyor'
                          : `${remainingDays} gün kaldı (${formatDateTR(contract.endDate)})`}
                      </span>
                    </p>
                  ))}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('contracts')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-900 text-white px-3.5 py-2 text-xs font-semibold hover:bg-amber-800 whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              Sözleşmeleri Gör
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Office Announcements & Upcoming Appointments */}
        <div className="lg:col-span-6 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#C5A028]" />
                <h3 className="text-base font-semibold text-[#0F172A]">Ofis İçi Duyuru Panosu</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAnnForm(!showAnnForm)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] text-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-[#C5A028]" />
                Duyuru Ekle
              </button>
            </div>

            {showAnnForm && (
              <form
                onSubmit={handleCreateAnnouncement}
                className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Duyuru Başlığı
                    </label>
                    <input
                      type="text"
                      required
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="Örn: Acil Arsa Arayışı"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#0F172A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Öncelik</label>
                    <select
                      value={annPriority}
                      onChange={(e) => setAnnPriority(e.target.value as Announcement['priority'])}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#0F172A]"
                    >
                      <option value="Acil Arayış">Acil Arayış</option>
                      <option value="Yönetim Duyurusu">Yönetim Duyurusu</option>
                      <option value="Normal">Normal</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">İçerik</label>
                  <textarea
                    required
                    rows={2}
                    value={annMessage}
                    onChange={(e) => setAnnMessage(e.target.value)}
                    placeholder="Ofis ekibine duyuru veya müşteri arayış notunu yazın..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAnnForm(false)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-white"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800"
                  >
                    Yayınla
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-slate-100 mt-2">
              {announcements.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Henüz paylaşılmış bir ofis duyurusu bulunmuyor.
                </p>
              ) : (
                announcements.map((ann) => (
                  <div key={ann.id} className="py-3.5 first:pt-2 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span
                            className={`font-semibold ${
                              ann.priority === 'Acil Arayış'
                                ? 'text-red-700'
                                : ann.priority === 'Yönetim Duyurusu'
                                ? 'text-[#9A7B16]'
                                : 'text-slate-600'
                            }`}
                          >
                            {ann.priority}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{ann.createdByName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">{formatDateTimeTR(ann.createdAt)}</span>
                        </div>
                        <h4 className="mt-1 text-sm font-semibold text-[#0F172A]">{ann.title}</h4>
                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">{ann.message}</p>
                      </div>
                      {(currentAdvisor.role === 'Broker' ||
                        currentAdvisor.role === 'Yönetici' ||
                        ann.createdById === currentAdvisor.id) && (
                        <button
                          type="button"
                          onClick={() => onDeleteAnnouncement(ann.id)}
                          aria-label="Duyuruyu sil"
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-[#C5A028]" />
                <h3 className="text-base font-semibold text-[#0F172A]">Yaklaşan Randevular</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('agenda')}
                className="text-xs font-semibold text-[#0F172A] hover:underline"
              >
                Tüm Ajanda
              </button>
            </div>
            <div className="divide-y divide-slate-100 mt-2">
              {overdueOrTodayTasks.length === 0 ? (
                <p className="py-5 text-sm text-slate-500 text-center">
                  Yaklaşan veya geciken görev bulunmuyor.
                </p>
              ) : (
                overdueOrTodayTasks.map(({ task, days }) => {
                  const isOverdue = days < 0;
                  return (
                    <div key={task.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                          <span className={isOverdue ? 'text-red-700 font-semibold' : 'text-slate-500'}>
                            {isOverdue ? 'GECİKMİŞ' : days === 0 ? 'BUGÜN' : `${days} gün sonra`}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-500">{task.type}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-500">{task.assignedToName}</span>
                        </div>
                        <p className="mt-1 text-sm font-medium text-[#0F172A]">{task.title}</p>
                      </div>
                      <span className="font-mono-num text-xs text-slate-600 shrink-0">
                        {formatDateTR(task.dueDate)} {task.dueTime}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Right: Kimin Ne Attığı (Canlı İşlem Geçmişi) */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#0F172A]">
                  Kimin Ne Attığı (Canlı İşlem Geçmişi)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kayıt ekleme, güncelleme ve yetki değişiklikleri
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('activities')}
                className="text-xs font-semibold text-[#0F172A] hover:underline whitespace-nowrap"
              >
                Tüm Geçmiş
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                aria-label="Danışmana göre filtrele"
                value={activityAdvisorFilter}
                onChange={(e) => setActivityAdvisorFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A]"
              >
                <option value="ALL">Tüm Danışmanlar</option>
                {advisors.map((adv) => (
                  <option key={adv.id} value={adv.id}>
                    {adv.name} ({adv.role})
                  </option>
                ))}
              </select>
              <select
                aria-label="Uzmanlık etiketine göre filtrele"
                value={activityTagFilter}
                onChange={(e) => setActivityTagFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A]"
              >
                <option value="ALL">Tüm Uzmanlık Etiketleri</option>
                {specialtyTags.map((tag) => (
                  <option key={tag} value={tag}>
                    [{tag}]
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {filteredActivities.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Henüz işlem geçmişi kaydı bulunmuyor.
              </p>
            ) : (
              filteredActivities.map((act) => {
                const adv = advisorMap.get(act.advisorId);
                return (
                  <div key={act.id} className="py-3.5 first:pt-2 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span className="font-semibold text-[#0F172A]">{act.advisorName}</span>
                        {adv && adv.tags.length > 0 && (
                          <span className="text-[#9A7B16] font-medium">
                            {adv.tags.map((t) => `[${t}]`).join(' ')}
                          </span>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{act.entityType}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#9A7B16] font-medium">{act.action}</span>
                      </div>
                      <span className="font-mono-num shrink-0">{formatDateTimeTR(act.timestamp)}</span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#0F172A]">{act.entityTitle}</p>
                    {act.detail && <p className="mt-0.5 text-xs text-slate-600">{act.detail}</p>}
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
