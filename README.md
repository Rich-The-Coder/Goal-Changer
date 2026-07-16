# Together — Couples Accountability App

A mobile-friendly shared goals app for Richard and Alexis.

## Included
- Separate Richard and Alexis tabs and visual themes
- Goal checklist with categories and completion progress
- Personal notes for each profile
- Text-partner button using the phone's native SMS app
- Local storage fallback
- Optional real-time shared syncing through Firebase Firestore
- GitHub Pages-ready static files

## Run locally
Use a local web server (ES modules will not work reliably by double-clicking the HTML file):

```bash
python3 -m http.server 8000
```
Then open `http://localhost:8000`.

## Turn on live shared syncing
1. Create a Firebase project and add a Web App.
2. Create a Cloud Firestore database.
3. Copy your Firebase config into `firebase-config.js`.
4. In Firestore Rules, paste `firestore.rules` for initial testing.
5. Both people must enter the same room code in the app settings.

**Security:** the included Firestore rule is intentionally open for easy testing. Before sharing the URL publicly, add Firebase Authentication and restrict the room to the two authorized users.

## Deploy with GitHub Pages
1. Create a new GitHub repository.
2. Upload all files in this folder to the repository root.
3. Open **Settings → Pages**.
4. Choose **Deploy from a branch**, select `main` and `/root`, then save.
5. Open the Pages URL on both phones and add it to the home screen.

## Texting behavior
Web browsers cannot silently send an SMS. The app opens the phone's texting app with a prewritten completion message; the user taps Send.
