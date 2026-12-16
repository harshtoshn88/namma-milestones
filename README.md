# Namma Milestones

65 places you can get to from Bangalore, nearest first. For each one: how far it is, how to reach it, when to go and one thing worth knowing.

**Live site: https://harshtoshn88.github.io/namma-milestones/**

[![Namma Milestones: where to this weekend?](og.jpg)](https://harshtoshn88.github.io/namma-milestones/)

## What it does

- Every place sits at its milestone on a road out of the city, with an odometer that follows you as you scroll
- A map of all the places, with the driving route from Bangalore drawn for each one
- Filters for distance, mood and month, plus search and a "Surprise me" button
- Links to Google Maps (car or public transport), KSRTC, IRCTC, redBus and DriveU
- Day and night colours, on desktop and on a phone

## Change a place

Everything is in [`places.js`](places.js). Each place is one object. Edit its `story`, `fact`, `train`, `bus`, `tip` or `months`, push, and the site updates.

## Run it locally

There is no build step:

```sh
python -m http.server
```

Then open http://localhost:8000.

## Credits

- Photographs are from Wikimedia Commons. Each one is credited on the site, linked to its source and stays under its own licence.
- Road distances and routes were calculated with OSRM on OpenStreetMap data, © OpenStreetMap contributors (ODbL).
- The map uses Leaflet and OpenStreetMap tiles.

Distances are from Vidhana Soudha and drive times are estimates. Check timings, permits and closures before you set out.
