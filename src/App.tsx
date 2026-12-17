import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bell,
  Building2,
  Calculator,
  CalendarClock,
  ChevronDown,
  Database,
  Download,
  FileSignature,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { ActivitiesView } from './components/ActivitiesView';
import { AgendaView } from './components/AgendaView';
import { AuthScreen } from './components/AuthScreen';
import { ContractsView } from './components/ContractsView';
import { CustomersView } from './components/CustomersView';
import { DashboardView } from './components/DashboardView';
import { DemandsView } from './components/DemandsView';
import { PortfolioView } from './components/PortfolioView';
import { PublicVitrinView } from './components/PublicVitrinView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAComponents';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { ToastContainer, ToastMessage } from './components/ToastContainer';
import { ToolsView } from './components/ToolsView';
import { createInitialDatabase } from './data/seedData';
import {
  exportDatabaseJson,
  loadDatabase,
  loadSessionAdvisorId,
  loadSupabaseConfig,
  saveDatabase,
  saveSessionAdvisorId,
  saveSupabaseConfig,
} from './services/storageService';
import {
  createAnnouncementInSupabase,
  createContractInSupabase,
  createCustomerInSupabase,
  createPortfolioInSupabase,
  createProfileInSupabase,
  createRequestInSupabase,
  createTaskInSupabase,
  deleteAnnouncementInSupabase,
  deleteContractInSupabase,
  deleteCustomerInSupabase,
  deletePortfolioInSupabase,
  deleteRequestInSupabase,
  deleteTaskInSupabase,
  fetchAllFromSupabase,
  fetchProfilesFromSupabase,
  insertActivityLogInSupabase,
  isSupabaseConfigured,
  resolveSupabaseConfig,
  subscribeToSupabaseRealtime,
  updateContractInSupabase,
  updateCustomerInSupabase,
  updatePortfolioInSupabase,
  updateProfileInSupabase,
  updateRequestInSupabase,
  updateTaskInSupabase,
} from './services/supabaseService';
import {
  ActivityLog,
  Advisor,
  AdvisorRole,
  AgendaTask,
  Announcement,
  AppSection,
  Customer,
  CustomerNote,
  Demand,
  OfficeDatabase,
  Property,
  PropertyStatus,
  RentalContract,
  SupabaseConfig,
} from './types';
import { daysUntil, formatDateTR } from './utils/formatters';

interface NavItem {
  key: AppSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: AdvisorRole[];
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Kontrol Paneli', icon: LayoutDashboard },
  { key: 'portfolio', label: 'Portföy Yönetimi', icon: Home },
  { key: 'customers', label: 'Müşteriler (CRM)', icon: Users },
  { key: 'demands', label: 'Talepler & Eşleşme', icon: Sparkles },
  { key: 'contracts', label: 'Kira Sözleşmeleri', icon: FileSignature },
  { key: 'agenda', label: 'Ajanda & Görevler', icon: CalendarClock },
  { key: 'tools', label: 'Emlak Araçları', icon: Calculator },
  { key: 'activities', label: 'İşlem Geçmişi', icon: History },
  { key: 'reports', label: 'Performans Raporları', icon: BarChart3, roles: ['Broker', 'Yönetici'] },
  { key: 'settings', label: 'Ayarlar & Veritabanı', icon: Database },
];

