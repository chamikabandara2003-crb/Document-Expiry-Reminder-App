# Document Expiry Reminder (GWU-HICT-2022-53)

An offline mobile app (Expo / React Native) that keeps track of document expiry dates and sends local reminders before they expire.

## Features
- Home dashboard with Valid / Expiring Soon / Expired counts and filter tiles
- Add, edit and delete documents (name, category, issue date, expiry date)
- Scan a document photo (camera or gallery) to fill the issue and expiry dates automatically (OCR)
- Automatic status: Valid, Expiring Soon (within 30 days), Expired
- Local notifications at 9:00 AM, even when the phone is locked
- Reminder settings: on/off and 1 / 3 / 7 / 14 / 30 days before expiry
- Send test reminder button
- Local SQLite storage, no account needed

## Technologies
- Expo SDK 58, React Native
- React Navigation (native stack)
- expo-sqlite
- expo-notifications
- expo-image-picker and OCR.space API (document scan)
- @react-native-community/datetimepicker

## Run it
1. Install Node.js (LTS) from https://nodejs.org
2. In this folder:
   ```
   npm install
   npx expo start
   ```
3. Install **Expo Go** on your phone and scan the QR code shown in the terminal (phone and PC on the same Wi-Fi, or use `npx expo start --tunnel`).

## Notes
- The scan feature needs an internet connection. It uses the free OCR.space key in `src/config.js`.
- Always check the scanned dates before saving.
- iPhone allows up to 64 scheduled local notifications.
- Tested with Expo Go on iPhone.

## Structure
- `App.js` navigation
- `src/db.js` SQLite storage
- `src/notifications.js` reminder scheduling
- `src/ocr.js` photo picking and OCR request
- `src/dateParser.js` finds issue and expiry dates in the OCR text
- `src/config.js` OCR API key
- `src/utils.js` date and status helpers
- `src/screens/` Home, Add/Edit, Settings