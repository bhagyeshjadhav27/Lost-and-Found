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
    deskName: 'Library Circulation & Recovery Desk',
    room: 'Ground Atrium, Desk B',
    hours: 'Mon–Sun · 7:30 AM – 11:00 PM',
    phone: '(555) 204-8110',
  },
  {
    building: 'Student Union',
    deskName: 'Campus Safety Central Office',
    room: 'Suite 104, East Entrance',
    hours: 'Mon–Fri · 8:00 AM – 8:00 PM',
    phone: '(555) 204-8000',
  },
  {
    building: 'Science Center',
    deskName: 'Science Hall Security Kiosk',
    room: 'Lobby North Wing',
    hours: 'Mon–Sat · 7:00 AM – 9:00 PM',
    phone: '(555) 204-8340',
  },
];

export const BUILDING_PICKUP_MAP: Record<CampusBuilding, string> = {
  'Main Library': 'Main Library · Ground Atrium, Desk B',
  'Student Union': 'Student Union · Campus Safety Suite 104',
  'Engineering Quad': 'Student Union · Campus Safety Suite 104',
  'Science Center': 'Science Center · Lobby North Wing Kiosk',
  'Recreation Hall': 'Student Union · Campus Safety Suite 104',
  'North Dining Commons': 'Main Library · Ground Atrium, Desk B',
};
