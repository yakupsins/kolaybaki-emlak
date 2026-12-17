export type AdvisorRole = 'Broker' | 'Yönetici' | 'Müdür' | 'Danışman';

export interface Advisor {
  id: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  role: AdvisorRole;
  title: string;
  tags: string[];
  authProvider: 'email' | 'google';
  createdAt: string;
  isActive: boolean;
}

export type ListingType = 'Satılık' | 'Kiralık' | 'Devren';

export type PropertyCategory =
  | 'Daire'
  | 'Villa'
  | 'Arsa'
  | 'Tarla'
  | 'İşyeri'
  | 'Dükkan'
  | 'Bina';

export type PropertyStatus = 'Aktif' | 'Opsiyonlu' | 'Satıldı' | 'Kiralandı';

export type Currency = 'TL' | 'USD' | 'EUR';

export type DeedStatus =
  | 'Kat Mülkiyeti'
  | 'Kat İrtifakı'
  | 'Hisseli'
  | 'Müstakil Parsel'
  | 'Arsa Tapulu'
  | 'Kooperatif';

export interface AuditFields {
  createdById: string;
  createdByName: string;
  createdAt: string;
  updatedById: string;
  updatedByName: string;
  updatedAt: string;
}

export interface Property extends AuditFields {
  id: string;
  code: string;
  title: string;
  listingType: ListingType;
  category: PropertyCategory;
  status: PropertyStatus;
  price: number;
  currency: Currency;
  city: string;
  district: string;
  neighborhood: string;
  addressNote: string;
  grossSqm: number;
  netSqm: number;
  roomCount: string;
  buildingAge: number;
  floor: string;
  totalFloors: number;
  heating: string;
  furnished: boolean;
  creditEligible: boolean;
  swapAvailable: boolean;
  deedStatus: DeedStatus;
  zoningInfo: string;
  adaNo: string;
  parselNo: string;
  dues: number;
  deposit: number;
  ownerName: string;
  ownerPhone: string;
  ownerPrivacy: boolean;
  description: string;
  images: string[];
  createdByRole?: string;
  createdByTags?: string[];
}

export type CustomerTag = 'Alıcı' | 'Satıcı' | 'Kiracı' | 'Mal Sahibi' | 'Yatırımcı';

export interface CustomerNote {
  id: string;
  text: string;
  date: string;
  advisorId: string;
  advisorName: string;
  type: 'Görüşme' | 'Arama' | 'Yer Gösterme' | 'Teklif';
}

export interface Customer extends AuditFields {
  id: string;
  name: string;
  phone: string;
  email: string;
  tags: CustomerTag[];
  budgetMin: number;
  budgetMax: number;
  currency: Currency;
  preferredRegions: string;
  notes: CustomerNote[];
}

export interface Demand extends AuditFields {
  id: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  listingType: ListingType;
  category: PropertyCategory | 'Tümü';
  city: string;
  district: string;
  neighborhood: string;
  minPrice: number;
  maxPrice: number;
  currency: Currency;
  minSqm: number;
  roomCount: string;
  notes: string;
  status: 'Aktif' | 'Eşleşti' | 'Tamamlandı';
}

export interface RentalContract extends AuditFields {
  id: string;
  propertyId?: string;
  propertyTitle: string;
  landlordName: string;
  landlordPhone: string;
  tenantName: string;
  tenantPhone: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  currency: Currency;
  deposit: number;
  annualIncreaseRate: number;
  paymentDay: number;
  notes: string;
  status: 'Aktif' | 'Yenilenecek' | 'Sona Erdi';
}

export type TaskType = 'Yer Gösterme' | 'Telefon Araması' | 'Tapu İşlemi' | 'Hatırlatma' | 'Sözleşme';

export interface AgendaTask extends AuditFields {
  id: string;
  title: string;
  type: TaskType;
  dueDate: string;
  dueTime: string;
  relatedPropertyId?: string;
  relatedPropertyTitle?: string;
  relatedCustomerName?: string;
  assignedToId: string;
  assignedToName: string;
  completed: boolean;
  notes: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  priority: 'Normal' | 'Acil Arayış' | 'Yönetim Duyurusu';
  createdById: string;
  createdByName: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  entityType: 'Portföy' | 'Müşteri' | 'Talep' | 'Sözleşme' | 'Ajanda' | 'Duyuru' | 'Yetki & Ekip' | 'Sistem';
  entityId: string;
  entityTitle: string;
  action: 'Eklendi' | 'Güncellendi' | 'Silindi' | 'Durum Değişti' | 'Belge Oluşturuldu' | 'Yetki Güncellendi';
  advisorId: string;
  advisorName: string;
  timestamp: string;
  detail: string;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  tableName: string;
  autoSync: boolean;
  lastSyncedAt?: string;
  connected?: boolean;
}

export interface OfficeDatabase {
  version: number;
  advisors: Advisor[];
  specialtyTags: string[];
  properties: Property[];
  customers: Customer[];
  demands: Demand[];
  contracts: RentalContract[];
  tasks: AgendaTask[];
  announcements: Announcement[];
  activities: ActivityLog[];
  updatedAt: string;
}

export type AppSection =
  | 'dashboard'
  | 'portfolio'
  | 'customers'
  | 'demands'
  | 'contracts'
  | 'agenda'
  | 'tools'
  | 'activities'
  | 'reports'
  | 'settings';
