import React, { useMemo, useState } from 'react';
import {
  Clock,
  Edit3,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { Advisor, Currency, Customer, CustomerNote, CustomerTag } from '../types';
import {
  buildWhatsAppLink,
  formatCurrency,
  formatDateTimeTR,
} from '../utils/formatters';

interface CustomersViewProps {
  customers: Customer[];
  advisors?: Advisor[];
  openCreateSignal: number;
  onSaveCustomer: (
    data: Omit<
      Customer,
      'id' | 'notes' | 'createdById' | 'createdByName' | 'createdAt' | 'updatedById' | 'updatedByName' | 'updatedAt'
    > & { id?: string }
  ) => Promise<boolean> | boolean;
  onDeleteCustomer: (id: string) => void;
  onAddNote: (customerId: string, note: Omit<CustomerNote, 'id' | 'date' | 'advisorId' | 'advisorName'>) => void;
}

const ALL_TAGS: CustomerTag[] = ['Alıcı', 'Satıcı', 'Kiracı', 'Mal Sahibi', 'Yatırımcı'];

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  advisors = [],
  openCreateSignal,
  onSaveCustomer,
  onDeleteCustomer,
  onAddNote,
}) => {
  const advisorMap = useMemo(() => {
    const m = new Map<string, Advisor>();
    advisors.forEach((a) => m.set(a.id, a));
    return m;
  }, [advisors]);
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState<string>('ALL');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Timeline note form
  const [noteText, setNoteText] = useState('');
  const [noteType, setNoteType] = useState<CustomerNote['type']>('Görüşme');

  React.useEffect(() => {
    if (openCreateSignal > 0) {
      setEditingCustomer(null);
      setIsFormOpen(true);
    }
  }, [openCreateSignal]);

  // Keep selectedCustomer synced after notes update
  const activeCustomer = useMemo(() => {
    if (!selectedCustomer) return null;
    return customers.find((c) => c.id === selectedCustomer.id) ?? null;
  }, [customers, selectedCustomer]);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    return customers.filter((c) => {
      if (tagFilter !== 'ALL' && !c.tags.includes(tagFilter as CustomerTag)) return false;
      if (q) {
        const hay = `${c.name} ${c.phone} ${c.email} ${c.preferredRegions}`.toLocaleLowerCase('tr-TR');
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [customers, search, tagFilter]);

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCustomer || !noteText.trim()) return;
    onAddNote(activeCustomer.id, {
      text: noteText.trim(),
      type: noteType,
    });
    setNoteText('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Müşteri (CRM) & Kişi Kartları</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Toplam <span className="font-mono-num font-semibold">{filtered.length}</span> müşteri kaydı
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingCustomer(null);
            setIsFormOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#C5A028]" />
          Yeni Müşteri
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Müşteri adı, telefon, bölge ara..."
            className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#0F172A]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setTagFilter('ALL')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              tagFilter === 'ALL' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-600'
            }`}
          >
            Tümü
          </button>
          {ALL_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setTagFilter(tag)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                tagFilter === tag ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-600'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <User className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="mt-3 text-sm font-semibold text-[#0F172A]">Müşteri kaydı bulunamadı</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((cust) => (
            <div
              key={cust.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4 hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-[#9A7B16]">
                      {cust.tags.join(' · ') || 'Müşteri'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedCustomer(cust)}
                      className="mt-1 text-base font-semibold text-[#0F172A] hover:text-[#9A7B16] text-left"
                    >
                      {cust.name}
                    </button>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCustomer(cust);
                        setIsFormOpen(true);
                      }}
                      title="Düzenle"
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomer(cust.id)}
                      title="Sil"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <p className="font-mono-num">{cust.phone}</p>
                  {cust.preferredRegions && (
                    <p>
                      <span className="text-slate-400">Bölge:</span> {cust.preferredRegions}
                    </p>
                  )}
                  {(cust.budgetMax > 0 || cust.budgetMin > 0) && (
                    <p className="font-mono-num">
                      <span className="text-slate-400 font-sans">Bütçe:</span>{' '}
                      {formatCurrency(cust.budgetMin, cust.currency)} –{' '}
                      {formatCurrency(cust.budgetMax, cust.currency)}
                    </p>
                  )}
                  {(() => {
                    const adv = advisorMap.get(cust.createdById);
                    return (
                      <p className="text-slate-500">
                        {cust.notes.length} görüşme notu · {cust.createdByName}
                        {adv ? ` (${adv.role})` : ''}
                        {adv && adv.tags.length > 0 && (
                          <span className="text-[#9A7B16] font-medium ml-1">
                            {adv.tags.map((t) => `[${t}]`).join(' ')}
                          </span>
                        )}
                      </p>
                    );
                  })()}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <a
                    href={`tel:${cust.phone}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#C5A028]" />
                    Ara
                  </a>
                  <a
                    href={buildWhatsAppLink(
                      cust.phone,
                      `Merhaba ${cust.name}, Kolaybakı Altın Emlak'tan ${cust.createdByName} sizinle iletişime geçiyor.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(cust)}
                  className="text-xs font-semibold text-[#0F172A] hover:underline"
                >
                  Görüşme Geçmişi
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Customer Detail & Timeline Modal */}
      {activeCustomer && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs overflow-y-auto p-4 sm:p-6">
          <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
            <div className="flex items-start justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-semibold text-[#9A7B16]">
                  {activeCustomer.tags.join(' · ')}
                </p>
                <h3 className="font-display text-xl font-bold text-[#0F172A] mt-0.5">
                  {activeCustomer.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
                  {activeCustomer.phone} · {activeCustomer.email || 'E-posta yok'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div>
                  <span className="text-slate-500 block">Tercih Edilen Bölgeler</span>
                  <span className="font-semibold text-[#0F172A]">
                    {activeCustomer.preferredRegions || '-'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Bütçe Aralığı</span>
                  <span className="font-mono-num font-semibold text-[#0F172A]">
                    {activeCustomer.budgetMax > 0
                      ? `${formatCurrency(activeCustomer.budgetMin, activeCustomer.currency)} – ${formatCurrency(activeCustomer.budgetMax, activeCustomer.currency)}`
                      : 'Belirtilmedi'}
                  </span>
                </div>
              </div>

              {/* Add Note Form */}
              <form onSubmit={handleNoteSubmit} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#0F172A]">
                    Yeni Görüşme Notu Ekle
                  </label>
                  <select
                    value={noteType}
                    onChange={(e) => setNoteType(e.target.value as CustomerNote['type'])}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
                  >
                    <option value="Görüşme">Görüşme</option>
                    <option value="Arama">Arama</option>
                    <option value="Yer Gösterme">Yer Gösterme</option>
                    <option value="Teklif">Teklif</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  required
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Görüşme detayını, talepleri veya geri bildirimleri yazın..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#0F172A]"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-lg bg-[#0F172A] text-white px-4 py-2 text-xs font-semibold hover:bg-slate-800"
                  >
                    Notu Zaman Çizelgesine Ekle
                  </button>
                </div>
              </form>

              {/* Timeline */}
              <div>
                <h4 className="text-xs font-semibold text-slate-500 mb-3 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#C5A028]" />
                  Görüşme Zaman Çizelgesi ({activeCustomer.notes.length})
                </h4>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {activeCustomer.notes.length === 0 ? (
                    <p className="p-5 text-center text-xs text-slate-500">
                      Henüz görüşme notu eklenmemiş.
                    </p>
                  ) : (
                    activeCustomer.notes.map((n) => (
                      <div key={n.id} className="p-3.5 text-xs">
                        <div className="flex items-center justify-between text-slate-500">
                          <span className="font-semibold text-[#0F172A]">
                            {n.type} · {n.advisorName}
                          </span>
                          <span className="font-mono-num">{formatDateTimeTR(n.date)}</span>
                        </div>
                        <p className="mt-1.5 text-slate-700 leading-relaxed">{n.text}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Customer Form */}
      {isFormOpen && (
        <CustomerFormModal
          initial={editingCustomer}
          onClose={() => setIsFormOpen(false)}
          onSave={async (data) => {
            const ok = await onSaveCustomer(data);
            if (ok) {
              setIsFormOpen(false);
            }
          }}
        />
      )}
    </div>
  );
};

interface CustomerFormModalProps {
  initial: Customer | null;
  onClose: () => void;
  onSave: (
    data: Omit<
      Customer,
      'id' | 'notes' | 'createdById' | 'createdByName' | 'createdAt' | 'updatedById' | 'updatedByName' | 'updatedAt'
    > & { id?: string }
  ) => Promise<void> | void;
}

const CustomerFormModal: React.FC<CustomerFormModalProps> = ({ initial, onClose, onSave }) => {
  const [name, setName] = useState(initial?.name ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [tags, setTags] = useState<CustomerTag[]>(initial?.tags ?? ['Alıcı']);
  const [budgetMin, setBudgetMin] = useState(initial?.budgetMin ? String(initial.budgetMin) : '0');
  const [budgetMax, setBudgetMax] = useState(initial?.budgetMax ? String(initial.budgetMax) : '0');
  const [currency, setCurrency] = useState<Currency>(initial?.currency ?? 'TL');
  const [preferredRegions, setPreferredRegions] = useState(initial?.preferredRegions ?? '');
  const [saving, setSaving] = useState(false);

  const toggleTag = (tag: CustomerTag) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        id: initial?.id,
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        tags: tags.length > 0 ? tags : ['Alıcı'],
        budgetMin: Number(budgetMin) || 0,
        budgetMax: Number(budgetMax) || 0,
        currency,
        preferredRegions: preferredRegions.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs overflow-y-auto p-4 sm:p-6">
      <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-xl font-bold text-[#0F172A]">
            {initial ? 'Müşteriyi Düzenle' : 'Yeni Müşteri Kartı'}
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
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ad Soyad / Firma *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Telefon *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="05XX XXX XX XX"
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">E-posta</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Müşteri Etiketleri</label>
            <div className="flex flex-wrap gap-2">
              {ALL_TAGS.map((tag) => {
                const active = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Min Bütçe</label>
              <input
                type="number"
                value={budgetMin}
                onChange={(e) => setBudgetMin(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Maks Bütçe</label>
              <input
                type="number"
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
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
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">İlgilendiği Bölgeler</label>
            <input
              type="text"
              value={preferredRegions}
              onChange={(e) => setPreferredRegions(e.target.value)}
              placeholder="Örn: Ankara / Çankaya (Oran, GOP)"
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
              {saving ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
