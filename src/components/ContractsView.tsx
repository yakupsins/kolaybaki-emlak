import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  FileSignature,
  MessageCircle,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Currency, Property, RentalContract } from '../types';
import {
  buildWhatsAppLink,
  daysUntil,
  formatCurrency,
  formatDateTR,
} from '../utils/formatters';

interface ContractsViewProps {
  contracts: RentalContract[];
  properties: Property[];
  openCreateSignal: number;
  onSaveContract: (
    data: Omit<
      RentalContract,
      'id' | 'createdById' | 'createdByName' | 'createdAt' | 'updatedById' | 'updatedByName' | 'updatedAt'
    > & { id?: string }
  ) => void;
  onDeleteContract: (id: string) => void;
}

export const ContractsView: React.FC<ContractsViewProps> = ({
  contracts,
  properties,
  openCreateSignal,
  onSaveContract,
  onDeleteContract,
}) => {
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [editingContract, setEditingContract] = useState<RentalContract | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  React.useEffect(() => {
    if (openCreateSignal > 0) {
      setEditingContract(null);
      setIsFormOpen(true);
    }
  }, [openCreateSignal]);

  const filtered = useMemo(() => {
    return contracts
      .filter((c) => {
        if (filterStatus === 'EXPIRING') {
          return c.status !== 'Sona Erdi' && daysUntil(c.endDate) <= 30;
        }
        if (filterStatus !== 'ALL' && c.status !== filterStatus) return false;
        return true;
      })
      .sort((a, b) => daysUntil(a.endDate) - daysUntil(b.endDate));
  }, [contracts, filterStatus]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
            Kira Sözleşmeleri & Bitiş Takibi
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Sözleşme bitişine 30 gün kalan kayıtlar otomatik olarak vurgulanır
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingContract(null);
            setIsFormOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#C5A028]" />
          Yeni Kira Sözleşmesi
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg w-fit">
        {[
          { key: 'ALL', label: 'Tümü' },
          { key: 'EXPIRING', label: '30 Gün İçinde Bitenler' },
          { key: 'Aktif', label: 'Aktif' },
          { key: 'Yenilenecek', label: 'Yenilenecek' },
          { key: 'Sona Erdi', label: 'Sona Erdi' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilterStatus(item.key)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              filterStatus === item.key ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-600'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <FileSignature className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="mt-3 text-sm font-semibold text-[#0F172A]">
            Bu filtreye uygun sözleşme kaydı yok
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((ct) => {
            const remaining = daysUntil(ct.endDate);
            const isExpiringSoon = ct.status !== 'Sona Erdi' && remaining <= 30;
            const projectedRent = Math.round(ct.monthlyRent * (1 + ct.annualIncreaseRate / 100));

            return (
              <div
                key={ct.id}
                className={`bg-white border rounded-xl p-5 space-y-4 ${
                  isExpiringSoon ? 'border-amber-300 bg-amber-50/20' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          isExpiringSoon
                            ? 'text-amber-700'
                            : ct.status === 'Aktif'
                            ? 'text-emerald-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {ct.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-500">Ödeme Günü: Her ayın {ct.paymentDay}. günü</span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-[#0F172A]">
                      {ct.propertyTitle}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingContract(ct);
                        setIsFormOpen(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                      title="Düzenle"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteContract(ct.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                      title="Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isExpiringSoon && (
                  <div className="flex items-center gap-2 rounded-lg bg-amber-100/70 border border-amber-200 px-3 py-2 text-xs font-medium text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      {remaining < 0
                        ? `Sözleşme bitiş tarihi ${Math.abs(remaining)} gün geçti.`
                        : remaining === 0
                        ? 'Sözleşme bugün sona eriyor.'
                        : `Sözleşme bitişine ${remaining} gün kaldı (${formatDateTR(ct.endDate)}).`}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-100">
                  <div>
                    <span className="text-slate-500 block">Aylık Kira</span>
                    <span className="font-mono-num font-bold text-[#0F172A]">
                      {formatCurrency(ct.monthlyRent, ct.currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Depozito</span>
                    <span className="font-mono-num font-semibold">
                      {formatCurrency(ct.deposit, ct.currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Yıllık Artış (%{ct.annualIncreaseRate})</span>
                    <span className="font-mono-num font-semibold text-[#9A7B16]">
                      ~{formatCurrency(projectedRent, ct.currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Süre</span>
                    <span className="font-mono-num font-semibold">
                      {formatDateTR(ct.startDate)} - {formatDateTR(ct.endDate)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
                  <div>
                    <span className="text-slate-500 block">Mal Sahibi</span>
                    <span className="font-semibold text-[#0F172A]">{ct.landlordName}</span>{' '}
                    <span className="font-mono-num text-slate-500">({ct.landlordPhone})</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Kiracı</span>
                    <span className="font-semibold text-[#0F172A]">{ct.tenantName}</span>{' '}
                    <span className="font-mono-num text-slate-500">({ct.tenantPhone})</span>
                  </div>
                </div>

                {ct.notes && <p className="text-xs text-slate-600">{ct.notes}</p>}

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Danışman: {ct.createdByName}</span>
                  <a
                    href={buildWhatsAppLink(
                      ct.tenantPhone,
                      `Merhaba ${ct.tenantName}, ${ct.propertyTitle} kira sözleşmenizin bitiş tarihi (${formatDateTR(
                        ct.endDate
                      )}) yaklaşmaktadır. Yeni dönem (%{ct.annualIncreaseRate} artış ile ${formatCurrency(
                        projectedRent,
                        ct.currency
                      )}) yenileme görüşmesi için dönüşünüzü rica ederiz.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 text-white px-3 py-1.5 font-semibold hover:bg-emerald-800"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Yenileme Hatırlatması Gönder
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isFormOpen && (
        <ContractFormModal
          initial={editingContract}
          properties={properties}
          onClose={() => setIsFormOpen(false)}
          onSave={(data) => {
            onSaveContract(data);
            setIsFormOpen(false);
          }}
        />
      )}
    </div>
  );
};

interface ContractFormModalProps {
  initial: RentalContract | null;
  properties: Property[];
  onClose: () => void;
  onSave: (
    data: Omit<
      RentalContract,
      'id' | 'createdById' | 'createdByName' | 'createdAt' | 'updatedById' | 'updatedByName' | 'updatedAt'
    > & { id?: string }
  ) => void;
}

const ContractFormModal: React.FC<ContractFormModalProps> = ({
  initial,
  properties,
  onClose,
  onSave,
}) => {
  const [propertyId, setPropertyId] = useState(initial?.propertyId ?? '');
  const [propertyTitle, setPropertyTitle] = useState(initial?.propertyTitle ?? '');
  const [landlordName, setLandlordName] = useState(initial?.landlordName ?? '');
  const [landlordPhone, setLandlordPhone] = useState(initial?.landlordPhone ?? '');
  const [tenantName, setTenantName] = useState(initial?.tenantName ?? '');
  const [tenantPhone, setTenantPhone] = useState(initial?.tenantPhone ?? '');
  const [startDate, setStartDate] = useState(
    initial?.startDate ?? new Date().toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(() => {
    if (initial?.endDate) return initial.endDate;
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().split('T')[0];
  });
  const [monthlyRent, setMonthlyRent] = useState(
    initial?.monthlyRent ? String(initial.monthlyRent) : ''
  );
  const [currency, setCurrency] = useState<Currency>(initial?.currency ?? 'TL');
  const [deposit, setDeposit] = useState(initial?.deposit ? String(initial.deposit) : '0');
  const [annualIncreaseRate, setAnnualIncreaseRate] = useState(
    initial?.annualIncreaseRate ? String(initial.annualIncreaseRate) : '58'
  );
  const [paymentDay, setPaymentDay] = useState(
    initial?.paymentDay ? String(initial.paymentDay) : '5'
  );
  const [status, setStatus] = useState<RentalContract['status']>(initial?.status ?? 'Aktif');
  const [notes, setNotes] = useState(initial?.notes ?? '');

  const handlePropertyPick = (id: string) => {
    setPropertyId(id);
    const p = properties.find((x) => x.id === id);
    if (p) {
      setPropertyTitle(p.title);
      setLandlordName(p.ownerName);
      setLandlordPhone(p.ownerPhone);
      if (p.listingType === 'Kiralık') {
        setMonthlyRent(String(p.price));
        setCurrency(p.currency);
        setDeposit(String(p.deposit || p.price * 2));
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      id: initial?.id,
      propertyId: propertyId || undefined,
      propertyTitle: propertyTitle.trim(),
      landlordName: landlordName.trim(),
      landlordPhone: landlordPhone.trim(),
      tenantName: tenantName.trim(),
      tenantPhone: tenantPhone.trim(),
      startDate,
      endDate,
      monthlyRent: Number(monthlyRent) || 0,
      currency,
      deposit: Number(deposit) || 0,
      annualIncreaseRate: Number(annualIncreaseRate) || 0,
      paymentDay: Math.min(28, Math.max(1, Number(paymentDay) || 1)),
      notes: notes.trim(),
      status,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs overflow-y-auto p-4 sm:p-6">
      <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-xl font-bold text-[#0F172A]">
            {initial ? 'Kira Sözleşmesini Düzenle' : 'Yeni Kira Sözleşmesi'}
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
          {properties.length > 0 && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Portföyden Seç (Opsiyonel)
              </label>
              <select
                value={propertyId}
                onChange={(e) => handlePropertyPick(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                <option value="">-- Manuel Mülk Gir --</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Mülk Adı / Adresi *</label>
            <input
              type="text"
              required
              value={propertyTitle}
              onChange={(e) => setPropertyTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Mal Sahibi Adı *</label>
              <input
                type="text"
                required
                value={landlordName}
                onChange={(e) => setLandlordName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Mal Sahibi Tel</label>
              <input
                type="tel"
                value={landlordPhone}
                onChange={(e) => setLandlordPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kiracı Adı *</label>
              <input
                type="text"
                required
                value={tenantName}
                onChange={(e) => setTenantName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kiracı Tel *</label>
              <input
                type="tel"
                required
                value={tenantPhone}
                onChange={(e) => setTenantPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Başlangıç Tarihi</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bitiş Tarihi</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block font-semibold text-slate-700 mb-1">Durum</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RentalContract['status'])}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                <option value="Aktif">Aktif</option>
                <option value="Yenilenecek">Yenilenecek</option>
                <option value="Sona Erdi">Sona Erdi</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Aylık Kira *</label>
              <input
                type="number"
                required
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(e.target.value)}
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
              <label className="block font-semibold text-slate-700 mb-1">Depozito</label>
              <input
                type="number"
                value={deposit}
                onChange={(e) => setDeposit(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Artış (%)</label>
              <input
                type="number"
                value={annualIncreaseRate}
                onChange={(e) => setAnnualIncreaseRate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ödeme Günü</label>
              <input
                type="number"
                min={1}
                max={28}
                value={paymentDay}
                onChange={(e) => setPaymentDay(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-num"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Notlar</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              className="rounded-lg bg-[#0F172A] text-white px-5 py-2 font-semibold hover:bg-slate-800"
            >
              Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