export default function App() {
  const [supabaseConfig, setSupabaseConfig] = useState<SupabaseConfig>(() => loadSupabaseConfig());
  const [db, setDb] = useState<OfficeDatabase>(() =>
    isSupabaseConfigured(loadSupabaseConfig()) ? createInitialDatabase() : loadDatabase()
  );
  const [sessionAdvisorId, setSessionAdvisorId] = useState<string | null>(() =>
    loadSessionAdvisorId()
  );

  // Site always opens on Public Vitrin (no mandatory login wall!)
  const [surfaceMode, setSurfaceMode] = useState<'vitrin' | 'auth' | 'crm'>('vitrin');
  const [section, setSection] = useState<AppSection>('dashboard');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [showQuickAddMenu, setShowQuickAddMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMobileMore, setShowMobileMore] = useState(false);
  const [supabaseErrorBanner, setSupabaseErrorBanner] = useState<string | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);

  const [createSignals, setCreateSignals] = useState<Record<string, number>>({
    portfolio: 0,
    customers: 0,
    demands: 0,
    contracts: 0,
    agenda: 0,
  });

  const currentAdvisor = useMemo(() => {
    if (!sessionAdvisorId) return null;
    const found = db.advisors.find((a) => a.id === sessionAdvisorId) ?? null;
    if (found && !found.isActive) return null;
    return found;
  }, [db.advisors, sessionAdvisorId]);

  const resolvedCloud = useMemo(() => resolveSupabaseConfig(supabaseConfig), [supabaseConfig]);
  const isCloudConnected = resolvedCloud.source !== 'none';

  const notify = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, type === 'error' ? 8500 : 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const reportSupabaseError = useCallback(
    (message: string) => {
      console.error('[Supabase Uyarı]', message);
      setSupabaseErrorBanner(message);
      notify('error', message);
    },
    [notify]
  );

  const commitDatabase = useCallback(
    (updater: (prev: OfficeDatabase) => OfficeDatabase) => {
      setDb((prev) => {
        const next = updater(prev);
        const stamped: OfficeDatabase = {
          ...next,
          updatedAt: new Date().toISOString(),
        };
        // Bulut bağlantısı (env veya manuel) aktifken veriler localStorage yerine doğrudan Supabase'de tutulur
        if (!isSupabaseConfigured(supabaseConfig)) {
          saveDatabase(stamped);
        }
        return stamped;
      });
    },
    [supabaseConfig]
  );

  const syncFromSupabase = useCallback(
    async (cfg: SupabaseConfig) => {
      if (!isSupabaseConfigured(cfg)) return;
      setSyncingCloud(true);
      const res = await fetchAllFromSupabase(cfg);
      setSyncingCloud(false);

      if (res.data) {
        const cloudData = res.data;
        commitDatabase((prev) => {
          const allTags = new Set(prev.specialtyTags);
          cloudData.advisors.forEach((a) => a.tags.forEach((t) => allTags.add(t)));
          cloudData.properties.forEach((p) => p.createdByTags?.forEach((t) => allTags.add(t)));

          return {
            ...prev,
            properties: cloudData.properties,
            advisors: cloudData.advisors.length > 0 ? cloudData.advisors : prev.advisors,
            customers: cloudData.customers,
            demands: cloudData.demands,
            activities:
              cloudData.activities.length > 0 ? cloudData.activities : prev.activities,
            contracts: cloudData.contracts,
            tasks: cloudData.tasks,
            announcements: cloudData.announcements,
            specialtyTags: Array.from(allTags),
          };
        });
      }

      if (!res.ok) {
        reportSupabaseError(res.message);
      } else {
        setSupabaseErrorBanner(null);
        const updatedCfg: SupabaseConfig = {
          ...cfg,
          connected: true,
          lastSyncedAt: new Date().toISOString(),
        };
        setSupabaseConfig(updatedCfg);
        saveSupabaseConfig(updatedCfg);
      }
    },
    [commitDatabase, reportSupabaseError]
  );

  // Uygulama ilk açıldığında ve aktif bulut bilgisi değiştiğinde verileri doğrudan Supabase'den çek
  useEffect(() => {
    if (isCloudConnected) {
      void syncFromSupabase(supabaseConfig);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedCloud.url, resolvedCloud.anonKey]);

  // Ofis İçi Anlık Senkronizasyon (Supabase Realtime: INSERT, UPDATE, DELETE)
  useEffect(() => {
    if (!isCloudConnected) return;

    const mergeById = <T extends { id: string }>(
      list: T[],
      event: 'INSERT' | 'UPDATE' | 'DELETE',
      record?: T,
      deletedId?: string,
      prependOnInsert = true
    ): T[] => {
      if (event === 'DELETE') {
        return deletedId ? list.filter((item) => item.id !== deletedId) : list;
      }
      if (!record) return list;
      const exists = list.some((item) => item.id === record.id);
      if (exists) {
        return list.map((item) => (item.id === record.id ? record : item));
      }
      return prependOnInsert ? [record, ...list] : [...list, record];
    };

    const subscription = subscribeToSupabaseRealtime(supabaseConfig, {
      onPortfolioChange: (event, record, deletedId) => {
        commitDatabase((prev) => {
          const nextTags = new Set(prev.specialtyTags);
          record?.createdByTags?.forEach((t) => nextTags.add(t));
          return {
            ...prev,
            properties: mergeById(prev.properties, event, record, deletedId, true),
            specialtyTags: Array.from(nextTags),
          };
        });
      },
      onCustomerChange: (event, record, deletedId) => {
        commitDatabase((prev) => ({
          ...prev,
          customers: mergeById(prev.customers, event, record, deletedId, true),
        }));
      },
      onDemandChange: (event, record, deletedId) => {
        commitDatabase((prev) => ({
          ...prev,
          demands: mergeById(prev.demands, event, record, deletedId, true),
        }));
      },
      onProfileChange: (event, record, deletedId) => {
        commitDatabase((prev) => {
          const nextTags = new Set(prev.specialtyTags);
          record?.tags?.forEach((t) => nextTags.add(t));
          return {
            ...prev,
            advisors: mergeById(prev.advisors, event, record, deletedId, false),
            specialtyTags: Array.from(nextTags),
          };
        });
      },
      onActivityChange: (event, record, deletedId) => {
        commitDatabase((prev) => ({
          ...prev,
          activities: mergeById(prev.activities, event, record, deletedId, true).slice(0, 200),
        }));
      },
      onContractChange: (event, record, deletedId) => {
        commitDatabase((prev) => ({
          ...prev,
          contracts: mergeById(prev.contracts, event, record, deletedId, true),
        }));
      },
      onTaskChange: (event, record, deletedId) => {
        commitDatabase((prev) => ({
          ...prev,
          tasks: mergeById(prev.tasks, event, record, deletedId, false),
        }));
      },
      onAnnouncementChange: (event, record, deletedId) => {
        commitDatabase((prev) => ({
          ...prev,
          announcements: mergeById(prev.announcements, event, record, deletedId, true),
        }));
      },
    });

    return () => {
      subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedCloud.url, resolvedCloud.anonKey, isCloudConnected]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowQuickAddMenu(false);
        setShowNotifications(false);
        setShowMobileMore(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const makeLog = (
    entityType: ActivityLog['entityType'],
    entityId: string,
    entityTitle: string,
    action: ActivityLog['action'],
    detail: string,
    adv: Advisor
  ): ActivityLog => ({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    entityType,
    entityId,
    entityTitle,
    action,
    advisorId: adv.id,
    advisorName: adv.name,
    timestamp: new Date().toISOString(),
    detail,
  });

  const persistActivityLog = useCallback(
    async (log: ActivityLog) => {
      if (!isSupabaseConfigured(supabaseConfig)) return;
      const res = await insertActivityLogInSupabase(supabaseConfig, log);
      if (!res.ok) {
        reportSupabaseError(res.message);
      } else if (res.data) {
        const savedLog = res.data;
        commitDatabase((prev) => ({
          ...prev,
          activities: prev.activities.map((a) => (a.id === log.id ? savedLog : a)),
        }));
      }
    },
    [commitDatabase, reportSupabaseError, supabaseConfig]
  );

  // Auth Handlers
  const handleLogin = (advisor: Advisor) => {
    setSessionAdvisorId(advisor.id);
    saveSessionAdvisorId(advisor.id);
    setSurfaceMode('crm');
    setSection('dashboard');
    notify('success', `Hoş geldiniz, ${advisor.name} (${advisor.role}).`);
  };

  const handleLogout = () => {
    setSessionAdvisorId(null);
    saveSessionAdvisorId(null);
    setShowMobileMore(false);
    setSurfaceMode('vitrin');
    notify('info', 'Oturum kapatıldı, herkese açık vitrine dönüldü.');
  };

  const handleRegister = async (data: {
    name: string;
    phone: string;
    email: string;
    password: string;
  }): Promise<Advisor | null> => {
    let existingAdvisors = db.advisors;
    if (isCloudConnected) {
      const profilesRes = await fetchProfilesFromSupabase(supabaseConfig);
      if (!profilesRes.ok) {
        reportSupabaseError(profilesRes.message);
        return null;
      }
      if (profilesRes.data) {
        existingAdvisors = profilesRes.data;
      }
    }

    const duplicate = existingAdvisors.some(
      (a) => a.email.trim().toLowerCase() === data.email.trim().toLowerCase()
    );
    if (duplicate) {
      notify('error', 'Bu e-posta adresi ile kayıtlı bir kullanıcı zaten mevcut.');
      return null;
    }

    const isFirst = existingAdvisors.length === 0;
    const assignedRole: AdvisorRole = isFirst ? 'Broker' : 'Danışman';
    const baseAdv: Omit<Advisor, 'id' | 'createdAt'> = {
      name: data.name,
      phone: data.phone,
      email: data.email,
      password: data.password,
      role: assignedRole,
      title: isFirst ? 'Ofis Sahibi / Broker' : 'Gayrimenkul Danışmanı',
      tags: [],
      authProvider: 'email',
      isActive: true,
    };

    let createdAdv: Advisor;
    if (isCloudConnected) {
      const res = await createProfileInSupabase(supabaseConfig, baseAdv);
      if (!res.ok || !res.data) {
        reportSupabaseError(res.message);
        return null;
      }
      createdAdv = res.data;
      setSupabaseErrorBanner(null);
    } else {
      createdAdv = {
        ...baseAdv,
        id: `adv-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
    }

    const log = makeLog(
      'Yetki & Ekip',
      createdAdv.id,
      `${createdAdv.name} (${createdAdv.role})`,
      'Eklendi',
      isFirst ? 'Kurucu Broker hesabı oluşturuldu.' : 'Yeni danışman hesabı oluşturuldu.',
      createdAdv
    );

    commitDatabase((prev) => ({
      ...prev,
      advisors: [...existingAdvisors.filter((a) => a.id !== createdAdv.id), createdAdv],
      activities: [log, ...prev.activities],
    }));
    void persistActivityLog(log);
    return createdAdv;
  };

  const handleGoogleLogin = async (payload: {
    name: string;
    email: string;
    phone?: string;
  }): Promise<Advisor | null> => {
    let existingAdvisors = db.advisors;
    if (isCloudConnected) {
      const profilesRes = await fetchProfilesFromSupabase(supabaseConfig);
      if (!profilesRes.ok) {
        reportSupabaseError(profilesRes.message);
        return null;
      }
      if (profilesRes.data) {
        existingAdvisors = profilesRes.data;
      }
    }

    const existing = existingAdvisors.find(
      (a) => a.email.trim().toLowerCase() === payload.email.trim().toLowerCase()
    );
    if (existing) {
      return existing.isActive ? existing : null;
    }

    const isFirst = existingAdvisors.length === 0;
    const assignedRole: AdvisorRole = isFirst ? 'Broker' : 'Danışman';
    const baseAdv: Omit<Advisor, 'id' | 'createdAt'> = {
      name: payload.name,
      email: payload.email,
      phone: payload.phone || '',
      password: `google-${Math.random().toString(36).slice(2)}`,
      role: assignedRole,
      title: isFirst ? 'Ofis Sahibi / Broker' : 'Gayrimenkul Danışmanı',
      tags: [],
      authProvider: 'google',
      isActive: true,
    };

    let created: Advisor;
    if (isCloudConnected) {
      const res = await createProfileInSupabase(supabaseConfig, baseAdv);
      if (!res.ok || !res.data) {
        reportSupabaseError(res.message);
        return null;
      }
      created = res.data;
      setSupabaseErrorBanner(null);
    } else {
      created = {
        ...baseAdv,
        id: `adv-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
    }

    const log = makeLog(
      'Yetki & Ekip',
      created.id,
      `${created.name} (${created.role})`,
      'Eklendi',
      'Google ile yeni hesap oluşturuldu.',
      created
    );

    commitDatabase((prev) => ({
      ...prev,
      advisors: [...existingAdvisors, created],
      activities: [log, ...prev.activities],
    }));
    void persistActivityLog(log);
    return created;
  };

  // Notifications
  const notifications = useMemo(() => {
    const list: { id: string; title: string; subtitle: string; target: AppSection; urgent: boolean }[] = [];

    db.contracts
      .filter((c) => c.status !== 'Sona Erdi' && daysUntil(c.endDate) <= 30)
      .forEach((c) => {
        const d = daysUntil(c.endDate);
        list.push({
          id: `not-ct-${c.id}`,
          title: `Sözleşme Bitişi: ${c.propertyTitle}`,
          subtitle: d < 0 ? `${Math.abs(d)} gün gecikti` : `${d} gün kaldı (${formatDateTR(c.endDate)})`,
          target: 'contracts',
          urgent: true,
        });
      });

    db.tasks
      .filter((t) => !t.completed && daysUntil(t.dueDate) <= 0)
      .forEach((t) => {
        const d = daysUntil(t.dueDate);
        list.push({
          id: `not-tk-${t.id}`,
          title: `${d < 0 ? 'Geciken Görev' : 'Bugünkü Randevu'}: ${t.title}`,
          subtitle: `${t.assignedToName} · ${t.dueTime}`,
          target: 'agenda',
          urgent: d < 0,
        });
      });

    db.announcements
      .filter((a) => a.priority === 'Acil Arayış')
      .slice(0, 2)
      .forEach((a) => {
        list.push({
          id: `not-ann-${a.id}`,
          title: a.title,
          subtitle: `Paylaşan: ${a.createdByName}`,
          target: 'dashboard',
          urgent: false,
        });
      });

    return list;
  }, [db.contracts, db.tasks, db.announcements]);

  // 1. Public Vitrin View
  if (surfaceMode === 'vitrin') {
    return (
      <>
        <PublicVitrinView
          properties={db.properties}
          advisors={db.advisors}
          specialtyTags={db.specialtyTags}
          loggedInAdvisor={currentAdvisor}
          onOpenAuth={() => setSurfaceMode('auth')}
          onOpenDashboard={() => {
            if (currentAdvisor) {
              setSurfaceMode('crm');
            } else {
              setSurfaceMode('auth');
            }
          }}
        />
        <OfflineIndicator />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (surfaceMode === 'crm' && syncingCloud && sessionAdvisorId && !currentAdvisor) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-[#0F172A] border-t-[#C5A028] rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-600">Supabase verileri yükleniyor...</p>
        </div>
      </div>
    );
  }

  // 2. Auth Screen (if requested or not logged in)
  if (surfaceMode === 'auth' || !currentAdvisor) {
    return (
      <>
        <AuthScreen
          advisors={db.advisors}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onGoogleLogin={handleGoogleLogin}
          onBackToVitrin={() => setSurfaceMode('vitrin')}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // 3. Authenticated Office CRM Panel
  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(currentAdvisor.role)
  );

  // Broker-only Team & Tag Handlers
  const handleUpdateAdvisorAccess = async (
    advisorId: string,
    updates: { role?: AdvisorRole; tags?: string[]; isActive?: boolean }
  ) => {
    if (currentAdvisor.role !== 'Broker') {
      notify('error', 'Bu işlem için Broker yetkisi gereklidir.');
      return;
    }
    const target = db.advisors.find((a) => a.id === advisorId);
    if (!target) return;

    if (isCloudConnected && !advisorId.startsWith('adv-')) {
      const res = await updateProfileInSupabase(supabaseConfig, advisorId, {
        ...updates,
        title: updates.role ? updates.role : undefined,
      });
      if (!res.ok) {
        reportSupabaseError(res.message);
        return;
      }
      setSupabaseErrorBanner(null);
    }

    const changes: string[] = [];
    if (updates.role && updates.role !== target.role) {
      changes.push(`Rol: ${target.role} → ${updates.role}`);
    }
    if (updates.tags !== undefined) {
      changes.push(`Etiketler: ${updates.tags.map((t) => `[${t}]`).join(' ') || 'Yok'}`);
    }
    if (updates.isActive !== undefined && updates.isActive !== target.isActive) {
      changes.push(`Durum: ${updates.isActive ? 'Aktif' : 'Pasif'}`);
    }

    const log = makeLog(
      'Yetki & Ekip',
      advisorId,
      target.name,
      'Yetki Güncellendi',
      changes.join(' · ') || 'Ekip üyesi bilgileri güncellendi.',
      currentAdvisor
    );

    commitDatabase((prev) => ({
      ...prev,
      advisors: prev.advisors.map((a) =>
        a.id === advisorId
          ? {
              ...a,
              ...updates,
              title: updates.role ? updates.role : a.title,
            }
          : a
      ),
      activities: [log, ...prev.activities],
    }));
    void persistActivityLog(log);
    notify('success', `${target.name} yetki/etiket ayarları güncellendi.`);
  };

  const handleCreateSpecialtyTag = (tagName: string) => {
    if (currentAdvisor.role !== 'Broker') return;
    const log = makeLog(
      'Yetki & Ekip',
      tagName,
      `[${tagName}]`,
      'Eklendi',
      'Yeni uzmanlık etiketi oluşturuldu.',
      currentAdvisor
    );
    commitDatabase((prev) => ({
      ...prev,
      specialtyTags: [...prev.specialtyTags, tagName],
      activities: [log, ...prev.activities],
    }));
    void persistActivityLog(log);
    notify('success', `[${tagName}] etiketi oluşturuldu.`);
  };

  const handleRenameSpecialtyTag = (oldTag: string, newTag: string) => {
    if (currentAdvisor.role !== 'Broker') return;
    const log = makeLog(
      'Yetki & Ekip',
      newTag,
      `[${oldTag}] → [${newTag}]`,
      'Güncellendi',
      'Uzmanlık etiketi adı güncellendi.',
      currentAdvisor
    );
    commitDatabase((prev) => ({
      ...prev,
      specialtyTags: prev.specialtyTags.map((t) => (t === oldTag ? newTag : t)),
      advisors: prev.advisors.map((a) => ({
        ...a,
        tags: a.tags.map((t) => (t === oldTag ? newTag : t)),
      })),
      activities: [log, ...prev.activities],
    }));
    void persistActivityLog(log);
    notify('success', `Etiket [${newTag}] olarak güncellendi.`);
  };

  const handleDeleteSpecialtyTag = (tagName: string) => {
    if (currentAdvisor.role !== 'Broker') return;
    const log = makeLog(
      'Yetki & Ekip',
      tagName,
      `[${tagName}]`,
      'Silindi',
      'Uzmanlık etiketi kaldırıldı.',
      currentAdvisor
    );
    commitDatabase((prev) => ({
      ...prev,
      specialtyTags: prev.specialtyTags.filter((t) => t !== tagName),
      advisors: prev.advisors.map((a) => ({
        ...a,
        tags: a.tags.filter((t) => t !== tagName),
      })),
      activities: [log, ...prev.activities],
    }));
    void persistActivityLog(log);
    notify('info', `[${tagName}] etiketi silindi.`);
  };

  // Domain CRUD Handlers (Direct Supabase when configured)
  const handleSaveProperty = async (
    data: Omit<
      Property,
      'id' | 'createdById' | 'createdByName' | 'createdAt' | 'updatedById' | 'updatedByName' | 'updatedAt'
    > & { id?: string }
  ): Promise<boolean> => {
    const now = new Date().toISOString();
    if (data.id) {
      const editId = data.id;
      const existing = db.properties.find((p) => p.id === editId);
      const updatedProp: Property = {
        ...(existing || ({} as Property)),
        ...data,
        id: editId,
        createdById: existing?.createdById ?? currentAdvisor.id,
        createdByName: existing?.createdByName ?? currentAdvisor.name,
        createdByRole: existing?.createdByRole ?? currentAdvisor.role,
        createdByTags: existing?.createdByTags ?? currentAdvisor.tags,
        createdAt: existing?.createdAt ?? now,
        updatedById: currentAdvisor.id,
        updatedByName: currentAdvisor.name,
        updatedAt: now,
      };

      let savedProp = updatedProp;
      if (isCloudConnected) {
        const res = editId.startsWith('prop-')
          ? await createPortfolioInSupabase(supabaseConfig, updatedProp, currentAdvisor)
          : await updatePortfolioInSupabase(supabaseConfig, editId, updatedProp, currentAdvisor);

        if (!res.ok || !res.data) {
          reportSupabaseError(res.message);
          return false;
        }
        savedProp = res.data;
        setSupabaseErrorBanner(null);
      }

      const log = makeLog(
        'Portföy',
        savedProp.id,
        savedProp.title,
        'Güncellendi',
        `${savedProp.code} portföyü güncellendi.`,
        currentAdvisor
      );

      commitDatabase((prev) => ({
        ...prev,
        properties: prev.properties.map((p) => (p.id === editId ? savedProp : p)),
        activities: [log, ...prev.activities],
      }));
      void persistActivityLog(log);
      notify('success', `${savedProp.code} portföyü güncellendi.`);
      return true;
    } else {
      const tempId = `prop-${Date.now()}`;
      const draftProp: Property = {
        ...data,
        id: tempId,
        createdById: currentAdvisor.id,
        createdByName: currentAdvisor.name,
        createdByRole: currentAdvisor.role,
        createdByTags: currentAdvisor.tags,
        createdAt: now,
        updatedById: currentAdvisor.id,
        updatedByName: currentAdvisor.name,
        updatedAt: now,
      };

      let savedProp = draftProp;
      if (isCloudConnected) {
        const res = await createPortfolioInSupabase(supabaseConfig, draftProp, currentAdvisor);
        if (!res.ok || !res.data) {
          reportSupabaseError(res.message);
          return false;
        }
        savedProp = res.data;
        setSupabaseErrorBanner(null);
      }

      const log = makeLog(
        'Portföy',
        savedProp.id,
        savedProp.title,
        'Eklendi',
        `${savedProp.code} · ${savedProp.listingType} ${savedProp.category} eklendi.`,
        currentAdvisor
      );

      commitDatabase((prev) => ({
        ...prev,
        properties: [savedProp, ...prev.properties],
        activities: [log, ...prev.activities],
      }));
      void persistActivityLog(log);
      notify(
        'success',
        isCloudConnected
          ? `${savedProp.code} Supabase portfolios tablosuna kaydedildi.`
          : `${savedProp.code} portföyü eklendi.`
      );
      return true;
    }
  };

  const handleChangePropertyStatus = async (id: string, status: PropertyStatus) => {
    const target = db.properties.find((p) => p.id === id);
    if (!target || target.status === status) return;

    const updatedProp: Property = {
      ...target,
      status,
      updatedById: currentAdvisor.id,
      updatedByName: currentAdvisor.name,
      updatedAt: new Date().toISOString(),
    };

    let savedProp = updatedProp;
    if (isCloudConnected && !id.startsWith('prop-')) {
      const adv = db.advisors.find((a) => a.id === target.createdById) ?? currentAdvisor;
      const res = await updatePortfolioInSupabase(supabaseConfig, id, updatedProp, adv);
      if (!res.ok || !res.data) {
        reportSupabaseError(res.message);
        return;
      }
      savedProp = res.data;
      setSupabaseErrorBanner(null);
    }

    const log = makeLog(
      'Portföy',
      savedProp.id,
      savedProp.title,
      'Durum Değişti',
      `${savedProp.code}: ${target.status} → ${status}`,
      currentAdvisor
    );

    commitDatabase((prev) => ({
      ...prev,
      properties: prev.properties.map((p) => (p.id === id ? savedProp : p)),
      activities: [log, ...prev.activities],
    }));
    void persistActivityLog(log);
    notify('success', `${savedProp.code} durumu "${status}" olarak güncellendi.`);
  };

  const handleDeleteProperty = async (id: string) => {
    const target = db.properties.find((p) => p.id === id);
    if (!target) return;

    if (isCloudConnected && !id.startsWith('prop-')) {
      const res = await deletePortfolioInSupabase(supabaseConfig, id);
      if (!res.ok) {
        reportSupabaseError(res.message);
        return;
      }
      setSupabaseErrorBanner(null);
    }

    const log = makeLog(
      'Portföy',
      id,
      target.title,
      'Silindi',
      `${target.code} portföyü silindi.`,
      currentAdvisor
    );

    commitDatabase((prev) => ({
      ...prev,
      properties: prev.properties.filter((p) => p.id !== id),
      activities: [log, ...prev.activities],
    }));
    void persistActivityLog(log);
    notify('info', 'Portföy kaydı silindi.');
  };

  const handleSaveCustomer = async (
    data: Omit<
      Customer,
      'id' | 'notes' | 'createdById' | 'createdByName' | 'createdAt' | 'updatedById' | 'updatedByName' | 'updatedAt'
    > & { id?: string }
  ): Promise<boolean> => {
    const now = new Date().toISOString();
    if (data.id) {
      const editId = data.id;
      const existing = db.customers.find((c) => c.id === editId);
      const updatedCust: Customer = {
        ...(existing || ({} as Customer)),
        ...data,
        id: editId,
        notes: existing?.notes ?? [],
        createdById: existing?.createdById ?? currentAdvisor.id,
        createdByName: existing?.createdByName ?? currentAdvisor.name,
        createdAt: existing?.createdAt ?? now,
        updatedById: currentAdvisor.id,
        updatedByName: currentAdvisor.name,
        updatedAt: now,
      };

      let savedCust = updatedCust;
      if (isCloudConnected) {
        const res = editId.startsWith('cust-')
          ? await createCustomerInSupabase(supabaseConfig, updatedCust)
          : await updateCustomerInSupabase(supabaseConfig, editId, updatedCust);
        if (!res.ok || !res.data) {
          reportSupabaseError(res.message);
          return false;
        }
        savedCust = res.data;
        setSupabaseErrorBanner(null);
      }

      const log = makeLog(
        'Müşteri',
        savedCust.id,
        savedCust.name,
        'Güncellendi',
        'Müşteri kartı güncellendi.',
        currentAdvisor
      );

      commitDatabase((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.id === editId ? savedCust : c)),
        activities: [log, ...prev.activities],
      }));
      void persistActivityLog(log);
      notify('success', 'Müşteri bilgileri güncellendi.');
      return true;
    } else {
      const tempId = `cust-${Date.now()}`;
      const newCust: Customer = {
        ...data,
        id: tempId,
        notes: [],
        createdById: currentAdvisor.id,
        createdByName: currentAdvisor.name,
        createdAt: now,
        updatedById: currentAdvisor.id,
        updatedByName: currentAdvisor.name,
        updatedAt: now,
      };

      let savedCust = newCust;
      if (isCloudConnected) {
        const res = await createCustomerInSupabase(supabaseConfig, newCust);
        if (!res.ok || !res.data) {
          reportSupabaseError(res.message);
          return false;
        }
        savedCust = res.data;
        setSupabaseErrorBanner(null);
      }

      const log = makeLog(
        'Müşteri',
        savedCust.id,
        savedCust.name,
        'Eklendi',
        `${savedCust.tags.join(', ')} etiketiyle müşteri eklendi.`,
        currentAdvisor
      );

      commitDatabase((prev) => ({
        ...prev,
        customers: [savedCust, ...prev.customers],
        activities: [log, ...prev.activities],
      }));
      void persistActivityLog(log);
      notify('success', 'Yeni müşteri eklendi.');
      return true;
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    const target = db.customers.find((c) => c.id === id);
    if (!target) return;

    if (isCloudConnected && !id.startsWith('cust-')) {
      const res = await deleteCustomerInSupabase(supabaseConfig, id);
      if (!res.ok) {
        reportSupabaseError(res.message);
        return;
      }
      setSupabaseErrorBanner(null);
    }

    const log = makeLog('Müşteri', id, target.name, 'Silindi', 'Müşteri kartı silindi.', currentAdvisor);

    commitDatabase((prev) => ({
      ...prev,
      customers: prev.customers.filter((c) => c.id !== id),
      activities: [log, ...prev.activities],
    }));
    void persistActivityLog(log);
    notify('info', 'Müşteri kaydı silindi.');
  };

  const handleAddCustomerNote = async (
    customerId: string,
    note: Omit<CustomerNote, 'id' | 'date' | 'advisorId' | 'advisorName'>
  ) => {
    const now = new Date().toISOString();
    const target = db.customers.find((c) => c.id === customerId);
    if (!target) return;
    const newNote: CustomerNote = {
      ...note,
      id: `cn-${Date.now()}`,
      date: now,
      advisorId: currentAdvisor.id,
      advisorName: currentAdvisor.name,
    };

    const updatedCust: Customer = {
      ...target,
      notes: [newNote, ...target.notes],
      updatedById: currentAdvisor.id,
      updatedByName: currentAdvisor.name,
      updatedAt: now,
    };

    let savedCust = updatedCust;
    if (isCloudConnected && !customerId.startsWith('cust-')) {
      const res = await updateCustomerInSupabase(supabaseConfig, customerId, updatedCust);
      if (!res.ok || !res.data) {
        reportSupabaseError(res.message);
        return;
      }
      savedCust = res.data;
      setSupabaseErrorBanner(null);
    }

    const log = makeLog(
      'Müşteri',
      customerId,
      target.name,
      'Güncellendi',
      `Yeni ${note.type.toLowerCase()} notu eklendi.`,
      currentAdvisor
    );

    commitDatabase((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => (c.id === customerId ? savedCust : c)),
      activities: [log, ...prev.activities],
    }));
    void persistActivityLog(log);
    notify('success', 'Görüşme notu eklendi.');
  };

  const handleSaveDemand = async (
    data: Omit<
      Demand,
      'id' | 'createdById' | 'createdByName' | 'createdAt' | 'updatedById' | 'updatedByName' | 'updatedAt'
    > & { id?: string }
  ): Promise<boolean> => {
    const now = new Date().toISOString();
    const label = `${data.customerName} (${data.district} ${data.category})`;
    if (data.id) {
      const editId = data.id;
      const existing = db.demands.find((d) => d.id === editId);
      const updatedDemand: Demand = {
        ...(existing || ({} as Demand)),
        ...data,
        id: editId,
        createdById: existing?.createdById ?? currentAdvisor.id,
        createdByName: existing?.createdByName ?? currentAdvisor.name,
        createdAt: existing?.createdAt ?? now,
        updatedById: currentAdvisor.id,
        updatedByName: currentAdvisor.name,
        updatedAt: now,
      };

      let savedDemand = updatedDemand;
      if (isCloudConnected) {
        const res = editId.startsWith('dem-')
          ? await createRequestInSupabase(supabaseConfig, updatedDemand)
          : await updateRequestInSupabase(supabaseConfig, editId, updatedDemand);
        if (!res.ok || !res.data) {
          reportSupabaseError(res.message);
          return false;
        }
        savedDemand = res.data;
        setSupabaseErrorBanner(null);
      }

      const log = makeLog('Talep', savedDemand.id, label, 'Güncellendi', 'Talep kriterleri güncellendi.', currentAdvisor);

      commitDatabase((prev) => ({
        ...prev,
        demands: prev.demands.map((d) => (d.id === editId ? savedDemand : d)),
        activities: [log, ...prev.activities],
      }));
      void persistActivityLog(log);
      notify('success', 'Talep güncellendi.');
      return true;
    } else {
      const tempId = `dem-${Date.now()}`;
      const newDemand: Demand = {
        ...data,
        id: tempId,
        createdById: currentAdvisor.id,
        createdByName: currentAdvisor.name,
        createdAt: now,
        updatedById: currentAdvisor.id,
        updatedByName: currentAdvisor.name,
        updatedAt: now,
      };

      let savedDemand = newDemand;
      if (isCloudConnected) {
        const res = await createRequestInSupabase(supabaseConfig, newDemand);
        if (!res.ok || !res.data) {
          reportSupabaseError(res.message);
          return false;
        }
        savedDemand = res.data;
        setSupabaseErrorBanner(null);
      }

      const log = makeLog('Talep', savedDemand.id, label, 'Eklendi', 'Yeni müşteri talebi oluşturuldu.', currentAdvisor);

      commitDatabase((prev) => ({
        ...prev,
        demands: [savedDemand, ...prev.demands],
        activities: [log, ...prev.activities],
      }));
      void persistActivityLog(log);
      notify('success', 'Yeni talep oluşturuldu.');
      return true;
    }
  };

  const handleDeleteDemand = async (id: string) => {
    const target = db.demands.find((d) => d.id === id);
    if (!target) return;

    if (isCloudConnected && !id.startsWith('dem-')) {
      const res = await deleteRequestInSupabase(supabaseConfig, id);
      if (!res.ok) {
        reportSupabaseError(res.message);
        return;
      }
      setSupabaseErrorBanner(null);
    }

    const log = makeLog('Talep', id, target.customerName, 'Silindi', 'Talep silindi.', currentAdvisor);

    commitDatabase((prev) => ({
      ...prev,
      demands: prev.demands.filter((d) => d.id !== id),
      activities: [log, ...prev.activities],
    }));
    void persistActivityLog(log);
    notify('info', 'Talep silindi.');
  };

  const handleSaveContract = async (
    data: Omit<
      RentalContract,
      'id' | 'createdById' | 'createdByName' | 'createdAt' | 'updatedById' | 'updatedByName' | 'updatedAt'
    > & { id?: string }
  ) => {
    const now = new Date().toISOString();
    if (data.id) {
      const editId = data.id;
      const existing = db.contracts.find((c) => c.id === editId);
      const updatedContract: RentalContract = {
        ...(existing || ({} as RentalContract)),
        ...data,
        id: editId,
        createdById: existing?.createdById ?? currentAdvisor.id,
        createdByName: existing?.createdByName ?? currentAdvisor.name,
        createdAt: existing?.createdAt ?? now,
        updatedById: currentAdvisor.id,
        updatedByName: currentAdvisor.name,
        updatedAt: now,
      };

      let savedContract = updatedContract;
      if (isCloudConnected) {
        const res = editId.startsWith('cont-')
          ? await createContractInSupabase(supabaseConfig, updatedContract)
          : await updateContractInSupabase(supabaseConfig, editId, updatedContract);
        if (!res.ok || !res.data) {
          reportSupabaseError(res.message);
          return;
        }
        savedContract = res.data;
        setSupabaseErrorBanner(null);
      }

      const log = makeLog('Sözleşme', savedContract.id, savedContract.propertyTitle, 'Güncellendi', `Kiracı: ${savedContract.tenantName}`, currentAdvisor);
      commitDatabase((prev) => ({
        ...prev,
        contracts: prev.contracts.map((c) => (c.id === editId ? savedContract : c)),
        activities: [log, ...prev.activities],
      }));
      void persistActivityLog(log);
      notify('success', 'Kira sözleşmesi güncellendi.');
    } else {
      const tempId = `cont-${Date.now()}`;
      const newContract: RentalContract = {
        ...data,
        id: tempId,
        createdById: currentAdvisor.id,
        createdByName: currentAdvisor.name,
        createdAt: now,
        updatedById: currentAdvisor.id,
        updatedByName: currentAdvisor.name,
        updatedAt: now,
      };

      let savedContract = newContract;
      if (isCloudConnected) {
        const res = await createContractInSupabase(supabaseConfig, newContract);
        if (!res.ok || !res.data) {
          reportSupabaseError(res.message);
          return;
        }
        savedContract = res.data;
        setSupabaseErrorBanner(null);
      }

      const log = makeLog('Sözleşme', savedContract.id, savedContract.propertyTitle, 'Eklendi', `Kiracı: ${savedContract.tenantName}`, currentAdvisor);
      commitDatabase((prev) => ({
        ...prev,
        contracts: [savedContract, ...prev.contracts],
        activities: [log, ...prev.activities],
      }));
      void persistActivityLog(log);
      notify('success', 'Yeni kira sözleşmesi kaydedildi.');
    }
  };

  const handleDeleteContract = async (id: string) => {
    const target = db.contracts.find((c) => c.id === id);
    if (!target) return;

    if (isCloudConnected && !id.startsWith('cont-')) {
      const res = await deleteContractInSupabase(supabaseConfig, id);
      if (!res.ok) {
        reportSupabaseError(res.message);
        return;
      }
      setSupabaseErrorBanner(null);
    }

    const log = makeLog('Sözleşme', id, target.propertyTitle, 'Silindi', 'Sözleşme silindi.', currentAdvisor);
    commitDatabase((prev) => ({
      ...prev,
      contracts: prev.contracts.filter((c) => c.id !== id),
      activities: [log, ...prev.activities],
    }));
    void persistActivityLog(log);
    notify('info', 'Kira sözleşmesi silindi.');
  };

  const handleSaveTask = async (
    data: Omit<
      AgendaTask,
      'id' | 'createdById' | 'createdByName' | 'createdAt' | 'updatedById' | 'updatedByName' | 'updatedAt'
    > & { id?: string }
  ) => {
    const now = new Date().toISOString();
    if (data.id) {
      const editId = data.id;
      const existing = db.tasks.find((t) => t.id === editId);
      const updatedTask: AgendaTask = {
        ...(existing || ({} as AgendaTask)),
        ...data,
        id: editId,
        createdById: existing?.createdById ?? currentAdvisor.id,
        createdByName: existing?.createdByName ?? currentAdvisor.name,
        createdAt: existing?.createdAt ?? now,
        updatedById: currentAdvisor.id,
        updatedByName: currentAdvisor.name,
        updatedAt: now,
      };

      let savedTask = updatedTask;
      if (isCloudConnected) {
        const res = editId.startsWith('task-')
          ? await createTaskInSupabase(supabaseConfig, updatedTask)
          : await updateTaskInSupabase(supabaseConfig, editId, updatedTask);
        if (!res.ok || !res.data) {
          reportSupabaseError(res.message);
          return;
        }
        savedTask = res.data;
        setSupabaseErrorBanner(null);
      }

      const log = makeLog('Ajanda', savedTask.id, savedTask.title, 'Güncellendi', `${savedTask.type} · ${savedTask.dueDate}`, currentAdvisor);
      commitDatabase((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === editId ? savedTask : t)),
        activities: [log, ...prev.activities],
      }));
      void persistActivityLog(log);
      notify('success', 'Ajanda görevi güncellendi.');
    } else {
      const tempId = `task-${Date.now()}`;
      const newTask: AgendaTask = {
        ...data,
        id: tempId,
        createdById: currentAdvisor.id,
        createdByName: currentAdvisor.name,
        createdAt: now,
        updatedById: currentAdvisor.id,
        updatedByName: currentAdvisor.name,
        updatedAt: now,
      };

      let savedTask = newTask;
      if (isCloudConnected) {
        const res = await createTaskInSupabase(supabaseConfig, newTask);
        if (!res.ok || !res.data) {
          reportSupabaseError(res.message);
          return;
        }
        savedTask = res.data;
        setSupabaseErrorBanner(null);
      }

      const log = makeLog('Ajanda', savedTask.id, savedTask.title, 'Eklendi', `${savedTask.type} · ${savedTask.dueDate} ${savedTask.dueTime}`, currentAdvisor);
      commitDatabase((prev) => ({
        ...prev,
        tasks: [savedTask, ...prev.tasks],
        activities: [log, ...prev.activities],
      }));
      void persistActivityLog(log);
      notify('success', 'Yeni görev ajandaya eklendi.');
    }
  };

  const handleToggleTask = async (id: string) => {
    const target = db.tasks.find((t) => t.id === id);
    if (!target) return;
    const nextCompleted = !target.completed;
    const updatedTask: AgendaTask = {
      ...target,
      completed: nextCompleted,
      updatedById: currentAdvisor.id,
      updatedByName: currentAdvisor.name,
      updatedAt: new Date().toISOString(),
    };

    let savedTask = updatedTask;
    if (isCloudConnected && !id.startsWith('task-')) {
      const res = await updateTaskInSupabase(supabaseConfig, id, updatedTask);
      if (!res.ok || !res.data) {
        reportSupabaseError(res.message);
        return;
      }
      savedTask = res.data;
      setSupabaseErrorBanner(null);
    }

    const log = makeLog(
      'Ajanda',
      savedTask.id,
      savedTask.title,
      'Durum Değişti',
      nextCompleted ? 'Görev tamamlandı.' : 'Görev tekrar açıldı.',
      currentAdvisor
    );
    commitDatabase((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? savedTask : t)),
      activities: [log, ...prev.activities],
    }));
    void persistActivityLog(log);
    notify('success', nextCompleted ? 'Görev tamamlandı.' : 'Görev tekrar açıldı.');
  };

  const handleDeleteTask = async (id: string) => {
    const target = db.tasks.find((t) => t.id === id);
    if (!target) return;

    if (isCloudConnected && !id.startsWith('task-')) {
      const res = await deleteTaskInSupabase(supabaseConfig, id);
      if (!res.ok) {
        reportSupabaseError(res.message);
        return;
      }
      setSupabaseErrorBanner(null);
    }

    const log = makeLog('Ajanda', id, target.title, 'Silindi', 'Görev silindi.', currentAdvisor);
    commitDatabase((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
      activities: [log, ...prev.activities],
    }));
    void persistActivityLog(log);
    notify('info', 'Görev silindi.');
  };

  const handleAddAnnouncement = async (data: {
    title: string;
    message: string;
    priority: Announcement['priority'];
  }) => {
    const tempId = `ann-${Date.now()}`;
    const newAnn: Announcement = {
      id: tempId,
      ...data,
      createdById: currentAdvisor.id,
      createdByName: currentAdvisor.name,
      createdAt: new Date().toISOString(),
    };

    let savedAnn = newAnn;
    if (isCloudConnected) {
      const res = await createAnnouncementInSupabase(supabaseConfig, newAnn);
      if (!res.ok || !res.data) {
        reportSupabaseError(res.message);
        return;
      }
      savedAnn = res.data;
      setSupabaseErrorBanner(null);
    }

    const log = makeLog('Duyuru', savedAnn.id, savedAnn.title, 'Eklendi', `${savedAnn.priority} olarak yayınlandı.`, currentAdvisor);
    commitDatabase((prev) => ({
      ...prev,
      announcements: [savedAnn, ...prev.announcements],
      activities: [log, ...prev.activities],
    }));
    void persistActivityLog(log);
    notify('success', 'Duyuru yayınlandı.');
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (isCloudConnected && !id.startsWith('ann-')) {
      const res = await deleteAnnouncementInSupabase(supabaseConfig, id);
      if (!res.ok) {
        reportSupabaseError(res.message);
        return;
      }
      setSupabaseErrorBanner(null);
    }

    commitDatabase((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== id),
    }));
    notify('info', 'Duyuru kaldırıldı.');
  };

  const handleQuickAddTrigger = (target: 'portfolio' | 'customers' | 'demands' | 'contracts' | 'agenda') => {
    setShowQuickAddMenu(false);
    setSection(target);
    setCreateSignals((prev) => ({ ...prev, [target]: (prev[target] || 0) + 1 }));
  };

  const activeNavLabel = visibleNavItems.find((n) => n.key === section)?.label ?? 'Ofis Paneli';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-[#0F172A] text-white border-r border-slate-800 z-40">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/10 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-[#C5A028]/15 border border-[#C5A028]/50 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5 text-[#C5A028]" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-white truncate">
              Kolaybakı Altın Emlak
            </p>
            <p className="text-[11px] text-[#C5A028] truncate">Ofis Yönetim CRM</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSection(item.key)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors text-left whitespace-nowrap ${
                  active
                    ? 'bg-[#C5A028] text-[#0F172A] font-semibold'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#0F172A]' : 'text-[#C5A028]'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2.5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#C5A028]/20 border border-[#C5A028]/40 flex items-center justify-center text-xs font-bold text-[#F3E5AB] shrink-0">
              {currentAdvisor.name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{currentAdvisor.name}</p>
              <p className="text-[11px] text-slate-400 truncate">{currentAdvisor.role}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSurfaceMode('vitrin')}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-white/10 hover:bg-white/20 py-2 text-xs font-semibold text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#C5A028]" />
            Vitrine Dön
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-white/15 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Oturumu Kapat
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-20 lg:pb-8">
        <header className="no-print sticky top-0 z-30 h-14 sm:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden w-8 h-8 rounded-lg bg-[#0F172A] flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4 text-[#C5A028]" />
            </div>
            <h1 className="text-sm sm:text-base font-semibold text-[#0F172A] truncate">
              {activeNavLabel}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSurfaceMode('vitrin')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#C5A028]" />
              <span className="hidden sm:inline">Vitrine Dön</span>
              <span className="sm:hidden">Vitrin</span>
            </button>

            <PWAInstallButton variant="header" />

            <button
              type="button"
              onClick={() => {
                exportDatabaseJson(db);
                notify('success', 'Tüm ofis verileri JSON yedeği olarak indirildi.');
              }}
              title="Hızlı Yedek Al (JSON)"
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-[#C5A028]" />
              Yedek Al
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowQuickAddMenu(!showQuickAddMenu);
                  setShowNotifications(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white px-3 sm:px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 text-[#C5A028]" />
                <span>Yeni Ekle</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-300 hidden sm:inline" />
              </button>

              {showQuickAddMenu && (
                <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50 text-xs">
                  <button
                    type="button"
                    onClick={() => handleQuickAddTrigger('portfolio')}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-50 font-medium text-[#0F172A]"
                  >
                    + Yeni Portföy Ekle
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAddTrigger('customers')}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-50 font-medium text-[#0F172A]"
                  >
                    + Yeni Müşteri Kartı
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAddTrigger('demands')}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-50 font-medium text-[#0F172A]"
                  >
                    + Yeni Müşteri Talebi
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAddTrigger('contracts')}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-50 font-medium text-[#0F172A]"
                  >
                    + Yeni Kira Sözleşmesi
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAddTrigger('agenda')}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-50 font-medium text-[#0F172A]"
                  >
                    + Yeni Görev / Randevu
                  </button>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowQuickAddMenu(false);
                }}
                aria-label="Bildirimler"
                className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0F172A] hover:bg-slate-50"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center font-mono-num">
                    {notifications.length}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#0F172A]">
                      Ofis Uyarıları ({notifications.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      className="text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-center text-xs text-slate-500">
                        Aktif uyarı bulunmuyor.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setSection(n.target);
                            setShowNotifications(false);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors"
                        >
                          <p
                            className={`text-xs font-semibold ${
                              n.urgent ? 'text-red-700' : 'text-[#0F172A]'
                            }`}
                          >
                            {n.title}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{n.subtitle}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Cloud Database Not Connected Warning Banner */}
        {!isCloudConnected && (
          <div className="no-print bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5">
            <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  <strong>Bulut Veritabanı Bağlı Değil:</strong> Veriler şu an yalnızca bu cihazda (localStorage) saklanıyor.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSection('settings')}
                className="font-semibold underline hover:text-amber-800 whitespace-nowrap"
              >
                Supabase Bağlantısını Yapılandır
              </button>
            </div>
          </div>
        )}

        {/* Prominent Red Supabase Error Banner */}
        {supabaseErrorBanner && (
          <div className="no-print bg-red-600 text-white px-4 sm:px-6 py-2.5">
            <div className="max-w-[1360px] mx-auto flex items-start justify-between gap-3 text-xs">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-white shrink-0 mt-0.5" />
                <div>
                  <strong>Supabase Hatası:</strong> {supabaseErrorBanner}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setSection('settings')}
                  className="underline font-semibold hover:text-red-100"
                >
                  Ayarlara Git
                </button>
                <button
                  type="button"
                  onClick={() => setSupabaseErrorBanner(null)}
                  aria-label="Hata uyarısını kapat"
                  className="p-0.5 rounded hover:bg-red-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {syncingCloud && (
          <div className="no-print bg-slate-100 border-b border-slate-200 px-4 sm:px-6 py-1.5 text-[11px] text-slate-600 text-center">
            Supabase bulut tabloları senkronize ediliyor...
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {section === 'dashboard' && (
            <DashboardView
              currentAdvisor={currentAdvisor}
              advisors={db.advisors}
              specialtyTags={db.specialtyTags}
              properties={db.properties}
              demands={db.demands}
              contracts={db.contracts}
              tasks={db.tasks}
              announcements={db.announcements}
              activities={db.activities}
              onNavigate={setSection}
              onAddAnnouncement={handleAddAnnouncement}
              onDeleteAnnouncement={handleDeleteAnnouncement}
            />
          )}

          {section === 'portfolio' && (
            <PortfolioView
              properties={db.properties}
              demands={db.demands}
              advisors={db.advisors}
              specialtyTags={db.specialtyTags}
              currentAdvisor={currentAdvisor}
              openCreateSignal={createSignals.portfolio}
              onSaveProperty={handleSaveProperty}
              onChangeStatus={handleChangePropertyStatus}
              onDeleteProperty={handleDeleteProperty}
              onLogDocument={(prop, docType) => {
                commitDatabase((prev) => ({
                  ...prev,
                  activities: [
                    makeLog(
                      'Portföy',
                      prop.id,
                      prop.title,
                      'Belge Oluşturuldu',
                      `${prop.code} için ${docType} yazdırıldı.`,
                      currentAdvisor
                    ),
                    ...prev.activities,
                  ],
                }));
              }}
              onNotify={notify}
            />
          )}

          {section === 'customers' && (
            <CustomersView
              customers={db.customers}
              advisors={db.advisors}
              openCreateSignal={createSignals.customers}
              onSaveCustomer={handleSaveCustomer}
              onDeleteCustomer={handleDeleteCustomer}
              onAddNote={handleAddCustomerNote}
            />
          )}

          {section === 'demands' && (
            <DemandsView
              demands={db.demands}
              properties={db.properties}
              customers={db.customers}
              currentAdvisor={currentAdvisor}
              openCreateSignal={createSignals.demands}
              onSaveDemand={handleSaveDemand}
              onDeleteDemand={handleDeleteDemand}
            />
          )}

          {section === 'contracts' && (
            <ContractsView
              contracts={db.contracts}
              properties={db.properties}
              openCreateSignal={createSignals.contracts}
              onSaveContract={handleSaveContract}
              onDeleteContract={handleDeleteContract}
            />
          )}

          {section === 'agenda' && (
            <AgendaView
              tasks={db.tasks}
              advisors={db.advisors}
              properties={db.properties}
              currentAdvisor={currentAdvisor}
              openCreateSignal={createSignals.agenda}
              onSaveTask={handleSaveTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {section === 'tools' && <ToolsView />}

          {section === 'activities' && (
            <ActivitiesView
              activities={db.activities}
              advisors={db.advisors}
              specialtyTags={db.specialtyTags}
            />
          )}

          {section === 'reports' && (
            <ReportsView
              currentAdvisor={currentAdvisor}
              advisors={db.advisors}
              specialtyTags={db.specialtyTags}
              properties={db.properties}
              customers={db.customers}
              demands={db.demands}
              contracts={db.contracts}
              tasks={db.tasks}
              onNotify={notify}
            />
          )}

          {section === 'settings' && (
            <SettingsView
              db={db}
              currentAdvisor={currentAdvisor}
              supabaseConfig={supabaseConfig}
              onUpdateSupabaseConfig={(cfg) => {
                setSupabaseConfig(cfg);
                saveSupabaseConfig(cfg);
              }}
              onSyncFromSupabase={syncFromSupabase}
              onReplaceDatabase={(nextDb, reason) => {
                const log = makeLog('Sistem', 'db', 'Ofis Veritabanı', 'Güncellendi', reason, currentAdvisor);
                commitDatabase(() => ({
                  ...nextDb,
                  activities: [log, ...nextDb.activities],
                }));
                void persistActivityLog(log);
              }}
              onUpdateAdvisorAccess={handleUpdateAdvisorAccess}
              onCreateSpecialtyTag={handleCreateSpecialtyTag}
              onRenameSpecialtyTag={handleRenameSpecialtyTag}
              onDeleteSpecialtyTag={handleDeleteSpecialtyTag}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center">
        {[
          { key: 'dashboard' as AppSection, label: 'Panel', icon: LayoutDashboard },
          { key: 'portfolio' as AppSection, label: 'Portföy', icon: Home },
          { key: 'customers' as AppSection, label: 'Müşteri', icon: Users },
          { key: 'demands' as AppSection, label: 'Talepler', icon: Sparkles },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setSection(tab.key);
                setShowMobileMore(false);
              }}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
                active ? 'text-[#0F172A] font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? 'text-[#C5A028]' : ''}`} />
              <span className="text-[10px] tracking-tight">{tab.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setShowMobileMore(!showMobileMore)}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
            ['contracts', 'agenda', 'tools', 'activities', 'reports', 'settings'].includes(section) ||
            showMobileMore
              ? 'text-[#0F172A] font-semibold'
              : 'text-slate-500'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] tracking-tight">Menü</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {showMobileMore && (
        <div className="no-print lg:hidden fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs flex items-end">
          <div className="w-full bg-white rounded-t-3xl p-5 pb-8 space-y-4">
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-[#0F172A]">{currentAdvisor.name}</p>
                <p className="text-xs text-slate-500">
                  {currentAdvisor.role}
                  {currentAdvisor.tags.length > 0 && ` · ${currentAdvisor.tags.map((t) => `[${t}]`).join(' ')}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMobileMore(false)}
                className="p-2 rounded-lg text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {visibleNavItems
                .filter((i) => !['dashboard', 'portfolio', 'customers', 'demands'].includes(i.key))
                .map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setSection(item.key);
                        setShowMobileMore(false);
                      }}
                      className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-left font-semibold text-[#0F172A]"
                    >
                      <Icon className="w-4 h-4 text-[#C5A028] shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSurfaceMode('vitrin');
                  setShowMobileMore(false);
                }}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-xs font-semibold text-[#0F172A]"
              >
                <ArrowLeft className="w-4 h-4 text-[#C5A028]" />
                Vitrine Dön
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] py-3 text-xs font-semibold text-white"
              >
                <LogOut className="w-4 h-4" />
                Çıkış Yap
              </button>
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
