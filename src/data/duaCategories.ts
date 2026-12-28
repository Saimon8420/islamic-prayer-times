export type DuaCategory =
  | 'prayer'
  | 'morning-evening'
  | 'food-drink'
  | 'travel'
  | 'sleep'
  | 'protection'
  | 'forgiveness'
  | 'daily-life'
  | 'prophets'
  | 'rabbana'
  | 'purification'
  | 'hajj-umrah'
  | 'nature'
  | 'family'
  | 'ramadan-fasting'
  | 'illness-death';

export interface CategoryInfo {
  id: DuaCategory;
  label: string;
  labelAr: string;
  icon: string;
  color: string;
  description: string;
}

export const categories: CategoryInfo[] = [
  {
    id: 'prayer',
    label: 'Prayer',
    labelAr: 'الصلاة',
    icon: '🕌',
    color: 'emerald',
    description: 'Duas recited during Salah',
  },
  {
    id: 'morning-evening',
    label: 'Morning & Evening',
    labelAr: 'أذكار الصباح والمساء',
    icon: '🌅',
    color: 'amber',
    description: 'Daily morning and evening adhkar',
  },
  {
    id: 'food-drink',
    label: 'Food & Drink',
    labelAr: 'الطعام والشراب',
    icon: '🍽️',
    color: 'orange',
    description: 'Duas related to eating and drinking',
  },
  {
    id: 'travel',
    label: 'Travel',
    labelAr: 'السفر',
    icon: '✈️',
    color: 'blue',
    description: 'Duas for journeys and travel',
  },
  {
    id: 'sleep',
    label: 'Sleep',
    labelAr: 'النوم',
    icon: '🌙',
    color: 'indigo',
    description: 'Duas before sleeping and upon waking',
  },
  {
    id: 'protection',
    label: 'Protection',
    labelAr: 'الحماية',
    icon: '🛡️',
    color: 'rose',
    description: 'Duas seeking Allah\'s protection',
  },
  {
    id: 'forgiveness',
    label: 'Forgiveness',
    labelAr: 'الاستغفار',
    icon: '💚',
    color: 'purple',
    description: 'Duas for seeking forgiveness',
  },
  {
    id: 'daily-life',
    label: 'Daily Life',
    labelAr: 'الحياة اليومية',
    icon: '📿',
    color: 'teal',
    description: 'Everyday supplications',
  },
  {
    id: 'prophets',
    label: 'Prophets\' Duas',
    labelAr: 'أدعية الأنبياء',
    icon: '⭐',
    color: 'cyan',
    description: 'Duas of the Prophets from the Quran',
  },
  {
    id: 'rabbana',
    label: 'Rabbana Duas',
    labelAr: 'أدعية ربنا',
    icon: '📖',
    color: 'sky',
    description: 'Rabbana supplications from the Quran',
  },
  {
    id: 'purification',
    label: 'Purification',
    labelAr: 'الطهارة',
    icon: '💧',
    color: 'lime',
    description: 'Duas for wudu, bathroom, and cleanliness',
  },
  {
    id: 'hajj-umrah',
    label: 'Hajj & Umrah',
    labelAr: 'الحج والعمرة',
    icon: '🕋',
    color: 'violet',
    description: 'Duas for pilgrimage rites',
  },
  {
    id: 'nature',
    label: 'Nature & Weather',
    labelAr: 'الطبيعة والطقس',
    icon: '🌿',
    color: 'yellow',
    description: 'Duas for rain, wind, thunder, and the moon',
  },
  {
    id: 'family',
    label: 'Family',
    labelAr: 'الأسرة',
    icon: '🏠',
    color: 'pink',
    description: 'Duas for marriage, parents, and children',
  },
  {
    id: 'ramadan-fasting',
    label: 'Ramadan & Fasting',
    labelAr: 'رمضان والصيام',
    icon: '✨',
    color: 'fuchsia',
    description: 'Duas related to fasting and Ramadan',
  },
  {
    id: 'illness-death',
    label: 'Illness & Death',
    labelAr: 'المرض والوفاة',
    icon: '🤲',
    color: 'red',
    description: 'Duas for healing, patience, and bereavement',
  },
];

/** How many duas each group has. Kept here so page titles don't need the whole collection; `npm run build:web` checks it. */
export const DUA_COUNT: Record<DuaCategory, number> = {
  'prayer': 13,
  'morning-evening': 5,
  'food-drink': 5,
  'travel': 5,
  'sleep': 5,
  'protection': 6,
  'forgiveness': 5,
  'daily-life': 5,
  'prophets': 22,
  'rabbana': 20,
  'purification': 4,
  'hajj-umrah': 3,
  'nature': 5,
  'family': 4,
  'ramadan-fasting': 2,
  'illness-death': 5,
};
export const DUA_TOTAL = Object.values(DUA_COUNT).reduce((a, b) => a + b, 0);
