import React, { useState } from 'react';
import { Printer, X, Building2 } from 'lucide-react';
import { Advisor, Property } from '../types';
import { formatCurrency, formatDateTimeTR } from '../utils/formatters';

interface PropertyPrintableModalProps {
  mode: 'yer-gosterme' | 'brosur';
  property: Property;
  advisor: Advisor;
  onClose: () => void;
  onPrinted: (docType: string) => void;
}

export const PropertyPrintableModal: React.FC<PropertyPrintableModalProps> = ({
  mode,
  property,
  advisor,
  onClose,
  onPrinted,
}) => {
  const [visitorName, setVisitorName] = useState('');
  const [visitorTc, setVisitorTc] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitDateTime, setVisitDateTime] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });
  const [commissionRate, setCommissionRate] = useState(
    property.listingType === 'Kiralık' ? '1 Aylık Kira Bedeli + KDV' : '%2 Alıcı + %2 Satıcı + KDV'
  );

  const handlePrint = () => {
    onPrinted(mode === 'yer-gosterme' ? 'Yer Gösterme Belgesi' : 'İlan Broşürü');
    setTimeout(() => {
      window.print();
    }, 100);
  };

  return (
    <div className="fixed inset-0 z-[90] bg-[#0F172A]/70 backdrop-blur-xs overflow-y-auto p-4 sm:p-6">
      <div className="max-w-4xl mx-auto">
        {/* Controls Toolbar (hidden when printing) */}
        <div className="no-print mb-4 bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div>
            <h3 className="text-base font-semibold text-[#0F172A]">
              {mode === 'yer-gosterme' ? 'Yer Gösterme Belgesi Önizleme' : 'İlan Broşürü / PDF Önizleme'}
            </h3>
            <p className="text-xs text-slate-500">
              {mode === 'yer-gosterme'
                ? 'Müşteri bilgilerini doldurup doğrudan yazdırabilir veya PDF olarak kaydedebilirsiniz.'
                : 'Yazdır penceresinde hedef olarak "PDF olarak kaydet" seçebilirsiniz.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] text-white px-4 py-2 text-xs font-semibold hover:bg-slate-800"
            >
              <Printer className="w-4 h-4 text-[#C5A028]" />
              Yazdır / PDF Kaydet
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <X className="w-4 h-4" />
              Kapat
            </button>
          </div>
        </div>

        {/* Visitor form inputs for Yer Gösterme Belgesi (hidden on print) */}
        {mode === 'yer-gosterme' && (
          <div className="no-print mb-4 bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alıcı / Kiracı Ad Soyad
              </label>
              <input
                type="text"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                placeholder="Örn: Mehmet Yılmaz"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">T.C. Kimlik No</label>
              <input
                type="text"
                value={visitorTc}
                onChange={(e) => setVisitorTc(e.target.value)}
                placeholder="11 haneli T.C."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Telefon</label>
              <input
                type="tel"
                value={visitorPhone}
                onChange={(e) => setVisitorPhone(e.target.value)}
                placeholder="05XX XXX XX XX"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tarih / Saat</label>
              <input
                type="datetime-local"
                value={visitDateTime}
                onChange={(e) => setVisitDateTime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Hizmet Bedeli Oranı
              </label>
              <input
                type="text"
                value={commissionRate}
                onChange={(e) => setCommissionRate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
        )}

        {/* Printable Document Sheet */}
        <div className="print-only-container bg-white border border-slate-200 rounded-xl p-8 sm:p-10 shadow-sm text-[#0F172A]">
          {/* Document Header */}
          <div className="flex items-start justify-between pb-6 border-b-2 border-[#0F172A]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg bg-[#0F172A] flex items-center justify-center">
                <Building2 className="w-6 h-6 text-[#C5A028]" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold text-[#0F172A]">
                  KOLAYBAKI ALTIN EMLAK
                </h1>
                <p className="text-xs text-slate-600">
                  Taşınmaz Ticareti Yetki Belgeli Gayrimenkul Danışmanlık Ofisi
                </p>
              </div>
            </div>
            <div className="text-right text-xs">
              <p className="font-semibold text-[#0F172A]">
                {mode === 'yer-gosterme' ? 'TAŞINMAZ YER GÖSTERME BELGESİ' : 'PORTFÖY SUNUM BROŞÜRÜ'}
              </p>
              <p className="font-mono-num text-slate-500 mt-1">Belge Kodu: {property.code}</p>
              <p className="font-mono-num text-slate-500">
                Düzenleme: {formatDateTimeTR(new Date().toISOString())}
              </p>
            </div>
          </div>

          {mode === 'yer-gosterme' ? (
            <div className="mt-6 space-y-6 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="border border-slate-200 rounded-lg p-4">
                  <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                    1. Alıcı / Kiracı Adayı Bilgileri
                  </h2>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between border-b border-slate-100 pb-1.5">
                      <span className="text-slate-500">Ad Soyad:</span>
                      <span className="font-semibold">{visitorName || '........................................'}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1.5">
                      <span className="text-slate-500">T.C. Kimlik No:</span>
                      <span className="font-mono-num font-semibold">
                        {visitorTc || '........................................'}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1.5">
                      <span className="text-slate-500">Telefon:</span>
                      <span className="font-mono-num font-semibold">
                        {visitorPhone || '........................................'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Gösterim Tarihi:</span>
                      <span className="font-mono-num font-semibold">
                        {formatDateTimeTR(visitDateTime)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-4">
                  <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                    2. Emlak İşletmesi & Danışman
                  </h2>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between border-b border-slate-100 pb-1.5">
                      <span className="text-slate-500">İşletme Ünvanı:</span>
                      <span className="font-semibold">Kolaybakı Altın Emlak</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1.5">
                      <span className="text-slate-500">Sorumlu Danışman:</span>
                      <span className="font-semibold">{advisor.name}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1.5">
                      <span className="text-slate-500">Ünvan:</span>
                      <span>{advisor.title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Danışman Tel:</span>
                      <span className="font-mono-num font-semibold">{advisor.phone}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Property Details Box */}
              <div className="border border-slate-200 rounded-lg p-4">
                <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                  3. Gösterimi Yapılan Taşınmazın Bilgileri
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Portföy Başlığı</span>
                    <span className="font-semibold">{property.title}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">İşlem / Kategori</span>
                    <span className="font-semibold">
                      {property.listingType} · {property.category}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Talep Edilen Bedel</span>
                    <span className="font-mono-num font-bold">
                      {formatCurrency(property.price, property.currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">İl / İlçe / Mahalle</span>
                    <span className="font-semibold">
                      {property.city} / {property.district} / {property.neighborhood}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Ada / Parsel</span>
                    <span className="font-mono-num font-semibold">
                      {property.adaNo || '-'} / {property.parselNo || '-'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Tapu / Alan</span>
                    <span className="font-semibold">
                      {property.deedStatus} · {property.grossSqm} m²
                    </span>
                  </div>
                </div>
              </div>

              {/* Legal Terms */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs leading-relaxed text-slate-700 space-y-2">
                <p className="font-semibold text-[#0F172A]">4. Hukuki Taahhüt ve Hizmet Bedeli Şartları</p>
                <p>
                  Taşınmaz Ticareti Hakkında Yönetmelik hükümleri gereğince; yukarıda kimlik ve iletişim bilgileri yazılı alıcı/kiracı adayı, bilgileri belirtilen taşınmazı <strong>Kolaybakı Altın Emlak</strong> aracılığıyla gezip gördüğünü kabul ve beyan eder.
                </p>
                <p>
                  Söz konusu taşınmazın alıcı/kiracı adayı veya birinci/ikinci derece akrabaları, ortakları ya da temsil ettiği şirketler tarafından işletme devre dışı bırakılarak satın alınması veya kiralanması halinde, Taşınmaz Ticareti Hakkında Yönetmelik kapsamında belirlenen <strong>{commissionRate}</strong> tutarındaki emlak hizmet bedelini Kolaybakı Altın Emlak&apos;a ödemeyi kayıtsız şartsız kabul ve taahhüt eder.
                </p>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-3 gap-6 pt-8 text-xs text-center">
                <div className="border-t border-slate-300 pt-3">
                  <p className="font-semibold text-[#0F172A]">Alıcı / Kiracı Adayı</p>
                  <p className="text-slate-500 mt-0.5">{visitorName || 'Ad Soyad & İmza'}</p>
                  <div className="h-14" />
                </div>
                <div className="border-t border-slate-300 pt-3">
                  <p className="font-semibold text-[#0F172A]">Emlak Danışmanı</p>
                  <p className="text-slate-500 mt-0.5">{advisor.name}</p>
                  <div className="h-14" />
                </div>
                <div className="border-t border-slate-300 pt-3">
                  <p className="font-semibold text-[#0F172A]">Ofis Onayı / Kaşe</p>
                  <p className="text-slate-500 mt-0.5">Kolaybakı Altın Emlak</p>
                  <div className="h-14" />
                </div>
              </div>
            </div>
          ) : (
            /* Property Brochure View */
            <div className="mt-6 space-y-6">
              {property.images[0] && (
                <div className="rounded-xl overflow-hidden border border-slate-200 max-h-[340px]">
                  <img
                    src={property.images[0]}
                    alt={property.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-[320px] object-cover"
                  />
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-5">
                <div>
                  <p className="text-xs font-semibold text-[#9A7B16]">
                    {property.listingType} · {property.category} · {property.city} / {property.district} /{' '}
                    {property.neighborhood}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#0F172A] mt-1">
                    {property.title}
                  </h2>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <p className="text-xs text-slate-500">Satış / Kira Bedeli</p>
                  <p className="font-mono-num text-2xl font-bold text-[#0F172A]">
                    {formatCurrency(property.price, property.currency)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div className="border border-slate-200 rounded-lg p-3">
                  <span className="text-slate-500 block">Brüt / Net Alan</span>
                  <span className="font-mono-num font-semibold text-sm">
                    {property.grossSqm} m² / {property.netSqm} m²
                  </span>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <span className="text-slate-500 block">Oda Sayısı</span>
                  <span className="font-semibold text-sm">{property.roomCount}</span>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <span className="text-slate-500 block">Kat / Bina Yaşı</span>
                  <span className="font-semibold text-sm">
                    {property.floor}/{property.totalFloors} · {property.buildingAge} Yaş
                  </span>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <span className="text-slate-500 block">Tapu Durumu</span>
                  <span className="font-semibold text-sm">{property.deedStatus}</span>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <span className="text-slate-500 block">Isıtma</span>
                  <span className="font-semibold text-sm">{property.heating}</span>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <span className="text-slate-500 block">Krediye Uygunluk</span>
                  <span className="font-semibold text-sm">
                    {property.creditEligible ? 'Evet, Uygun' : 'Hayır'}
                  </span>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <span className="text-slate-500 block">Eşyalı / Takas</span>
                  <span className="font-semibold text-sm">
                    {property.furnished ? 'Eşyalı' : 'Eşyasız'} ·{' '}
                    {property.swapAvailable ? 'Takasa Açık' : 'Takas Yok'}
                  </span>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <span className="text-slate-500 block">Aidat / Depozito</span>
                  <span className="font-mono-num font-semibold text-sm">
                    {property.dues > 0 ? `${property.dues} TL` : '-'} /{' '}
                    {property.deposit > 0 ? formatCurrency(property.deposit, property.currency) : '-'}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Portföy Açıklaması
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">{property.description}</p>
                {property.addressNote && (
                  <p className="mt-2 text-xs text-slate-500">Konum Notu: {property.addressNote}</p>
                )}
              </div>

              <div className="bg-[#0F172A] text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[#C5A028] font-semibold">Sorumlu Gayrimenkul Danışmanı</p>
                  <p className="text-base font-semibold mt-0.5">{advisor.name}</p>
                  <p className="text-xs text-slate-300">{advisor.title}</p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-slate-300">İletişim & Randevu</p>
                  <p className="font-mono-num text-lg font-bold text-[#C5A028]">{advisor.phone}</p>
                  <p className="text-xs text-slate-300">{advisor.email}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
