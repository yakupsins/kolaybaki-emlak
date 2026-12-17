import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  MessageCircle,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  Advisor,
  Currency,
  Customer,
  Demand,
  ListingType,
  Property,
  PropertyCategory,
} from '../types';
import {
  buildPropertyWhatsAppMessage,
  buildWhatsAppLink,
  formatCurrency,
  formatDateTimeTR,
} from '../utils/formatters';
import { findMatchesForDemand } from '../utils/matching';

interface DemandsViewProps {
  demands: Demand[];
  properties: Property[];
  customers: Customer[];
  currentAdvisor: Advisor;
  openCreateSignal: number;
  onSaveDemand: (
    data: Omit<
      Demand,
      'id' | 'createdById' | 'createdByName' | 'createdAt' | 'updatedById' | 'updatedByName' | 'updatedAt'
    > & { id?: string }
  ) => Promise<boolean> | boolean;
  onDeleteDemand: (id: string) => void;
}

const CATEGORIES: (PropertyCategory | 'Tümü')[] = [
  'Tümü',
  'Daire',
  'Villa',
  'Arsa',
  'Tarla',
  'İşyeri',
  'Dükkan',
  'Bina',
];

export const DemandsView: React.FC<DemandsViewProps> = ({
  demands,
  properties,
  customers,
  currentAdvisor,
  openCreateSignal,
  onSaveDemand,
  onDeleteDemand,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [editingDemand, setEditingDemand] = useState<Demand | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  React.useEffect(() => {
    if (openCreateSignal > 0) {
      setEditingDemand(null);
      setIsFormOpen(true);
    }
  }, [openCreateSignal]);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    return demands.filter((d) => {
      if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
      if (q) {
        const hay = `${d.customerName} ${d.city} ${d.district} ${d.neighborhood} ${d.roomCount} ${d.notes}`.toLocaleLowerCase(
          'tr-TR'
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [demands, search, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
            Talep Yönetimi & Akıllı Eşleştirme
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Müşteri talepleri portföy havuzunuzdaki ilanlarla otomatik eşleştirilir
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingDemand(null);
            setIsFormOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#C5A028]" />
          Yeni Talep Oluştur
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Müşteri, ilçe, oda sayısı, not ara..."
            className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#0F172A]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {['ALL', 'Aktif', 'Eşleşti', 'Tamamlandı'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                statusFilter === st ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-600'
              }`}
            >
              {st === 'ALL' ? 'Tümü' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Demand Cards with Live Smart Matching */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            Kayıtlı müşteri talebi bulunamadı.
          </div>
        ) : (
          filtered.map((demand) => {
            const matches = findMatchesForDemand(demand, properties);
            return (
              <div
                key={demand.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span
                        className={`font-semibold ${
                          demand.status === 'Aktif'
                            ? 'text-emerald-700'
                            : demand.status === 'Eşleşti'
                            ? 'text-[#9A7B16]'
                            : 'text-slate-500'
                        }`}
                      >
                        {demand.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {demand.listingType} {demand.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Danışman: {demand.createdByName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{formatDateTimeTR(demand.createdAt)}</span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-[#0F172A]">
                      {demand.customerName} —{' '}
                      <span className="font-normal text-slate-700">
                        {demand.city} / {demand.district || 'Tümü'}
                        {demand.neighborhood ? ` (${demand.neighborhood})` : ''}, {demand.roomCount}, Maks{' '}
                        <span className="font-mono-num font-semibold">
                          {formatCurrency(demand.maxPrice, demand.currency)}
                        </span>
                      </span>
                    </h3>
                    {demand.notes && <p className="mt-1 text-xs text-slate-600">{demand.notes}</p>}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDemand(demand);
                        setIsFormOpen(true);
                      }}
                      className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      title="Düzenle"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDemand(demand.id)}
                      className="p-2 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600"
                      title="Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Smart Matches Section */}
                <div className="pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] mb-2.5">
                    <Sparkles className="w-4 h-4 text-[#C5A028]" />
                    Uygun Eşleşmeler ({matches.length})
                  </div>

                  {matches.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Bu talep kriterleriyle %55 ve üzeri eşleşen aktif portföy şu an bulunmuyor.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      {matches.map(({ property, score, reasons }) => {
                        const msg = `Merhaba ${demand.customerName},\nTalebinize %${score} oranında uyan bir portföyümüzü paylaşmak isterim:\n\n${buildPropertyWhatsAppMessage(
                          property,
                          currentAdvisor.name,
                          currentAdvisor.phone
                        )}`;
                        return (
                          <div
                            key={property.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-mono-num font-bold text-emerald-700 inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" />%{score} Uyum
                                </span>
                                <span className="font-mono-num text-slate-500">{property.code}</span>
                              </div>
                              <p className="mt-1 text-xs font-semibold text-[#0F172A] truncate">
                                {property.title}
                              </p>
                              <p className="text-[11px] text-slate-600 mt-0.5">
                                <span className="font-mono-num font-semibold text-[#0F172A]">
                                  {formatCurrency(property.price, property.currency)}
                                </span>{' '}
                                · {reasons.join(' · ')}
                              </p>
                            </div>
                            <a
                              href={buildWhatsAppLink(demand.customerPhone, msg)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              WhatsApp Gönder
                            </a>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {isFormOpen && (
        <DemandFormModal
          initial={editingDemand}
          customers={customers}
          onClose={() => setIsFormOpen(false)}
          onSave={async (data) => {
            const ok = await onSaveDemand(data);
            if (ok) {
              setIsFormOpen(false);
            }
          }}
        />
      )}
    </div>
  );
};

interface DemandFormModalProps {
  initial: Demand | null;
  customers: Customer[];
  onClose: () => void;
  onSave: (
    data: Omit<
      Demand,
      'id' | 'createdById' | 'createdByName' | 'createdAt' | 'updatedById' | 'updatedByName' | 'updatedAt'
    > & { id?: string }
  ) => Promise<void> | void;
}

const DemandFormModal: React.FC<DemandFormModalProps> = ({
  initial,
  customers,
  onClose,
  onSave,
}) => {
  const [customerId, setCustomerId] = useState(initial?.customerId ?? '');
  const [customerName, setCustomerName] = useState(initial?.customerName ?? '');
  const [customerPhone, setCustomerPhone] = useState(initial?.customerPhone ?? '');
  const [listingType, setListingType] = useState<ListingType>(initial?.listingType ?? 'Satılık');
  const [category, setCategory] = useState<PropertyCategory | 'Tümü'>(initial?.category ?? 'Daire');
  const [city, setCity] = useState(initial?.city ?? 'Ankara');
  const [district, setDistrict] = useState(initial?.district ?? 'Çankaya');
  const [neighborhood, setNeighborhood] = useState(initial?.neighborhood ?? '');
  const [minPrice, setMinPrice] = useState(initial?.minPrice ? String(initial.minPrice) : '0');
  const [maxPrice, setMaxPrice] = useState(initial?.maxPrice ? String(initial.maxPrice) : '5000000');
  const [currency, setCurrency] = useState<Currency>(initial?.currency ?? 'TL');
  const [minSqm, setMinSqm] = useState(initial?.minSqm ? String(initial.minSqm) : '120');
  const [roomCount, setRoomCount] = useState(initial?.roomCount ?? '3+1');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [status, setStatus] = useState<Demand['status']>(initial?.status ?? 'Aktif');
  const [saving, setSaving] = useState(false);

  const handleCustomerPick = (id: string) => {
    setCustomerId(id);
    const found = customers.find((c) => c.id === id);
    if (found) {
      setCustomerName(found.name);
      setCustomerPhone(found.phone);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        id: initial?.id,
        customerId: customerId || undefined,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        listingType,
        category,
        city: city.trim(),
        district: district.trim(),
        neighborhood: neighborhood.trim(),
        minPrice: Number(minPrice) || 0,
        maxPrice: Number(maxPrice) || 0,
        currency,
        minSqm: Number(minSqm) || 0,
        roomCount,
        notes: notes.trim(),
        status,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs overflow-y-auto p-4 sm:p-6">
      <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-xl font-bold text-[#0F172A]">
            {initial ? 'Talebi Düzenle' : 'Yeni Müşteri Talebi'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {customers.length > 0 && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Kayıtlı Müşteriden Seç (Opsiyonel)
              </label>
              <select
                value={customerId}
                onChange={(e) => handleCustomerPick(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                <option value="">-- Manuel Gir --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Müşteri Adı *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Telefon *</label>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">İşlem</label>
              <select
                value={listingType}
                onChange={(e) => setListingType(e.target.value as ListingType)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                <option value="Satılık">Satılık</option>
                <option value="Kiralık">Kiralık</option>
                <option value="Devren">Devren</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PropertyCategory | 'Tümü')}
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
                onChange={(e) => setStatus(e.target.value as Demand['status'])}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                <option value="Aktif">Aktif</option>
                <option value="Eşleşti">Eşleşti</option>
                <option value="Tamamlandı">Tamamlandı</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">İl</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">İlçe</label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Mahalle</label>
              <input
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Min Bütçe</label>
              <input
                type="number"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Maks Bütçe</label>
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Birim</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                <option value="TL">TL</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Min m²</label>
              <input
                type="number"
                value={minSqm}
                onChange={(e) => setMinSqm(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Oda</label>
              <select
                value={roomCount}
                onChange={(e) => setRoomCount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                {['Tümü', '1+1', '2+1', '3+1', '4+1', '5+1', 'Ticari', 'Arsa/Tarla'].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Talep Notları</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Cephe, otopark, okul/metro yakınlığı vb."
              className="w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold text-slate-600"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0F172A] text-white px-5 py-2 font-semibold hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? 'Kaydediliyor...' : 'Talebi Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
