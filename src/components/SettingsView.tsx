import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  Database,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  ShieldCheck,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  fetchAllFromSupabase,
  isSupabaseConfigured,
  pushDatabaseToSupabase,
  resolveSupabaseConfig,
  SUPABASE_SETUP_SQL,
  testSupabaseConnection,
} from '../services/supabaseService';
import {
  exportDatabaseCsv,
  exportDatabaseJson,
  validateImportedDatabase,
} from '../services/storageService';
import { Advisor, AdvisorRole, OfficeDatabase, SupabaseConfig } from '../types';
import { formatDateTimeTR } from '../utils/formatters';
import { PWAInstallButton } from './PWAComponents';

interface SettingsViewProps {
  db: OfficeDatabase;
  currentAdvisor: Advisor;
  supabaseConfig: SupabaseConfig;
  onUpdateSupabaseConfig: (config: SupabaseConfig) => void;
  onSyncFromSupabase?: (config: SupabaseConfig) => Promise<void>;
  onReplaceDatabase: (nextDb: OfficeDatabase, reason: string) => void;
  onUpdateAdvisorAccess: (
    advisorId: string,
    updates: { role?: AdvisorRole; tags?: string[]; isActive?: boolean }
  ) => void;
  onCreateSpecialtyTag: (tagName: string) => void;
  onRenameSpecialtyTag: (oldTag: string, newTag: string) => void;
  onDeleteSpecialtyTag: (tagName: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const ALL_ROLES: AdvisorRole[] = ['Broker', 'Yönetici', 'Müdür', 'Danışman'];

export const SettingsView: React.FC<SettingsViewProps> = ({
  db,
  currentAdvisor,
  supabaseConfig,
  onUpdateSupabaseConfig,
  onSyncFromSupabase,
  onReplaceDatabase,
  onUpdateAdvisorAccess,
  onCreateSpecialtyTag,
  onRenameSpecialtyTag,
  onDeleteSpecialtyTag,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<'team' | 'database'>('team');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Tag management state (Broker only)
  const [newTagName, setNewTagName] = useState('');
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editingTagValue, setEditingTagValue] = useState('');

  // Supabase state
  const [url, setUrl] = useState(supabaseConfig.url);
  const [anonKey, setAnonKey] = useState(supabaseConfig.anonKey);
  const [busy, setBusy] = useState(false);
  const [showSql, setShowSql] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  const isBroker = currentAdvisor.role === 'Broker';
  const resolvedCloud = resolveSupabaseConfig(supabaseConfig);
  const isCloudConnected = isSupabaseConfigured(supabaseConfig);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = validateImportedDatabase(text);
      onReplaceDatabase(imported, 'JSON yedeğinden geri yükleme yapıldı');
      onNotify('success', 'Yedek dosyası başarıyla geri yüklendi.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Yedek dosyası okunamadı.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const buildConfig = (connectedFlag?: boolean): SupabaseConfig => {
    const manualUrl = url.trim();
    const manualKey = anonKey.trim();
    const candidate: SupabaseConfig = {
      url: manualUrl,
      anonKey: manualKey,
      tableName: 'portfolios',
      autoSync: true,
      lastSyncedAt: supabaseConfig.lastSyncedAt,
      connected: connectedFlag ?? isSupabaseConfigured({ ...supabaseConfig, url: manualUrl, anonKey: manualKey }),
    };
    return candidate;
  };

  const handleSaveSupabase = async (e: React.FormEvent) => {
    e.preventDefault();
    setCloudError(null);
    const cfg = buildConfig();
    onUpdateSupabaseConfig(cfg);
    if (isSupabaseConfigured(cfg)) {
      setBusy(true);
      const testRes = await testSupabaseConnection(cfg);
      onUpdateSupabaseConfig({ ...cfg, connected: testRes.ok });
      if (!testRes.ok) {
        setCloudError(testRes.errorDetail || testRes.message);
        onNotify('error', testRes.message);
      } else {
        onNotify('success', testRes.message);
        if (onSyncFromSupabase) {
          await onSyncFromSupabase({ ...cfg, connected: true });
        }
      }
      setBusy(false);
    } else {
      onNotify('info', 'Manuel bağlantı bilgileri temizlendi; yerel moda geçildi.');
    }
  };

  const handleTestConnection = async () => {
    setBusy(true);
    setCloudError(null);
    const cfg = buildConfig();
    const res = await testSupabaseConnection(cfg);
    onUpdateSupabaseConfig({ ...cfg, connected: res.ok });
    setBusy(false);
    if (!res.ok) {
      setCloudError(res.errorDetail || res.message);
    }
    onNotify(res.ok ? 'success' : 'error', res.message);
  };

  const handlePushCloud = async () => {
    setBusy(true);
    setCloudError(null);
    const cfg = buildConfig();
    const res = await pushDatabaseToSupabase(cfg, db);
    if (res.ok) {
      const updatedCfg = {
        ...cfg,
        connected: true,
        lastSyncedAt: new Date().toISOString(),
      };
      onUpdateSupabaseConfig(updatedCfg);
      if (onSyncFromSupabase) {
        await onSyncFromSupabase(updatedCfg);
      }
    } else {
      setCloudError(res.errorDetail || res.message);
    }
    setBusy(false);
    onNotify(res.ok ? 'success' : 'error', res.message);
  };

  const handlePullCloud = async () => {
    setBusy(true);
    setCloudError(null);
    const cfg = buildConfig();
    const res = await fetchAllFromSupabase(cfg);
    if (res.ok && res.data) {
      onReplaceDatabase(
        {
          ...db,
          properties: res.data.properties,
          advisors: res.data.advisors.length > 0 ? res.data.advisors : db.advisors,
          customers: res.data.customers,
          demands: res.data.demands,
          activities: res.data.activities.length > 0 ? res.data.activities : db.activities,
        },
        'Supabase tablolarından güncel veriler çekildi'
      );
      onUpdateSupabaseConfig({
        ...cfg,
        connected: true,
        lastSyncedAt: new Date().toISOString(),
      });
    } else {
      setCloudError(res.errorDetail || res.message);
    }
    setBusy(false);
    onNotify(res.ok ? 'success' : 'error', res.message);
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      onNotify('success', 'SQL kurulum kodu panoya kopyalandı.');
    } catch {
      onNotify('info', 'Kodu manuel olarak seçip kopyalayabilirsiniz.');
    }
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTagName.trim();
    if (!cleaned) return;
    if (db.specialtyTags.some((t) => t.toLocaleLowerCase('tr-TR') === cleaned.toLocaleLowerCase('tr-TR'))) {
      onNotify('error', 'Bu uzmanlık etiketi zaten mevcut.');
      return;
    }
    onCreateSpecialtyTag(cleaned);
    setNewTagName('');
  };

  const handleSaveRenameTag = (oldTag: string) => {
    const cleaned = editingTagValue.trim();
    if (!cleaned || cleaned === oldTag) {
      setEditingTag(null);
      return;
    }
    onRenameSpecialtyTag(oldTag, cleaned);
    setEditingTag(null);
  };

  const toggleAdvisorTag = (adv: Advisor, tag: string) => {
    const exists = adv.tags.includes(tag);
    const nextTags = exists ? adv.tags.filter((t) => t !== tag) : [...adv.tags, tag];
    onUpdateAdvisorAccess(adv.id, { tags: nextTags });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
              Ayarlar, Ekip Yetkileri & Veritabanı
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                isCloudConnected
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isCloudConnected ? 'bg-emerald-600' : 'bg-amber-600'
                }`}
              />
              {isCloudConnected ? 'Bulut Senkronizasyonu Aktif (Otomatik)' : 'Yerel Mod'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Ekip rolleri, uzmanlık etiketleri, ortak bulut bağlantısı ve JSON/CSV yedekleme
          </p>
        </div>
        <PWAInstallButton variant="settings" />
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('team')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === 'team' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-600'
          }`}
        >
          <Users className="w-4 h-4 text-[#C5A028]" />
          Ekip & Yetki Yönetimi
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('database')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === 'database' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-600'
          }`}
        >
          <Database className="w-4 h-4 text-[#C5A028]" />
          Veritabanı & Yedekleme
        </button>
      </div>

      {activeTab === 'team' ? (
        <div className="space-y-6">
          {!isBroker && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <p>
                Rol değiştirme, özel etiket oluşturma ve kullanıcıyı aktif/pasif yapma yetkisi yalnızca <strong>Broker</strong> rolüne aittir. Mevcut ekip yapısını aşağıda inceleyebilirsiniz.
              </p>
            </div>
          )}

          {/* Specialty Tags Management */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#C5A028]" />
                <h3 className="text-base font-semibold text-[#0F172A]">
                  Uzmanlık Etiketleri ({db.specialtyTags.length})
                </h3>
              </div>
              {isBroker && (
                <form onSubmit={handleAddTag} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    placeholder="Yeni etiket (Örn: Yalı Uzmanı)"
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:outline-none focus:border-[#0F172A]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] text-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#C5A028]" />
                    Etiket Ekle
                  </button>
                </form>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {db.specialtyTags.map((tag) => (
                <div
                  key={tag}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs bg-slate-50/70"
                >
                  {editingTag === tag ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <input
                        type="text"
                        value={editingTagValue}
                        onChange={(e) => setEditingTagValue(e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveRenameTag(tag)}
                        className="p-1 text-emerald-700 hover:bg-emerald-50 rounded"
                        title="Kaydet"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingTag(null)}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded"
                        title="İptal"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="font-semibold text-[#0F172A]">[{tag}]</span>
                      {isBroker && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTag(tag);
                              setEditingTagValue(tag);
                            }}
                            title="Düzenle"
                            className="p-1 text-slate-500 hover:text-[#0F172A]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSpecialtyTag(tag)}
                            title="Sil"
                            className="p-1 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Advisors Role, Tag Assignment, Active/Passive Management */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <ShieldCheck className="w-4 h-4 text-[#C5A028]" />
              <h3 className="text-base font-semibold text-[#0F172A]">
                Ekip Üyeleri, Roller & Etiket Atamaları ({db.advisors.length})
              </h3>
            </div>

            <div className="divide-y divide-slate-100">
              {db.advisors.map((adv) => {
                const isSelf = adv.id === currentAdvisor.id;
                return (
                  <div key={adv.id} className="py-4 first:pt-1 last:pb-1 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[#0F172A]">{adv.name}</p>
                          {isSelf && (
                            <span className="text-[11px] font-semibold text-[#9A7B16]">
                              (Siz)
                            </span>
                          )}
                          <span
                            className={`text-xs font-semibold ${
                              adv.isActive ? 'text-emerald-700' : 'text-red-600'
                            }`}
                          >
                            · {adv.isActive ? 'Aktif' : 'Pasif'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-mono-num mt-0.5">
                          {adv.email} · {adv.phone}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {isBroker ? (
                          <>
                            <select
                              aria-label={`${adv.name} rolü`}
                              value={adv.role}
                              disabled={isSelf}
                              onChange={(e) =>
                                onUpdateAdvisorAccess(adv.id, {
                                  role: e.target.value as AdvisorRole,
                                })
                              }
                              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-[#0F172A] disabled:opacity-60"
                            >
                              {ALL_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() =>
                                onUpdateAdvisorAccess(adv.id, { isActive: !adv.isActive })
                              }
                              className={`rounded-lg border px-3 py-1.5 font-semibold disabled:opacity-50 ${
                                adv.isActive
                                  ? 'border-red-200 text-red-700 hover:bg-red-50'
                                  : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                              }`}
                            >
                              {adv.isActive ? 'Pasife Al' : 'Aktifleştir'}
                            </button>
                          </>
                        ) : (
                          <span className="font-semibold text-[#0F172A]">Rol: {adv.role}</span>
                        )}
                      </div>
                    </div>

                    {/* Assigned Tags */}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-slate-500">
                        Uzmanlık Etiketleri:
                      </p>
                      {isBroker ? (
                        <div className="flex flex-wrap gap-1.5">
                          {db.specialtyTags.map((tag) => {
                            const selected = adv.tags.includes(tag);
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => toggleAdvisorTag(adv, tag)}
                                className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                                  selected
                                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                {selected ? `✓ [${tag}]` : `+ ${tag}`}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs font-medium text-[#9A7B16]">
                          {adv.tags.length > 0
                            ? adv.tags.map((t) => `[${t}]`).join(' ')
                            : 'Henüz uzmanlık etiketi atanmamış'}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        /* Database & Backup Tab */
        <div className="space-y-5">
          {!isCloudConnected && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-950">
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Bulut Veritabanı Bağlı Değil</p>
                <p className="mt-0.5 text-amber-900">
                  Şu anda yalnızca bu cihazdaki yerel depolama (localStorage) kullanılıyor. Ofisteki tüm cihazları eşitlemek için aşağıdan Supabase Project URL ve Anon Key girin.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Local Backup & Restore */}
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <Database className="w-4 h-4 text-[#C5A028]" />
                <h3 className="text-base font-semibold text-[#0F172A]">
                  Yedekleme & Dışa Aktarım
                </h3>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div>
                  <p className="text-slate-500">Portföy</p>
                  <p className="font-mono-num text-base font-bold text-[#0F172A]">
                    {db.properties.length}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Müşteri / Talep</p>
                  <p className="font-mono-num text-base font-bold text-[#0F172A]">
                    {db.customers.length} / {db.demands.length}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Sözleşme</p>
                  <p className="font-mono-num text-base font-bold text-[#0F172A]">
                    {db.contracts.length}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    exportDatabaseJson(db);
                    onNotify('success', 'Tüm veriler JSON yedeği olarak indirildi.');
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white py-2.5 px-4 text-xs font-semibold transition-colors"
                >
                  <Download className="w-4 h-4 text-[#C5A028]" />
                  Tüm Verileri Yedekle (JSON İndir)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    exportDatabaseCsv(db);
                    onNotify('success', 'Excel uyumlu CSV raporu indirildi.');
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-[#0F172A] py-2.5 px-4 text-xs font-semibold transition-colors"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                  Excel / CSV Dışa Aktar
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#C5A028] bg-[#C5A028]/10 hover:bg-[#C5A028]/20 text-[#0F172A] py-2.5 px-4 text-xs font-semibold transition-colors"
                >
                  <Upload className="w-4 h-4 text-[#9A7B16]" />
                  Yedekten Geri Yükle
                </button>
              </div>

              <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                {isCloudConnected ? 'Son güncelleme:' : 'Son yerel kayıt:'}{' '}
                <span className="font-mono-num">{formatDateTimeTR(db.updatedAt)}</span>
              </p>
            </section>

            {/* Supabase Cloud Layer */}
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Cloud className="w-4 h-4 text-[#C5A028]" />
                  <h3 className="text-base font-semibold text-[#0F172A]">
                    Supabase Ortak Bulut Veritabanı
                  </h3>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    isCloudConnected
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isCloudConnected ? 'bg-emerald-600' : 'bg-amber-600'
                    }`}
                  />
                  {isCloudConnected ? 'Bulut Senkronizasyonu Aktif (Otomatik)' : 'Yerel Mod'}
                </span>
              </div>

              <form onSubmit={handleSaveSupabase} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Supabase Project URL
                  </label>
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder={
                      resolvedCloud.hasEnv
                        ? 'Ortam değişkeninden otomatik okunuyor (VITE_SUPABASE_URL)'
                        : 'https://proje-id.supabase.co'
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Supabase Anon Key
                  </label>
                  <input
                    type="password"
                    value={anonKey}
                    onChange={(e) => setAnonKey(e.target.value)}
                    placeholder={
                      resolvedCloud.hasEnv
                        ? 'Ortam değişkeninden otomatik okunuyor (VITE_SUPABASE_ANON_KEY)'
                        : 'eyJhbGciOiJIUzI1NiIsInR5cCI6...'
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
                  />
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-[11px] text-slate-600 space-y-1">
                  <p>
                    {resolvedCloud.source === 'env' ? (
                      <>
                        <strong className="text-emerald-800">Ortam Değişkenleri Aktif:</strong>{' '}
                        Alanlar boş bırakıldığı için Vercel / sistem ortam değişkenlerindeki Supabase bağlantısı otomatik kullanılıyor.
                      </>
                    ) : resolvedCloud.source === 'manual' ? (
                      <>
                        <strong className="text-[#0F172A]">Manuel Bağlantı Aktif:</strong>{' '}
                        Yukarıda girilen URL ve Anon Key kullanılıyor. Alanları boşaltıp kaydederseniz varsa ortam değişkenlerine dönülür.
                      </>
                    ) : (
                      <>
                        Ortam değişkeni bulunamadı. Bağlanmak için yukarıya Supabase Project URL ve Anon Key girin.
                      </>
                    )}
                  </p>
                  <p>
                    Bağlantı aktif olduğunda ekleme, güncelleme ve silme işlemleri anlık Realtime senkronizasyonuyla doğrudan{' '}
                    <strong className="text-[#0F172A]">
                      portfolios, customers, requests, profiles, activity_logs
                    </strong>{' '}
                    tabloları üzerinden yürütülür.
                  </p>
                </div>

                {cloudError && (
                  <div className="rounded-xl bg-red-50 border border-red-300 px-3.5 py-2.5 text-xs text-red-800 whitespace-pre-wrap font-medium">
                    {cloudError}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-lg bg-[#0F172A] text-white px-4 py-2 font-semibold hover:bg-slate-800 disabled:opacity-50"
                  >
                    {busy ? 'Bağlanıyor...' : 'Kaydet ve Bağlan'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleTestConnection}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
                    Tabloları & Sütunları Test Et
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 text-xs">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handlePushCloud}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 px-3 font-semibold disabled:opacity-50"
                >
                  <CloudUpload className="w-4 h-4" />
                  Buluta Gönder (Push)
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handlePullCloud}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[#0F172A] text-[#0F172A] hover:bg-slate-50 py-2.5 px-3 font-semibold disabled:opacity-50"
                >
                  <CloudDownload className="w-4 h-4" />
                  Buluttan Çek (Pull)
                </button>
              </div>

              {supabaseConfig.lastSyncedAt && (
                <p className="text-[11px] text-slate-500 font-mono-num">
                  Son Bulut Eşitleme: {formatDateTimeTR(supabaseConfig.lastSyncedAt)}
                </p>
              )}

              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowSql(!showSql)}
                  className="text-xs font-semibold text-[#9A7B16] hover:underline"
                >
                  {showSql ? 'SQL Kurulum Kodunu Gizle' : 'Supabase Tablo Kurulum SQL Kodunu Göster'}
                </button>
                {showSql && (
                  <div className="mt-2 bg-[#0F172A] text-slate-100 rounded-xl p-3 text-[11px] font-mono-num relative">
                    <button
                      type="button"
                      onClick={handleCopySql}
                      className="absolute top-2 right-2 inline-flex items-center gap-1 rounded bg-white/10 hover:bg-white/20 px-2 py-1 text-[10px]"
                    >
                      <Copy className="w-3 h-3" />
                      Kopyala
                    </button>
                    <pre className="overflow-x-auto whitespace-pre-wrap pr-14">
                      {SUPABASE_SETUP_SQL}
                    </pre>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
