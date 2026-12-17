import React, { useMemo, useState } from 'react';
import {
  Building2,
  Copy,
  Edit3,
  Eye,
  FileText,
  ImagePlus,
  LayoutGrid,
  Lock,
  MapPin,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Table as TableIcon,
  Trash2,
  X,
} from 'lucide-react';
import {
  Advisor,
  Currency,
  DeedStatus,
  Demand,
  ListingType,
  Property,
  PropertyCategory,
  PropertyStatus,
} from '../types';
import {
  buildPropertyWhatsAppMessage,
  buildWhatsAppLink,
  formatCurrency,
  formatDateTimeTR,
} from '../utils/formatters';
import { findMatchingDemandsForProperty } from '../utils/matching';
import { PropertyPrintableModal } from './PropertyPrintableModal';

interface PortfolioViewProps {
  properties: Property[];
  demands: Demand[];
  advisors: Advisor[];
  specialtyTags: string[];
  currentAdvisor: Advisor;
  openCreateSignal: number;
  onSaveProperty: (
    property: Omit<
      Property,
      'id' | 'createdById' | 'createdByName' | 'createdAt' | 'updatedById' | 'updatedByName' | 'updatedAt'
    > & { id?: string }
  ) => Promise<boolean> | boolean;
  onChangeStatus: (id: string, status: PropertyStatus) => void;
  onDeleteProperty: (id: string) => void;
  onLogDocument: (property: Property, docType: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const CATEGORIES: PropertyCategory[] = ['Daire', 'Villa', 'Arsa', 'Tarla', 'İşyeri', 'Dükkan', 'Bina'];
const LISTING_TYPES: ListingType[] = ['Satılık', 'Kiralık', 'Devren'];
const STATUSES: PropertyStatus[] = ['Aktif', 'Opsiyonlu', 'Satıldı', 'Kiralandı'];
const DEED_STATUSES: DeedStatus[] = [
  'Kat Mülkiyeti',
  'Kat İrtifakı',
  'Hisseli',
  'Müstakil Parsel',
  'Arsa Tapulu',
  'Kooperatif',
];
const ROOM_OPTIONS = ['1+0', '1+1', '2+1', '3+1', '4+1', '5+1', '6+2', 'Müstakil', 'Ticari', 'Arsa/Tarla'];

const PRESET_IMAGES = [
  { label: 'Lüks Daire', url: '/src/assets/images/prop_luxury_apartment_1797504990347.jpg' },
  { label: 'Modern Villa', url: '/src/assets/images/prop_modern_villa_1797504990513.jpg' },
  { label: 'Ticari / Ofis', url: '/src/assets/images/prop_commercial_office_1797504989163.jpg' },
  { label: 'Arsa / Tarla', url: '/src/assets/images/prop_land_plot_1797504990997.jpg' },
  { label: 'Teraslı Dubleks', url: '/src/assets/images/prop_duplex_penthouse_1797504991557.jpg' },
];

export const PortfolioView: React.FC<PortfolioViewProps> = ({
  properties,
  demands,
  advisors,
  specialtyTags,
  currentAdvisor,
  openCreateSignal,
  onSaveProperty,
  onChangeStatus,
  onDeleteProperty,
  onLogDocument,
  onNotify,
}) => {
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [search, setSearch] = useState('');
  const [filterListingType, setFilterListingType] = useState<string>('ALL');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterAdvisor, setFilterAdvisor] = useState<string>('ALL');
  const [filterTag, setFilterTag] = useState<string>('ALL');
  const [filterLocation, setFilterLocation] = useState('');
  const [filterRoom, setFilterRoom] = useState<string>('ALL');
  const [filterMinPrice, setFilterMinPrice] = useState('');
  const [filterMaxPrice, setFilterMaxPrice] = useState('');
  const [filterMinSqm, setFilterMinSqm] = useState('');

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [printMode, setPrintMode] = useState<'yer-gosterme' | 'brosur' | null>(null);

  React.useEffect(() => {
    if (openCreateSignal > 0) {
      setEditingProperty(null);
      setIsFormOpen(true);
    }
  }, [openCreateSignal]);

  const advisorMap = useMemo(() => {
    const m = new Map<string, Advisor>();
    advisors.forEach((a) => m.set(a.id, a));
    return m;
  }, [advisors]);

  const activeDetailProperty = useMemo(() => {
    if (!selectedProperty) return null;
    return properties.find((p) => p.id === selectedProperty.id) ?? null;
  }, [properties, selectedProperty]);

  const filteredProperties = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    const loc = filterLocation.trim().toLocaleLowerCase('tr-TR');
    const minP = Number(filterMinPrice) || 0;
    const maxP = Number(filterMaxPrice) || 0;
    const minSqm = Number(filterMinSqm) || 0;

    return properties.filter((p) => {
      if (filterListingType !== 'ALL' && p.listingType !== filterListingType) return false;
      if (filterCategory !== 'ALL' && p.category !== filterCategory) return false;
      if (filterStatus !== 'ALL' && p.status !== filterStatus) return false;
      if (filterAdvisor !== 'ALL' && p.createdById !== filterAdvisor) return false;
      if (filterTag !== 'ALL') {
        const adv = advisorMap.get(p.createdById);
        if (!adv || !adv.tags.includes(filterTag)) return false;
      }
      if (filterRoom !== 'ALL' && p.roomCount !== filterRoom) return false;
      if (minP > 0 && p.price < minP) return false;
      if (maxP > 0 && p.price > maxP) return false;
      if (minSqm > 0 && p.grossSqm < minSqm) return false;
      if (loc) {
        const fullLoc = `${p.city} ${p.district} ${p.neighborhood}`.toLocaleLowerCase('tr-TR');
        if (!fullLoc.includes(loc)) return false;
      }
      if (q) {
        const hay = `${p.code} ${p.title} ${p.city} ${p.district} ${p.neighborhood} ${p.description}`.toLocaleLowerCase(
          'tr-TR'
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    properties,
    search,
    filterListingType,
    filterCategory,
    filterStatus,
    filterAdvisor,
    filterTag,
    filterLocation,
    filterRoom,
    filterMinPrice,
    filterMaxPrice,
    filterMinSqm,
    advisorMap,
  ]);

  const canSeeOwner = (p: Property) =>
    !p.ownerPrivacy ||
    currentAdvisor.role === 'Broker' ||
    currentAdvisor.role === 'Yönetici' ||
    p.createdById === currentAdvisor.id;

  const handleShareWhatsApp = (p: Property) => {
    const text = buildPropertyWhatsAppMessage(p, currentAdvisor.name, currentAdvisor.phone);
    window.open(buildWhatsAppLink('', text), '_blank', 'noopener,noreferrer');
  };

  const handleCopyWhatsAppText = async (p: Property) => {
    const text = buildPropertyWhatsAppMessage(p, currentAdvisor.name, currentAdvisor.phone);
    try {
      await navigator.clipboard.writeText(text);
      onNotify('success', 'WhatsApp paylaşım metni panoya kopyalandı.');
    } catch {
      onNotify('info', 'Metin kopyalanamadı.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Portföy Yönetimi</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Toplam <span className="font-mono-num font-semibold">{filteredProperties.length}</span> portföy listeleniyor
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Desktop Table/Card Toggle (hidden on narrow mobile to prevent overflowing tables) */}
          <div className="hidden md:flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('card')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'card'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Kart
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              Tablo
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingProperty(null);
              setIsFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 text-[#C5A028]" />
            Yeni Portföy
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Kod, başlık, açıklama ara..."
              className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#0F172A]"
            />
          </div>

          <select
            value={filterListingType}
            onChange={(e) => setFilterListingType(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="ALL">Tüm İşlemler</option>
            {LISTING_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="ALL">Tüm Kategoriler</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="ALL">Tüm Durumlar</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={filterAdvisor}
            onChange={(e) => setFilterAdvisor(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="ALL">Tüm Danışmanlar</option>
            {advisors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.role})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
          <input
            type="text"
            value={filterLocation}
            onChange={(e) => setFilterLocation(e.target.value)}
            placeholder="İl / İlçe / Mahalle..."
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
          <select
            value={filterRoom}
            onChange={(e) => setFilterRoom(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="ALL">Tüm Oda Tipleri</option>
            {ROOM_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={filterMinPrice}
            onChange={(e) => setFilterMinPrice(e.target.value)}
            placeholder="Min Fiyat"
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono-num"
          />
          <input
            type="number"
            value={filterMaxPrice}
            onChange={(e) => setFilterMaxPrice(e.target.value)}
            placeholder="Maks Fiyat"
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono-num"
          />
          <input
            type="number"
            value={filterMinSqm}
            onChange={(e) => setFilterMinSqm(e.target.value)}
            placeholder="Min m²"
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono-num"
          />
          <select
            value={filterTag}
            onChange={(e) => setFilterTag(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="ALL">Tüm Etiketler</option>
            {specialtyTags.map((t) => (
              <option key={t} value={t}>
                [{t}]
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Empty State */}
      {filteredProperties.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="mt-3 text-sm font-semibold text-[#0F172A]">
            Henüz kayıtlı portföy bulunmuyor
          </p>
          <p className="mt-1 text-xs text-slate-500">
            İlk portföyü eklediğinizde aktif ilanlar hem burada hem de herkese açık vitrinde yayınlanır.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingProperty(null);
              setIsFormOpen(true);
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] text-white px-4 py-2 text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5 text-[#C5A028]" />
            İlk Portföyü Ekle
          </button>
        </div>
      ) : viewMode === 'card' || typeof window !== 'undefined' ? (
        <>
          {/* Card View (always rendered on mobile, or on desktop when viewMode === 'card') */}
          <div className={`${viewMode === 'table' ? 'md:hidden' : ''} grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5`}>
            {filteredProperties.map((prop) => {
              const adv = advisorMap.get(prop.createdById);
              return (
                <article
                  key={prop.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedProperty(prop)}
                    className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden text-left group"
                  >
                    {prop.images[0] ? (
                      <img
                        src={prop.images[0]}
                        alt={prop.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500">
                        <Building2 className="w-8 h-8 text-[#C5A028]" />
                        <span className="text-xs mt-1">{prop.category}</span>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between text-white">
                      <div>
                        <p className="font-mono-num text-[11px] text-[#F3E5AB]">{prop.code}</p>
                        <p className="font-mono-num text-lg font-bold">
                          {formatCurrency(prop.price, prop.currency)}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-white">
                        {prop.listingType} · {prop.status}
                      </span>
                    </div>
                  </button>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <span>{prop.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{prop.roomCount}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{prop.grossSqm} m²</span>
                        <span aria-hidden="true">·</span>
                        <span>{prop.deedStatus}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedProperty(prop)}
                        className="mt-1.5 text-left font-semibold text-sm text-[#0F172A] hover:text-[#9A7B16] line-clamp-2"
                      >
                        {prop.title}
                      </button>
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#C5A028] shrink-0" />
                        {prop.neighborhood}, {prop.district} / {prop.city}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-slate-700 font-medium truncate">
                            {prop.createdByName}
                            {adv ? ` (${adv.role})` : ''}
                          </p>
                          {adv && adv.tags.length > 0 && (
                            <p className="text-[11px] text-[#9A7B16] font-medium truncate">
                              {adv.tags.map((t) => `[${t}]`).join(' ')}
                            </p>
                          )}
                        </div>
                        <select
                          aria-label="Durum değiştir"
                          value={prop.status}
                          onChange={(e) => onChangeStatus(prop.id, e.target.value as PropertyStatus)}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-[#0F172A]"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => handleShareWhatsApp(prop)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-emerald-700 hover:bg-emerald-50 font-semibold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProperty(prop);
                            setPrintMode('yer-gosterme');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 font-medium"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Belge
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedProperty(prop)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[#0F172A] hover:bg-slate-100 font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Detay
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Table View */}
          {viewMode === 'table' && (
            <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Kod</th>
                    <th className="py-3 px-4">Portföy Başlığı & Konum</th>
                    <th className="py-3 px-4">İşlem / Tür</th>
                    <th className="py-3 px-4">Oda / m²</th>
                    <th className="py-3 px-4 text-right">Fiyat</th>
                    <th className="py-3 px-4">Durum</th>
                    <th className="py-3 px-4">Danışman & Etiket</th>
                    <th className="py-3 px-4 text-right">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredProperties.map((prop) => {
                    const adv = advisorMap.get(prop.createdById);
                    return (
                      <tr key={prop.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono-num font-semibold text-[#0F172A]">
                          {prop.code}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => setSelectedProperty(prop)}
                            className="font-semibold text-[#0F172A] hover:text-[#9A7B16] text-left"
                          >
                            {prop.title}
                          </button>
                          <p className="text-slate-500 mt-0.5">
                            {prop.neighborhood}, {prop.district} / {prop.city}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {prop.listingType} · {prop.category}
                        </td>
                        <td className="py-3 px-4 font-mono-num text-slate-700">
                          {prop.roomCount} · {prop.grossSqm} m²
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-bold text-[#0F172A]">
                          {formatCurrency(prop.price, prop.currency)}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={prop.status}
                            onChange={(e) =>
                              onChangeStatus(prop.id, e.target.value as PropertyStatus)
                            }
                            className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold"
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-700">{prop.createdByName}</p>
                          {adv && adv.tags.length > 0 && (
                            <p className="text-[11px] text-[#9A7B16]">
                              {adv.tags.map((t) => `[${t}]`).join(' ')}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleShareWhatsApp(prop)}
                              title="WhatsApp"
                              className="p-1.5 rounded text-emerald-700 hover:bg-emerald-50"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProperty(prop);
                                setIsFormOpen(true);
                              }}
                              title="Düzenle"
                              className="p-1.5 rounded text-slate-600 hover:bg-slate-100"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteProperty(prop.id)}
                              title="Sil"
                              className="p-1.5 rounded text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}

      {/* Property Detail Modal */}
      {activeDetailProperty && !printMode && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs overflow-y-auto p-4 sm:p-6">
          <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-mono-num text-[#9A7B16] font-semibold">
                  {activeDetailProperty.code} · {activeDetailProperty.listingType} ·{' '}
                  {activeDetailProperty.status}
                </p>
                <h3 className="font-display text-xl font-bold text-[#0F172A]">
                  {activeDetailProperty.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProperty(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-7 space-y-2">
                  {activeDetailProperty.images[0] ? (
                    <img
                      src={activeDetailProperty.images[0]}
                      alt={activeDetailProperty.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-64 sm:h-72 object-cover rounded-xl border border-slate-200"
                    />
                  ) : (
                    <div className="w-full h-64 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400">
                      <Building2 className="w-10 h-10" />
                    </div>
                  )}
                </div>

                <div className="md:col-span-5 flex flex-col justify-between space-y-4">
                  <div>
                    <p className="text-xs text-slate-500">Fiyat</p>
                    <p className="font-mono-num text-3xl font-bold text-[#0F172A]">
                      {formatCurrency(activeDetailProperty.price, activeDetailProperty.currency)}
                    </p>
                    <p className="mt-2 text-xs text-slate-600 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#C5A028]" />
                      {activeDetailProperty.neighborhood}, {activeDetailProperty.district} /{' '}
                      {activeDetailProperty.city}
                    </p>
                    {activeDetailProperty.addressNote && (
                      <p className="mt-1 text-xs text-slate-500">
                        {activeDetailProperty.addressNote}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => handleShareWhatsApp(activeDetailProperty)}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 text-xs font-semibold"
                    >
                      <MessageCircle className="w-4 h-4" />
                      WhatsApp&apos;ta Paylaş
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyWhatsAppText(activeDetailProperty)}
                      className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-[#0F172A] py-2 text-xs font-semibold"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Özet Metni Kopyala
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPrintMode('yer-gosterme')}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white py-2.5 px-3 text-xs font-semibold"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#C5A028]" />
                        Yer Gösterme Belgesi
                      </button>
                      <button
                        type="button"
                        onClick={() => setPrintMode('brosur')}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-[#0F172A] text-[#0F172A] hover:bg-slate-50 py-2.5 px-3 text-xs font-semibold"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        İlan Broşürü / PDF
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-4 border-t border-slate-100">
                <div>
                  <span className="text-slate-500 block">Kategori</span>
                  <span className="font-semibold">{activeDetailProperty.category}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Brüt / Net m²</span>
                  <span className="font-mono-num font-semibold">
                    {activeDetailProperty.grossSqm} m² / {activeDetailProperty.netSqm} m²
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Oda / Bina Yaşı</span>
                  <span className="font-semibold">
                    {activeDetailProperty.roomCount} · {activeDetailProperty.buildingAge} Yaş
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Kat / Isıtma</span>
                  <span className="font-semibold">
                    {activeDetailProperty.floor}/{activeDetailProperty.totalFloors} ·{' '}
                    {activeDetailProperty.heating}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Tapu / İmar</span>
                  <span className="font-semibold">
                    {activeDetailProperty.deedStatus}
                    {activeDetailProperty.zoningInfo ? ` (${activeDetailProperty.zoningInfo})` : ''}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Ada / Parsel</span>
                  <span className="font-mono-num font-semibold">
                    {activeDetailProperty.adaNo || '-'} / {activeDetailProperty.parselNo || '-'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Aidat / Depozito</span>
                  <span className="font-mono-num font-semibold">
                    {activeDetailProperty.dues > 0 ? `${activeDetailProperty.dues} TL` : '-'} /{' '}
                    {activeDetailProperty.deposit > 0
                      ? formatCurrency(activeDetailProperty.deposit, activeDetailProperty.currency)
                      : '-'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Özellikler</span>
                  <span className="font-semibold">
                    {activeDetailProperty.furnished ? 'Eşyalı' : 'Eşyasız'} ·{' '}
                    {activeDetailProperty.creditEligible ? 'Krediye Uygun' : 'Krediye Uygun Değil'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 mb-1">Portföy Açıklaması</h4>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {activeDetailProperty.description || 'Açıklama girilmemiş.'}
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-[#0F172A]">
                      Mülk Sahibi İletişim (Ofis İçi Gizli)
                    </h4>
                    {activeDetailProperty.ownerPrivacy && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9A7B16]">
                        <Lock className="w-3 h-3" /> Gizli Kayıt
                      </span>
                    )}
                  </div>
                  {canSeeOwner(activeDetailProperty) ? (
                    <div className="mt-2 text-xs space-y-1">
                      <p className="font-semibold text-[#0F172A]">
                        {activeDetailProperty.ownerName || 'Belirtilmedi'}
                      </p>
                      {activeDetailProperty.ownerPhone && (
                        <a
                          href={`tel:${activeDetailProperty.ownerPhone}`}
                          className="font-mono-num text-[#0F172A] underline block"
                        >
                          {activeDetailProperty.ownerPhone}
                        </a>
                      )}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">
                      Mal sahibi bilgileri gizlilik kilidi ile korunuyor. Yalnızca ekleyen danışman (
                      {activeDetailProperty.createdByName}) ve Broker/Yönetici görebilir.
                    </p>
                  )}
                  <div className="mt-3 pt-3 border-t border-slate-200 text-[11px] text-slate-500 space-y-0.5">
                    <p>
                      Ekleyen: <span className="font-medium text-slate-700">{activeDetailProperty.createdByName}</span> ·{' '}
                      {formatDateTimeTR(activeDetailProperty.createdAt)}
                    </p>
                    <p>
                      Son Güncelleyen:{' '}
                      <span className="font-medium text-slate-700">{activeDetailProperty.updatedByName}</span> ·{' '}
                      {formatDateTimeTR(activeDetailProperty.updatedAt)}
                    </p>
                  </div>
                </div>
              </div>

              {(() => {
                const matches = findMatchingDemandsForProperty(activeDetailProperty, demands);
                if (matches.length === 0) return null;
                return (
                  <div className="pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-semibold text-[#0F172A] mb-2">
                      Eşleşen Müşteri Talepleri ({matches.length})
                    </h4>
                    <div className="space-y-2">
                      {matches.map(({ demand, score, reasons }) => (
                        <div
                          key={demand.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-[#0F172A]">{demand.customerName}</span>
                            <span className="text-slate-500 mx-1.5">·</span>
                            <span className="font-mono-num font-semibold text-emerald-700">%{score} Uyum</span>
                            <span className="text-slate-500 ml-2">({reasons.join(', ')})</span>
                          </div>
                          <a
                            href={buildWhatsAppLink(
                              demand.customerPhone,
                              buildPropertyWhatsAppMessage(
                                activeDetailProperty,
                                currentAdvisor.name,
                                currentAdvisor.phone
                              )
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 text-white px-2.5 py-1 font-medium hover:bg-emerald-800"
                          >
                            <MessageCircle className="w-3 h-3" />
                            Müşteriye Gönder
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteProperty(activeDetailProperty.id);
                    setSelectedProperty(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Portföyü Sil
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProperty(activeDetailProperty);
                    setSelectedProperty(null);
                    setIsFormOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] text-white px-4 py-2 text-xs font-semibold hover:bg-slate-800"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#C5A028]" />
                  Portföyü Düzenle
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Modal */}
      {activeDetailProperty && printMode && (
        <PropertyPrintableModal
          mode={printMode}
          property={activeDetailProperty}
          advisor={currentAdvisor}
          onClose={() => setPrintMode(null)}
          onPrinted={(docType) => onLogDocument(activeDetailProperty, docType)}
        />
      )}

      {/* Create / Edit Property Form Modal */}
      {isFormOpen && (
        <PropertyFormModal
          initial={editingProperty}
          onClose={() => setIsFormOpen(false)}
          onSave={async (data) => {
            const ok = await onSaveProperty(data);
            if (ok) {
              setIsFormOpen(false);
            }
          }}
        />
      )}
    </div>
  );
};

interface PropertyFormModalProps {
  initial: Property | null;
  onClose: () => void;
  onSave: (
    data: Omit<
      Property,
      'id' | 'createdById' | 'createdByName' | 'createdAt' | 'updatedById' | 'updatedByName' | 'updatedAt'
    > & { id?: string }
  ) => Promise<void> | void;
}

const PropertyFormModal: React.FC<PropertyFormModalProps> = ({ initial, onClose, onSave }) => {
  const [code, setCode] = useState(
    initial?.code ?? `KAE-${Math.floor(1050 + Math.random() * 8900)}`
  );
  const [title, setTitle] = useState(initial?.title ?? '');
  const [listingType, setListingType] = useState<ListingType>(initial?.listingType ?? 'Satılık');
  const [category, setCategory] = useState<PropertyCategory>(initial?.category ?? 'Daire');
  const [status, setStatus] = useState<PropertyStatus>(initial?.status ?? 'Aktif');
  const [price, setPrice] = useState(initial?.price ? String(initial.price) : '');
  const [currency, setCurrency] = useState<Currency>(initial?.currency ?? 'TL');
  const [city, setCity] = useState(initial?.city ?? '');
  const [district, setDistrict] = useState(initial?.district ?? '');
  const [neighborhood, setNeighborhood] = useState(initial?.neighborhood ?? '');
  const [addressNote, setAddressNote] = useState(initial?.addressNote ?? '');
  const [grossSqm, setGrossSqm] = useState(initial?.grossSqm ? String(initial.grossSqm) : '140');
  const [netSqm, setNetSqm] = useState(initial?.netSqm ? String(initial.netSqm) : '120');
  const [roomCount, setRoomCount] = useState(initial?.roomCount ?? '3+1');
  const [buildingAge, setBuildingAge] = useState(
    initial?.buildingAge !== undefined ? String(initial.buildingAge) : '0'
  );
  const [floor, setFloor] = useState(initial?.floor ?? '2');
  const [totalFloors, setTotalFloors] = useState(
    initial?.totalFloors !== undefined ? String(initial.totalFloors) : '5'
  );
  const [heating, setHeating] = useState(initial?.heating ?? 'Doğalgaz Kombi');
  const [furnished, setFurnished] = useState(initial?.furnished ?? false);
  const [creditEligible, setCreditEligible] = useState(initial?.creditEligible ?? true);
  const [swapAvailable, setSwapAvailable] = useState(initial?.swapAvailable ?? false);
  const [deedStatus, setDeedStatus] = useState<DeedStatus>(initial?.deedStatus ?? 'Kat Mülkiyeti');
  const [zoningInfo, setZoningInfo] = useState(initial?.zoningInfo ?? '');
  const [adaNo, setAdaNo] = useState(initial?.adaNo ?? '');
  const [parselNo, setParselNo] = useState(initial?.parselNo ?? '');
  const [dues, setDues] = useState(initial?.dues ? String(initial.dues) : '0');
  const [deposit, setDeposit] = useState(initial?.deposit ? String(initial.deposit) : '0');
  const [ownerName, setOwnerName] = useState(initial?.ownerName ?? '');
  const [ownerPhone, setOwnerPhone] = useState(initial?.ownerPhone ?? '');
  const [ownerPrivacy, setOwnerPrivacy] = useState(initial?.ownerPrivacy ?? true);
  const [description, setDescription] = useState(initial?.description ?? '');
  const [images, setImages] = useState<string[]>(
    initial?.images?.length ? initial.images : [PRESET_IMAGES[0].url]
  );
  const [saving, setSaving] = useState(false);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const img = new Image();
          img.onload = () => {
            const maxW = 900;
            const scale = img.width > maxW ? maxW / img.width : 1;
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              setImages((prev) => [...prev, canvas.toDataURL('image/jpeg', 0.78)]);
            }
          };
          img.src = reader.result;
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        id: initial?.id,
        code: code.trim() || `KAE-${Math.floor(1000 + Math.random() * 9000)}`,
        title: title.trim(),
        listingType,
        category,
        status,
        price: Number(price) || 0,
        currency,
        city: city.trim(),
        district: district.trim(),
        neighborhood: neighborhood.trim(),
        addressNote: addressNote.trim(),
        grossSqm: Number(grossSqm) || 0,
        netSqm: Number(netSqm) || 0,
        roomCount,
        buildingAge: Number(buildingAge) || 0,
        floor: floor.trim(),
        totalFloors: Number(totalFloors) || 0,
        heating,
        furnished,
        creditEligible,
        swapAvailable,
        deedStatus,
        zoningInfo: zoningInfo.trim(),
        adaNo: adaNo.trim(),
        parselNo: parselNo.trim(),
        dues: Number(dues) || 0,
        deposit: Number(deposit) || 0,
        ownerName: ownerName.trim(),
        ownerPhone: ownerPhone.trim(),
        ownerPrivacy,
        description: description.trim(),
        images,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs overflow-y-auto p-4 sm:p-6">
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-xl font-bold text-[#0F172A]">
            {initial ? 'Portföyü Düzenle' : 'Yeni Portföy Ekle'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Portföy Kodu</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block font-semibold text-slate-700 mb-1">İlan Başlığı *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: Çankaya Oran 3+1 Daire"
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">İşlem Türü</label>
              <select
                value={listingType}
                onChange={(e) => setListingType(e.target.value as ListingType)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                {LISTING_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PropertyCategory)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Durum</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PropertyStatus)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Fiyat *</label>
              <input
                type="number"
                required
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Para Birimi</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                <option value="TL">TL</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">İl *</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Örn: Ankara"
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">İlçe *</label>
              <input
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Örn: Çankaya"
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Mahalle *</label>
              <input
                type="text"
                required
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="Örn: Oran"
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">İç Adres Notu (Gizli)</label>
              <input
                type="text"
                value={addressNote}
                onChange={(e) => setAddressNote(e.target.value)}
                placeholder="Vitrine çıkmaz"
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Brüt m²</label>
              <input
                type="number"
                value={grossSqm}
                onChange={(e) => setGrossSqm(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Net m²</label>
              <input
                type="number"
                value={netSqm}
                onChange={(e) => setNetSqm(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Oda Sayısı</label>
              <select
                value={roomCount}
                onChange={(e) => setRoomCount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                {ROOM_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bina Yaşı</label>
              <input
                type="number"
                value={buildingAge}
                onChange={(e) => setBuildingAge(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bulunduğu Kat</label>
              <input
                type="text"
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kat Sayısı</label>
              <input
                type="number"
                value={totalFloors}
                onChange={(e) => setTotalFloors(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Isıtma</label>
              <select
                value={heating}
                onChange={(e) => setHeating(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                <option value="Doğalgaz Kombi">Doğalgaz Kombi</option>
                <option value="Merkezi Pay Ölçer">Merkezi Pay Ölçer</option>
                <option value="Yerden Isıtma">Yerden Isıtma</option>
                <option value="Klima">Klima</option>
                <option value="Soba">Soba</option>
                <option value="Yok">Yok</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Tapu Durumu</label>
              <select
                value={deedStatus}
                onChange={(e) => setDeedStatus(e.target.value as DeedStatus)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                {DEED_STATUSES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Aidat (TL)</label>
              <input
                type="number"
                value={dues}
                onChange={(e) => setDues(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Depozito</label>
              <input
                type="number"
                value={deposit}
                onChange={(e) => setDeposit(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">İmar Durumu</label>
              <input
                type="text"
                value={zoningInfo}
                onChange={(e) => setZoningInfo(e.target.value)}
                placeholder="Örn: Konut İmarlı"
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ada No</label>
              <input
                type="text"
                value={adaNo}
                onChange={(e) => setAdaNo(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Parsel No</label>
              <input
                type="text"
                value={parselNo}
                onChange={(e) => setParselNo(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 py-1">
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={furnished}
                onChange={(e) => setFurnished(e.target.checked)}
                className="rounded border-slate-300 accent-[#0F172A]"
              />
              Eşyalı
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={creditEligible}
                onChange={(e) => setCreditEligible(e.target.checked)}
                className="rounded border-slate-300 accent-[#0F172A]"
              />
              Krediye Uygun
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={swapAvailable}
                onChange={(e) => setSwapAvailable(e.target.checked)}
                className="rounded border-slate-300 accent-[#0F172A]"
              />
              Takasa Uygun
            </label>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#0F172A]">
                Mülk Sahibi Bilgileri (Herkese Açık Vitrinde Gizlenir)
              </span>
              <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-[#9A7B16]">
                <input
                  type="checkbox"
                  checked={ownerPrivacy}
                  onChange={(e) => setOwnerPrivacy(e.target.checked)}
                  className="rounded border-slate-300 accent-[#0F172A]"
                />
                Ofis İçi Gizlilik Kilidi (Yalnızca Ekleyen & Broker/Yönetici)
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mal Sahibi Adı</label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mal Sahibi Telefon</label>
                <input
                  type="tel"
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">İlan Açıklaması</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Taşınmaz hakkında vitrinde görünecek açıklamayı yazın..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-semibold text-slate-700">Portföy Fotoğrafları</label>
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 font-semibold text-[#0F172A] cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5 text-[#C5A028]" />
                Fotoğraf Yükle
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="sr-only"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESET_IMAGES.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() =>
                    setImages((prev) => (prev.includes(preset.url) ? prev : [...prev, preset.url]))
                  }
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] text-slate-600 hover:border-[#0F172A]"
                >
                  + {preset.label}
                </button>
              ))}
            </div>
            {images.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    className="relative w-24 h-20 rounded-lg overflow-hidden border border-slate-200"
                  >
                    <img src={img} alt="Önizleme" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0F172A] text-white px-5 py-2 font-semibold hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? 'Kaydediliyor...' : initial ? 'Değişiklikleri Kaydet' : 'Portföyü Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
