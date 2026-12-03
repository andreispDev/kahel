# Kahel 🍊

A cute, offline notes + budgeting app built with Expo (React Native). There's no database and no account: everything is saved on the phone with AsyncStorage, and photos are copied into the app's own storage.

## Run it

```bash
npm install
npx expo start        # scan the QR code with Expo Go, or press a / i / w
```

Expo Go may not include every native module this app uses. If something fails to load there, make a development build: `npx expo run:android` (or `eas build --profile development`).

## Build an Android APK (free)

Builds run in Expo's cloud (EAS Build), so you don't need Android Studio. The free plan includes a limited number of builds per month.

1. Make a free account at https://expo.dev, then log in:
   ```
   npx eas-cli login
   ```
2. Build the APK (the first time it asks to create the project on Expo and an Android signing key; answer **Yes** to both):
   ```
   npx eas-cli build -p android --profile preview
   ```
3. When it finishes (about 10–20 min) you get a link and QR code. Open it on your phone, download the APK and install it (allow "install unknown apps" if asked).

For a new version, raise `version` and `android.versionCode` in `app.json`, then build again. Use `--profile production` to make a Play Store bundle (.aab) instead.

## Features

- **Home**: what's left this month, quick actions, buy-list progress, pinned notes, to-dos
- **Notes**: colored cards, pin, search, filters, photos from the gallery or camera (tap a photo to view it, long-press to remove it)
- **Buy lists**: set a budget (e.g. ₱2,500), add items with price × qty and a description. The total, the remaining amount, bought vs. to-buy and over-budget warnings all update on their own. A checkbox strikes out an item once it's bought.
- **Budget planner**: a monthly income, categories with planned amounts, an expense/income log, a month switcher, and a warning for money you haven't planned yet
- **Year plan** (Budget → Year plan): set your usual month once (income, deductions like SSS/PhilHealth/Pag-IBIG, savings, budget) and it fills all 12 months. You only change the months that are different, either with a different amount or a one-time item like a birthday gift. The year view adds up your take-home pay, the total of each deduction, savings, budget and free money for the whole year.
- **Tools**: Calculator, To-do, Split bill, Sale/discount calc, Savings goals, Countdown, Tally counter, Unit converter
- **Settings**: your name, currency (₱ $ € …), export a backup, reset

## Code map

- `src/app/`: screens (Expo Router)
- `src/store.tsx`: app state, auto-saved to AsyncStorage
- `src/ui.tsx`: shared components (Card, Button, Sheet, Checkbox…)
- `src/theme.ts`: orange palette, fonts (Fredoka + Nunito)
- `src/tools/`: the Tools tab
