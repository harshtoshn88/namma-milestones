# Namma Milestones

65 places you can get to from Bangalore. For each one: how to reach it, videos, where to stay, what visitors say, when it's open and a rating out of 5.

**Live site: https://harshtoshn88.github.io/namma-milestones/**

[![Namma Milestones: where to this weekend?](og.jpg)](https://harshtoshn88.github.io/namma-milestones/)

## What it does

- Every place sits at its milestone on a road out of the city, with an odometer that follows you as you scroll
- An English video, a Hindi video and a short reel for each place, plus a full-screen Reels mode
- Two nearby hotels or homestays per place, with the property's own website where it has one
- Google rating, visitor comments (paraphrased), opening hours with a live "Open now" label, and our own rating out of 5
- Weekend weather for each place, and when to leave for sunrise at the drive-up viewpoints
- A map of all the places, with the driving route from Bangalore drawn for each one
- Filters for distance, mood and month, sorting, search, saved places and a "Surprise me" button
- Day and night colours, on desktop and on a phone

## Change a place

The description of each place (`story`, `fact`, `train`, `bus`, `tip`, `months`) is in [`places.js`](places.js). Videos, stays, ratings, comments and opening hours are in [`extras.js`](extras.js), under the same id. Edit either file, push, and the site updates.

## Run it locally

There is no build step:

```sh
python -m http.server
```

Then open http://localhost:8000.

## Credits

- Photographs are from Wikimedia Commons. Each one is credited on the site, linked to its source and stays under its own licence.
- Road distances and routes were calculated with OSRM on OpenStreetMap data, © OpenStreetMap contributors (ODbL).
- The map uses Leaflet and OpenStreetMap tiles. Weather is from Open-Meteo.
- Ratings, opening hours and hotel picks were read from Google Maps on 16 December 2026. Visitor comments are paraphrased from Google reviews.
- Videos belong to their creators and play from YouTube.

Distances are from Vidhana Soudha and drive times are estimates. Check timings, prices, permits and closures before you set out.
