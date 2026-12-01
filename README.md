# Document Expiry Reminder (GWU-HICT-2022-53)

An offline mobile app that keeps track of important documents (passport, ID card, driving license, insurance, certificates) and reminds the user before they expire.

## Features
- Home dashboard with Valid, Expiring Soon and Expired counts
- Add, edit and delete documents (name, category, issue date, expiry date)
- Automatic status: Valid, Expiring Soon (within 30 days) or Expired
- Local notifications before the expiry date (works offline)
- Reminder settings: turn reminders on or off, choose 1, 3, 7, 14 or 30 days before expiry
- All data stored on the phone using SQLite, no internet or account needed

## Tech stack
- React Native with Expo (SDK 58)
- React Navigation
- expo-sqlite
- expo-notifications
- @react-native-community/datetimepicker

## Project structure
- `App.js` navigation setup
- `src/db.js` SQLite database functions
- `src/notifications.js` reminder scheduling
- `src/utils.js` date and status helpers
- `src/screens/HomeScreen.js` dashboard and document list
- `src/screens/DocumentFormScreen.js` add and edit screen
- `src/screens/SettingsScreen.js` reminder settings

## Run the app
1. Install Node.js (LTS).
2. Run `npm install`.
3. Run `npx expo start`.
4. Open the app in an Android emulator (press `a`) or scan the QR code with Expo Go.