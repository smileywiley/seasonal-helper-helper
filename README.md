# Car Tag Tracker (`xxx-yyyy`)

Offline-first Progressive Web App (PWA) for seasonal delivery drivers to scan daily `xxx-yyyy` package tags with a phone camera and quickly find packages in their car.

## Features
- **On-Device Camera OCR (`tesseract.js`)**: Scans daily stickers (`xxx-yyyy`, recipient name, and address) directly in your phone browser—no backend or internet required once loaded.
- **Tap-to-Snap & Auto-Scan**: Frame the tag and tap to review/edit, or toggle **Auto-Scan** for rapid-fire loading with audio beep + vibration feedback.
- **Torch & Photo Upload Fallback**: Built-in flashlight toggle for dim trunks, plus photo upload and manual entry.
- **Fast `yyyy` Numpad Search**: Big thumb-friendly 4-digit numpad and search bar that matches `yyyy`, `xxx-yyyy`, name, and address.
- **Car Zone Tagging**: Tag packages by `Front Seat`, `Back Left`, `Back Right`, `Trunk`, `Floor`, or `Other`.
- **Shift Management**: `In Car` / `Delivered` statuses, CSV export, and `Start New Day` shift archiving.
- **Dark & Light Mode**: High-contrast themes for night routes and bright daylight.

## Development
```bash
npm install
npm run dev
npm test
npm run build
```

## Deploying to GitHub Pages (for Phone Camera HTTPS)
1. In your GitHub repo settings, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Push to `main`—the workflow deploys automatically to `https://<username>.github.io/ups-car-tracker/`.
3. Open that URL on your phone and **Add to Home Screen** to install as an offline PWA.
