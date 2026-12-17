import { createInitialDatabase, DEFAULT_SPECIALTY_TAGS } from '../data/seedData';
import { Advisor, AdvisorRole, OfficeDatabase, SupabaseConfig } from '../types';

const DB_KEY = 'kolaybaki_altin_emlak_db_v2';
const SESSION_KEY = 'kolaybaki_altin_emlak_session_v2';
const SUPABASE_KEY = 'kolaybaki_altin_emlak_supabase_v2';

function normalizeAdvisor(raw: Partial<Advisor>, idx: number): Advisor {
  const validRoles: AdvisorRole[] = ['Broker', 'Yönetici', 'Müdür', 'Danışman'];
  const role: AdvisorRole = validRoles.includes(raw.role as AdvisorRole)
    ? (raw.role as AdvisorRole)
    : idx === 0
    ? 'Broker'
    : 'Danışman';
  return {
    id: raw.id || `adv-${idx}`,
    name: raw.name || 'Danışman',
    email: raw.email || '',
    phone: raw.phone || '',
    password: raw.password || '',
    role,
    title: raw.title || role,
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    authProvider: raw.authProvider === 'google' ? 'google' : 'email',
    createdAt: raw.createdAt || new Date().toISOString(),
    isActive: raw.isActive !== undefined ? raw.isActive : true,
  };
}

export function loadDatabase(): OfficeDatabase {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const clean = createInitialDatabase();
      saveDatabase(clean);
      return clean;
    }
    const parsed = JSON.parse(raw) as Partial<OfficeDatabase>;
    const advisors = Array.isArray(parsed.advisors)
      ? parsed.advisors.map((a, idx) => normalizeAdvisor(a, idx))
      : [];
    return {
      version: parsed.version ?? 2,
      advisors,
      specialtyTags:
        Array.isArray(parsed.specialtyTags) && parsed.specialtyTags.length > 0
          ? parsed.specialtyTags
          : [...DEFAULT_SPECIALTY_TAGS],
      properties: Array.isArray(parsed.properties) ? parsed.properties : [],
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      demands: Array.isArray(parsed.demands) ? parsed.demands : [],
      contracts: Array.isArray(parsed.contracts) ? parsed.contracts : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      announcements: Array.isArray(parsed.announcements) ? parsed.announcements : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    const clean = createInitialDatabase();
    saveDatabase(clean);
    return clean;
  }
}

export function saveDatabase(db: OfficeDatabase): void {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (err) {
    console.error('Veritabanı yerel depolamaya kaydedilemedi:', err);
  }
}

