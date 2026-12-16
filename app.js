(() => {
  const places = window.PLACES;
  const ORIGIN = [12.97945, 77.59072];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const month = new Date().getMonth() + 1;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const BANDS = [
    { id: 'all', label: 'Any distance' },
    { id: 'b1', label: 'Under 100 km', color: '#e8702a', test: km => km < 100 },
    { id: 'b2', label: 'Day trip, 100 to 200 km', color: '#2e9b4f', test: km => km >= 100 && km <= 200 },
    { id: 'b3', label: 'Weekend, 200 to 350 km', color: '#f2b705', test: km => km > 200 && km <= 350 },
    { id: 'b4', label: 'Long weekend, 350 km and more', color: '#2563b0', test: km => km > 350 },
  ];
  const MOODS = [
    { id: 'all', label: 'Anything' },
    { id: 'hills', label: 'Hills and treks' },
    { id: 'water', label: 'Waterfalls and lakes' },
    { id: 'heritage', label: 'Temples and history' },
    { id: 'forts', label: 'Forts' },
    { id: 'wild', label: 'Wildlife and nature' },
    { id: 'station', label: 'Hill stations' },
    { id: 'coast', label: 'Beaches' },
  ];
  // Where the name alone would confuse Google Maps.
  const SEARCH_AS = {
    'bannerghatta': 'Bannerghatta Biological Park', 'ramanagara': 'Ramadevara Betta, Ramanagara',
    'kabini': 'Kabini, Karnataka', 'coorg': 'Madikeri', 'chikmagalur': 'Mullayanagiri',
    'wayanad': 'Edakkal Caves', 'tirupati': 'Tirumala Temple', 'st-marys-island': 'Malpe Beach',
    'bylakuppe': 'Namdroling Monastery', 'mysuru': 'Mysore Palace', 'murudeshwara': 'Murdeshwar Temple',
    'mekedatu': 'Sangama Mekedatu', 'br-hills': 'BR Hills Temple', 'bandipur': 'Bandipur Safari',
    'big-banyan-tree': 'Dodda Alada Mara', 'muthyala-maduvu': 'Muthyala Maduvu',
  };

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const bandOf = km => BANDS.slice(1).find(b => b.test(km));
  const byId = Object.fromEntries(places.map(p => [p.id, p]));

  function driveTime(p) {
    // Routing times assume empty roads, so pad them for traffic.
    let m = p.min * 1.3;
    if (m < 60) return `about ${Math.round(m / 5) * 5} min`;
    m = Math.round(m / 15) * 15;
    const h = Math.floor(m / 60), r = m % 60;
    return `about ${h} hr${r ? ` ${r} min` : ''}`;
  }
  function mapsUrl(p, mode) {
    const dest = SEARCH_AS[p.id] || `${p.name}, ${p.region}`;
    return 'https://www.google.com/maps/dir/?api=1&origin=Bengaluru&destination=' + encodeURIComponent(dest) + '&travelmode=' + mode;
  }
  function bearing(p) {
    const R = Math.PI / 180, a = ORIGIN[0] * R, b = p.lat * R, d = (p.lon - ORIGIN[1]) * R;
    const y = Math.sin(d) * Math.cos(b), x = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d);
    return (Math.atan2(y, x) / R + 360) % 360;
  }
  function srcset(url) {
    return url.includes('/960px-') ? `${url.replace('/960px-', '/500px-')} 500w, ${url} 960w` : '';
  }

  const icons = {
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11l1.600-4.400A2.400 2.400 0 0 1 8.900 5h6.200a2.400 2.400 0 0 1 2.300 1.600L19 11"/><rect x="3" y="11" width="18" height="6.500" rx="2.200"/><path d="M6 17.500V20M18 17.500V20M7 14.200h.010M17 14.200h.010"/></svg>',
    train: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="14.500" rx="3.500"/><path d="M5 10.500h14M8.500 14.200h.010M15.500 14.200h.010M8 17.500L6 21M16 17.500l2 3.500"/></svg>',
    bus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3.500" width="16" height="15" rx="3"/><path d="M4 11.500h16M9 3.500v8M15 3.500v8M7.800 15.200h.010M16.200 15.200h.010M7 18.500V21M17 18.500V21"/></svg>',
  };

  function stopHtml(p) {
    const b = bandOf(p.km), set = srcset(p.photo.url);
    const first = MONTHS[p.months[0] - 1], last = MONTHS[p.months[p.months.length - 1] - 1];
    const cells = MONTHS.map((m, i) => `<i class="${p.months.includes(i + 1) ? 'on' : ''}${i + 1 === month ? ' now' : ''}">${m[0]}</i>`).join('');
    return `<li class="stop" id="${p.id}" style="--c:${b.color}">
      <div class="marker"><div class="stone"><b>${p.km}</b><span>km</span></div></div>
      <article class="post">
        <figure class="photo">
          <img loading="lazy" src="${esc(p.photo.url)}" ${set ? `srcset="${esc(set)}" sizes="(max-width: 680px) 92vw, (max-width: 1100px) 80vw, 540px"` : ''} alt="${esc(p.name)}">
          <figcaption><a href="${esc(p.photo.page)}" target="_blank" rel="noopener">Photo: ${esc(p.photo.by)}, ${esc(p.photo.lic)}</a></figcaption>
        </figure>
        <div class="body">
          <h3>${esc(p.name)}</h3>
          <p class="sub"><span lang="kn">${esc(p.kn)}</span><span>${esc(p.region)}</span></p>
          <p class="story">${esc(p.story)}</p>
          <p class="fact"><b>Worth knowing</b>${esc(p.fact)}</p>
          <dl class="go">
            <div><dt>${icons.car}<span class="vh">By car</span></dt><dd><b>${p.km} km</b>, ${driveTime(p)} by car</dd></div>
            <div><dt>${icons.train}<span class="vh">By train</span></dt><dd>${esc(p.train)}</dd></div>
            <div><dt>${icons.bus}<span class="vh">By bus</span></dt><dd>${esc(p.bus)}</dd></div>
          </dl>
          <div class="when">
            <div class="months" aria-hidden="true">${cells}</div>
            <p><b>Best from ${first} to ${last}.</b> Give it ${esc(p.stay.toLowerCase())}.</p>
          </div>
          <p class="tip"><b>Tip:</b> ${esc(p.tip)}</p>
          <div class="actions">
            <a class="btn btn-solid" href="${mapsUrl(p, 'driving')}" target="_blank" rel="noopener">Directions</a>
            <a class="btn" href="${mapsUrl(p, 'transit')}" target="_blank" rel="noopener">Trains and buses</a>
            <a class="btn" href="https://www.driveu.in/" target="_blank" rel="noopener">Get a driver</a>
            <button class="btn" type="button" data-route="${p.id}">See the route</button>
            <button class="btn" type="button" data-share="${p.id}">Copy link</button>
          </div>
        </div>
      </article>
    </li>`;
  }

  const stops = $('stops');
  stops.innerHTML = places.map(stopHtml).join('');

  // Hero
  const hero = window.HERO;
  $('heroPhoto').src = hero.url;
  Object.assign($('heroCredit'), { href: hero.page, textContent: `Photo: ${hero.by}, ${hero.lic}` });
  $('signList').innerHTML = ['nandi-hills', 'mysuru', 'coorg', 'pondicherry', 'hampi', 'gokarna'].map(id => {
    const p = byId[id];
    return `<li><a href="#${id}" data-go="${id}">
      <svg viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${Math.round(bearing(p))}deg)"><path d="M12 2l8 9.500h-5V22H9V11.500H4z" fill="currentColor"/></svg>
      <span class="nm"><small lang="kn">${p.kn}</small><b>${p.name}</b></span>
      <span class="km">${p.km}</span></a></li>`;
  }).join('');

  // Filters
  const state = { band: 'all', mood: 'all', q: '', month: 0, view: 'road' };
  const chips = (list, key) => list.map(x =>
    `<button class="chip" type="button" data-${key}="${x.id}" aria-pressed="${x.id === 'all'}">${x.color ? `<i style="--c:${x.color}"></i>` : ''}${x.label}</button>`).join('');
  $('bands').innerHTML = chips(BANDS, 'band');
  $('moods').innerHTML = chips(MOODS, 'mood');
  $('month').insertAdjacentHTML('beforeend', MONTHS.map((m, i) => `<option value="${i + 1}">Good in ${m}</option>`).join(''));

  const haystack = Object.fromEntries(places.map(p => [p.id,
    [p.name, p.kn, p.region, p.story, p.fact, p.tip, MOODS.find(m => m.id === p.cat)?.label].join(' ').toLowerCase()]));

  function visible() {
    const q = state.q.trim().toLowerCase();
    return places.filter(p =>
      (state.band === 'all' || bandOf(p.km).id === state.band) &&
      (state.mood === 'all' || p.cat === state.mood) &&
      (!state.month || p.months.includes(state.month)) &&
      (!q || q.split(/\s+/).every(w => haystack[p.id].includes(w))));
  }

  function apply() {
    const show = new Set(visible().map(p => p.id));
    for (const li of stops.children) li.hidden = !show.has(li.id);
    const n = show.size;
    $('count').textContent = n === places.length ? `All ${n} places, nearest first` : `${n} ${n === 1 ? 'place' : 'places'}, nearest first`;
    $('count').hidden = n === 0;
    $('empty').hidden = n !== 0;
    $('empty').querySelector('p').textContent = state.month
      ? `Nothing with these filters is at its best in ${MONTHS[state.month - 1]}. Try another month.`
      : 'Nothing matches those filters.';
    stops.hidden = n === 0;
    drawMarkers();
    trackOdometer();
  }

  function press(attr, value) {
    document.querySelectorAll(`[data-${attr}]`).forEach(el => el.setAttribute('aria-pressed', String(el.dataset[attr] === value)));
  }
  $('bands').addEventListener('click', e => {
    const b = e.target.closest('[data-band]'); if (!b) return;
    state.band = b.dataset.band; press('band', state.band); apply();
  });
  $('moods').addEventListener('click', e => {
    const b = e.target.closest('[data-mood]'); if (!b) return;
    state.mood = b.dataset.mood; press('mood', state.mood); apply();
  });
  $('q').addEventListener('input', e => { state.q = e.target.value; apply(); });
  $('month').addEventListener('change', e => { state.month = +e.target.value; apply(); });
  function clearFilters() {
    Object.assign(state, { band: 'all', mood: 'all', q: '', month: 0 });
    $('q').value = ''; $('month').value = '0';
    press('band', 'all'); press('mood', 'all'); apply();
  }
  $('reset').addEventListener('click', clearFilters);

  function goTo(id) {
    const li = $(id); if (!li) return;
    if (li.hidden) clearFilters();
    setView('road');
    // Long jumps are instant: smooth-scrolling past fifty places takes forever.
    const far = Math.abs(li.getBoundingClientRect().top) > innerHeight * 3;
    li.scrollIntoView({ behavior: calm || far ? 'instant' : 'smooth', block: 'start' });
    if (far) setTimeout(() => li.scrollIntoView({ behavior: 'instant', block: 'start' }), 350);
    li.classList.add('flash');
    setTimeout(() => li.classList.remove('flash'), 1800);
    history.replaceState(null, '', '#' + id);
  }

  $('surprise').addEventListener('click', () => {
    const pool = visible(); const list = pool.length ? pool : places;
    goTo(list[Math.floor(Math.random() * list.length)].id);
  });

  document.addEventListener('click', async e => {
    const go = e.target.closest('[data-go]');
    if (go) { e.preventDefault(); goTo(go.dataset.go); return; }
    const route = e.target.closest('[data-route]');
    if (route) { showRoute(route.dataset.route); return; }
    const share = e.target.closest('[data-share]');
    if (share) {
      const url = location.origin + location.pathname + '#' + share.dataset.share;
      try { await navigator.clipboard.writeText(url); share.textContent = 'Link copied'; }
      catch { share.textContent = 'Copy it from the address bar'; history.replaceState(null, '', '#' + share.dataset.share); }
      setTimeout(() => { share.textContent = 'Copy link'; }, 2000);
    }
  });

  // Odometer
  const odo = $('odo');
  $('odoDigits').innerHTML = Array(3).fill(`<div class="reel"><div>${[...Array(10).keys()].map(n => `<span>${n}</span>`).join('')}</div></div>`).join('');
  const reels = [...document.querySelectorAll('.reel > div')];
  let current = null, ticking = false;
  function trackOdometer() {
    ticking = false;
    const line = innerHeight * .55;
    let best = null;
    if (state.view === 'road') {
      for (const li of stops.children) {
        if (li.hidden) continue;
        const r = li.getBoundingClientRect();
        if (r.top <= line && r.bottom > line * .55) best = li;
        if (r.top > line) break;
      }
      const box = stops.getBoundingClientRect();
      if (stops.hidden || box.bottom < line) best = null;
    }
    if (best !== current) {
      current?.classList.remove('here');
      current = best;
      if (best) {
        best.classList.add('here');
        const p = byId[best.id], s = String(p.km).padStart(3, '0');
        reels.forEach((el, i) => { el.style.transform = `translateY(-${s[i] * 10}%)`; });
        $('odoName').textContent = p.name;
      }
    }
    odo.classList.toggle('on', !!best);
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(trackOdometer); } }, { passive: true });
  addEventListener('resize', trackOdometer);

  // Theme
  $('theme').addEventListener('click', () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem('theme', t); } catch {}
    setTiles();
  });

  // Map
  let L = null, map = null, tiles = null, dots = null, routeLayer = null, loading = null, routeId = null;
  function loadLeaflet() {
    loading ||= new Promise((resolve, reject) => {
      const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css' });
      const js = Object.assign(document.createElement('script'), { src: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js' });
      js.onload = () => resolve(window.L);
      js.onerror = () => { loading = null; reject(new Error('Leaflet did not load')); };
      document.head.append(css, js);
    });
    return loading;
  }
  function setTiles() {
    if (!map || tiles) return;
    // Night colours are a CSS filter on these same tiles.
    tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 19,
    }).addTo(map);
  }
  async function ensureMap() {
    if (map) return true;
    try { L = await loadLeaflet(); } catch { $('mapError').hidden = false; return false; }
    if (map) return true;
    $('mapError').hidden = true;
    map = L.map('map', { minZoom: 6, maxZoom: 15, maxBounds: [[7.2, 70.5], [18.2, 83.5]], maxBoundsViscosity: 1, scrollWheelZoom: true });
    map.setView([12.8, 77.3], 7);
    setTiles();
    for (const km of [100, 200, 300]) {
      L.circle(ORIGIN, { radius: km * 1000, color: '#0b6b3a', weight: 1.2, dashArray: '5 7', fill: false, interactive: false }).addTo(map);
      L.marker([ORIGIN[0] - km / 157, ORIGIN[1] + km / 153], {
        interactive: false, keyboard: false,
        icon: L.divIcon({ className: 'ring-label', html: `${km} km`, iconSize: [48, 20] }),
      }).addTo(map);
    }
    L.circleMarker(ORIGIN, { radius: 8, color: '#fff', weight: 3, fillColor: '#0b6b3a', fillOpacity: 1 })
      .bindTooltip('Bengaluru', { permanent: true, direction: 'right', className: 'ring-label' }).addTo(map);
    dots = L.layerGroup().addTo(map);
    drawMarkers();
    return true;
  }
  function drawMarkers() {
    if (!dots || routeId) return;
    dots.clearLayers();
    for (const p of visible()) {
      L.circleMarker([p.lat, p.lon], { radius: 8, color: '#fff', weight: 2.5, fillColor: bandOf(p.km).color, fillOpacity: 1 })
        .bindPopup(`<div class="pop">
          <img src="${esc(p.photo.url.replace('/960px-', '/500px-'))}" alt="">
          <h4>${esc(p.name)}</h4>
          <p>${p.km} km, ${driveTime(p)} by car</p>
          <div class="actions">
            <button class="btn btn-solid" type="button" data-route="${p.id}">See the route</button>
            <button class="btn" type="button" data-read="${p.id}">Read about it</button>
          </div></div>`, { maxWidth: 260 })
        .addTo(dots);
    }
  }
  $('mapview').addEventListener('click', e => {
    const r = e.target.closest('[data-read]');
    if (r) { e.stopPropagation(); goTo(r.dataset.read); }
  }, true);

  async function setView(view) {
    state.view = view;
    press('view', view);
    $('road').hidden = view !== 'road';
    $('mapview').hidden = view !== 'map';
    trackOdometer();
    if (view === 'map' && await ensureMap()) map.invalidateSize();
  }
  document.querySelector('.views').addEventListener('click', e => {
    const b = e.target.closest('[data-view]'); if (!b) return;
    clearRoute();
    setView(b.dataset.view);
  });
  $('heroMap').addEventListener('click', () => {
    clearRoute();
    setView('map');
    $('controls').scrollIntoView({ behavior: calm ? 'instant' : 'smooth' });
  });

  function decode(str) {
    let i = 0, lat = 0, lon = 0; const out = [];
    const next = () => {
      let b, shift = 0, v = 0;
      do { b = str.charCodeAt(i++) - 63; v |= (b & 31) << shift; shift += 5; } while (b >= 32);
      return v & 1 ? ~(v >> 1) : v >> 1;
    };
    while (i < str.length) { lat += next(); lon += next(); out.push([lat / 1e5, lon / 1e5]); }
    return out;
  }
  function clearRoute() {
    routeId = null;
    routeLayer?.remove(); routeLayer = null;
    $('routeCard').hidden = true;
    if (map) { map.closePopup(); drawMarkers(); }
  }
  async function showRoute(id) {
    const p = byId[id];
    await setView('map');
    $('mapview').scrollIntoView({ behavior: 'instant', block: 'center' });
    if (!map) return;
    clearRoute();
    routeId = id;
    dots.clearLayers();
    map.invalidateSize();
    const pts = decode(p.poly);
    map.fitBounds(L.latLngBounds(pts), { animate: false, paddingTopLeft: [40, 50], paddingBottomRight: [40, innerWidth < 680 ? 210 : 70] });
    const line = L.polyline(pts, { color: '#e8702a', weight: 5, opacity: .95, lineCap: 'round', interactive: false, smoothFactor: 0 });
    const end = L.circleMarker([p.lat, p.lon], { radius: 9, color: '#fff', weight: 3, fillColor: bandOf(p.km).color, fillOpacity: 1 });
    routeLayer = L.layerGroup([line, end]).addTo(map);
    const path = line.getElement();
    if (path && !calm) {
      const len = path.getTotalLength();
      Object.assign(path.style, { strokeDasharray: len, strokeDashoffset: len });
      path.getBoundingClientRect();
      Object.assign(path.style, { transition: 'stroke-dashoffset 1.8s cubic-bezier(.4, 0, .2, 1)', strokeDashoffset: 0 });
      const done = () => Object.assign(path.style, { strokeDasharray: '', strokeDashoffset: '', transition: '' });
      setTimeout(done, 1900);
      map.once('zoomstart', done);
    }
    $('routeTitle').textContent = `Bengaluru to ${p.name}`;
    $('routeMeta').textContent = `${p.km} km, ${driveTime(p)} by car`;
    $('routeGo').href = mapsUrl(p, 'driving');
    $('routeRead').onclick = () => { clearRoute(); goTo(id); };
    $('routeCard').hidden = false;
  }
  $('routeClose').addEventListener('click', () => {
    clearRoute();
    map?.setView([12.8, 77.3], 7, { animate: false });
  });

  apply();
  if (location.hash && byId[location.hash.slice(1)]) requestAnimationFrame(() => goTo(location.hash.slice(1)));
})();
