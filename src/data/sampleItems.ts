import { CampusBuilding, CampusDeskInfo, ItemCategory } from '../types/portal';

export const HERO_CAMPUS_IMAGE = '/assets/aistudio/image_f3d60cbd.png';

export const ITEM_CATEGORIES: ItemCategory[] = [
  'Electronics',
  'Bags & Apparel',
  'Keys & IDs',
  'Bottles & Gear',
  'Books & Notes',
  'Accessories',
];

export const CAMPUS_BUILDINGS: CampusBuilding[] = ['Library'];

export const CAMPUS_DESKS: CampusDeskInfo[] = [
  {
    building: 'From Where It Lost',
    deskName: 'Library & Recovery Desk',
    room: 'Reception',
    hours: 'Mon–Fri · 9:30 AM – 6:00 PM',
    phone: '(555) 204-8110',
  },
];

export const BUILDING_PICKUP_MAP: Record<CampusBuilding, string> = {
  Library: 'From Where It Lost · Reception',
};
