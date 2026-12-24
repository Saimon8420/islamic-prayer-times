/**
 * Hijri Calendar Service
 * Uses hijri-converter for accurate Hijri date conversions
 *
 * The Hijri calendar is the Islamic lunar calendar used by Muslims worldwide
 * to determine religious observances and dates.
 */

import { toHijri, toGregorian } from 'hijri-converter';

// Hijri month names
export const HIJRI_MONTHS = {
  1: { en: 'Muharram', ar: 'محرم', bn: 'মুহাররম' },
  2: { en: 'Safar', ar: 'صفر', bn: 'সফর' },
  3: { en: 'Rabi\' al-Awwal', ar: 'ربيع الأول', bn: 'রবিউল আউয়াল' },
  4: { en: 'Rabi\' al-Thani', ar: 'ربيع الثاني', bn: 'রবিউস সানি' },
  5: { en: 'Jumada al-Awwal', ar: 'جمادى الأولى', bn: 'জুমাদাল উলা' },
  6: { en: 'Jumada al-Thani', ar: 'جمادى الثانية', bn: 'জুমাদাস সানি' },
  7: { en: 'Rajab', ar: 'رجب', bn: 'রজব' },
  8: { en: 'Sha\'ban', ar: 'شعبان', bn: 'শাবান' },
  9: { en: 'Ramadan', ar: 'رمضان', bn: 'রমজান' },
  10: { en: 'Shawwal', ar: 'شوال', bn: 'শাওয়াল' },
  11: { en: 'Dhu al-Qi\'dah', ar: 'ذو القعدة', bn: 'জিলকদ' },
  12: { en: 'Dhu al-Hijjah', ar: 'ذو الحجة', bn: 'জিলহজ' },
} as const;

// Arabic weekday names
export const ARABIC_WEEKDAYS = {
  0: 'الأحد', // Sunday
  1: 'الإثنين', // Monday
  2: 'الثلاثاء', // Tuesday
  3: 'الأربعاء', // Wednesday
  4: 'الخميس', // Thursday
  5: 'الجمعة', // Friday
  6: 'السبت', // Saturday
} as const;

// Bangla weekday names
export const BANGLA_WEEKDAYS = {
  0: 'রবিবার', // Sunday
  1: 'সোমবার', // Monday
  2: 'মঙ্গলবার', // Tuesday
  3: 'বুধবার', // Wednesday
  4: 'বৃহস্পতিবার', // Thursday
  5: 'শুক্রবার', // Friday
  6: 'শনিবার', // Saturday
} as const;

export interface HijriDate {
  year: number;
  month: number;
  day: number;
  monthName: { en: string; ar: string; bn: string };
  formatted: string;
  formattedArabic: string;
}

// Apply day adjustment to a date and convert to Hijri
const applyAdjustment = (date: Date, adjustment: number): Date => {
  if (adjustment === 0) return date;
  const adjusted = new Date(date);
  adjusted.setDate(adjusted.getDate() + adjustment);
  return adjusted;
};

// Convert Gregorian date to Hijri (with optional day adjustment for local moon sighting)
// If maghribTime is provided and date >= maghribTime, the Islamic day has changed,
// so we convert the next Gregorian day to get the correct Hijri date.
export const gregorianToHijri = (date: Date, adjustment: number = 0, maghribTime?: Date): HijriDate => {
  let effectiveDate = date;

  // After Maghrib, the new Islamic day begins → use next Gregorian day
  if (maghribTime && date.getTime() >= maghribTime.getTime()) {
    effectiveDate = new Date(date);
    effectiveDate.setDate(effectiveDate.getDate() + 1);
  }

  const adjustedDate = applyAdjustment(effectiveDate, adjustment);
  const hijri = toHijri(adjustedDate.getFullYear(), adjustedDate.getMonth() + 1, adjustedDate.getDate());
  const monthName = HIJRI_MONTHS[hijri.hm as keyof typeof HIJRI_MONTHS];

  return {
    year: hijri.hy,
    month: hijri.hm,
    day: hijri.hd,
    monthName,
    formatted: `${hijri.hd} ${monthName.en} ${hijri.hy} AH`,
    formattedArabic: `${hijri.hd} ${monthName.ar} ${hijri.hy} هـ`,
  };
};

// Convert Hijri date to Gregorian
export const hijriToGregorian = (year: number, month: number, day: number): Date => {
  const gregorian = toGregorian(year, month, day);
  return new Date(gregorian.gy, gregorian.gm - 1, gregorian.gd);
};

// Get Arabic weekday name
export const getArabicWeekday = (date: Date): string => {
  return ARABIC_WEEKDAYS[date.getDay() as keyof typeof ARABIC_WEEKDAYS];
};

// Check if a Hijri date is a White Day (13th, 14th, or 15th of any month)
export const isWhiteDay = (hijriDay: number): boolean => {
  return hijriDay === 13 || hijriDay === 14 || hijriDay === 15;
};

