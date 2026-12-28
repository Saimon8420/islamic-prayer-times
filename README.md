# Falah — Prayer, Fasting & Qibla

**Falah** shows prayer times, fasting times, the Qibla and the Hijri calendar for where you are. It is free, has no ads and works offline. Use it as a **website**, install it as a **desktop app** on Windows, macOS, Linux or ChromeOS, or get the **Android app** with adhan notifications. All of them come from this one codebase, built with React and TypeScript.

**Open it: [falah-dev.vercel.app](https://falah-dev.vercel.app)**

> *Falah* (فلاح) means "success" — from the call to prayer, *Hayya 'ala'l-Falah* ("Come to success").

[![Download APK](https://img.shields.io/badge/Download-APK-green?style=for-the-badge&logo=android)](https://github.com/Saimon8420/islamic-prayer-times/releases/latest/download/islamic-prayer-times.apk)

> Click the badge above for the latest Android APK. For a computer, see [Desktop App](#desktop-app).

![Falah on a computer: the Dhuhr card, today's prayers, fasting, tonight, Qibla and times to avoid prayer](public/screens/desktop.webp)

![Falah on a phone at Fajr, Dhuhr, sunset and Isha, and the Qibla page](docs/readme/phones.webp)

---

## Features

### Prayer Times
- Accurate prayer time calculations for Fajr, Sunrise, Dhuhr, Asr, Maghrib, and Isha
- Support for 12 different calculation methods used worldwide
- Two madhab options for Asr calculation (Shafi/Standard and Hanafi)
- Time left until the next prayer, and a bar showing how much of the current one has passed
- Look at any other day with the arrows above the list
- Night times: middle of the night and the last third, for Tahajjud
- Times to avoid prayer: after sunrise, midday and before sunset (approximate, Sahih Muslim 831)
- Friday card with the Jumu'ah time and the day's sunnahs, each with its source
- Qibla in words on the Today page, such as "west, slightly north", with the distance to Makkah

### The Sky Card
The card at the top of the Today page changes with the time of day.

![The sky card at Fajr, sunrise, Dhuhr, Asr, sunset and Isha](docs/readme/scenes.webp)

- Seven scenes: Fajr, sunrise, Dhuhr, Asr, sunset, Isha and late night, each with its own sky and land
- The sun follows its path from Fajr to Isha and crosses the horizon at the real sunrise and Maghrib
- After Maghrib the path runs through the middle of the night and the last third to Fajr, and the moon has the shape of that Hijri day
- Wide and phone versions of every scene, softer daytime scenes for dark mode, and a mirrored layout for Arabic
- Light on the device: the scenes are small SVG files drawn once, and the page updates twice a minute instead of every second

### Pictures on the Other Pages

![Fasting, Calendar, Duas, Explore and a city page](docs/readme/pages.webp)

- Fasting: dawn and sunset behind the suhoor and iftar times
- Calendar: a night sky with the moon of the chosen Hijri day, and a picture for each occasion
- Duas: a picture for each group, and a tasbih whose 33 beads fill as you count
- Explore: a landmark for each city under the sky it has right now
- Qibla, monthly times, settings and city pages: small pictures in the same style
- Still SVG files, loaded only when they come near the screen and kept for offline use

### Fasting Schedule
- Sehri end time (Fajr-based, per Quran 2:187) with countdown
- Iftar time with countdown
- Fasting duration calculation with progress indicator
- White Days (Ayyam Al-Beed) tracker — 13th, 14th, 15th of each Islamic month with Hijri adjustment support

### Eid & Ramadan Countdown
- Year-round countdown cycle: **Ramadan → Eid ul-Fitr → Eid ul-Adha → back to Ramadan**
- Shown on the Today page when the nearest one is 30 days away or less; the Calendar page always lists what is coming
- Special Eid Mubarak greeting with dua (تَقَبَّلَ اللَّهُ مِنَّا وَمِنْكُمْ) on Eid day
- Hijri adjustment aware — respects local moon sighting settings

### Daily Ayah & Hadith
- 259 entries: 152 from the Quran and 107 hadiths, checked against the published collections by number
- Sources include Sahih al-Bukhari, Sahih Muslim, Jami at-Tirmidhi, Sunan Ibn Majah, Musnad Ahmad
- Arabic text with English and Bengali translations
- Changes daily and follows the Islamic calendar
- Fully offline — all data bundled locally, zero API calls

### Share Prayer Times
- Share button on the sky card opens a live preview modal
- Renders today's times as a polished **1080×1350 (4:5 portrait) image** with the Falah brand, Gregorian + Hijri date, location, all six prayer times (next prayer highlighted), and the contextual verse of the day
- Four designed backgrounds to choose from: **Emerald**, **Midnight**, **Golden Hour**, and **Parchment**
- Delivery via the Web Share API (shares the image file to WhatsApp, Instagram, etc. on mobile) with a PNG **download** fallback, plus a **Copy as text** option
- Image is generated entirely on-device with bundled fonts — works fully offline

### Qibla Direction
- Precise Qibla direction calculation based on your location
- 8-direction compass (N/NE/E/SE/S/SW/W/NW) with degree labels at 30° intervals
- Distance to Makkah display

### Hijri Calendar
- Accurate Gregorian to Hijri date conversion
- Hijri date advances at Maghrib (sunset), not midnight — following Islamic tradition
- Hijri date adjustment (-2 to +2 days) for local moon sighting differences
- Full monthly calendar grid with occasion highlighting
- Arabic, Bengali, and English date display
- Special Islamic day detection: Eid ul-Fitr, Eid ul-Adha, Day of Arafah, Laylatul Qadr, Days of Tashriq

### Islamic Occasion Greeting Banners
- Automatic detection of 6 Islamic occasions based on the Hijri date
- Contextual greeting banners with Arabic calligraphy, authentic duas with references, and recommended rituals
- Supported occasions: **Ramadan**, **Laylatul Qadr** (odd nights 21–29), **Eid ul-Fitr**, **Eid ul-Adha**, **Day of Arafah**, **Days of Tashriq**
- Occasion-specific decorative SVG graphics and themed gradient colors
- Mobile-responsive with expand/collapse sections
- Full multilingual support (English, Bengali, Arabic)

### Dua Collection
- 114 duas with Arabic text, transliteration, translation and a source you can open
- 16 categories including Prayer, Morning & Evening, Food & Drink, Travel, Sleep, Protection, Forgiveness, Hajj & Umrah, and more
- Search functionality across all duas
- Background and history for each dua

### Printable Timetable
- Month or Ramadan on one A4 page, with suhoor end, iftar and Hijri dates
- Print it, save it as a PDF, or share it as an image (the Android app shares the image)
- Choose which columns to show

### Offline Location Selection
- Choose your location from a **bundled database** — works with no internet and no GPS
- **Comprehensive Bangladesh coverage**: all 64 districts at **upazila level (570+ upazilas)** with English and Bengali names, so a user anywhere in the country can pick their exact area and get accurate times fully offline
- **Bangladesh / International tabs**: browse Bangladesh by district (collapsible groups) or search instantly — matches English *or* Bengali (e.g. `Savar` or `সাভার`); the International tab covers ~190 major world cities
- All prayer, fasting, and Qibla calculations run locally from the selected coordinates — zero network calls
- Dataset is generated reproducibly (`npm run gen:bd`) and integrity-checked (`npm run validate:bd` — coordinate bounds, completeness, no duplicates)

### Explore
- **Cities**: one bar per city showing its whole day by prayer, the time there now, and any prayer's time in that city and in yours
- **Globe**: a WebGL globe coloured by prayer time. Play one day to watch the prayers move west, or tap a city
- **Prayer times by city**: a page for each of the 64 districts of Bangladesh and 143 cities around the world, with the next 7 days and times through the year

### Addresses and Search
- Every page has its own address (`/qibla`, `/duas/travel`, `/prayer-times/sylhet`); old `#` links still work
- The 64 districts also have Bangla pages (`/bn/prayer-times/sylhet`), each with the full sehri and iftar table for the coming Ramadan, worked out from the date
- `npm run build:web` writes a ready HTML page for each address with its own title, description and share image, plus `sitemap.xml` (297 addresses)

### Notifications & Adhan

#### Web Notifications
- Browser notification API with HTML5 Audio playback
- Polls every 30 seconds and fires at prayer time
- Separate Fajr adhan (with "الصلاة خير من النوم") and regular adhan selection
- Silent notifications for Sehri and Iftar (default device sound, no adhan)
- Friday reminders: Surah Al-Kahf at Fajr, Jummah preparation 1 hour before Dhuhr
- Auto-stop audio when notification is closed

#### Android Native Notifications
- Scheduled via Capacitor LocalNotifications, 3 days ahead
- `allowWhileIdle: true` — fires even in Android Doze mode
- Refreshed on app launch, settings change, or app resume
- Separate notification channels per adhan sound (deleted + recreated to avoid Android caching)
- Friday reminders: Surah Al-Kahf and Jummah notifications

#### Adhan Sound Options

**Regular Adhan** (Dhuhr, Asr, Maghrib, Isha):
| Option | File |
|--------|------|
| Mishary Rashid Alafasy | `alafasy_regular.mp3` |
| Makkah — Sheikh Ali Mullah | `makkah_regular.mp3` |
| Madinah | `madinah_regular.mp3` |
| Default Sound | Device notification sound |
| Silent | No sound |

**Fajr Adhan** (separate selection):
| Option | File |
|--------|------|
| Mishary Rashid Alafasy (Fajr) | `alafasy_fajr.mp3` |
| Makkah — Sheikh Ali Mullah (Fajr) | `makkah_fajr.mp3` |
| Default Sound | Device notification sound |
| Silent | No sound |

Adhan preview available in settings — play/stop button for the selected sound.

### Offline PWA Support
- Installs on computers and phones, see [Desktop App](#desktop-app)
- Service worker with Workbox precaches app shell (JS, CSS, HTML, fonts)
- The small pictures on the other pages are kept for offline use too
- Sky card scenes are kept after the page has settled, only the ones that fit the screen, and not when data saver is on
- Adhan audio files cached at runtime (CacheFirst, 1-year expiry) for fast initial load
- Works fully offline — all prayer calculations are client-side
- Auto-updates when new version is deployed

### Multilingual Support (i18n)
- **English**, **Bengali (বাংলা)**, and **Arabic (العربية)** fully supported
- Automatic RTL layout for Arabic
- Localized date formatting using `toLocaleDateString()` — dates display in the selected language
- All UI elements, prayer names, duas, occasion greetings, daily verses, and settings translated
- Language can be switched from Settings

### Design
- Light, dark or the same as the device
- The prayer happening now takes its colours from the sky card
- Emerald for actions, gold for Hijri dates, a quiet geometric pattern behind the page
- Fonts, all bundled: Manrope (English), Noto Sans Bengali, Noto Sans Arabic, Amiri and Noto Naskh Arabic
- Follows the device's reduced motion setting

![Falah at night in dark mode](public/screens/desktop-dark.webp)

---

## Desktop App

Falah installs from the browser as a desktop app (PWA). There is no setup file to download.

| Browser | How to install |
|---------|----------------|
| Chrome, Edge, Brave | Open [falah-dev.vercel.app](https://falah-dev.vercel.app) and press **Install the app** in the side menu or in Settings. The install icon in the address bar does the same |
| Safari (macOS Sonoma or later) | **File → Add to Dock** |

- Opens in its own window, with its own icon in the Start menu, taskbar or Dock
- Works offline after the first visit
- Right-click the icon for shortcuts to Qibla, Fasting, Duas and Monthly times (Chrome and Edge)
- Updates by itself when a new version is out
- Reminders and adhan play while Falah is open. For reminders when it is closed, use the Android app
- To remove it, open the window's **⋮** menu and choose **Uninstall Falah**

On a phone, Chrome's **Add to Home screen** and Safari's **Share → Add to Home Screen** work the same way.

---

## Android App (Capacitor)

The web app is wrapped with **Capacitor 7** to produce a native Android APK — no separate codebase, same React UI.

### Android Permissions
| Permission | Purpose |
|-----------|---------|
| `POST_NOTIFICATIONS` | Show prayer time notifications |
| `SCHEDULE_EXACT_ALARM` | Fire notifications at exact prayer times |
| `USE_EXACT_ALARM` | Android 14+ exact alarm support |
| `VIBRATE` | Vibrate on notification |
| `WAKE_LOCK` | Ensure notifications fire when screen is off |
| `RECEIVE_BOOT_COMPLETED` | Reschedule notifications after device restart |

### Download & Install

1. **Download the APK**: Click the download badge at the top of this page, or go to the [Releases page](https://github.com/Saimon8420/islamic-prayer-times/releases)
2. **Enable "Install from unknown sources"** in your Android settings if prompted
3. **Open the downloaded APK** and tap Install
4. **Grant location permission** when the app asks — required for accurate prayer times
5. **Enable notifications** in Settings within the app

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| UI Framework | React 19 |
| Language | TypeScript 5.9 |
| Build Tool | Vite 7 |
| Styling | Tailwind CSS 3 |
| State Management | Zustand 5 (with persist) |
| Prayer Calculations | Adhan 4 |
| Islamic Calendar | hijri-converter |
| Date Utilities | date-fns 4 |
| Icons | lucide-react |
| UI Components | Radix UI (headless) |
| PWA | vite-plugin-pwa (Workbox) |
| Native Wrapper | Capacitor 7 |
| Notifications | @capacitor/local-notifications |
| CI/CD | GitHub Actions |

## Key Libraries

### Adhan
Prayer time calculations are powered by [Adhan](https://github.com/batoulapps/adhan-js), an open-source library for calculating Islamic prayer times. Adhan provides:
- High precision prayer time calculations
- Support for multiple calculation methods
- Qibla direction calculation
- Madhab-specific Asr calculations

### hijri-converter
Hijri calendar conversions are powered by [hijri-converter](https://github.com/AliYmn/hijri-converter), providing accurate conversions between Gregorian and Hijri (Islamic) calendar dates.

## Calculation Methods Supported

| Method | Organization |
|--------|-------------|
| Muslim World League | International |
| Egyptian | Egyptian General Authority of Survey |
| Karachi | University of Islamic Sciences, Karachi |
| Umm Al-Qura | Umm Al-Qura University, Makkah |
| Dubai | Dubai |
| Moonsighting Committee | Moonsighting Committee Worldwide |
| ISNA | Islamic Society of North America |
| Kuwait | Kuwait |
| Qatar | Qatar |
| Singapore | Majlis Ugama Islam Singapura |
| Turkey | Diyanet Isleri Baskanligi |
| Tehran | Institute of Geophysics, University of Tehran |

## Madhab Options

For Asr prayer calculation:
- **Shafi (Standard)** - Used by Shafi'i, Maliki, and Hanbali schools
- **Hanafi** - Used by the Hanafi school

---

## Getting Started

### Prerequisites
- Node.js 18 or higher
- npm

### Installation

```bash
# Clone the repository
git clone https://github.com/Saimon8420/islamic-prayer-times.git

# Navigate to project directory
cd islamic-prayer-times

# Install dependencies
npm install

# Start development server
npm run dev
```

### Build for Production

```bash
npm run build       # app only, used for Android
npm run build:web   # app, a page per address and the sitemap, used on Vercel
```

The built files will be in the `dist` directory.

### Redraw the Pictures

```bash
npm run gen:scenes
```

The pictures are drawn by code in `scripts/scenes/`. This writes the sky card scenes to `src/assets/scenes/` with their sky colours in `src/redesign/skies.json`, the small pictures to `src/assets/pics/`, and the city landmarks to `src/redesign/cities.json`. The output is part of the repo, so run it only after changing a drawing.

### Build Android APK Locally

```bash
# Build web + sync + assemble debug APK
npm run build:apk
```

Requires Android SDK and JDK 21. The APK will be at `android/app/build/outputs/apk/debug/app-debug.apk`. (GitHub Releases carry the signed release APK, named `islamic-prayer-times.apk`. A debug APK built here can't install over it.)

### Other Capacitor Commands

```bash
# Sync web assets to Android project
npm run cap:sync

# Open Android project in Android Studio
npm run cap:open
```

### Adding Adhan Sound Files

Place MP3 files in both `public/audio/adhan/` (for web) and `android/app/src/main/res/raw/` (for Android native notifications):

```
public/audio/adhan/
  alafasy_regular.mp3
  alafasy_fajr.mp3
  makkah_regular.mp3
  makkah_fajr.mp3
  madinah_regular.mp3

android/app/src/main/res/raw/
  alafasy_regular.mp3
  alafasy_fajr.mp3
  makkah_regular.mp3
  makkah_fajr.mp3
  madinah_regular.mp3
```

Android notification sound names use the filename without extension (e.g., `alafasy_regular`). If a file is missing, the app falls back to the device default notification sound.

---

## Automated APK Builds (CI/CD)

The project includes a GitHub Actions workflow (`.github/workflows/build-apk.yml`) that:

1. **Triggers** on git tag push (`v*`) or manual dispatch
2. **Builds** the web app and syncs with Capacitor
3. **Assembles** a release APK with Gradle, signed with the permanent key kept in the repo's secrets, so new versions install over old ones (from 1.9.1 on)
4. **Uploads** the APK as a GitHub artifact
5. **Creates** a GitHub Release with the APK attached

To trigger a release:

```bash
git tag v1.9.1
git push origin v1.9.1
```

The "Download APK" badge at the top points to `releases/latest/download/islamic-prayer-times.apk`, so it **always serves the most recent release** — once a new tag's build publishes, the same link delivers the new APK with no edit needed.

---

## Project Structure

```
src/
  redesign/         App shell, routing, the sky card and one file per page in screens/
  assets/scenes/    Sky card scenes, made by npm run gen:scenes
  assets/pics/      Small pictures for the other pages, made by the same command
  components/       Shared parts (share window, location picker and others)
  hooks/            React hooks (useLocation, useTheme, useNotifications, useHijriDate, useInstall)
  i18n/             Internationalization (en, bn, ar translations & useTranslation hook)
  services/         Business logic (prayerService, hijriService, notificationService, platformService)
  store/            Zustand state management (persisted settings)
  data/             Static data (duas, daily/contextual verses, offline locations: bdLocations + cities)
  types/            TypeScript types
  utils/            Utility functions (time formatting, distance calc, cardinal directions)
  lib/              Shared utilities (cn class merger)
public/
  audio/adhan/      Offline adhan MP3 files (~11MB)
  og/               Share images, one per page
  screens/          Screenshots shown when installing, also used here
  pwa-*.png         App icons
scripts/            Scenes, icons, offline locations and the page per address build
docs/readme/        Pictures for this page
android/            Capacitor Android project
.github/workflows/  CI/CD for APK builds
```

## Usage

1. **Set Location**: On first visit, the app will prompt you to share your location. This is required for accurate prayer times and Qibla direction.
2. **View Prayer Times**: The main screen shows today's prayer times with the time left until the next one, fasting, tonight, the Qibla, the times to avoid prayer and the verse of the day.
3. **Share Prayer Times**: Tap Share on the sky card to open the preview, pick a background, then share the image via WhatsApp/Instagram, download the PNG, or copy as text.
4. **Fasting Times**: Navigate to the Fasting tab to see Sehri and Iftar times with countdown and White Days tracker.
5. **Qibla Direction**: Use the Qibla tab to find the direction to Makkah. For best results, hold your device flat.
6. **Hijri Calendar**: View the full Hijri calendar with occasion highlighting in the Hijri Calendar tab.
7. **Duas**: Browse 114 duas across 16 categories in the Duas tab.
8. **Monthly times**: Print or share a timetable for the month or for Ramadan.
9. **Settings**: Customize calculation method, madhab, theme, language, time format, Hijri adjustment, and notification/adhan preferences.

## Privacy

- All calculations are performed locally on your device
- Location data is stored only in your browser's local storage (web) or app storage (Android)
- No data is sent to external servers for calculations
- Location is used solely to calculate prayer times and Qibla direction
- No analytics, tracking, or third-party services

## Credits

### Libraries
- [Adhan](https://github.com/batoulapps/adhan-js) - Islamic prayer time calculations (MIT License)
- [hijri-converter](https://github.com/AliYmn/hijri-converter) - Hijri calendar conversions (MIT License)
- [Capacitor](https://capacitorjs.com/) - Native runtime for web apps (MIT License)
- [Zustand](https://github.com/pmndrs/zustand) - State management (MIT License)
- [date-fns](https://github.com/date-fns/date-fns) - Date utilities (MIT License)
- [Lucide React](https://github.com/lucide-icons/lucide) - Icons (ISC License)
- [Tailwind CSS](https://tailwindcss.com/) - Styling (MIT License)
- [Radix UI](https://www.radix-ui.com/) - UI primitives (MIT License)
- [vite-plugin-pwa](https://github.com/vite-pwa/vite-plugin-pwa) - PWA support (MIT License)

### Geocoding
- [OpenStreetMap Nominatim](https://nominatim.org/) - Reverse geocoding for location names

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- Thanks to the creators of Adhan for providing accurate prayer time calculations
- Thanks to the Islamic community for testing and feedback
- May Allah accept our efforts in serving the Muslim Ummah

---

**Bismillah** - In the name of Allah, the Most Gracious, the Most Merciful

*Built with love for the Muslim Ummah*
