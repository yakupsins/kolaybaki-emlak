import { OfficeDatabase } from '../types';

export const HERO_AUTH_IMAGE = '/src/assets/images/auth_hero_architecture_1797504989389.jpg';

export const DEFAULT_SPECIALTY_TAGS: string[] = [
  'Arsacı',
  'Daireci',
  'Ticari',
  'Villa / Lüks',
  'Kiralık Uzmanı',
  'Yatırım Danışmanı',
];

export function createInitialDatabase(): OfficeDatabase {
  return {
    version: 2,
    updatedAt: new Date().toISOString(),
    advisors: [],
    specialtyTags: [...DEFAULT_SPECIALTY_TAGS],
    properties: [],
    customers: [],
    demands: [],
    contracts: [],
    tasks: [],
    announcements: [],
    activities: [],
  };
}