// Get White Days for a given Hijri month
export const getWhiteDays = (hijriYear: number, hijriMonth: number): Date[] => {
  const whiteDays: Date[] = [];

  for (const day of [13, 14, 15]) {
    try {
      const gregorian = toGregorian(hijriYear, hijriMonth, day);
      whiteDays.push(new Date(gregorian.gy, gregorian.gm - 1, gregorian.gd));
    } catch {
      // Day might not exist in some months
    }
  }

  return whiteDays;
};

// Get upcoming White Days from today
export const getUpcomingWhiteDays = (count: number = 3, adjustment: number = 0, maghribTime?: Date): Array<{
  gregorianDate: Date;
  hijriDate: HijriDate;
}> => {
  const today = new Date();
  const todayHijri = gregorianToHijri(today, adjustment, maghribTime);
  const result: Array<{ gregorianDate: Date; hijriDate: HijriDate }> = [];

  let currentYear = todayHijri.year;
  let currentMonth = todayHijri.month;

  while (result.length < count) {
    for (const day of [13, 14, 15]) {
      if (result.length >= count) break;

      try {
        const gregorian = toGregorian(currentYear, currentMonth, day);
        const date = new Date(gregorian.gy, gregorian.gm - 1, gregorian.gd);
        // Shift gregorian date to match hijri adjustment
        if (adjustment !== 0) {
          date.setDate(date.getDate() - adjustment);
        }

        // Today or later
        if (date.getTime() >= new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) {
          result.push({
            gregorianDate: date,
            hijriDate: {
              year: currentYear,
              month: currentMonth,
              day,
              monthName: HIJRI_MONTHS[currentMonth as keyof typeof HIJRI_MONTHS],
              formatted: `${day} ${HIJRI_MONTHS[currentMonth as keyof typeof HIJRI_MONTHS].en} ${currentYear} AH`,
              formattedArabic: `${day} ${HIJRI_MONTHS[currentMonth as keyof typeof HIJRI_MONTHS].ar} ${currentYear} هـ`,
            },
          });
        }
      } catch {
        // Skip invalid dates
      }
    }

    // Move to next month
    currentMonth++;
    if (currentMonth > 12) {
      currentMonth = 1;
      currentYear++;
    }
  }

  return result;
};

// Check if current month is Ramadan
export const isRamadan = (adjustment: number = 0, maghribTime?: Date): boolean => {
  const today = new Date();
  const hijri = gregorianToHijri(today, adjustment, maghribTime);
  return hijri.month === 9;
};

// Get days until Ramadan
export const getDaysUntilRamadan = (adjustment: number = 0, maghribTime?: Date): number | null => {
  const today = new Date();
  const hijri = gregorianToHijri(today, adjustment, maghribTime);

  if (hijri.month === 9) {
    return 0; // Already Ramadan
  }

  // Calculate first day of next Ramadan
  let ramadanYear = hijri.year;
  if (hijri.month >= 9) {
    ramadanYear++;
  }

  const ramadanStart = hijriToGregorian(ramadanYear, 9, 1);
  if (adjustment !== 0) {
    ramadanStart.setDate(ramadanStart.getDate() - adjustment);
  }
  const diffTime = ramadanStart.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return diffDays > 0 ? diffDays : null;
};

// Get days until Eid ul-Fitr (1 Shawwal) — returns 0 on the day, null if past
export const getDaysUntilEidFitr = (adjustment: number = 0, maghribTime?: Date): number | null => {
  const today = new Date();
  const hijri = gregorianToHijri(today, adjustment, maghribTime);

  // Today is Eid ul-Fitr
  if (hijri.month === 10 && hijri.day === 1) return 0;

  let eidYear = hijri.year;
  // If we're past Shawwal 1, look to next year
  if (hijri.month > 10 || (hijri.month === 10 && hijri.day > 1)) {
    eidYear++;
  }

  const eidDate = hijriToGregorian(eidYear, 10, 1);
  if (adjustment !== 0) {
    eidDate.setDate(eidDate.getDate() - adjustment);
  }
  const diffDays = Math.ceil((eidDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : null;
};

// Get days until Eid ul-Adha (10 Dhul Hijjah) — returns 0 on the day, null if past
export const getDaysUntilEidAdha = (adjustment: number = 0, maghribTime?: Date): number | null => {
  const today = new Date();
  const hijri = gregorianToHijri(today, adjustment, maghribTime);

  // Today is Eid ul-Adha
  if (hijri.month === 12 && hijri.day === 10) return 0;

  let eidYear = hijri.year;
  // If we're past Dhul Hijjah 10, look to next year
  if (hijri.month > 12 || (hijri.month === 12 && hijri.day > 10)) {
    eidYear++;
  }

  const eidDate = hijriToGregorian(eidYear, 12, 10);
  if (adjustment !== 0) {
    eidDate.setDate(eidDate.getDate() - adjustment);
  }
  const diffDays = Math.ceil((eidDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : null;
};
