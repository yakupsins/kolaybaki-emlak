import { createClient, RealtimePostgresChangesPayload, SupabaseClient } from '@supabase/supabase-js';
import {
  ActivityLog,
  Advisor,
  AdvisorRole,
  AgendaTask,
  Announcement,
  Currency,
  Customer,
  CustomerNote,
  CustomerTag,
  DeedStatus,
  Demand,
  ListingType,
  OfficeDatabase,
  Property,
  PropertyCategory,
  PropertyStatus,
  RentalContract,
  SupabaseConfig,
  TaskType,
} from '../types';

export interface SupabaseResult<T = void> {
  ok: boolean;
  data?: T;
  message: string;
  errorDetail?: string;
}

let cachedClient: { key: string; client: SupabaseClient } | null = null;

export function getEnvSupabaseConfig(): { url: string; anonKey: string; hasEnv: boolean } {
  const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  return {
    url,
    anonKey,
    hasEnv: Boolean(url && anonKey),
  };
}

export function resolveSupabaseConfig(config?: SupabaseConfig): {
  url: string;
  anonKey: string;
  source: 'manual' | 'env' | 'none';
  hasEnv: boolean;
} {
  const env = getEnvSupabaseConfig();
  const manualUrl = config?.url?.trim() || '';
  const manualKey = config?.anonKey?.trim() || '';

  // Kullanıcı Ayarlar'dan manuel değer girip kaydettiyse onu kullan;
  // boş bırakıldıysa doğrudan ortam değişkenlerini (VITE_SUPABASE_URL / ANON_KEY) kullan.
  if (manualUrl && manualKey) {
    return {
      url: manualUrl,
      anonKey: manualKey,
      source: 'manual',
      hasEnv: env.hasEnv,
    };
  }

  if (env.hasEnv) {
    return {
      url: env.url,
      anonKey: env.anonKey,
      source: 'env',
      hasEnv: true,
    };
  }

  return {
    url: manualUrl || env.url,
    anonKey: manualKey || env.anonKey,
    source: 'none',
    hasEnv: env.hasEnv,
  };
}

export function isSupabaseConfigured(config?: SupabaseConfig): boolean {
  const resolved = resolveSupabaseConfig(config);
  return Boolean(resolved.url && resolved.anonKey);
}

export function getSupabaseClient(config?: SupabaseConfig): SupabaseClient {
  const resolved = resolveSupabaseConfig(config);
  if (!resolved.url || !resolved.anonKey) {
    throw new Error('Supabase Project URL ve Anon Key girilmelidir.');
  }
  const cacheKey = `${resolved.url}|${resolved.anonKey}`;
  if (cachedClient && cachedClient.key === cacheKey) {
    return cachedClient.client;
  }
  const client = createClient(resolved.url, resolved.anonKey, {
    auth: { persistSession: false },
  });
  cachedClient = { key: cacheKey, client };
  return client;
}

function isMissingTableError(err: unknown): boolean {
  const supaErr = err as { code?: string; message?: string } | null;
  if (!supaErr) return false;
  return (
    supaErr.code === '42P01' ||
    supaErr.code === 'PGRST205' ||
    Boolean(supaErr.message?.includes('Could not find the table'))
  );
}

