/** Titles and descriptions for search engines. Kept free of React so the build script can use it too. */
import { categories, duas } from '../data/duas';
import { duaPath, PATH, placePath, placesPath, type Page } from './routes';
import { placeBySlug } from './places';

export const SITE = 'https://falah-dev.vercel.app';

export interface Meta { title: string; description: string; path: string; image: string; noindex?: boolean; /** the same page in each language */ twins?: { en: string; bn: string } }

const OG = (name: string) => `${SITE}/og/${name}.png`;

const PAGES: Record<string, Omit<Meta, 'path'>> = {
  today: { title: 'Falah: Prayer Times, Qibla, Fasting and Hijri Calendar', description: 'Free prayer times for your exact location, with sunrise, suhoor and iftar, Tahajjud and forbidden times, Qibla direction, Hijri calendar and daily duas. No ads and no account.', image: OG('home') },
  qibla: { title: 'Qibla Direction: Online Compass and Map | Falah', description: 'Find the Qibla from where you are. Use your phone as a compass, or see the direction in degrees, the distance to Makkah and the line on a world map.', image: OG('qibla') },
  fasting: { title: 'Suhoor and Iftar Time Today, White Days | Falah', description: 'Today’s suhoor and iftar times for your location with a live countdown, Monday and Thursday fasts, the next White Days and a counter for fasts to make up.', image: OG('fasting') },
  calendar: { title: 'Hijri Calendar with Gregorian Dates | Falah', description: 'The Islamic calendar beside the Gregorian one, with Ramadan, both Eids, Arafah, Ashura and the White Days. Adjust the date to your local moon sighting.', image: OG('calendar') },
  duas: { title: `${duas.length} Duas in Arabic with Meaning and Source | Falah`, description: `${duas.length} duas from the Quran and hadith in Arabic with English meaning and a source you can open: morning and evening, prayer, travel, food, protection, Ramadan and more.`, image: OG('duas') },
  schedule: { title: 'Printable Prayer Timetable: Monthly and Ramadan Calendar | Falah', description: 'Make a prayer timetable for your city on one A4 page. Print it, save it as a PDF or share it as an image. Monthly and Ramadan versions with suhoor and iftar.', image: OG('timetable') },
  explore: { title: 'Prayer Times Around the World, City by City | Falah', description: 'See which prayer it is right now in Makkah, Istanbul, London, New York, Jakarta and more, side by side with your own city and your own time.', image: OG('explore') },
  globe: { title: 'Live Prayer Globe: Watch the Adhan Travel the World | Falah', description: 'A globe coloured by prayer time. Play one day and watch Fajr, Dhuhr, Asr, Maghrib and Isha move west across the earth with the sun.', image: OG('explore') },
  places: { title: 'Prayer Times by City: Bangladesh and the World | Falah', description: 'Prayer times for all 64 districts of Bangladesh and cities across the world, each in its own local time.', image: OG('home') },
  settings: { title: 'Settings | Falah', description: 'Location, calculation method, adhan alerts, language and appearance.', image: OG('home'), noindex: true },
  more: { title: 'More | Falah', description: 'Calendar, monthly times, explore and settings.', image: OG('home'), noindex: true },
  notFound: { title: 'Page not found | Falah', description: 'This page does not exist.', image: OG('home'), noindex: true },
};

/** "Morning & Evening" becomes "Morning and Evening Duas"; "Rabbana Duas" stays as it is. */
export const duaTitle = (label: string) => `${label.replace('&', 'and').replace(/ Duas$/, '')} Duas`;

export function metaFor(page: Page): Meta {
  if (page.route === 'place') {
    const p = placeBySlug(page.slug!)!;
    const path = placePath(p.slug, page.lang), image = OG('prayer-times');
    const twins = p.nameBn ? { en: placePath(p.slug), bn: placePath(p.slug, 'bn') } : undefined;
    if (page.lang === 'bn') return {
      title: `${p.nameBn}: আজকের নামাজের সময়সূচি, সেহরি ও ইফতার | ফালাহ`,
      description: `${p.nameBn} জেলার আজকের ফজর, যোহর, আসর, মাগরিব ও ইশার সময়, সেহরি ও ইফতার, পুরো রমজানের সময়সূচি, সামনের ৭ দিন আর কিবলার দিক।`,
      path, image, twins,
    };
    return {
      title: p.nameBn ? `Prayer Times in ${p.name} Today, with Suhoor and Iftar | Falah` : `Prayer Times in ${p.name} Today: Fajr, Dhuhr, Asr, Maghrib, Isha | Falah`,
      description: `Today’s prayer times in ${p.name}${p.alias ? ` (${p.alias})` : ''}, ${p.country}, with sunrise, suhoor and iftar, ${p.nameBn ? 'the full Ramadan timetable, ' : ''}the next 7 days, times through the year and the Qibla direction.`,
      path, image, twins,
    };
  }
  if (page.route === 'places') {
    const twins = { en: placesPath(), bn: placesPath('bn') };
    if (page.lang === 'bn') return { title: '৬৪ জেলার নামাজের সময়সূচি, সেহরি ও ইফতার | ফালাহ', description: 'বাংলাদেশের ৬৪ জেলার আজকের নামাজের সময়, সেহরি ও ইফতার আর পুরো রমজানের সময়সূচি। আপনার জেলা বেছে নিন।', path: twins.bn, image: OG('home'), twins };
    return { ...PAGES.places, path: twins.en, twins };
  }
  if (page.route === 'duas' && page.dua) {
    const c = categories.find((x) => x.id === page.dua)!;
    const n = duas.filter((d) => d.category === c.id).length;
    return {
      title: `${duaTitle(c.label)} in Arabic with Meaning | Falah`,
      description: `${duaTitle(c.label)} in Arabic with English meaning: ${n} duas, each with its source in the Quran or hadith so you can check it.`,
      path: duaPath(c.id),
      image: OG('duas'),
    };
  }
  const key = page.view ?? page.route;
  const path = page.view ? '/explore/globe' : page.route === 'notFound' ? '/' : PATH[page.route as keyof typeof PATH];
  return { ...PAGES[key], path };
}
