# Daylight

A beautiful, minimal sun tracker that displays real-time sunrise, sunset, and twilight information based on your location.

## Features

- **Real-time sun position** — Sun moves along an arc matching its actual position in the sky
- **Dynamic sky gradients** — Background colors shift based on time of day (night, twilight, sunrise/sunset, golden hour, day)
- **Comprehensive sun data** — Sunrise, sunset, solar noon, day length
- **Golden hour & twilight times** — Morning/evening golden hour, civil, nautical, and astronomical twilight
- **Auto-location** — Uses browser geolocation to get accurate times for your position
- **Minimalist landscape** — Layered mountain silhouettes
- **Responsive design** — Works on mobile through desktop

## Tech

- Zero dependencies (except SunCalc via CDN)
- No build step — pure HTML, CSS, JavaScript
- ~15KB total

## Usage

Open `index.html` in a browser, or run a local server:

```bash
python3 -m http.server 8000
# Visit http://localhost:8000
```

Allow location access when prompted for accurate sun times.

## Screenshots

The interface adapts to the current time of day with smooth gradient transitions between phases.

## Credits

- Sun calculations: [SunCalc](https://github.com/mourner/suncalc)
- Typography: [Playfair Display](https://fonts.google.com/specimen/Playfair+Display), [Inter](https://fonts.google.com/specimen/Inter)
- Reverse geocoding: [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/)