function logAndFormatError(table: string, operation: string, err: unknown): string {
  const supaErr = err as {
    code?: string;
    message?: string;
    details?: string;
    hint?: string;
  } | null;

  console.error(`[Supabase Hatası] Tablo: ${table} | İşlem: ${operation}`, {
    table,
    operation,
    code: supaErr?.code,
    message: supaErr?.message,
    details: supaErr?.details,
    hint: supaErr?.hint,
    raw: err,
  });

  const baseMsg =
    supaErr?.message || (err instanceof Error ? err.message : 'Bilinmeyen Supabase hatası');
  const extras = [
    supaErr?.code ? `Kod: ${supaErr.code}` : '',
    supaErr?.details ? `Detay: ${supaErr.details}` : '',
    supaErr?.hint ? `İpucu: ${supaErr.hint}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  return `[${table}] ${operation} hatası: ${baseMsg}${extras ? ` (${extras})` : ''}`;
}

export const SUPABASE_SETUP_SQL = `-- Kolaybakı Altın Emlak - Supabase Tabloları ve Realtime Kurulumu

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text unique not null,
  phone text default '',
  password text default '',
  role text not null default 'Danışman',
  title text default 'Gayrimenkul Danışmanı',
  tags jsonb not null default '[]'::jsonb,
  auth_provider text not null default 'email',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.portfolios (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  listing_type text not null,
  category text not null,
  price numeric not null default 0,
  currency text not null default 'TL',
  city text default '',
  district text default '',
  neighborhood text default '',
  area_gross numeric not null default 0,
  area_net numeric not null default 0,
  rooms text default '',
  status text not null default 'Aktif',
  owner_name text default '',
  owner_phone text default '',
  description text default '',
  images jsonb not null default '[]'::jsonb,
  details jsonb not null default '{}'::jsonb,
  created_by_name text default '',
  created_by_role text default 'Danışman',
  created_by_tags jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text default '',
  email text default '',
  tags jsonb not null default '[]'::jsonb,
  budget_min numeric not null default 0,
  budget_max numeric not null default 0,
  currency text not null default 'TL',
  preferred_regions text default '',
  notes jsonb not null default '[]'::jsonb,
  created_by_id text default '',
  created_by_name text default '',
  updated_by_id text default '',
  updated_by_name text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  customer_id text,
  customer_name text not null,
  customer_phone text default '',
  listing_type text not null,
  category text not null default 'Tümü',
  city text default '',
  district text default '',
  neighborhood text default '',
  min_price numeric not null default 0,
  max_price numeric not null default 0,
  currency text not null default 'TL',
  min_sqm numeric not null default 0,
  rooms text default 'Tümü',
  notes text default '',
  status text not null default 'Aktif',
  created_by_id text default '',
  created_by_name text default '',
  updated_by_id text default '',
  updated_by_name text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id text default '',
  entity_title text not null,
  action text not null,
  advisor_id text default '',
  advisor_name text default '',
  detail text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.rental_contracts (
  id uuid primary key default gen_random_uuid(),
  property_id text,
  property_title text not null,
  landlord_name text not null,
  landlord_phone text default '',
  tenant_name text not null,
  tenant_phone text default '',
  start_date text not null,
  end_date text not null,
  monthly_rent numeric not null default 0,
  currency text not null default 'TL',
  deposit numeric not null default 0,
  annual_increase_rate numeric not null default 0,
  payment_day integer not null default 1,
  notes text default '',
  status text not null default 'Aktif',
  created_by_id text default '',
  created_by_name text default '',
  updated_by_id text default '',
  updated_by_name text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.agenda_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null default 'Yer Gösterme',
  due_date text not null,
  due_time text default '10:00',
  related_property_id text,
  related_property_title text,
  related_customer_name text,
  assigned_to_id text default '',
  assigned_to_name text default '',
  completed boolean not null default false,
  notes text default '',
  created_by_id text default '',
  created_by_name text default '',
  updated_by_id text default '',
  updated_by_name text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  priority text not null default 'Normal',
  created_by_id text default '',
  created_by_name text default '',
  created_at timestamptz not null default now()
);

-- RLS Politikaları
alter table public.profiles enable row level security;
alter table public.portfolios enable row level security;
alter table public.customers enable row level security;
alter table public.requests enable row level security;
alter table public.activity_logs enable row level security;
alter table public.rental_contracts enable row level security;
alter table public.agenda_tasks enable row level security;
alter table public.announcements enable row level security;

create policy "profiles_all" on public.profiles for all using (true) with check (true);
create policy "portfolios_all" on public.portfolios for all using (true) with check (true);
create policy "customers_all" on public.customers for all using (true) with check (true);
create policy "requests_all" on public.requests for all using (true) with check (true);
create policy "activity_logs_all" on public.activity_logs for all using (true) with check (true);
create policy "rental_contracts_all" on public.rental_contracts for all using (true) with check (true);
create policy "agenda_tasks_all" on public.agenda_tasks for all using (true) with check (true);
create policy "announcements_all" on public.announcements for all using (true) with check (true);

-- Realtime Yayınını Aktifleştirme
alter publication supabase_realtime add table
  public.profiles,
  public.portfolios,
  public.customers,
  public.requests,
  public.activity_logs,
  public.rental_contracts,
  public.agenda_tasks,
  public.announcements;`;

function parseStringArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map((v) => String(v));
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v));
    } catch {
      return val ? [val] : [];
    }
  }
  return [];
}

function parseJsonObj(val: unknown): Record<string, unknown> {
  if (val && typeof val === 'object' && !Array.isArray(val)) {
    return val as Record<string, unknown>;
  }
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (parsed && typeof parsed === 'object') return parsed as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return {};
}

// ---------- Mappers ----------

export interface PortfolioRowPayload {
  title: string;
  listing_type: ListingType;
  category: PropertyCategory;
  price: number;
  currency: Currency;
  city: string;
  district: string;
  neighborhood: string;
  area_gross: number;
  area_net: number;
  rooms: string;
  status: PropertyStatus;
  owner_name: string;
  owner_phone: string;
  description: string;
  images: string[];
  details: Record<string, unknown>;
  created_by_name: string;
  created_by_role: string;
  created_by_tags: string[];
}

export function propertyToPortfolioRow(prop: Property, advisor?: Advisor | null): PortfolioRowPayload {
  return {
    title: prop.title,
    listing_type: prop.listingType,
    category: prop.category,
    price: Number(prop.price) || 0,
    currency: prop.currency,
    city: prop.city,
    district: prop.district,
    neighborhood: prop.neighborhood,
    area_gross: Number(prop.grossSqm) || 0,
    area_net: Number(prop.netSqm) || 0,
    rooms: prop.roomCount,
    status: prop.status,
    owner_name: prop.ownerName || '',
    owner_phone: prop.ownerPhone || '',
    description: prop.description || '',
    images: Array.isArray(prop.images) ? prop.images : [],
    details: {
      code: prop.code,
      addressNote: prop.addressNote,
      buildingAge: prop.buildingAge,
      floor: prop.floor,
      totalFloors: prop.totalFloors,
      heating: prop.heating,
      furnished: prop.furnished,
      creditEligible: prop.creditEligible,
      swapAvailable: prop.swapAvailable,
      deedStatus: prop.deedStatus,
      zoningInfo: prop.zoningInfo,
      adaNo: prop.adaNo,
      parselNo: prop.parselNo,
      dues: prop.dues,
      deposit: prop.deposit,
      ownerPrivacy: prop.ownerPrivacy,
      createdById: prop.createdById,
      updatedById: prop.updatedById,
      updatedByName: prop.updatedByName,
      createdAt: prop.createdAt,
      updatedAt: prop.updatedAt,
    },
    created_by_name: prop.createdByName || advisor?.name || 'Danışman',
    created_by_role: prop.createdByRole || advisor?.role || 'Danışman',
    created_by_tags: prop.createdByTags ?? advisor?.tags ?? [],
  };
}

export function portfolioRowToProperty(row: Record<string, unknown>): Property {
  const details = parseJsonObj(row.details);
  const createdAt = String(row.created_at ?? details.createdAt ?? new Date().toISOString());
  const updatedAt = String(details.updatedAt ?? row.created_at ?? createdAt);
  const createdByName = String(row.created_by_name ?? '');

  return {
    id: String(row.id),
    code: String(details.code ?? `KAE-${String(row.id).slice(0, 6).toUpperCase()}`),
    title: String(row.title ?? ''),
    listingType: (row.listing_type as ListingType) || 'Satılık',
    category: (row.category as PropertyCategory) || 'Daire',
    status: (row.status as PropertyStatus) || 'Aktif',
    price: Number(row.price) || 0,
    currency: (row.currency as Currency) || 'TL',
    city: String(row.city ?? ''),
    district: String(row.district ?? ''),
    neighborhood: String(row.neighborhood ?? ''),
    addressNote: String(details.addressNote ?? ''),
    grossSqm: Number(row.area_gross) || 0,
    netSqm: Number(row.area_net) || 0,
    roomCount: String(row.rooms ?? '3+1'),
    buildingAge: Number(details.buildingAge) || 0,
    floor: String(details.floor ?? '1'),
    totalFloors: Number(details.totalFloors) || 1,
    heating: String(details.heating ?? 'Doğalgaz Kombi'),
    furnished: Boolean(details.furnished),
    creditEligible: details.creditEligible !== undefined ? Boolean(details.creditEligible) : true,
    swapAvailable: Boolean(details.swapAvailable),
    deedStatus: (details.deedStatus as DeedStatus) || 'Kat Mülkiyeti',
    zoningInfo: String(details.zoningInfo ?? ''),
    adaNo: String(details.adaNo ?? ''),
    parselNo: String(details.parselNo ?? ''),
    dues: Number(details.dues) || 0,
    deposit: Number(details.deposit) || 0,
    ownerName: String(row.owner_name ?? ''),
    ownerPhone: String(row.owner_phone ?? ''),
    ownerPrivacy: details.ownerPrivacy !== undefined ? Boolean(details.ownerPrivacy) : true,
    description: String(row.description ?? ''),
    images: parseStringArray(row.images),
    createdById: String(details.createdById ?? ''),
    createdByName,
    createdByRole: String(row.created_by_role ?? 'Danışman'),
    createdByTags: parseStringArray(row.created_by_tags),
    createdAt,
    updatedById: String(details.updatedById ?? details.createdById ?? ''),
    updatedByName: String(details.updatedByName ?? createdByName),
    updatedAt,
  };
}

function profileRowToAdvisor(row: Record<string, unknown>, idx: number): Advisor {
  const validRoles: AdvisorRole[] = ['Broker', 'Yönetici', 'Müdür', 'Danışman'];
  const rawRole = String(row.role ?? '');
  const role: AdvisorRole = validRoles.includes(rawRole as AdvisorRole)
    ? (rawRole as AdvisorRole)
    : idx === 0
    ? 'Broker'
    : 'Danışman';
  return {
    id: String(row.id),
    name: String(row.name ?? 'Danışman'),
    email: String(row.email ?? ''),
    phone: String(row.phone ?? ''),
    password: String(row.password ?? ''),
    role,
    title: String(row.title ?? role),
    tags: parseStringArray(row.tags),
    authProvider: row.auth_provider === 'google' ? 'google' : 'email',
    createdAt: String(row.created_at ?? new Date().toISOString()),
    isActive: row.is_active !== undefined ? Boolean(row.is_active) : true,
  };
}

function customerRowToCustomer(row: Record<string, unknown>): Customer {
  let notes: CustomerNote[] = [];
  if (Array.isArray(row.notes)) {
    notes = row.notes as CustomerNote[];
  } else if (typeof row.notes === 'string') {
    try {
      const parsed = JSON.parse(row.notes);
      if (Array.isArray(parsed)) notes = parsed as CustomerNote[];
    } catch {
      notes = [];
    }
  }
  const createdAt = String(row.created_at ?? new Date().toISOString());
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    phone: String(row.phone ?? ''),
    email: String(row.email ?? ''),
    tags: parseStringArray(row.tags) as CustomerTag[],
    budgetMin: Number(row.budget_min) || 0,
    budgetMax: Number(row.budget_max) || 0,
    currency: (row.currency as Currency) || 'TL',
    preferredRegions: String(row.preferred_regions ?? ''),
    notes,
    createdById: String(row.created_by_id ?? ''),
    createdByName: String(row.created_by_name ?? ''),
    createdAt,
    updatedById: String(row.updated_by_id ?? row.created_by_id ?? ''),
    updatedByName: String(row.updated_by_name ?? row.created_by_name ?? ''),
    updatedAt: String(row.updated_at ?? createdAt),
  };
}

function requestRowToDemand(row: Record<string, unknown>): Demand {
  const createdAt = String(row.created_at ?? new Date().toISOString());
  return {
    id: String(row.id),
    customerId: row.customer_id ? String(row.customer_id) : undefined,
    customerName: String(row.customer_name ?? ''),
    customerPhone: String(row.customer_phone ?? ''),
    listingType: (row.listing_type as ListingType) || 'Satılık',
    category: (row.category as PropertyCategory | 'Tümü') || 'Tümü',
    city: String(row.city ?? ''),
    district: String(row.district ?? ''),
    neighborhood: String(row.neighborhood ?? ''),
    minPrice: Number(row.min_price) || 0,
    maxPrice: Number(row.max_price) || 0,
    currency: (row.currency as Currency) || 'TL',
    minSqm: Number(row.min_sqm) || 0,
    roomCount: String(row.rooms ?? 'Tümü'),
    notes: String(row.notes ?? ''),
    status: (row.status as Demand['status']) || 'Aktif',
    createdById: String(row.created_by_id ?? ''),
    createdByName: String(row.created_by_name ?? ''),
    createdAt,
    updatedById: String(row.updated_by_id ?? row.created_by_id ?? ''),
    updatedByName: String(row.updated_by_name ?? row.created_by_name ?? ''),
    updatedAt: String(row.updated_at ?? createdAt),
  };
}

function activityRowToLog(row: Record<string, unknown>): ActivityLog {
  return {
    id: String(row.id),
    entityType: (row.entity_type as ActivityLog['entityType']) || 'Sistem',
    entityId: String(row.entity_id ?? ''),
    entityTitle: String(row.entity_title ?? ''),
    action: (row.action as ActivityLog['action']) || 'Güncellendi',
    advisorId: String(row.advisor_id ?? ''),
    advisorName: String(row.advisor_name ?? ''),
    timestamp: String(row.created_at ?? new Date().toISOString()),
    detail: String(row.detail ?? ''),
  };
}

function contractRowToContract(row: Record<string, unknown>): RentalContract {
  const createdAt = String(row.created_at ?? new Date().toISOString());
  return {
    id: String(row.id),
    propertyId: row.property_id ? String(row.property_id) : undefined,
    propertyTitle: String(row.property_title ?? ''),
    landlordName: String(row.landlord_name ?? ''),
    landlordPhone: String(row.landlord_phone ?? ''),
    tenantName: String(row.tenant_name ?? ''),
    tenantPhone: String(row.tenant_phone ?? ''),
    startDate: String(row.start_date ?? ''),
    endDate: String(row.end_date ?? ''),
    monthlyRent: Number(row.monthly_rent) || 0,
    currency: (row.currency as Currency) || 'TL',
    deposit: Number(row.deposit) || 0,
    annualIncreaseRate: Number(row.annual_increase_rate) || 0,
    paymentDay: Number(row.payment_day) || 1,
    notes: String(row.notes ?? ''),
    status: (row.status as RentalContract['status']) || 'Aktif',
    createdById: String(row.created_by_id ?? ''),
    createdByName: String(row.created_by_name ?? ''),
    createdAt,
    updatedById: String(row.updated_by_id ?? row.created_by_id ?? ''),
    updatedByName: String(row.updated_by_name ?? row.created_by_name ?? ''),
    updatedAt: String(row.updated_at ?? createdAt),
  };
}

function taskRowToTask(row: Record<string, unknown>): AgendaTask {
  const createdAt = String(row.created_at ?? new Date().toISOString());
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    type: (row.type as TaskType) || 'Yer Gösterme',
    dueDate: String(row.due_date ?? ''),
    dueTime: String(row.due_time ?? '10:00'),
    relatedPropertyId: row.related_property_id ? String(row.related_property_id) : undefined,
    relatedPropertyTitle: row.related_property_title
      ? String(row.related_property_title)
      : undefined,
    relatedCustomerName: row.related_customer_name
      ? String(row.related_customer_name)
      : undefined,
    assignedToId: String(row.assigned_to_id ?? ''),
    assignedToName: String(row.assigned_to_name ?? ''),
    completed: Boolean(row.completed),
    notes: String(row.notes ?? ''),
    createdById: String(row.created_by_id ?? ''),
    createdByName: String(row.created_by_name ?? ''),
    createdAt,
    updatedById: String(row.updated_by_id ?? row.created_by_id ?? ''),
    updatedByName: String(row.updated_by_name ?? row.created_by_name ?? ''),
    updatedAt: String(row.updated_at ?? createdAt),
  };
}

function announcementRowToAnnouncement(row: Record<string, unknown>): Announcement {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    message: String(row.message ?? ''),
    priority: (row.priority as Announcement['priority']) || 'Normal',
    createdById: String(row.created_by_id ?? ''),
    createdByName: String(row.created_by_name ?? ''),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

// ---------- Connection Test ----------

export async function testSupabaseConnection(
  config?: SupabaseConfig
): Promise<SupabaseResult> {
  if (!isSupabaseConfigured(config)) {
    return { ok: false, message: 'Supabase Project URL ve Anon Key girilmelidir.' };
  }
  const tables = ['portfolios', 'customers', 'requests', 'profiles', 'activity_logs'] as const;
  const errors: string[] = [];

  try {
    const client = getSupabaseClient(config);

    const { error: portfolioColErr } = await client
      .from('portfolios')
      .select(
        'id,title,listing_type,category,price,currency,city,district,neighborhood,area_gross,area_net,rooms,status,owner_name,owner_phone,description,images,details,created_by_name,created_by_role,created_by_tags'
      )
      .limit(1);

    if (portfolioColErr) {
      errors.push(logAndFormatError('portfolios', 'Sütun/Bağlantı Testi', portfolioColErr));
    }

    for (const table of tables.slice(1)) {
      const { error } = await client.from(table).select('id').limit(1);
      if (error) {
        errors.push(logAndFormatError(table, 'Bağlantı Testi', error));
      }
    }

    if (errors.length > 0) {
      return {
        ok: false,
        message: errors[0],
        errorDetail: errors.join('\n'),
      };
    }

    return {
      ok: true,
      message:
        'Supabase bağlantısı ve çekirdek tablolar (portfolios, customers, requests, profiles, activity_logs) doğrulandı.',
    };
  } catch (err) {
    const msg = logAndFormatError('supabase', 'Bağlantı Testi', err);
    return { ok: false, message: msg, errorDetail: msg };
  }
}

// ---------- Load All Tables ----------

export interface CloudSyncPayload {
  properties: Property[];
  advisors: Advisor[];
  customers: Customer[];
  demands: Demand[];
  activities: ActivityLog[];
  contracts: RentalContract[];
  tasks: AgendaTask[];
  announcements: Announcement[];
  errors: string[];
}

export async function fetchAllFromSupabase(
  config?: SupabaseConfig
): Promise<SupabaseResult<CloudSyncPayload>> {
  if (!isSupabaseConfigured(config)) {
    return { ok: false, message: 'Supabase yapılandırması eksik.' };
  }
  try {
    const client = getSupabaseClient(config);

    const [pRes, prRes, cRes, rRes, aRes, ctRes, tRes, anRes] = await Promise.all([
      client.from('portfolios').select('*').order('created_at', { ascending: false }),
      client.from('profiles').select('*').order('created_at', { ascending: true }),
      client.from('customers').select('*').order('created_at', { ascending: false }),
      client.from('requests').select('*').order('created_at', { ascending: false }),
      client.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(200),
      client.from('rental_contracts').select('*').order('created_at', { ascending: false }),
      client.from('agenda_tasks').select('*').order('due_date', { ascending: true }),
      client.from('announcements').select('*').order('created_at', { ascending: false }),
    ]);

    const errors: string[] = [];
    if (pRes.error) errors.push(logAndFormatError('portfolios', 'Okuma', pRes.error));
    if (prRes.error) errors.push(logAndFormatError('profiles', 'Okuma', prRes.error));
    if (cRes.error) errors.push(logAndFormatError('customers', 'Okuma', cRes.error));
    if (rRes.error) errors.push(logAndFormatError('requests', 'Okuma', rRes.error));
    if (aRes.error) errors.push(logAndFormatError('activity_logs', 'Okuma', aRes.error));

    if (ctRes.error) {
      if (isMissingTableError(ctRes.error)) {
        console.warn('[Supabase Bilgi] rental_contracts tablosu henüz oluşturulmamış.');
      } else {
        errors.push(logAndFormatError('rental_contracts', 'Okuma', ctRes.error));
      }
    }
    if (tRes.error) {
      if (isMissingTableError(tRes.error)) {
        console.warn('[Supabase Bilgi] agenda_tasks tablosu henüz oluşturulmamış.');
      } else {
        errors.push(logAndFormatError('agenda_tasks', 'Okuma', tRes.error));
      }
    }
    if (anRes.error) {
      if (isMissingTableError(anRes.error)) {
        console.warn('[Supabase Bilgi] announcements tablosu henüz oluşturulmamış.');
      } else {
        errors.push(logAndFormatError('announcements', 'Okuma', anRes.error));
      }
    }

    const payload: CloudSyncPayload = {
      properties: (pRes.data || []).map((row) =>
        portfolioRowToProperty(row as Record<string, unknown>)
      ),
      advisors: (prRes.data || []).map((row, idx) =>
        profileRowToAdvisor(row as Record<string, unknown>, idx)
      ),
      customers: (cRes.data || []).map((row) =>
        customerRowToCustomer(row as Record<string, unknown>)
      ),
      demands: (rRes.data || []).map((row) =>
        requestRowToDemand(row as Record<string, unknown>)
      ),
      activities: (aRes.data || []).map((row) =>
        activityRowToLog(row as Record<string, unknown>)
      ),
      contracts: (ctRes.data || []).map((row) =>
        contractRowToContract(row as Record<string, unknown>)
      ),
      tasks: (tRes.data || []).map((row) => taskRowToTask(row as Record<string, unknown>)),
      announcements: (anRes.data || []).map((row) =>
        announcementRowToAnnouncement(row as Record<string, unknown>)
      ),
      errors,
    };

    if (errors.length > 0) {
      return {
        ok: false,
        data: payload,
        message: errors[0],
        errorDetail: errors.join('\n'),
      };
    }

    return {
      ok: true,
      data: payload,
      message: 'Supabase tablolarından güncel veriler çekildi.',
    };
  } catch (err) {
    const msg = logAndFormatError('supabase', 'Veri Çekme', err);
    return { ok: false, message: msg, errorDetail: msg };
  }
}

// ---------- PORTFOLIOS CRUD ----------

export async function createPortfolioInSupabase(
  config: SupabaseConfig,
  prop: Property,
  advisor?: Advisor | null
): Promise<SupabaseResult<Property>> {
  try {
    const client = getSupabaseClient(config);
    const payload = propertyToPortfolioRow(prop, advisor);
    const { data, error } = await client
      .from('portfolios')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      const msg = logAndFormatError('portfolios', 'Ekleme (INSERT)', error);
      return { ok: false, message: msg };
    }
    return {
      ok: true,
      data: portfolioRowToProperty(data as Record<string, unknown>),
      message: 'Portföy Supabase portfolios tablosuna kaydedildi.',
    };
  } catch (err) {
    return { ok: false, message: logAndFormatError('portfolios', 'Ekleme (INSERT)', err) };
  }
}

export async function updatePortfolioInSupabase(
  config: SupabaseConfig,
  id: string,
  prop: Property,
  advisor?: Advisor | null
): Promise<SupabaseResult<Property>> {
  try {
    const client = getSupabaseClient(config);
    const payload = propertyToPortfolioRow(prop, advisor);
    const { data, error } = await client
      .from('portfolios')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      const msg = logAndFormatError('portfolios', 'Güncelleme (UPDATE)', error);
      return { ok: false, message: msg };
    }
    return {
      ok: true,
      data: portfolioRowToProperty(data as Record<string, unknown>),
      message: 'Portföy Supabase üzerinde güncellendi.',
    };
  } catch (err) {
    return { ok: false, message: logAndFormatError('portfolios', 'Güncelleme (UPDATE)', err) };
  }
}

export async function deletePortfolioInSupabase(
  config: SupabaseConfig,
  id: string
): Promise<SupabaseResult> {
  try {
    const client = getSupabaseClient(config);
    const { error } = await client.from('portfolios').delete().eq('id', id);
    if (error) {
      return { ok: false, message: logAndFormatError('portfolios', 'Silme (DELETE)', error) };
    }
    return { ok: true, message: 'Portföy Supabase tablosundan silindi.' };
  } catch (err) {
    return { ok: false, message: logAndFormatError('portfolios', 'Silme (DELETE)', err) };
  }
}

// ---------- CUSTOMERS CRUD ----------

export async function createCustomerInSupabase(
  config: SupabaseConfig,
  cust: Customer
): Promise<SupabaseResult<Customer>> {
  try {
    const client = getSupabaseClient(config);
    const payload = {
      name: cust.name,
      phone: cust.phone,
      email: cust.email,
      tags: cust.tags,
      budget_min: Number(cust.budgetMin) || 0,
      budget_max: Number(cust.budgetMax) || 0,
      currency: cust.currency,
      preferred_regions: cust.preferredRegions,
      notes: cust.notes,
      created_by_id: cust.createdById,
      created_by_name: cust.createdByName,
      updated_by_id: cust.updatedById,
      updated_by_name: cust.updatedByName,
    };
    const { data, error } = await client
      .from('customers')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      return { ok: false, message: logAndFormatError('customers', 'Ekleme (INSERT)', error) };
    }
    return {
      ok: true,
      data: customerRowToCustomer(data as Record<string, unknown>),
      message: 'Müşteri Supabase customers tablosuna kaydedildi.',
    };
  } catch (err) {
    return { ok: false, message: logAndFormatError('customers', 'Ekleme (INSERT)', err) };
  }
}

export async function updateCustomerInSupabase(
  config: SupabaseConfig,
  id: string,
  cust: Customer
): Promise<SupabaseResult<Customer>> {
  try {
    const client = getSupabaseClient(config);
    const payload = {
      name: cust.name,
      phone: cust.phone,
      email: cust.email,
      tags: cust.tags,
      budget_min: Number(cust.budgetMin) || 0,
      budget_max: Number(cust.budgetMax) || 0,
      currency: cust.currency,
      preferred_regions: cust.preferredRegions,
      notes: cust.notes,
      updated_by_id: cust.updatedById,
      updated_by_name: cust.updatedByName,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await client
      .from('customers')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return { ok: false, message: logAndFormatError('customers', 'Güncelleme (UPDATE)', error) };
    }
    return {
      ok: true,
      data: customerRowToCustomer(data as Record<string, unknown>),
      message: 'Müşteri Supabase üzerinde güncellendi.',
    };
  } catch (err) {
    return { ok: false, message: logAndFormatError('customers', 'Güncelleme (UPDATE)', err) };
  }
}

export async function deleteCustomerInSupabase(
  config: SupabaseConfig,
  id: string
): Promise<SupabaseResult> {
  try {
    const client = getSupabaseClient(config);
    const { error } = await client.from('customers').delete().eq('id', id);
    if (error) {
      return { ok: false, message: logAndFormatError('customers', 'Silme (DELETE)', error) };
    }
    return { ok: true, message: 'Müşteri Supabase tablosundan silindi.' };
  } catch (err) {
    return { ok: false, message: logAndFormatError('customers', 'Silme (DELETE)', err) };
  }
}

// ---------- REQUESTS (TALEP) CRUD ----------

export async function createRequestInSupabase(
  config: SupabaseConfig,
  demand: Demand
): Promise<SupabaseResult<Demand>> {
  try {
    const client = getSupabaseClient(config);
    const payload = {
      customer_id: demand.customerId || null,
      customer_name: demand.customerName,
      customer_phone: demand.customerPhone,
      listing_type: demand.listingType,
      category: demand.category,
      city: demand.city,
      district: demand.district,
      neighborhood: demand.neighborhood,
      min_price: Number(demand.minPrice) || 0,
      max_price: Number(demand.maxPrice) || 0,
      currency: demand.currency,
      min_sqm: Number(demand.minSqm) || 0,
      rooms: demand.roomCount,
      notes: demand.notes,
      status: demand.status,
      created_by_id: demand.createdById,
      created_by_name: demand.createdByName,
      updated_by_id: demand.updatedById,
      updated_by_name: demand.updatedByName,
    };
    const { data, error } = await client
      .from('requests')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      return { ok: false, message: logAndFormatError('requests', 'Ekleme (INSERT)', error) };
    }
    return {
      ok: true,
      data: requestRowToDemand(data as Record<string, unknown>),
      message: 'Talep Supabase requests tablosuna kaydedildi.',
    };
  } catch (err) {
    return { ok: false, message: logAndFormatError('requests', 'Ekleme (INSERT)', err) };
  }
}

export async function updateRequestInSupabase(
  config: SupabaseConfig,
  id: string,
  demand: Demand
): Promise<SupabaseResult<Demand>> {
  try {
    const client = getSupabaseClient(config);
    const payload = {
      customer_id: demand.customerId || null,
      customer_name: demand.customerName,
      customer_phone: demand.customerPhone,
      listing_type: demand.listingType,
      category: demand.category,
      city: demand.city,
      district: demand.district,
      neighborhood: demand.neighborhood,
      min_price: Number(demand.minPrice) || 0,
      max_price: Number(demand.maxPrice) || 0,
      currency: demand.currency,
      min_sqm: Number(demand.minSqm) || 0,
      rooms: demand.roomCount,
      notes: demand.notes,
      status: demand.status,
      updated_by_id: demand.updatedById,
      updated_by_name: demand.updatedByName,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await client
      .from('requests')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return { ok: false, message: logAndFormatError('requests', 'Güncelleme (UPDATE)', error) };
    }
    return {
      ok: true,
      data: requestRowToDemand(data as Record<string, unknown>),
      message: 'Talep Supabase üzerinde güncellendi.',
    };
  } catch (err) {
    return { ok: false, message: logAndFormatError('requests', 'Güncelleme (UPDATE)', err) };
  }
}

export async function deleteRequestInSupabase(
  config: SupabaseConfig,
  id: string
): Promise<SupabaseResult> {
  try {
    const client = getSupabaseClient(config);
    const { error } = await client.from('requests').delete().eq('id', id);
    if (error) {
      return { ok: false, message: logAndFormatError('requests', 'Silme (DELETE)', error) };
    }
    return { ok: true, message: 'Talep Supabase tablosundan silindi.' };
  } catch (err) {
    return { ok: false, message: logAndFormatError('requests', 'Silme (DELETE)', err) };
  }
}

// ---------- PROFILES CRUD ----------

export async function createProfileInSupabase(
  config: SupabaseConfig,
  adv: Omit<Advisor, 'id' | 'createdAt'>
): Promise<SupabaseResult<Advisor>> {
  try {
    const client = getSupabaseClient(config);
    const payload = {
      name: adv.name,
      email: adv.email,
      phone: adv.phone,
      password: adv.password,
      role: adv.role,
      title: adv.title,
      tags: adv.tags,
      auth_provider: adv.authProvider,
      is_active: adv.isActive,
    };
    const { data, error } = await client
      .from('profiles')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      return { ok: false, message: logAndFormatError('profiles', 'Ekleme (INSERT)', error) };
    }
    return {
      ok: true,
      data: profileRowToAdvisor(data as Record<string, unknown>, 0),
      message: 'Profil Supabase profiles tablosuna kaydedildi.',
    };
  } catch (err) {
    return { ok: false, message: logAndFormatError('profiles', 'Ekleme (INSERT)', err) };
  }
}

export async function updateProfileInSupabase(
  config: SupabaseConfig,
  id: string,
  updates: { role?: AdvisorRole; title?: string; tags?: string[]; isActive?: boolean }
): Promise<SupabaseResult<Advisor>> {
  try {
    const client = getSupabaseClient(config);
    const payload: Record<string, unknown> = {};
    if (updates.role !== undefined) payload.role = updates.role;
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.tags !== undefined) payload.tags = updates.tags;
    if (updates.isActive !== undefined) payload.is_active = updates.isActive;

    const { data, error } = await client
      .from('profiles')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return { ok: false, message: logAndFormatError('profiles', 'Güncelleme (UPDATE)', error) };
    }
    return {
      ok: true,
      data: profileRowToAdvisor(data as Record<string, unknown>, 0),
      message: 'Profil yetkisi Supabase üzerinde güncellendi.',
    };
  } catch (err) {
    return { ok: false, message: logAndFormatError('profiles', 'Güncelleme (UPDATE)', err) };
  }
}

export async function fetchProfilesFromSupabase(
  config: SupabaseConfig
): Promise<SupabaseResult<Advisor[]>> {
  try {
    const client = getSupabaseClient(config);
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      return { ok: false, message: logAndFormatError('profiles', 'Okuma (SELECT)', error) };
    }
    return {
      ok: true,
      data: (data || []).map((row, idx) =>
        profileRowToAdvisor(row as Record<string, unknown>, idx)
      ),
      message: 'Profiller çekildi.',
    };
  } catch (err) {
    return { ok: false, message: logAndFormatError('profiles', 'Okuma (SELECT)', err) };
  }
}

// ---------- RENTAL CONTRACTS CRUD ----------

export async function createContractInSupabase(
  config: SupabaseConfig,
  contract: RentalContract
): Promise<SupabaseResult<RentalContract>> {
  try {
    const client = getSupabaseClient(config);
    const payload = {
      property_id: contract.propertyId || null,
      property_title: contract.propertyTitle,
      landlord_name: contract.landlordName,
      landlord_phone: contract.landlordPhone,
      tenant_name: contract.tenantName,
      tenant_phone: contract.tenantPhone,
      start_date: contract.startDate,
      end_date: contract.endDate,
      monthly_rent: Number(contract.monthlyRent) || 0,
      currency: contract.currency,
      deposit: Number(contract.deposit) || 0,
      annual_increase_rate: Number(contract.annualIncreaseRate) || 0,
      payment_day: Number(contract.paymentDay) || 1,
      notes: contract.notes,
      status: contract.status,
      created_by_id: contract.createdById,
      created_by_name: contract.createdByName,
      updated_by_id: contract.updatedById,
      updated_by_name: contract.updatedByName,
    };
    const { data, error } = await client
      .from('rental_contracts')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      return { ok: false, message: logAndFormatError('rental_contracts', 'Ekleme (INSERT)', error) };
    }
    return {
      ok: true,
      data: contractRowToContract(data as Record<string, unknown>),
      message: 'Kira sözleşmesi Supabase veritabanına kaydedildi.',
    };
  } catch (err) {
    return { ok: false, message: logAndFormatError('rental_contracts', 'Ekleme (INSERT)', err) };
  }
}

export async function updateContractInSupabase(
  config: SupabaseConfig,
  id: string,
  contract: RentalContract
): Promise<SupabaseResult<RentalContract>> {
  try {
    const client = getSupabaseClient(config);
    const payload = {
      property_id: contract.propertyId || null,
      property_title: contract.propertyTitle,
      landlord_name: contract.landlordName,
      landlord_phone: contract.landlordPhone,
      tenant_name: contract.tenantName,
      tenant_phone: contract.tenantPhone,
      start_date: contract.startDate,
      end_date: contract.endDate,
      monthly_rent: Number(contract.monthlyRent) || 0,
      currency: contract.currency,
      deposit: Number(contract.deposit) || 0,
      annual_increase_rate: Number(contract.annualIncreaseRate) || 0,
      payment_day: Number(contract.paymentDay) || 1,
      notes: contract.notes,
      status: contract.status,
      updated_by_id: contract.updatedById,
      updated_by_name: contract.updatedByName,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await client
      .from('rental_contracts')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return { ok: false, message: logAndFormatError('rental_contracts', 'Güncelleme (UPDATE)', error) };
    }
    return {
      ok: true,
      data: contractRowToContract(data as Record<string, unknown>),
      message: 'Kira sözleşmesi Supabase üzerinde güncellendi.',
    };
  } catch (err) {
    return { ok: false, message: logAndFormatError('rental_contracts', 'Güncelleme (UPDATE)', err) };
  }
}

export async function deleteContractInSupabase(
  config: SupabaseConfig,
  id: string
): Promise<SupabaseResult> {
  try {
    const client = getSupabaseClient(config);
    const { error } = await client.from('rental_contracts').delete().eq('id', id);
    if (error) {
      return { ok: false, message: logAndFormatError('rental_contracts', 'Silme (DELETE)', error) };
    }
    return { ok: true, message: 'Kira sözleşmesi Supabase tablosundan silindi.' };
  } catch (err) {
    return { ok: false, message: logAndFormatError('rental_contracts', 'Silme (DELETE)', err) };
  }
}

// ---------- AGENDA TASKS CRUD ----------

export async function createTaskInSupabase(
  config: SupabaseConfig,
  task: AgendaTask
): Promise<SupabaseResult<AgendaTask>> {
  try {
    const client = getSupabaseClient(config);
    const payload = {
      title: task.title,
      type: task.type,
      due_date: task.dueDate,
      due_time: task.dueTime,
      related_property_id: task.relatedPropertyId || null,
      related_property_title: task.relatedPropertyTitle || null,
      related_customer_name: task.relatedCustomerName || null,
      assigned_to_id: task.assignedToId,
      assigned_to_name: task.assignedToName,
      completed: task.completed,
      notes: task.notes,
      created_by_id: task.createdById,
      created_by_name: task.createdByName,
      updated_by_id: task.updatedById,
      updated_by_name: task.updatedByName,
    };
    const { data, error } = await client
      .from('agenda_tasks')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      return { ok: false, message: logAndFormatError('agenda_tasks', 'Ekleme (INSERT)', error) };
    }
    return {
      ok: true,
      data: taskRowToTask(data as Record<string, unknown>),
      message: 'Ajanda görevi Supabase veritabanına kaydedildi.',
    };
  } catch (err) {
    return { ok: false, message: logAndFormatError('agenda_tasks', 'Ekleme (INSERT)', err) };
  }
}

export async function updateTaskInSupabase(
  config: SupabaseConfig,
  id: string,
  task: AgendaTask
): Promise<SupabaseResult<AgendaTask>> {
  try {
    const client = getSupabaseClient(config);
    const payload = {
      title: task.title,
      type: task.type,
      due_date: task.dueDate,
      due_time: task.dueTime,
      related_property_id: task.relatedPropertyId || null,
      related_property_title: task.relatedPropertyTitle || null,
      related_customer_name: task.relatedCustomerName || null,
      assigned_to_id: task.assignedToId,
      assigned_to_name: task.assignedToName,
      completed: task.completed,
      notes: task.notes,
      updated_by_id: task.updatedById,
      updated_by_name: task.updatedByName,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await client
      .from('agenda_tasks')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return { ok: false, message: logAndFormatError('agenda_tasks', 'Güncelleme (UPDATE)', error) };
    }
    return {
      ok: true,
      data: taskRowToTask(data as Record<string, unknown>),
      message: 'Görev Supabase üzerinde güncellendi.',
    };
  } catch (err) {
    return { ok: false, message: logAndFormatError('agenda_tasks', 'Güncelleme (UPDATE)', err) };
  }
}

export async function deleteTaskInSupabase(
  config: SupabaseConfig,
  id: string
): Promise<SupabaseResult> {
  try {
    const client = getSupabaseClient(config);
    const { error } = await client.from('agenda_tasks').delete().eq('id', id);
    if (error) {
      return { ok: false, message: logAndFormatError('agenda_tasks', 'Silme (DELETE)', error) };
    }
    return { ok: true, message: 'Görev Supabase tablosundan silindi.' };
  } catch (err) {
    return { ok: false, message: logAndFormatError('agenda_tasks', 'Silme (DELETE)', err) };
  }
}

// ---------- ANNOUNCEMENTS CRUD ----------

export async function createAnnouncementInSupabase(
  config: SupabaseConfig,
  ann: Announcement
): Promise<SupabaseResult<Announcement>> {
  try {
    const client = getSupabaseClient(config);
    const payload = {
      title: ann.title,
      message: ann.message,
      priority: ann.priority,
      created_by_id: ann.createdById,
      created_by_name: ann.createdByName,
    };
    const { data, error } = await client
      .from('announcements')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      return { ok: false, message: logAndFormatError('announcements', 'Ekleme (INSERT)', error) };
    }
    return {
      ok: true,
      data: announcementRowToAnnouncement(data as Record<string, unknown>),
      message: 'Duyuru Supabase veritabanına kaydedildi.',
    };
  } catch (err) {
    return { ok: false, message: logAndFormatError('announcements', 'Ekleme (INSERT)', err) };
  }
}

export async function deleteAnnouncementInSupabase(
  config: SupabaseConfig,
  id: string
): Promise<SupabaseResult> {
  try {
    const client = getSupabaseClient(config);
    const { error } = await client.from('announcements').delete().eq('id', id);
    if (error) {
      return { ok: false, message: logAndFormatError('announcements', 'Silme (DELETE)', error) };
    }
    return { ok: true, message: 'Duyuru Supabase tablosundan silindi.' };
  } catch (err) {
    return { ok: false, message: logAndFormatError('announcements', 'Silme (DELETE)', err) };
  }
}

// ---------- ACTIVITY_LOGS CRUD ----------

export async function insertActivityLogInSupabase(
  config: SupabaseConfig,
  log: Omit<ActivityLog, 'id' | 'timestamp'>
): Promise<SupabaseResult<ActivityLog>> {
  try {
    const client = getSupabaseClient(config);
    const payload = {
      entity_type: log.entityType,
      entity_id: log.entityId,
      entity_title: log.entityTitle,
      action: log.action,
      advisor_id: log.advisorId,
      advisor_name: log.advisorName,
      detail: log.detail,
    };
    const { data, error } = await client
      .from('activity_logs')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      return { ok: false, message: logAndFormatError('activity_logs', 'Ekleme (INSERT)', error) };
    }
    return {
      ok: true,
      data: activityRowToLog(data as Record<string, unknown>),
      message: 'İşlem geçmişi kaydedildi.',
    };
  } catch (err) {
    return { ok: false, message: logAndFormatError('activity_logs', 'Ekleme (INSERT)', err) };
  }
}

// ---------- REALTIME SUBSCRIPTION (Ofis İçi Anlık Senkronizasyon) ----------

export interface RealtimeSyncCallbacks {
  onPortfolioChange: (event: 'INSERT' | 'UPDATE' | 'DELETE', record?: Property, deletedId?: string) => void;
  onCustomerChange: (event: 'INSERT' | 'UPDATE' | 'DELETE', record?: Customer, deletedId?: string) => void;
  onDemandChange: (event: 'INSERT' | 'UPDATE' | 'DELETE', record?: Demand, deletedId?: string) => void;
  onProfileChange: (event: 'INSERT' | 'UPDATE' | 'DELETE', record?: Advisor, deletedId?: string) => void;
  onActivityChange: (event: 'INSERT' | 'UPDATE' | 'DELETE', record?: ActivityLog, deletedId?: string) => void;
  onContractChange: (event: 'INSERT' | 'UPDATE' | 'DELETE', record?: RentalContract, deletedId?: string) => void;
  onTaskChange: (event: 'INSERT' | 'UPDATE' | 'DELETE', record?: AgendaTask, deletedId?: string) => void;
  onAnnouncementChange: (event: 'INSERT' | 'UPDATE' | 'DELETE', record?: Announcement, deletedId?: string) => void;
  onStatusChange?: (status: string) => void;
}

export function subscribeToSupabaseRealtime(
  config: SupabaseConfig | undefined,
  callbacks: RealtimeSyncCallbacks
): { unsubscribe: () => void } {
  if (!isSupabaseConfigured(config)) {
    return { unsubscribe: () => undefined };
  }

  const client = getSupabaseClient(config);
  const channelName = `kolaybaki-office-realtime-${Date.now()}`;

  const handlePayload = <T>(
    payload: RealtimePostgresChangesPayload<Record<string, unknown>>,
    mapper: (row: Record<string, unknown>) => T,
    cb: (event: 'INSERT' | 'UPDATE' | 'DELETE', record?: T, deletedId?: string) => void
  ) => {
    const evt = payload.eventType;
    if (evt === 'DELETE') {
      const oldId = String((payload.old as { id?: unknown })?.id ?? '');
      if (oldId) cb('DELETE', undefined, oldId);
    } else if (evt === 'INSERT' || evt === 'UPDATE') {
      const row = payload.new as Record<string, unknown> | undefined;
      if (row && row.id !== undefined) {
        cb(evt, mapper(row));
      }
    }
  };

  const channel = client
    .channel(channelName)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'portfolios' },
      (payload) => handlePayload(payload, portfolioRowToProperty, callbacks.onPortfolioChange)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'customers' },
      (payload) => handlePayload(payload, customerRowToCustomer, callbacks.onCustomerChange)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'requests' },
      (payload) => handlePayload(payload, requestRowToDemand, callbacks.onDemandChange)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'profiles' },
      (payload) => handlePayload(payload, (r) => profileRowToAdvisor(r, 1), callbacks.onProfileChange)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'activity_logs' },
      (payload) => handlePayload(payload, activityRowToLog, callbacks.onActivityChange)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'rental_contracts' },
      (payload) => handlePayload(payload, contractRowToContract, callbacks.onContractChange)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'agenda_tasks' },
      (payload) => handlePayload(payload, taskRowToTask, callbacks.onTaskChange)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'announcements' },
      (payload) => handlePayload(payload, announcementRowToAnnouncement, callbacks.onAnnouncementChange)
    )
    .subscribe((status) => {
      callbacks.onStatusChange?.(status);
    });

  return {
    unsubscribe: () => {
      void client.removeChannel(channel);
    },
  };
}

// ---------- Bulk Push (Sync local records to relational tables) ----------

export async function pushDatabaseToSupabase(
  config: SupabaseConfig,
  db: OfficeDatabase
): Promise<SupabaseResult<{ syncedCount: number }>> {
  if (!isSupabaseConfigured(config)) {
    return { ok: false, message: 'Supabase yapılandırması eksik.' };
  }
  try {
    const client = getSupabaseClient(config);
    let syncedCount = 0;
    const advMap = new Map<string, Advisor>();
    db.advisors.forEach((a) => advMap.set(a.id, a));

    for (const adv of db.advisors) {
      const { data: existing, error: selErr } = await client
        .from('profiles')
        .select('id')
        .eq('email', adv.email)
        .maybeSingle();
      if (selErr) {
        return { ok: false, message: logAndFormatError('profiles', 'Eşitleme', selErr) };
      }
      if (!existing) {
        const res = await createProfileInSupabase(config, adv);
        if (!res.ok) return { ok: false, message: res.message };
        syncedCount++;
      }
    }

    for (const prop of db.properties) {
      const isLocal = prop.id.startsWith('prop-');
      const existing = isLocal
        ? null
        : (
            await client
              .from('portfolios')
              .select('id')
              .eq('id', prop.id)
              .maybeSingle()
              .then((r) => (r.error ? { data: null } : r))
          ).data;

      const adv = advMap.get(prop.createdById);
      if (existing) {
        const res = await updatePortfolioInSupabase(config, prop.id, prop, adv);
        if (!res.ok) return { ok: false, message: res.message };
      } else {
        const res = await createPortfolioInSupabase(config, prop, adv);
        if (!res.ok) return { ok: false, message: res.message };
      }
      syncedCount++;
    }

    for (const cust of db.customers) {
      const isLocal = cust.id.startsWith('cust-');
      const existing = isLocal
        ? null
        : (
            await client
              .from('customers')
              .select('id')
              .eq('id', cust.id)
              .maybeSingle()
              .then((r) => (r.error ? { data: null } : r))
          ).data;

      if (existing) {
        const res = await updateCustomerInSupabase(config, cust.id, cust);
        if (!res.ok) return { ok: false, message: res.message };
      } else {
        const res = await createCustomerInSupabase(config, cust);
        if (!res.ok) return { ok: false, message: res.message };
      }
      syncedCount++;
    }

    for (const demand of db.demands) {
      const isLocal = demand.id.startsWith('dem-');
      const existing = isLocal
        ? null
        : (
            await client
              .from('requests')
              .select('id')
              .eq('id', demand.id)
              .maybeSingle()
              .then((r) => (r.error ? { data: null } : r))
          ).data;

      if (existing) {
        const res = await updateRequestInSupabase(config, demand.id, demand);
        if (!res.ok) return { ok: false, message: res.message };
      } else {
        const res = await createRequestInSupabase(config, demand);
        if (!res.ok) return { ok: false, message: res.message };
      }
      syncedCount++;
    }

    return {
      ok: true,
      data: { syncedCount },
      message: `Veriler doğrudan Supabase tablolarına gönderildi (${syncedCount} kayıt işlendi).`,
    };
  } catch (err) {
    return {
      ok: false,
      message: logAndFormatError('supabase', 'Toplu Gönderim (Push)', err),
    };
  }
}
