import React, { useMemo, useState } from 'react';
import {
  Building2,
  Eye,
  LayoutDashboard,
  LogIn,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  X,
} from 'lucide-react';
import { HERO_AUTH_IMAGE } from '../data/seedData';
import { Advisor, ListingType, Property, PropertyCategory } from '../types';
import { buildWhatsAppLink, formatCurrency } from '../utils/formatters';
import { PWAInstallButton } from './PWAComponents';

interface PublicVitrinViewProps {
  properties: Property[];
  advisors: Advisor[];
  specialtyTags: string[];
  loggedInAdvisor: Advisor | null;
  onOpenAuth: () => void;
  onOpenDashboard: () => void;
}

const CATEGORIES: PropertyCategory[] = ['Daire', 'Villa', 'Arsa', 'Tarla', 'İşyeri', 'Dükkan', 'Bina'];
const LISTING_TYPES: ListingType[] = ['Satılık', 'Kiralık', 'Devren'];
const ROOM_OPTIONS = ['1+0', '1+1', '2+1', '3+1', '4+1', '5+1', '6+2', 'Müstakil', 'Ticari', 'Arsa/Tarla'];

export const PublicVitrinView: React.FC<PublicVitrinViewProps> = ({
  properties,
  advisors,
  specialtyTags,
  loggedInAdvisor,
  onOpenAuth,
  onOpenDashboard,
}) => {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [filterLocation, setFilterLocation] = useState('');
  const [filterRoom, setFilterRoom] = useState<string>('ALL');
  const [filterMinPrice, setFilterMinPrice] = useState('');
  const [filterMaxPrice, setFilterMaxPrice] = useState('');
  const [filterMinSqm, setFilterMinSqm] = useState('');
  const [filterTag, setFilterTag] = useState<string>('ALL');
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);

  const advisorMap = useMemo(() => {
    const map = new Map<string, Advisor>();
    advisors.forEach((a) => map.set(a.id, a));
    return map;
  }, [advisors]);

  const activeProperties = useMemo(() => {
    return properties.filter((p) => p.status === 'Aktif');
  }, [properties]);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    const loc = filterLocation.trim().toLocaleLowerCase('tr-TR');
    const minP = Number(filterMinPrice) || 0;
    const maxP = Number(filterMaxPrice) || 0;
    const minSqm = Number(filterMinSqm) || 0;

    return activeProperties.filter((p) => {
      if (filterType !== 'ALL' && p.listingType !== filterType) return false;
      if (filterCategory === 'TICARI_GROUP') {
        if (!['İşyeri', 'Dükkan', 'Bina'].includes(p.category)) return false;
      } else if (filterCategory !== 'ALL' && p.category !== filterCategory) {
        return false;
      }
      if (filterRoom !== 'ALL' && p.roomCount !== filterRoom) return false;
      if (minP > 0 && p.price < minP) return false;
      if (maxP > 0 && p.price > maxP) return false;
      if (minSqm > 0 && p.grossSqm < minSqm) return false;

      if (filterTag !== 'ALL') {
        const adv = advisorMap.get(p.createdById);
        const tags = adv?.tags && adv.tags.length > 0 ? adv.tags : p.createdByTags || [];
        if (!tags.includes(filterTag)) return false;
      }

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
    activeProperties,
    search,
    filterType,
    filterCategory,
    filterLocation,
    filterRoom,
    filterMinPrice,
    filterMaxPrice,
    filterMinSqm,
    filterTag,
    advisorMap,
  ]);

  const getAdvisorInfo = (prop: Property) => {
    const adv = advisorMap.get(prop.createdById);
    return {
      name: adv?.name || prop.createdByName || 'Ofis Danışmanı',
      title: adv?.title || adv?.role || prop.createdByRole || 'Gayrimenkul Danışmanı',
      phone: adv?.phone || '',
      tags: adv?.tags && adv.tags.length > 0 ? adv.tags : prop.createdByTags || [],
    };
  };

  const scrollToListings = () => {
    const el = document.getElementById('vitrin-portfoyler');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Top 3-Zone Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setFilterType('ALL');
              setFilterCategory('ALL');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left"
          >
            <span className="w-9 h-9 rounded-lg bg-[#0F172A] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5 text-[#C5A028]" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-[#0F172A]">
              Kolaybakı Altın Emlak
            </span>
          </button>

          {/* Zone 2: Clean Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => {
                setFilterType('ALL');
                setFilterCategory('ALL');
                scrollToListings();
              }}
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Tüm Portföyler
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterType('Satılık');
                setFilterCategory('ALL');
                scrollToListings();
              }}
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Satılık
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterType('Kiralık');
                setFilterCategory('ALL');
                scrollToListings();
              }}
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Kiralık
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterType('ALL');
                setFilterCategory('TICARI_GROUP');
                scrollToListings();
              }}
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Ticari
            </button>
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="header" />
            {loggedInAdvisor ? (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white px-3.5 sm:px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <LayoutDashboard className="w-4 h-4 text-[#C5A028]" />
                Ofis Paneline Git
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white px-3.5 sm:px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4 text-[#C5A028]" />
                Danışman / Ofis Girişi
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative bg-[#0F172A] text-white overflow-hidden">
        <img
          src={HERO_AUTH_IMAGE}
          alt="Kolaybakı Altın Emlak Portföy Vitrini"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A] via-[#0F172A]/85 to-[#0F172A]/60" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#C5A028]">
              Kurumsal Gayrimenkul Danışmanlığı
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight mt-2 text-balance">
              Doğru mülk, şeffaf süreç, uzman danışman kadrosu.
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed">
              Konut, villa, arsa ve ticari gayrimenkul portföyümüzü inceleyin; ilgili uzman danışmanımızla tek tıkla doğrudan iletişime geçin.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToListings}
                className="rounded-xl bg-[#C5A028] hover:bg-[#b59121] text-[#0F172A] px-5 py-3 text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Aktif İlanları İncele
              </button>
              {!loggedInAdvisor && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="rounded-xl border border-white/25 hover:bg-white/10 text-white px-5 py-3 text-sm font-medium transition-colors whitespace-nowrap"
                >
                  Danışman / Ofis Girişi
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Storefront Portfolio Section */}
      <main id="vitrin-portfoyler" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {/* Filter Panel */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <h2 className="font-display text-xl font-semibold text-[#0F172A]">
              Aktif Portföy Vitrini
            </h2>
            <p className="text-xs text-slate-500">
              Yayında <span className="font-mono-num font-semibold text-[#0F172A]">{filtered.length}</span> ilan
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <div className="lg:col-span-2 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="İlan başlığı, kod veya açıklama ara..."
                className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2.5 text-xs focus:outline-none focus:border-[#0F172A]"
              />
            </div>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs focus:outline-none focus:border-[#0F172A]"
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
              className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs focus:outline-none focus:border-[#0F172A]"
            >
              <option value="ALL">Tüm Kategoriler</option>
              <option value="TICARI_GROUP">Ticari (İşyeri / Dükkan / Bina)</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={filterLocation}
              onChange={(e) => setFilterLocation(e.target.value)}
              placeholder="İl / İlçe / Mahalle..."
              className="rounded-lg border border-slate-200 px-3 py-2.5 text-xs focus:outline-none focus:border-[#0F172A]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <select
              value={filterRoom}
              onChange={(e) => setFilterRoom(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#0F172A]"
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
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono-num focus:outline-none focus:border-[#0F172A]"
            />

            <input
              type="number"
              value={filterMaxPrice}
              onChange={(e) => setFilterMaxPrice(e.target.value)}
              placeholder="Maks Fiyat"
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono-num focus:outline-none focus:border-[#0F172A]"
            />

            <input
              type="number"
              value={filterMinSqm}
              onChange={(e) => setFilterMinSqm(e.target.value)}
              placeholder="Min m² (Brüt)"
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono-num focus:outline-none focus:border-[#0F172A]"
            />

            <select
              value={filterTag}
              onChange={(e) => setFilterTag(e.target.value)}
              className="col-span-2 sm:col-span-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#0F172A]"
            >
              <option value="ALL">Tüm Danışman Uzmanlıkları</option>
              {specialtyTags.map((tag) => (
                <option key={tag} value={tag}>
                  [{tag}]
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Portfolio Grid or Honest Empty State */}
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 sm:p-14 text-center max-w-2xl mx-auto">
            <Building2 className="w-10 h-10 text-[#C5A028] mx-auto" />
            <h3 className="font-display text-xl font-semibold text-[#0F172A] mt-4">
              {activeProperties.length === 0
                ? 'Henüz yayında aktif portföy bulunmuyor'
                : 'Seçili filtrelere uygun ilan bulunamadı'}
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {activeProperties.length === 0
                ? 'Ofis kurucusu veya danışmanlar ofis panelinden portföy eklediğinde tüm aktif ilanlar burada otomatik olarak yayınlanır.'
                : 'Arama veya fiyat/konum filtrelerini genişleterek diğer portföyleri görüntüleyebilirsiniz.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {activeProperties.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setFilterType('ALL');
                    setFilterCategory('ALL');
                    setFilterLocation('');
                    setFilterRoom('ALL');
                    setFilterMinPrice('');
                    setFilterMaxPrice('');
                    setFilterMinSqm('');
                    setFilterTag('ALL');
                  }}
                  className="rounded-xl bg-[#0F172A] text-white px-5 py-2.5 text-xs font-semibold hover:bg-slate-800"
                >
                  Filtreleri Temizle
                </button>
              ) : (
                <button
                  type="button"
                  onClick={loggedInAdvisor ? onOpenDashboard : onOpenAuth}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] text-white px-5 py-2.5 text-xs font-semibold hover:bg-slate-800"
                >
                  {loggedInAdvisor ? (
                    <>
                      <LayoutDashboard className="w-4 h-4 text-[#C5A028]" />
                      Ofis Paneline Geçip İlan Ekle
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4 text-[#C5A028]" />
                      Danışman / Ofis Girişi Yap
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((prop) => {
              const adv = getAdvisorInfo(prop);
              const waText = `Merhaba ${adv.name}, Kolaybakı Altın Emlak vitrinindeki ${prop.code} kodlu "${prop.title}" ilanı hakkında bilgi almak istiyorum.`;

              return (
                <article
                  key={prop.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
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
                        <Building2 className="w-9 h-9 text-[#C5A028]" />
                        <span className="text-xs mt-1">{prop.category}</span>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                      <div>
                        <p className="font-mono-num text-[11px] text-[#F3E5AB]">{prop.code}</p>
                        <p className="font-mono-num text-lg font-bold">
                          {formatCurrency(prop.price, prop.currency)}
                        </p>
                      </div>
                      <span className="text-xs font-semibold">
                        {prop.listingType} · {prop.category}
                      </span>
                    </div>
                  </button>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <span>{prop.roomCount}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{prop.grossSqm} m²</span>
                        <span aria-hidden="true">·</span>
                        <span>{prop.deedStatus}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedProperty(prop)}
                        className="mt-1.5 text-left font-semibold text-base text-[#0F172A] hover:text-[#9A7B16] line-clamp-2"
                      >
                        {prop.title}
                      </button>
                      <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-500 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#C5A028] shrink-0" />
                        {prop.neighborhood}, {prop.district} / {prop.city}
                      </p>
                    </div>

                    {/* Advisor Attribution + Direct Contact */}
                    <div className="pt-3 border-t border-slate-100 space-y-3">
                      <div>
                        <p className="text-xs font-semibold text-[#0F172A]">
                          {adv.name}{' '}
                          <span className="font-normal text-slate-500">· {adv.title}</span>
                        </p>
                        {adv.tags.length > 0 && (
                          <p className="text-[11px] font-medium text-[#9A7B16] mt-0.5">
                            {adv.tags.map((t) => `[${t}]`).join(' ')}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <a
                          href={adv.phone ? `tel:${adv.phone}` : '#'}
                          onClick={(e) => {
                            if (!adv.phone) e.preventDefault();
                          }}
                          className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                        >
                          <Phone className="w-3.5 h-3.5 text-[#C5A028]" />
                          Ara
                        </a>
                        <a
                          href={buildWhatsAppLink(adv.phone, waText)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => setSelectedProperty(prop)}
                          className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#C5A028]" />
                          Detay
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p className="font-semibold text-[#0F172A]">Kolaybakı Altın Emlak</p>
          <p>Kurumsal Portföy Vitrini ve Gayrimenkul Danışmanlık Hizmetleri</p>
          <button
            type="button"
            onClick={loggedInAdvisor ? onOpenDashboard : onOpenAuth}
            className="text-[#0F172A] font-semibold hover:underline"
          >
            {loggedInAdvisor ? 'Ofis Paneline Geç' : 'Danışman / Ofis Girişi'}
          </button>
        </div>
      </footer>

      {/* Public Listing Detail Modal (ZERO owner info, ZERO internal CRM notes) */}
      {selectedProperty && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/65 backdrop-blur-xs overflow-y-auto p-4 sm:p-6">
          <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-mono-num font-semibold text-[#9A7B16]">
                  {selectedProperty.code} · {selectedProperty.listingType} · {selectedProperty.category}
                </p>
                <h3 className="font-display text-xl font-bold text-[#0F172A]">
                  {selectedProperty.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProperty(null)}
                aria-label="Detayı kapat"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-7 space-y-2">
                  {selectedProperty.images[0] ? (
                    <img
                      src={selectedProperty.images[0]}
                      alt={selectedProperty.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-64 sm:h-72 object-cover rounded-xl border border-slate-200"
                    />
                  ) : (
                    <div className="w-full h-64 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400">
                      <Building2 className="w-10 h-10 text-[#C5A028]" />
                    </div>
                  )}
                  {selectedProperty.images.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto">
                      {selectedProperty.images.map((img, idx) => (
                        <img
                          key={idx}
                          src={img}
                          alt={`${selectedProperty.title} ${idx + 1}`}
                          className="w-20 h-16 object-cover rounded-lg border border-slate-200 shrink-0"
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Price + Advisor Public Contact Box */}
                <div className="md:col-span-5 flex flex-col justify-between space-y-4">
                  <div>
                    <p className="text-xs text-slate-500">Fiyat</p>
                    <p className="font-mono-num text-3xl font-bold text-[#0F172A]">
                      {formatCurrency(selectedProperty.price, selectedProperty.currency)}
                    </p>
                    <p className="mt-2 text-xs text-slate-600 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#C5A028]" />
                      {selectedProperty.neighborhood}, {selectedProperty.district} /{' '}
                      {selectedProperty.city}
                    </p>
                  </div>

                  {(() => {
                    const adv = getAdvisorInfo(selectedProperty);
                    const msg = `Merhaba ${adv.name}, Kolaybakı Altın Emlak vitrinindeki ${selectedProperty.code} kodlu "${selectedProperty.title}" ilanı hakkında detaylı bilgi ve randevu talep ediyorum.`;
                    return (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                        <div>
                          <p className="text-[11px] font-semibold text-slate-500">
                            İlgili Portföy Danışmanı
                          </p>
                          <p className="text-sm font-bold text-[#0F172A] mt-0.5">{adv.name}</p>
                          <p className="text-xs text-slate-600">{adv.title}</p>
                          {adv.tags.length > 0 && (
                            <p className="text-xs font-semibold text-[#9A7B16] mt-1">
                              {adv.tags.map((t) => `[${t}]`).join(' ')}
                            </p>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <a
                            href={adv.phone ? `tel:${adv.phone}` : '#'}
                            onClick={(e) => {
                              if (!adv.phone) e.preventDefault();
                            }}
                            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
                          >
                            <Phone className="w-4 h-4 text-[#C5A028]" />
                            Danışmanı Ara
                          </a>
                          <a
                            href={buildWhatsAppLink(adv.phone, msg)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                          >
                            <MessageCircle className="w-4 h-4" />
                            WhatsApp
                          </a>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Public Technical Specs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-4 border-t border-slate-100">
                <div>
                  <span className="text-slate-500 block">Brüt / Net m²</span>
                  <span className="font-mono-num font-semibold">
                    {selectedProperty.grossSqm} m² / {selectedProperty.netSqm} m²
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Oda Sayısı</span>
                  <span className="font-semibold">{selectedProperty.roomCount}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Bina Yaşı / Kat</span>
                  <span className="font-semibold">
                    {selectedProperty.buildingAge} Yaş · {selectedProperty.floor}/
                    {selectedProperty.totalFloors}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Tapu Durumu</span>
                  <span className="font-semibold">{selectedProperty.deedStatus}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Isıtma</span>
                  <span className="font-semibold">{selectedProperty.heating}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Eşyalı / Kredi / Takas</span>
                  <span className="font-semibold">
                    {selectedProperty.furnished ? 'Eşyalı' : 'Eşyasız'} ·{' '}
                    {selectedProperty.creditEligible ? 'Krediye Uygun' : 'Krediye Uygun Değil'} ·{' '}
                    {selectedProperty.swapAvailable ? 'Takasa Açık' : 'Takas Yok'}
                  </span>
                </div>
                {selectedProperty.zoningInfo && (
                  <div>
                    <span className="text-slate-500 block">İmar Durumu</span>
                    <span className="font-semibold">{selectedProperty.zoningInfo}</span>
                  </div>
                )}
                {(selectedProperty.dues > 0 || selectedProperty.deposit > 0) && (
                  <div>
                    <span className="text-slate-500 block">Aidat / Depozito</span>
                    <span className="font-mono-num font-semibold">
                      {selectedProperty.dues > 0 ? `${selectedProperty.dues} TL` : '-'} /{' '}
                      {selectedProperty.deposit > 0
                        ? formatCurrency(selectedProperty.deposit, selectedProperty.currency)
                        : '-'}
                    </span>
                  </div>
                )}
              </div>

              {selectedProperty.description && (
                <div className="pt-4 border-t border-slate-100">
                  <h4 className="text-xs font-semibold text-slate-500 mb-1">Portföy Açıklaması</h4>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {selectedProperty.description}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
