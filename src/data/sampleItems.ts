import { CampusBuilding, CampusDeskInfo, ItemCategory } from '../types/portal';

export const HERO_CAMPUS_IMAGE = '/src/assets/images/hero_campus_quad_1796542683962.jpg';

export const ITEM_CATEGORIES: ItemCategory[] = [
  'Electronics',
  'Bags & Apparel',
  'Keys & IDs',
  'Bottles & Gear',
  'Books & Notes',
  'Accessories',
];

export const CAMPUS_BUILDINGS: CampusBuilding[] = [
  'Main Library',
  'Student Union',
  'Engineering Quad',
  'Science Center',
  'Recreation Hall',
  'North Dining Commons',
];

export const CAMPUS_DESKS: CampusDeskInfo[] = [
  {
    building: 'Main Library',
    deskName: 'Library & Recovery Desk',
    room: 'Reception',
    hours: 'Mon–Fri · 9:30 AM – 6:00 PM',
    phone: '(555) 204-8110',
  },
];

export const BUILDING_PICKUP_MAP: Record<CampusBuilding, string> = {
  'Main Library': 'Main Library · Reception',
  'Student Union': 'Main Library · Reception',
  'Engineering Quad': 'Main Library · Reception',
  'Science Center': 'Main Library · Reception',
  'Recreation Hall': 'Main Library · Reception',
  'North Dining Commons': 'Main Library · Reception',
};
