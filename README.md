# Seasonal Helper Helper

Offline-first Progressive Web App (PWA) for seasonal delivery drivers to scan PAL stickers (`xxx-HIN`) with a phone camera and quickly find packages in their car.

## Features
- **On-Device Camera OCR (`tesseract.js`)**: Scans PAL stickers (`xxx-HIN`, recipient name, and address) directly in your phone browser—no backend or internet required once loaded.
- **Tap-to-Snap & Auto-Scan**: Frame the PAL sticker and tap to review/edit, or toggle **Auto-Scan** for rapid-fire loading with audio beep + vibration feedback.
- **Torch & Photo Upload Fallback**: Built-in flashlight toggle for dim trunks, plus photo upload and manual entry.
- **Fast HIN Numpad Search**: Big thumb-friendly 4-digit numpad and search bar that matches HIN (`yyyy`), full PAL (`xxx-HIN`), name, and address.
- **Interactive Vehicle Diagram**: Tap or drag a fuzzy movable circle on a 4-door sedan, seats-down car, or truck outline with open doors (or leave as `?` No Location).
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
