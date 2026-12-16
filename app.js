(() => {
  const places = window.PLACES;
  const X = window.EXTRAS || {};
  const CHECKED = window.EXTRAS_DATE || '';
  const ORIGIN = [12.97945, 77.59072];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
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
    { id: 'saved', label: 'Saved' },
    { id: 'hills', label: 'Hills and treks' },
    { id: 'water', label: 'Waterfalls and lakes' },
    { id: 'heritage', label: 'Temples and history' },
    { id: 'forts', label: 'Forts' },
    { id: 'wild', label: 'Wildlife and nature' },
    { id: 'station', label: 'Hill stations' },
    { id: 'coast', label: 'Beaches' },
  ];
  const SORTS = {
    near: { label: 'nearest first', cmp: (a, b) => a.km - b.km },
    rated: { label: 'top rated first', cmp: (a, b) => (X[b.id]?.score || 0) - (X[a.id]?.score || 0) || a.km - b.km },
    loved: { label: 'most reviewed first', cmp: (a, b) => (X[b.id]?.g.count || 0) - (X[a.id]?.g.count || 0) },
  };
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
  const enc = encodeURIComponent;
  const ext = 'target="_blank" rel="noopener"';
  const num = n => n.toLocaleString('en-IN');
  const short = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n);
  const stars = (v, cls = '') => `<span class="stars ${cls}" style="--r:${v}" aria-hidden="true"></span>`;
  const bandOf = km => BANDS.slice(1).find(b => b.test(km));
  const byId = Object.fromEntries(places.map(p => [p.id, p]));

  let saved = new Set();
  try { saved = new Set(JSON.parse(localStorage.getItem('saved') || '[]')); } catch {}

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
    return 'https://www.google.com/maps/dir/?api=1&origin=Bengaluru&destination=' + enc(dest) + '&travelmode=' + mode;
  }
  function bearing(p) {
    const R = Math.PI / 180, a = ORIGIN[0] * R, b = p.lat * R, d = (p.lon - ORIGIN[1]) * R;
    const y = Math.sin(d) * Math.cos(b), x = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d);
    return (Math.atan2(y, x) / R + 360) % 360;
  }
  function srcset(url) {
    return url.includes('/960px-') ? `${url.replace('/960px-', '/500px-')} 500w, ${url} 960w` : '';
  }

  // Opening hours, always worked out in Bangalore's time.
  function clock(m) {
    m = ((m % 1440) + 1440) % 1440;
    const h = Math.floor(m / 60), r = m % 60;
    return `${h % 12 || 12}${r ? ':' + String(r).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`;
  }
  function istNow() {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    const get = t => parts.find(x => x.type === t).value;
    return { day: DAYS.indexOf(get('weekday')), min: +get('hour') * 60 + +get('minute') };
  }
  function openState(week) {
    const now = istNow();
    for (const [a, b] of week[now.day]) {
      if (now.min >= a && now.min < b) return { open: true, text: a === 0 && b === 1440 ? 'Open 24 hours' : `Open now, till ${clock(b)}` };
    }
    for (let k = 0; k < 8; k++) {
      const d = (now.day + k) % 7;
      const next = week[d].find(([a]) => k > 0 || a > now.min);
      if (next) return { open: false, text: `Closed now, opens ${clock(next[0])}${k === 0 ? '' : k === 1 ? ' tomorrow' : ' on ' + DAYS[d]}` };
    }
    return { open: false, text: 'Closed' };
  }
  function paintNow() {
    document.querySelectorAll('[data-now]').forEach(el => {
      const s = openState(X[el.dataset.now].hours);
      el.textContent = s.text;
      el.classList.toggle('is-open', s.open);
    });
  }

  const icons = {
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11l1.600-4.400A2.400 2.400 0 0 1 8.900 5h6.200a2.400 2.400 0 0 1 2.300 1.600L19 11"/><rect x="3" y="11" width="18" height="6.500" rx="2.200"/><path d="M6 17.500V20M18 17.500V20M7 14.200h.010M17 14.200h.010"/></svg>',
    train: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="14.500" rx="3.500"/><path d="M5 10.500h14M8.500 14.200h.010M15.500 14.200h.010M8 17.500L6 21M16 17.500l2 3.500"/></svg>',
    bus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3.500" width="16" height="15" rx="3"/><path d="M4 11.500h16M9 3.500v8M15 3.500v8M7.800 15.200h.010M16.200 15.200h.010M7 18.500V21M17 18.500V21"/></svg>',
    bed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 19.500V5M3 15h18v4.500M21 15v-3.500a3 3 0 0 0-3-3h-7V15"/><circle cx="7" cy="10.500" r="2"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.500a8 8 0 0 1-11.600 7.100L4 20l1.400-4.600A8 8 0 1 1 21 11.500z"/><path d="M9 10h7M9 13.500h4.500"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.300S4.200 15.600 4.200 9.900A4.300 4.300 0 0 1 12 7.400a4.300 4.300 0 0 1 7.800 2.500c0 5.700-7.800 10.400-7.800 10.400z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  };

  function peek(p, x) {
    const v = x.videos.en || x.videos.hi || x.videos.short;
    const kinds = [x.videos.en && 'English', x.videos.hi && 'Hindi', x.videos.short && 'reel'].filter(Boolean).join(', ');
    const prices = x.stays.map(s => s.price).filter(Boolean);
    const stay = !x.stays.length ? 'Not available' : prices.length ? `from ₹${num(Math.min(...prices))}` : `${x.stays.length} ${x.stays.length > 1 ? 'picks' : 'pick'}`;
    return `<div class="peek">
      <button type="button" data-open="${p.id}" data-tab="watch">
        <span class="peek-pic">${v ? `<img loading="lazy" src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt="">` : ''}<i class="play"></i></span>
        <b>Videos</b><small>${kinds || 'Not available'}</small>
      </button>
      <button type="button" data-open="${p.id}" data-tab="stay">
        <span class="peek-pic">${icons.bed}</span>
        <b>Where to stay</b><small>${stay}</small>
      </button>
      <button type="button" data-open="${p.id}" data-tab="visitors">
        <span class="peek-pic">${icons.chat}</span>
        <b>Reviews</b><small>${x.g.rating.toFixed(1)} on Google (${short(x.g.count)})</small>
      </button>
    </div>`;
  }

  function stopHtml(p) {
    const b = bandOf(p.km), set = srcset(p.photo.url), x = X[p.id];
    const first = MONTHS[p.months[0] - 1], last = MONTHS[p.months[p.months.length - 1] - 1];
    const cells = MONTHS.map((m, i) => `<i class="${p.months.includes(i + 1) ? 'on' : ''}${i + 1 === month ? ' now' : ''}">${m[0]}</i>`).join('');
    return `<li class="stop" id="${p.id}" style="--c:${b.color}">
      <div class="marker"><div class="stone"><b>${p.km}</b><span>km</span></div></div>
      <article class="post">
        <figure class="photo">
          <img loading="lazy" src="${esc(p.photo.url)}" ${set ? `srcset="${esc(set)}" sizes="(max-width: 680px) 92vw, (max-width: 1100px) 80vw, 540px"` : ''} alt="${esc(p.name)}">
          <button class="save" type="button" data-save="${p.id}" aria-pressed="${saved.has(p.id)}" aria-label="Save ${esc(p.name)}">${icons.heart}</button>
          <figcaption><a href="${esc(p.photo.page)}" ${ext}>Photo: ${esc(p.photo.by)}, ${esc(p.photo.lic)}</a></figcaption>
        </figure>
        <div class="body">
          <h3>${esc(p.name)}</h3>
          <p class="sub"><span lang="kn">${esc(p.kn)}</span><span>${esc(p.region)}</span></p>
          ${x ? `<div class="rate">
            <button class="score" type="button" data-open="${p.id}" data-tab="take" aria-label="Our rating: ${x.score.toFixed(1)} out of 5. See why.">
              ${stars(x.score)}<b>${x.score.toFixed(1)}</b><span>/ 5</span>
            </button>
            ${x.hours && !x.nolive ? `<button class="open-chip" type="button" data-open="${p.id}" data-tab="timings" data-now="${p.id}"></button>` : ''}
          </div>` : ''}
          <p class="story">${esc(p.story)}</p>
          <p class="fact"><b>Worth knowing</b>${esc(p.fact)}</p>
          ${x ? peek(p, x) : ''}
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
            <a class="btn btn-solid" href="${mapsUrl(p, 'driving')}" ${ext}>Directions</a>
            <a class="btn" href="${mapsUrl(p, 'transit')}" ${ext}>Trains and buses</a>
            <a class="btn" href="https://www.driveu.in/" ${ext}>Get a driver</a>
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

  // Filters and sorting
  const state = { band: 'all', mood: 'all', q: '', month: 0, view: 'road', sort: 'near' };
  const ordered = list => [...list].sort(SORTS[state.sort].cmp);
  const chips = (list, key) => list.map(x =>
    `<button class="chip" type="button" data-${key}="${x.id}" aria-pressed="${x.id === 'all'}">${x.color ? `<i style="--c:${x.color}"></i>` : ''}${x.id === 'saved' ? icons.heart : ''}${x.label}</button>`).join('');
  $('bands').innerHTML = chips(BANDS, 'band');
  $('moods').innerHTML = chips(MOODS, 'mood');
  $('month').insertAdjacentHTML('beforeend', MONTHS.map((m, i) => `<option value="${i + 1}">Good in ${m}</option>`).join(''));

  const haystack = Object.fromEntries(places.map(p => [p.id,
    [p.name, p.kn, p.region, p.story, p.fact, p.tip, MOODS.find(m => m.id === p.cat)?.label,
      X[p.id]?.verdict, ...(X[p.id]?.loved || []), ...(X[p.id]?.stays || []).map(s => s.name)].join(' ').toLowerCase()]));

  function visible() {
    const q = state.q.trim().toLowerCase();
    return places.filter(p =>
      (state.band === 'all' || bandOf(p.km).id === state.band) &&
      (state.mood === 'all' || (state.mood === 'saved' ? saved.has(p.id) : p.cat === state.mood)) &&
      (!state.month || p.months.includes(state.month)) &&
      (!q || q.split(/\s+/).every(w => haystack[p.id].includes(w))));
  }

  function apply() {
    const show = new Set(visible().map(p => p.id));
    for (const li of stops.children) li.hidden = !show.has(li.id);
    const n = show.size;
    $('count').textContent = `${n === places.length ? `All ${n} places` : `${n} ${n === 1 ? 'place' : 'places'}`}, ${SORTS[state.sort].label}`;
    $('count').hidden = n === 0;
    $('empty').hidden = n !== 0;
    $('empty').querySelector('p').textContent = state.mood === 'saved' && !saved.size
      ? 'Nothing saved yet. Tap the heart on any photo and it will be waiting here.'
      : state.month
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
  $('sort').addEventListener('change', e => {
    state.sort = e.target.value;
    ordered(places).forEach(p => stops.append($(p.id)));
    apply();
  });
  function clearFilters() {
    Object.assign(state, { band: 'all', mood: 'all', q: '', month: 0 });
    $('q').value = ''; $('month').value = '0';
    press('band', 'all'); press('mood', 'all'); apply();
  }
  $('reset').addEventListener('click', clearFilters);

  function goTo(id) {
    const li = $(id); if (!li) return;
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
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

  // The place sheet
  const sheet = $('sheet');
  const TABS = [['take', 'Our take'], ['watch', 'Watch'], ['stay', 'Stay'], ['visitors', 'Visitors'], ['timings', 'Timings']];
  let sheetId = null, sheetTab = 'take';

  function videoCard(p, v, label, query) {
    if (!v) return `<div class="vid none"><b>${label}</b><p>Not available.</p><a class="btn" href="https://www.youtube.com/results?search_query=${enc(p.name + ' ' + query)}" ${ext}>Search YouTube</a></div>`;
    return `<figure class="vid">
      <button class="lite" type="button" data-yt="${v.id}" aria-label="Play: ${esc(v.title)}">
        <img loading="lazy" src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt=""><i class="play"></i>
      </button>
      <figcaption><b>${label}</b><span>${esc(v.title)}</span><small>${esc(v.by)}${v.views ? `, ${short(v.views)} views` : ''}</small></figcaption>
    </figure>`;
  }

  const PANELS = {
    take: (p, x) => `
      <div class="take-score"><b>${x.score.toFixed(1)}</b><div>${stars(x.score, 'lg')}<span>out of 5, our rating</span></div></div>
      <p class="verdict">${esc(x.verdict)}</p>
      <dl class="bars">${[['The view', x.s[0]], ['Things to do', x.s[2]], ['Easy to get to', x.s[1]], ['Google rating', x.g.rating]]
        .map(([k, v]) => `<div><dt>${k}</dt><dd><span class="bar"><i style="--v:${v / 5}"></i></span><b>${v.toFixed(1)}</b></dd></div>`).join('')}</dl>
      <div class="procon">
        <section><h4>What people love</h4><ul class="love">${x.loved.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>
        <section><h4>Know before you go</h4><ul class="mind">${x.watch.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>
      </div>
      <div class="weekend" id="weekend" hidden></div>
      <p class="fine">How we rate: the view and things to do count 30% each, the Google rating 25% and how easy it is to get to 15%. Apart from the Google rating, the scores are our opinion.</p>`,

    watch: (p, x) => `
      <div class="vids">${videoCard(p, x.videos.en, 'In English', 'travel guide')}${videoCard(p, x.videos.hi, 'In Hindi', 'vlog hindi')}</div>
      ${x.videos.short ? `<h4>Reel</h4>
      <div class="short">
        <button class="lite tall" type="button" data-yt="${x.videos.short.id}" aria-label="Play reel: ${esc(x.videos.short.title)}">
          <img loading="lazy" src="https://i.ytimg.com/vi/${x.videos.short.id}/hqdefault.jpg" alt=""><i class="play"></i>
        </button>
        <div>
          <p>${esc(x.videos.short.title)}</p>
          <small>${esc(x.videos.short.by)}</small>
          <button class="btn btn-solid" type="button" data-reels="${p.id}">Watch reels from every place</button>
        </div>
      </div>` : ''}
      <div class="links">
        <a class="btn" href="https://www.youtube.com/results?search_query=${enc(p.name + ' travel')}" ${ext}>More on YouTube</a>
        <a class="btn" href="https://www.instagram.com/explore/search/keyword/?q=${enc(p.name)}" ${ext}>More on Instagram</a>
      </div>`,

    stay: (p, x) => {
      if (!x.stays.length) return `
        <div class="nothing"><b>Not available</b><p>We couldn’t find a well-reviewed hotel or homestay close to ${esc(p.name)}. Most people do this one as a day trip.</p>
        <a class="btn" href="https://www.google.com/maps/search/${enc('hotels and homestays near ' + p.name)}" ${ext}>Look on Google Maps</a></div>`;
      return x.stays.map(s => {
        const term = `${s.name} ${p.name}`;
        const find = site => `https://www.google.com/search?q=${enc(term + ' ' + site)}`;
        const links = [
          ['MakeMyTrip', find('makemytrip')], ['Cleartrip', find('cleartrip')], ['Agoda', find('agoda')],
          ['Booking.com', `https://www.booking.com/searchresults.html?ss=${enc(term)}`], ['Google', find('hotel')],
          ['Map', `https://www.google.com/maps/search/?api=1&query=${enc(s.name + ', ' + (s.addr || p.name))}`],
        ].filter(([label]) => label !== s.webLabel);
        return `<article class="stay">
          <h4>${esc(s.name)}</h4>
          <p class="stay-meta">${stars(s.rating)}<b>${s.rating.toFixed(1)}</b><span>${num(s.count)} reviews</span></p>
          <ul class="stay-facts">
            ${s.type ? `<li>${esc(s.type)}</li>` : ''}
            <li>${s.km < 1 ? 'Under 1 km away' : `${Math.round(s.km)} km away`}</li>
            ${s.price ? `<li>about ₹${num(s.price)} a night</li>` : ''}
          </ul>
          ${s.web ? `<a class="btn btn-solid" href="${esc(s.web)}" ${ext}>${s.webLabel === 'Hotel website' ? 'Book on the hotel’s website' : `Open on ${esc(s.webLabel)}`}</a>` : ''}
          <div class="stay-links"><span>${s.web ? 'or find it on' : 'Find it on'}</span>${links.map(([label, href]) => `<a href="${href}" ${ext}>${label}</a>`).join('')}</div>
        </article>`;
      }).join('') + `<p class="fine">Picked from Google Maps on ${CHECKED}, by rating and number of reviews. Prices move with your dates.</p>`;
    },

    visitors: (p, x) => {
      const d = x.g.dist, tot = d.reduce((a, b) => a + b, 0);
      return `
      <div class="take-score"><b>${x.g.rating.toFixed(1)}</b><div>${stars(x.g.rating, 'lg')}<span>${num(x.g.count)} reviews on Google</span></div></div>
      ${tot ? `<dl class="bars dist">${d.map((n, i) => `<div><dt>${5 - i} ${i === 4 ? 'star' : 'stars'}</dt><dd><span class="bar"><i style="--v:${n / tot}"></i></span><b>${Math.round(100 * n / tot)}%</b></dd></div>`).join('')}</dl>` : ''}
      ${x.g.topics.length ? `<h4>What they mention most</h4><ul class="topics">${x.g.topics.map(([t, n]) => `<li>${esc(t)}<small>${short(n)}</small></li>`).join('')}</ul>` : ''}
      <h4>From people who went</h4>
      <ul class="says">${x.says.map(c => `<li><p>${esc(c.t)}</p><footer>${stars(c.s, 'sm')}<span>Google review, ${esc(c.w)}</span></footer></li>`).join('')}</ul>
      <p class="fine">Comments are paraphrased from Google reviews of ${esc(x.g.name)}.</p>
      <a class="btn" href="${esc(x.g.url)}" ${ext}>Read the reviews on Google Maps</a>`;
    },

    timings: (p, x) => {
      const note = x.note ? `<p class="note">${esc(x.note)}</p>` : '';
      if (!x.hours) return `
        <div class="nothing"><b>No fixed hours listed</b><p>Google doesn’t show opening hours for ${esc(x.g.name)}. Plan to be there in daylight.</p></div>${note}
        <a class="btn" href="${esc(x.g.url)}" ${ext}>Check on Google Maps</a>`;
      const now = istNow(), st = openState(x.hours);
      return `
        ${x.nolive ? '' : `<p class="status${st.open ? ' is-open' : ''}">${st.text}</p>`}
        <table class="hours"><tbody>${[1, 2, 3, 4, 5, 6, 0].map(d => `<tr${d === now.day ? ' class="today"' : ''}>
          <th scope="row">${DAYS[d]}${d === now.day ? '<small>today</small>' : ''}</th>
          <td>${x.hours[d].length ? x.hours[d].map(([a, b]) => a === 0 && b === 1440 ? 'Open 24 hours' : `${clock(a)} to ${clock(b)}`).join('<br>') : 'Closed'}</td></tr>`).join('')}</tbody></table>
        ${note}
        <p class="fine">As listed on Google Maps for ${esc(x.g.name)} on ${CHECKED}. Festival days can differ.</p>
        <a class="btn" href="${esc(x.g.url)}" ${ext}>Check on Google Maps</a>`;
    },
  };

  // Places where you can drive right up to the view. Everywhere else there is a climb to allow for.
  const DRIVE_UP = new Set(['nandi-hills', 'hesaraghatta', 'manchanabele', 'devarayanadurga']);
  const forecasts = {};
  async function loadWeekend(p) {
    const box = $('weekend');
    try {
      forecasts[p.id] ||= fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise&timezone=Asia%2FKolkata&forecast_days=8`)
        .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
      const d = (await forecasts[p.id]).daily;
      if (!box.isConnected || sheetId !== p.id) return;
      const i = d.time.findIndex(t => new Date(t + 'T12:00:00Z').getUTCDay() === 6);
      if (i < 0 || d.temperature_2m_max[i] == null) return;
      const [h, m] = d.sunrise[i].slice(11, 16).split(':').map(Number);
      const drive = p.min * 1.3;
      const leave = Math.floor((h * 60 + m - drive - 20) / 5) * 5;
      const rain = d.precipitation_probability_max[i];
      const dawn = `Sunrise is at ${clock(h * 60 + m)}.`;
      const sun = i < 1 || drive > 240 ? ''
        : DRIVE_UP.has(p.id) ? `<p>${dawn} To be there for it, leave Bengaluru by <b>${clock(leave)}</b>.</p>`
        : ['hills', 'forts'].includes(p.cat) ? `<p>${dawn} If you want it from the top, leave time for the climb as well as the drive.</p>` : '';
      box.innerHTML = `<h4>${i === 0 ? 'Today' : 'This Saturday'} at ${esc(p.name)}</h4>
        <p><b>${Math.round(d.temperature_2m_max[i])}°</b> by day, <b>${Math.round(d.temperature_2m_min[i])}°</b> at night${rain != null ? `, ${rain}% chance of rain` : ''}.</p>
        ${sun}
        <small>Forecast from <a href="https://open-meteo.com/" ${ext}>Open-Meteo</a></small>`;
      box.hidden = false;
    } catch { delete forecasts[p.id]; }
  }

  function renderPanel() {
    const p = byId[sheetId], panel = $('sheetPanel');
    for (const t of $('sheetTabs').children) {
      const on = t.dataset.sheettab === sheetTab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    panel.setAttribute('aria-labelledby', 'tab-' + sheetTab);
    panel.innerHTML = PANELS[sheetTab](p, X[p.id]);
    panel.scrollTop = 0;
    if (sheetTab === 'take') loadWeekend(p);
  }
  function renderSheet() {
    const p = byId[sheetId];
    Object.assign($('sheetPhoto'), { src: p.photo.url, alt: p.name });
    $('sheetTitle').textContent = p.name;
    $('sheetKm').textContent = `${p.km} km from Bengaluru, ${driveTime(p)} by car`;
    $('sheetGo').href = mapsUrl(p, 'driving');
    $('sheetShare').href = 'https://wa.me/?text=' + enc(`${p.name}, ${p.km} km from Bangalore, rated ${X[p.id].score.toFixed(1)}/5\n${location.origin + location.pathname}#${p.id}`);
    $('sheetTabs').innerHTML = TABS.map(([k, label]) => `<button type="button" role="tab" id="tab-${k}" aria-controls="sheetPanel" data-sheettab="${k}">${label}</button>`).join('');
    renderPanel();
  }
  function openSheet(id, tab = 'take') {
    if (!X[id]) return;
    if (reelsDlg.open) reelsDlg.close();
    sheetId = id; sheetTab = tab;
    if (!sheet.open) sheet.showModal();
    renderSheet();
    history.replaceState(null, '', '#' + id);
  }
  function step(dir) {
    let pool = ordered(visible());
    if (!pool.some(p => p.id === sheetId)) pool = ordered(places);
    const i = pool.findIndex(p => p.id === sheetId);
    sheetId = pool[(i + dir + pool.length) % pool.length].id;
    renderSheet();
    history.replaceState(null, '', '#' + sheetId);
  }
  $('sheetPrev').addEventListener('click', () => step(-1));
  $('sheetNext').addEventListener('click', () => step(1));
  $('sheetTabs').addEventListener('click', e => {
    const t = e.target.closest('[data-sheettab]'); if (!t) return;
    sheetTab = t.dataset.sheettab; renderPanel();
  });
  $('sheetTabs').addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const i = TABS.findIndex(t => t[0] === sheetTab);
    sheetTab = TABS[(i + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length][0];
    renderPanel();
    $('tab-' + sheetTab).focus();
  });
  // Emptying the panel also stops any video that is playing.
  sheet.addEventListener('close', () => { $('sheetPanel').innerHTML = ''; });
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });

  function playInline(btn) {
    // One video at a time: put any player that is running back to its thumbnail.
    $('sheetPanel').querySelectorAll('iframe.frame').forEach(old => old.replaceWith(old.playButton));
    const f = document.createElement('iframe');
    f.playButton = btn;
    f.src = `https://www.youtube-nocookie.com/embed/${btn.dataset.yt}?autoplay=1&playsinline=1&rel=0`;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.title = btn.getAttribute('aria-label');
    f.className = btn.classList.contains('tall') ? 'frame tall' : 'frame';
    btn.replaceWith(f);
  }

  // Reels
  const reelsDlg = $('reels'), track = $('reelsTrack');
  let watcher = null, muted = true;
  const tell = (f, func) => f.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), 'https://www.youtube-nocookie.com');
  function mountReel(slide) {
    const phone = slide.querySelector('.phone');
    if (phone.querySelector('iframe')) return;
    const id = slide.dataset.yt;
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&playsinline=1&rel=0&controls=0&enablejsapi=1&origin=${enc(location.origin)}`;
    f.allow = 'autoplay; encrypted-media; picture-in-picture';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.title = `Reel from ${byId[slide.dataset.id].name}`;
    f.tabIndex = -1;
    f.addEventListener('load', () => { if (!muted) setTimeout(() => tell(f, 'unMute'), 700); });
    phone.querySelector('img').after(f);
  }
  const soundLabel = () => muted ? 'Tap for sound' : 'Tap to mute';
  function openReels(startId) {
    let list = ordered(visible()).filter(p => X[p.id]?.videos.short);
    if (!list.length || (startId && !list.some(p => p.id === startId))) list = ordered(places).filter(p => X[p.id]?.videos.short);
    muted = true;
    track.innerHTML = list.map((p, i) => {
      const s = X[p.id].videos.short;
      return `<section class="slide" data-id="${p.id}" data-yt="${s.id}">
        <div class="phone">
          <img loading="lazy" src="https://i.ytimg.com/vi/${s.id}/hqdefault.jpg" alt="">
          <button class="tap" type="button" data-sound><span>${soundLabel()}</span></button>
        </div>
        <div class="slide-info">
          <small>${i + 1} of ${list.length}</small>
          <h3>${esc(p.name)}</h3>
          <p>${p.km} km from Bengaluru</p>
          <p class="slide-score">${stars(X[p.id].score)}<b>${X[p.id].score.toFixed(1)}</b></p>
          <p class="slide-by">Reel by ${esc(s.by)}</p>
          <button class="btn btn-solid" type="button" data-open="${p.id}" data-tab="take">See this place</button>
        </div>
      </section>`;
    }).join('');
    if (sheet.open) sheet.close();
    if (!reelsDlg.open) reelsDlg.showModal();
    const start = startId && [...track.children].find(s => s.dataset.id === startId);
    track.scrollTop = start ? start.offsetTop : 0;
    watcher?.disconnect();
    watcher = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.intersectionRatio >= .6) mountReel(e.target);
        else e.target.querySelector('iframe')?.remove();
      }
    }, { root: track, threshold: [0, .6] });
    [...track.children].forEach(s => watcher.observe(s));
  }
  reelsDlg.addEventListener('close', () => { watcher?.disconnect(); track.innerHTML = ''; });
  reelsDlg.addEventListener('click', e => {
    const nav = e.target.closest('[data-reel]');
    if (nav) { track.scrollBy({ top: nav.dataset.reel * track.clientHeight, behavior: calm ? 'instant' : 'smooth' }); return; }
    const tap = e.target.closest('[data-sound]');
    if (!tap) return;
    muted = !muted;
    const f = tap.parentElement.querySelector('iframe');
    if (f) { tell(f, muted ? 'mute' : 'unMute'); tell(f, 'playVideo'); }
    track.querySelectorAll('.tap span').forEach(s => { s.textContent = soundLabel(); });
  });

  // One click handler for everything that is rendered from data.
  document.addEventListener('click', async e => {
    const hit = sel => e.target.closest(sel);
    let el;
    if ((el = hit('[data-close]'))) { el.closest('dialog').close(); return; }
    if ((el = hit('[data-open]'))) { openSheet(el.dataset.open, el.dataset.tab); return; }
    if ((el = hit('[data-reels]'))) { openReels(el.dataset.reels); return; }
    if ((el = hit('.lite[data-yt]'))) { playInline(el); return; }
    if ((el = hit('[data-go]'))) { e.preventDefault(); goTo(el.dataset.go); return; }
    if ((el = hit('[data-route]'))) { showRoute(el.dataset.route); return; }
    if ((el = hit('[data-save]'))) {
      const id = el.dataset.save;
      saved.has(id) ? saved.delete(id) : saved.add(id);
      el.setAttribute('aria-pressed', String(saved.has(id)));
      try { localStorage.setItem('saved', JSON.stringify([...saved])); } catch {}
      if (state.mood === 'saved') apply();
      return;
    }
    if ((el = hit('[data-share]'))) {
      const url = location.origin + location.pathname + '#' + el.dataset.share;
      try { await navigator.clipboard.writeText(url); el.textContent = 'Link copied'; }
      catch { el.textContent = 'Copy it from the address bar'; history.replaceState(null, '', '#' + el.dataset.share); }
      setTimeout(() => { el.textContent = 'Copy link'; }, 2000);
    }
  });

  // Odometer
  const odo = $('odo');
  $('odoDigits').innerHTML = Array(3).fill(`<div class="reel"><div>${[...Array(10).keys()].map(n => `<span>${n}</span>`).join('')}</div></div>`).join('');
  const digits = [...document.querySelectorAll('.reel > div')];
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
        digits.forEach((el, i) => { el.style.transform = `translateY(-${s[i] * 10}%)`; });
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
      const x = X[p.id];
      L.circleMarker([p.lat, p.lon], { radius: 8, color: '#fff', weight: 2.5, fillColor: bandOf(p.km).color, fillOpacity: 1 })
        .bindPopup(`<div class="pop">
          <img src="${esc(p.photo.url.replace('/960px-', '/500px-'))}" alt="">
          <h4>${esc(p.name)}</h4>
          <p>${p.km} km, ${driveTime(p)} by car</p>
          ${x ? `<div class="pop-score">${stars(x.score)}<b>${x.score.toFixed(1)}</b></div>` : ''}
          <div class="actions">
            <button class="btn btn-solid" type="button" data-open="${p.id}" data-tab="take">Videos, stays, reviews</button>
            <button class="btn" type="button" data-route="${p.id}">See the route</button>
          </div></div>`, { maxWidth: 260 })
        .addTo(dots);
    }
  }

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
    if (b.dataset.view === 'reels') { openReels(); return; }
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

  paintNow();
  setInterval(paintNow, 60e3);
  apply();
  const start = location.hash.slice(1);
  if (byId[start]) requestAnimationFrame(() => goTo(start));
  else if (start === 'reels') openReels();
})();
