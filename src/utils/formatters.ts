import { Currency, Property } from '../types';

export function formatCurrency(amount: number, currency: Currency = 'TL'): string {
  const num = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('tr-TR', {
    maximumFractionDigits: 0,
  }).format(num);

  if (currency === 'USD') return `$${formatted}`;
  if (currency === 'EUR') return `€${formatted}`;
  return `${formatted} TL`;
}

export function formatNumber(amount: number, decimals = 0): string {
  const num = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function formatDateTR(isoString: string): string {
  if (!isoString) return '-';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatDateTimeTR(isoString: string): string {
  if (!isoString) return '-';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function daysUntil(dateStr: string): number {
  const target = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function normalizePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('90')) return digits;
  if (digits.startsWith('0')) return `9${digits}`;
  if (digits.length === 10) return `90${digits}`;
  return digits;
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const cleaned = normalizePhoneForWhatsApp(phone);
  const encoded = encodeURIComponent(message);
  return cleaned
    ? `https://wa.me/${cleaned}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function buildPropertyWhatsAppMessage(property: Property, advisorName: string, advisorPhone: string): string {
  const lines = [
    `*KOLAYBAKI ALTIN EMLAK*`,
    `Portföy Kodu: ${property.code}`,
    ``,
    `*${property.title}*`,
    `Tür: ${property.listingType} ${property.category}`,
    `Konum: ${property.neighborhood}, ${property.district} / ${property.city}`,
    `Fiyat: *${formatCurrency(property.price, property.currency)}*`,
    `Alan: ${property.grossSqm} m² Brüt / ${property.netSqm} m² Net`,
    property.roomCount !== 'Arsa/Tarla' && property.roomCount !== 'Ticari'
      ? `Oda Sayısı: ${property.roomCount} · Kat: ${property.floor}/${property.totalFloors}`
      : `Tapu: ${property.deedStatus}${property.zoningInfo ? ` · İmar: ${property.zoningInfo}` : ''}`,
    ``,
    property.description,
    ``,
    `Detaylı bilgi ve yer gösterimi için:`,
    `${advisorName} — ${advisorPhone}`,
  ];
  return lines.join('\n');
}