export function loadSessionAdvisorId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveSessionAdvisorId(advisorId: string | null): void {
  try {
    if (advisorId) {
      localStorage.setItem(SESSION_KEY, advisorId);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore storage error
  }
}

export function loadSupabaseConfig(): SupabaseConfig {
  try {
    const raw = localStorage.getItem(SUPABASE_KEY);
    if (!raw) {
      return {
        url: '',
        anonKey: '',
        tableName: 'portfolios',
        autoSync: true,
        connected: false,
      };
    }
    return JSON.parse(raw) as SupabaseConfig;
  } catch {
    return {
      url: '',
      anonKey: '',
      tableName: 'portfolios',
      autoSync: true,
      connected: false,
    };
  }
}

export function saveSupabaseConfig(config: SupabaseConfig): void {
  try {
    localStorage.setItem(SUPABASE_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportDatabaseJson(db: OfficeDatabase): void {
  const dateTag = new Date().toISOString().split('T')[0];
  downloadFile(
    `kolaybaki-altin-emlak-yedek-${dateTag}.json`,
    JSON.stringify(db, null, 2),
    'application/json;charset=utf-8'
  );
}

function escapeCsvCell(val: string | number | boolean | undefined | null): string {
  const str = String(val ?? '');
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportDatabaseCsv(db: OfficeDatabase): void {
  const dateTag = new Date().toISOString().split('T')[0];
  const rows: string[] = [];

  rows.push(['PORTFÖY LİSTESİ'].map(escapeCsvCell).join(';'));
  rows.push(
    [
      'Kod',
      'Başlık',
      'İşlem',
      'Kategori',
      'Durum',
      'Fiyat',
      'Para Birimi',
      'İl / İlçe / Mahalle',
      'Brüt/Net m²',
      'Oda',
      'Danışman',
    ]
      .map(escapeCsvCell)
      .join(';')
  );
  for (const p of db.properties) {
    rows.push(
      [
        p.code,
        p.title,
        p.listingType,
        p.category,
        p.status,
        p.price,
        p.currency,
        `${p.city} / ${p.district} / ${p.neighborhood}`,
        `${p.grossSqm} / ${p.netSqm}`,
        p.roomCount,
        p.createdByName,
      ]
        .map(escapeCsvCell)
        .join(';')
    );
  }

  rows.push('');
  rows.push(['MÜŞTERİ LİSTESİ'].map(escapeCsvCell).join(';'));
  rows.push(['Ad Soyad', 'Telefon', 'E-posta', 'Etiketler', 'Bütçe', 'Tercih Edilen Bölgeler', 'Danışman'].map(escapeCsvCell).join(';'));
  for (const c of db.customers) {
    rows.push(
      [
        c.name,
        c.phone,
        c.email,
        c.tags.join(', '),
        `${c.budgetMin}-${c.budgetMax} ${c.currency}`,
        c.preferredRegions,
        c.createdByName,
      ]
        .map(escapeCsvCell)
        .join(';')
    );
  }

  rows.push('');
  rows.push(['KİRA SÖZLEŞMELERİ'].map(escapeCsvCell).join(';'));
  rows.push(['Mülk', 'Mal Sahibi', 'Kiracı', 'Başlangıç', 'Bitiş', 'Aylık Kira', 'Artış %', 'Durum'].map(escapeCsvCell).join(';'));
  for (const ct of db.contracts) {
    rows.push(
      [
        ct.propertyTitle,
        ct.landlordName,
        ct.tenantName,
        ct.startDate,
        ct.endDate,
        `${ct.monthlyRent} ${ct.currency}`,
        ct.annualIncreaseRate,
        ct.status,
      ]
        .map(escapeCsvCell)
        .join(';')
    );
  }

  const bom = '\uFEFF';
  downloadFile(
    `kolaybaki-altin-emlak-rapor-${dateTag}.csv`,
    bom + rows.join('\r\n'),
    'text/csv;charset=utf-8'
  );
}

export interface PerformanceReportRow {
  advisorName: string;
  role: string;
  tags: string[];
  totalProperties: number;
  activeProperties: number;
  closedProperties: number;
  volumeTL: number;
  customersCount: number;
  demandsCount: number;
  contractsCount: number;
  completedTasks: number;
}

export function exportPerformanceCsv(rowsData: PerformanceReportRow[], periodLabel: string, tagLabel: string): void {
  const dateTag = new Date().toISOString().split('T')[0];
  const rows: string[] = [];
  rows.push([`KOLAYBAKI ALTIN EMLAK - PERFORMANS RAPORU (${periodLabel} / Etiket: ${tagLabel})`].map(escapeCsvCell).join(';'));
  rows.push(
    [
      'Danışman',
      'Rol',
      'Uzmanlık Etiketleri',
      'Toplam Portföy',
      'Aktif Portföy',
      'Satılan / Kiralanan',
      'İşlem Hacmi (TL)',
      'Müşteri Sayısı',
      'Talep Sayısı',
      'Sözleşme Sayısı',
      'Tamamlanan Görev',
    ]
      .map(escapeCsvCell)
      .join(';')
  );
  for (const r of rowsData) {
    rows.push(
      [
        r.advisorName,
        r.role,
        r.tags.join(', ') || '-',
        r.totalProperties,
        r.activeProperties,
        r.closedProperties,
        r.volumeTL,
        r.customersCount,
        r.demandsCount,
        r.contractsCount,
        r.completedTasks,
      ]
        .map(escapeCsvCell)
        .join(';')
    );
  }
  const bom = '\uFEFF';
  downloadFile(
    `kolaybaki-performans-raporu-${dateTag}.csv`,
    bom + rows.join('\r\n'),
    'text/csv;charset=utf-8'
  );
}

export function validateImportedDatabase(rawText: string): OfficeDatabase {
  const parsed = JSON.parse(rawText) as Partial<OfficeDatabase>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.properties) || !Array.isArray(parsed.advisors)) {
    throw new Error('Geçersiz yedek dosyası formatı. Lütfen Kolaybakı Altın Emlak JSON yedeği seçin.');
  }
  return {
    version: parsed.version ?? 2,
    advisors: parsed.advisors.map((a, idx) => normalizeAdvisor(a, idx)),
    specialtyTags:
      Array.isArray(parsed.specialtyTags) && parsed.specialtyTags.length > 0
        ? parsed.specialtyTags
        : [...DEFAULT_SPECIALTY_TAGS],
    properties: parsed.properties ?? [],
    customers: Array.isArray(parsed.customers) ? parsed.customers : [],
    demands: Array.isArray(parsed.demands) ? parsed.demands : [],
    contracts: Array.isArray(parsed.contracts) ? parsed.contracts : [],
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
    announcements: Array.isArray(parsed.announcements) ? parsed.announcements : [],
    activities: Array.isArray(parsed.activities) ? parsed.activities : [],
    updatedAt: new Date().toISOString(),
  };
}
