/** Turns "Sahih al-Bukhari 877" or "Surah Al-Asr 103:1-3" into a link where the reader can check it. */
const BOOKS: Record<string, string> = {
  'Sahih al-Bukhari': 'bukhari', 'Sahih Bukhari': 'bukhari', 'Sahih Muslim': 'muslim', 'Jami at-Tirmidhi': 'tirmidhi', Tirmidhi: 'tirmidhi',
  "Sunan an-Nasa'i": 'nasai', 'Sunan Abu Dawud': 'abudawud', 'Abu Dawud': 'abudawud', 'Sunan Ibn Majah': 'ibnmajah', 'Ibn Majah': 'ibnmajah',
};
/** sunnah.com splits some Sahih Muslim numbers into a, b, c. This is the narration that is quoted. */
const MUSLIM_PART: Record<string, string> = {
  54: 'a', 55: 'a', 91: 'a', 234: 'b', 251: 'a', 375: 'a', 402: 'a', 406: 'a', 656: 'a', 657: 'a', 713: 'a', 725: 'a', 809: 'a', 854: 'a',
  899: 'b', 918: 'a', 963: 'b', 1079: 'a', 1156: 'f', 1162: 'a', 1163: 'a', 1184: 'a', 1218: 'a', 1434: 'a', 1955: 'a', 2055: 'a', 2137: 'a',
  2191: 'c', 2553: 'a', 2564: 'c', 2699: 'a', 2705: 'a', 2710: 'a', 2716: 'a', 2723: 'a',
};

export function sourceUrl(reference: string): string | null {
  const quran = reference.match(/^(?:Surah|Quran)\D*(\d+):(\d+)/);
  if (quran) return `https://al-quran-dev.vercel.app/surah/${quran[1]}#${quran[2]}`;
  const malik = reference.match(/^Muwatta Malik (\d+):(\d+)/);
  if (malik) return `https://sunnah.com/malik/${malik[1]}/${malik[2]}`;
  const hadith = reference.match(/^([^\d,]+?) (\d+)/);
  const book = hadith && BOOKS[hadith[1].trim()];
  if (!hadith || !book) return null;
  return `https://sunnah.com/${book}:${hadith[2]}${book === 'muslim' ? (MUSLIM_PART[hadith[2]] ?? '') : ''}`;
}
