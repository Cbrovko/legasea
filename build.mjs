import { writeFileSync, mkdirSync, readdirSync, existsSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';

import {
  LANGS, C, ROOMS, RESIDENCES,
  BASE, BOOKING_BASE, INCLUDE_ORIGINAL_CLAIMS, AMENITIES
} from './content.mjs';

import { ROOM_DATA, ROOM_UI } from './i18n/rooms.mjs';

/* ── config ───────────────────────────────────────────────── */

const STRICT = process.argv.includes('--strict');
const BOOK = (l) => `${BOOKING_BASE}/${l}/`;
const RES_BOOK = (l) => `https://www.secure-hotel-booking.com/d-edge/Legasea-Cascais-Guesthouse/JI9T/${l}/DateSelection?_ga=2.3539824.1926892647.1676372952-1887236277.1676372952`;
const FALLBACK = '/assets/img/placeholder.svg';
const OG = '/assets/img/brand/og.png';
const OG_LOCALE = { en: 'en_GB', pt: 'pt_PT', fr: 'fr_FR', es: 'es_ES' };
const IMG_RE = /\.(webp|jpe?g|png|avif|svg)$/i;
const EXP_IMGS = ['01-surf.webp', '02-foot-bike.webp', '03-boat.webp', '04-food-wine.webp', '05-day-out.webp'];

/* ── sources ──────────────────────────────────────────────── */

const NEEDED = ['src/main.css', 'src/main.js', 'src/placeholder.svg'];
const absent = NEEDED.filter(f => !existsSync(f));

if (absent.length) {
  console.error('\n  Missing source file(s):\n');
  absent.forEach(f => console.error('    ' + f));
  console.error('\n  Create them before building.\n');
  process.exit(1);
}

const CSS = readFileSync('src/main.css', 'utf8');
const JS  = readFileSync('src/main.js', 'utf8');
const SVG = readFileSync('src/placeholder.svg', 'utf8');

const VER = (s) => createHash('sha1').update(s).digest('hex').slice(0, 8);
const CSS_VER = VER(CSS);
const JS_VER  = VER(JS);

/* ── helpers ──────────────────────────────────────────────── */

const ui = (l) => ROOM_UI[l] || ROOM_UI.en;
const roomData = (slug) => ROOM_DATA[slug] || null;
const amenKeys = () => INCLUDE_ORIGINAL_CLAIMS ? [...AMENITIES, 'breakfast'] : [...AMENITIES];

/* ── images ───────────────────────────────────────────────── */

const listImg = (dir) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter(f => IMG_RE.test(f))
        .filter(f => !/-mobile\.webp$/i.test(f))
        .sort()
        .map(f => `/${dir}/${f}`)
    : [];

const roomImgs = (slug) => listImg('assets/img/rooms').filter(p => p.includes(`/${slug}-`));
const resImgs  = (slug) => listImg('assets/img/residences').filter(p => p.includes(`/${slug}-`));
const houseImgs = () => listImg('assets/img/house').filter(p => !p.endsWith('placeholder.svg'));

const firstRoom  = (slug) => roomImgs(slug)[0] || FALLBACK;
const firstRes   = (slug) => resImgs(slug)[0] || FALLBACK;
const firstHouse = () => houseImgs()[0] || FALLBACK;

const mobileFor = (src) => {
  if (!src || !/\.webp$/i.test(src)) return '';
  const m = src.replace(/\.webp$/i, '-mobile.webp');
  return existsSync('.' + m) ? m : '';
};

/* ── partials ─────────────────────────────────────────────── */

const head = (l, path, og = OG) => `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${C[l].title}</title>
<meta name="description" content="${C[l].desc}">
<meta property="og:title" content="${C[l].title}">
<meta property="og:description" content="${C[l].desc}">
<meta property="og:image" content="${BASE}${og}">
<meta property="og:image:alt" content="${C[l].title}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Legasea">
<meta property="og:locale" content="${OG_LOCALE[l]}">
<link rel="icon" href="/assets/img/brand/favicon.png" sizes="512x512" type="image/png">
<link rel="apple-touch-icon" href="/assets/img/brand/favicon.png">
<meta name="theme-color" content="#002142">
<link rel="canonical" href="${BASE}/${l}${path}">
${LANGS.map(x => `<link rel="alternate" hreflang="${x}" href="${BASE}/${x}${path}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${BASE}/en${path}">
<link rel="stylesheet" href="/assets/css/main.css?v=${CSS_VER}">
<script>if('IntersectionObserver' in window)document.documentElement.classList.add('js-reveal');</script>
</head>
<body>`;

const bookCtas = (l, path, cls) => {
  const c = C[l];
  const resPath = path.startsWith('/private-residences');
  const dual = !resPath && !path.startsWith('/rooms');
  const out = [];

  if (resPath) {
    out.push(`<a class="btn-book ${cls}" href="${RES_BOOK(l)}">${c.book_res}</a>`);
  } else {
    out.push(`<a class="btn-book ${cls}" href="${BOOK(l)}">${dual ? c.book_room : c.book}</a>`);
    if (dual) out.push(`<a class="btn-book btn-ghost ${cls}" href="${RES_BOOK(l)}">${c.book_res}</a>`);
  }

  return out.join('\n    ');
};

const topbar = (l, path) => {
  const c = C[l];

  return `<header class="topbar">
  <div class="wrap">
    <a class="brand" href="/${l}/"><img src="/assets/img/brand/logo-navy.png" alt="Legasea" width="1280" height="720"></a>
    <nav class="nav" id="site-nav">
      <a href="/${l}/rooms/">${c.nav_rooms}</a>
      <a href="/${l}/private-residences/">${c.nav_res}</a>
      <a href="/${l}/gallery/">${c.nav_gallery}</a>
      <a href="/${l}/experiences/">${c.nav_exp}</a>
      <a href="/${l}/about/">${c.nav_about}</a>
      <a href="/${l}/contact/">${c.nav_contact}</a>
      <div class="nav-book">${bookCtas(l, path, '')}</div>
    </nav>
    <div class="lang">
      ${LANGS.map(x => `<a href="/${x}${path}"${x === l ? ' aria-current="page"' : ''}>${x.toUpperCase()}</a>`).join('')}
    </div>
    
    ${bookCtas(l, path, 'topbar-book')}
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Menu">
      <span></span><span></span><span></span>
    </button>
  </div>
</header>`;
};

const footer = (l) => {
  const c = C[l];
  return `<footer>
  <div class="wrap">
    <p class="foot-line">${c.foot_line}</p>
    <div class="foot-col">
      <h4>${c.foot_contact}</h4>
      <a href="mailto:reservas@legasea.pt">reservas@legasea.pt</a>
      <a href="tel:+351968485495">+351 968 485 495</a>
      <span>${c.contact_address_v}</span>
    </div>
    <div class="foot-col">
      <h4>${c.foot_explore}</h4>
      <a href="/${l}/rooms/">${c.nav_rooms}</a>
      <a href="/${l}/private-residences/">${c.nav_res}</a>
      <a href="/${l}/gallery/">${c.nav_gallery}</a>
      <a href="/${l}/experiences/">${c.nav_exp}</a>
    </div>
    <div class="foot-col">
      <h4>${c.foot_legal}</h4>
      <a href="/${l}/about/">${c.nav_about}</a>
      <a href="/${l}/faq/">${c.nav_faq}</a>
      <a href="/${l}/terms/">${c.nav_terms}</a>
      <a href="/${l}/contact/">${c.nav_contact}</a>
    </div>
  </div>
  <div class="wrap foot-mark">
    <img src="/assets/img/brand/mark-white.png" alt="Legasea" width="1280" height="720" loading="lazy">
  </div>
</footer>
<script src="/assets/js/main.js?v=${JS_VER}"></script>
</body>
</html>`;
};

const enquiryForm = (l) => {
  const c = C[l];
  return `<section class="enquire" id="enquire">
  <div class="wrap">
    <div class="enq-head">
      <span class="eyebrow">${c.contact_eyebrow}</span>
      <h2>${c.contact_h2}</h2>
      <p>${c.contact_p}</p>
    </div>
    <form class="enq-form" data-enquiry>
      <div class="row">
        <label>${c.form_name}<input type="text" name="name" required></label>
        <label>${c.form_email}<input type="email" name="email" required></label>
      </div>
      <label class="full">${c.form_msg}<textarea name="message" rows="4" required></textarea></label>
      <input class="hp" type="text" name="_gotcha" tabindex="-1" autocomplete="off">
      <button class="btn-book" type="submit">${c.form_send}</button>
      <p class="enq-ok" hidden>${c.form_ok}</p>
      <p class="enq-err" hidden>${c.form_err}</p>
    </form>
  </div>
</section>`;
};

const roomCards = (l) => {
  const c = C[l];
  const u = ui(l);
  return ROOMS.map(r => {
    const d = roomData(r.slug);
    if (!d) return '';
    const t = d.i18n[l] || d.i18n.en;
    return `<a class="room" href="/${l}/rooms/${r.slug}/">
    <img src="${firstRoom(r.slug)}" alt="${t.name}" loading="lazy">
    <div class="meta">
      <span class="cap">${d.cap} ${c.guests} · ${d.size} m²</span>
      <h3>${t.name}</h3>
      <p class="card-bed">${u.bed_short[d.beds] || ''}</p>
      <span class="go">${c.rooms_go}</span>
    </div>
  </a>`;
  }).join('\n');
};

const heroPicture = (src, alt) => {
  const m = mobileFor(src);
  return `<picture>
    ${m ? `<source media="(max-width:760px)" srcset="${m}">` : ''}
    <img src="${src}" alt="${alt}" fetchpriority="high">
  </picture>`;
};

/* ── pages ────────────────────────────────────────────────── */

const home = (l) => {
  const c = C[l];

  const house = houseImgs();
  const roomLeads = ROOMS.map(r => firstRoom(r.slug));
  const uniq = [...new Set([...house, ...roomLeads])].filter(v => v && !v.includes('placeholder'));

  const heroSrc  = uniq[0] || FALLBACK;
  const houseSrc = uniq[1] || '';
  const locSrc   = uniq[2] || uniq[1] || heroSrc;
  const hasSplit = !!houseSrc;

  const used = new Set([heroSrc, houseSrc, locSrc].filter(Boolean));
  const pool = [];

  for (const r of ROOMS) {
    const im = roomImgs(r.slug);
    const cand = im[1] || im[0];
    if (cand && !used.has(cand) && !pool.includes(cand)) pool.push(cand);
  }
  for (const u of uniq) {
    if (pool.length >= 4) break;
    if (!used.has(u) && !pool.includes(u)) pool.push(u);
  }
  const teaser = pool.slice(0, 4);

  const teaserHTML = teaser.length >= 2
    ? `<section style="padding-top:0">
  <div class="wrap"><div class="gallery reveal">${teaser.map(src => `<img src="${src}" alt="Legasea" loading="lazy">`).join('')}</div></div>
</section>`
    : '';

  return `${head(l, '/', heroSrc)}
${topbar(l, '/')}
<section class="hero">
  ${heroPicture(heroSrc, 'Legasea')}
  <div class="veil"></div>
  <div class="wrap">
    <span class="eyebrow">${c.hero_eyebrow}</span>
    <h1>${c.hero_h1}</h1>
    <p>${c.hero_p}</p>
    <div class="hero-ctas">
      <a class="btn-book" href="${BOOK(l)}">${c.book_room}</a>
      <a class="btn-book btn-ghost" href="${RES_BOOK(l)}">${c.book_res}</a>
    </div>
  </div>
</section>
<section id="house">
  <div class="wrap ${hasSplit ? 'split' : 'narrow'} reveal">
    ${hasSplit ? `<img src="${houseSrc}" alt="Legasea" loading="lazy" class="split-img">` : ''}
    <div>
      <span class="eyebrow">${c.house_eyebrow}</span>
      <h2>${c.house_h2}</h2>
      <p>${c.house_p}</p>
    </div>
  </div>
</section>
<section id="rooms">
  <div class="wrap">
    <div class="section-head reveal">
      <span class="eyebrow">${c.rooms_eyebrow}</span>
      <h2>${c.rooms_h2}</h2>
      <p>${c.rooms_p}</p>
    </div>
    <div class="rooms-grid reveal">${roomCards(l)}</div>
  </div>
</section>
${teaserHTML}
<section id="location">
  <div class="wrap split reveal">
    <div>
      <span class="eyebrow">${c.loc_eyebrow}</span>
      <h2>${c.loc_h2}</h2>
      <p>${c.loc_p}</p>
      <p>${c.soul_p}</p>
    </div>
    <figure class="split-media">
      <img src="${locSrc}" alt="Cascais" loading="lazy">
    </figure>
  </div>
</section>
<section class="dark" id="how">
  <div class="wrap">
    <div class="section-head reveal">
      <span class="eyebrow">${c.how_eyebrow}</span>
      <h2>${c.how_h2}</h2>
    </div>
    <div class="how-grid reveal">
      <div class="how-item"><h3>${c.how1_h}</h3><p>${c.how1_p}</p></div>
      <div class="how-item"><h3>${c.how2_h}</h3><p>${c.how2_p}</p></div>
      <div class="how-item"><h3>${c.how3_h}</h3><p>${c.how3_p}</p></div>
      <div class="how-item"><h3>${c.how4_h}</h3><p>${c.how4_p}</p></div>
    </div>
  </div>
</section>
${enquiryForm(l)}
${footer(l)}`;
};

const roomsIndex = (l) => {
  const c = C[l];
  return `${head(l, '/rooms/')}
${topbar(l, '/rooms/')}
<section class="page-hero">
  <div class="wrap">
    <span class="eyebrow">${c.rooms_page_eyebrow}</span>
    <h1>${c.rooms_page_h1}</h1>
    <p class="lead">${c.rooms_page_p}</p>
  </div>
</section>
<section>
  <div class="wrap"><div class="rooms-grid reveal">${roomCards(l)}</div></div>
</section>
${footer(l)}`;
};

const roomPage = (l, r) => {
  const c = C[l];
  const u = ui(l);
  const d = roomData(r.slug);
  if (!d) return '';

  const t = d.i18n[l] || d.i18n.en;
  const imgs = roomImgs(r.slug);
  const hero = imgs[0] || FALLBACK;
  const annexe = d.annexe || null;
  const isAnnexe = (src) => !!annexe && annexe.imgs.some(n => src.includes(`-${n}.`));
  const rest = imgs.slice(1).filter(src => !isAnnexe(src));
  const annexeImgs = annexe ? imgs.filter(isAnnexe) : [];

  const hasStory = Array.isArray(t.story) && t.story.length > 0;
  const storyHTML = hasStory
    ? `<section class="room-story">
  <div class="wrap narrow reveal">
    <span class="eyebrow">${u.story_eyebrow}</span>
    <h2>${t.story_title || t.name}</h2>
    ${t.story.map(p => `<p>${p}</p>`).join('\n    ')}
  </div>
</section>`
    : '';

  const pairs = [
    [c.fact_cap, d.cap + ' ' + c.guests],
    [u.size, d.size + ' m²'],
    [u.beds, u.bed[d.beds] || ''],
    [u.bath, u.bath_v],
    [c.fact_checkin, c.fact_checkin_v],
    [c.fact_pay, c.fact_pay_v]
  ];

  const factsHTML = pairs
    .map(p => `<div class="fact"><span>${p[0]}</span><span>${p[1]}</span></div>`)
    .join('');

  const amenHTML = amenKeys()
    .map(k => u.am[k] ? `<li class="amen-item">${u.am[k]}</li>` : '')
    .filter(Boolean)
    .join('');

  const commonText = INCLUDE_ORIGINAL_CLAIMS ? u.common_original : u.common_p;

  const gallery = rest.length
    ? `<section class="room-gallery">
  <div class="wrap"><div class="gallery">${rest.map(src => `<img src="${src}" alt="${t.name}" loading="lazy">`).join('')}</div></div>
</section>`
    : '';

  const ax = annexe ? (annexe.i18n[l] || annexe.i18n.en) : null;
  const annexeHTML = ax && annexeImgs.length
    ? `<section class="room-annexe">
  <div class="wrap">
    <div class="annexe-head reveal">
      <span class="eyebrow">${ax.eyebrow} · ${ax.name}</span>
      ${ax.title ? `<h2>${ax.title}</h2>` : ''}
      <a class="annexe-link" href="${BOOK(l)}">${ax.p}</a>
    </div>
    <div class="gallery">${annexeImgs.map(src => `<img src="${src}" alt="${ax.name}" loading="lazy">`).join('')}</div>
  </div>
</section>`
    : '';

  return `${head(l, `/rooms/${r.slug}/`, hero)}
${topbar(l, `/rooms/${r.slug}/`)}
<section class="room-hero">
  ${heroPicture(hero, t.name)}
  <div class="veil"></div>
  <div class="wrap">
    <span class="eyebrow">${c.room_eyebrow}</span>
    <h1>${t.name}</h1>
  </div>
</section>
${storyHTML}
<section class="room-body">
  <div class="wrap">
    <span class="eyebrow">${u.room_block}</span>
    <p class="room-lead">${t.copy}</p>
    <div class="room-facts">${factsHTML}</div>
    <a class="backlink" href="/${l}/rooms/">${c.backlink}</a>
  </div>
</section>
<section class="room-detail">
  <div class="wrap detail-grid">
    <div>
      <span class="eyebrow">${u.amenities_h}</span>
      <ul class="amen-grid">${amenHTML}</ul>
    </div>
    <div class="common-box">
      <span class="eyebrow">${u.common_h}</span>
      <p>${commonText}</p>
    </div>
  </div>
</section>
${gallery}
${annexeHTML}
<section class="room-cta">
  <div class="wrap reveal">
    <h2>${c.room_cta_h.replace('{room}', t.name)}</h2>
    <p>${c.room_cta_p}</p>
    <a class="btn-book" href="${BOOK(l)}">${c.room_cta_btn}</a>
  </div>
</section>
${footer(l)}`;
};

const galleryPage = (l) => {
  const c = C[l];

  let rooms = ROOMS.flatMap(r => {
    const d = roomData(r.slug);
    const nm = d ? (d.i18n[l] || d.i18n.en).name : r.slug;
    return roomImgs(r.slug).map(src => ({ src, alt: nm }));
  });
  let house = houseImgs().map(src => ({ src, alt: 'Legasea' }));

  if (!rooms.length) {
    rooms = ROOMS.map(r => {
      const d = roomData(r.slug);
      const nm = d ? (d.i18n[l] || d.i18n.en).name : r.slug;
      return { src: FALLBACK, alt: nm };
    });
  }
  if (!house.length) {
    house = [0, 1, 2].map(() => ({ src: FALLBACK, alt: 'Legasea' }));
  }

  const block = (title, items) => `<div class="gal-block reveal">
    <h2 class="gal-title">${title}</h2>
    <div class="gal-grid">${items.map(x => `<img src="${x.src}" alt="${x.alt}" loading="lazy">`).join('')}</div>
  </div>`;

  return `${head(l, '/gallery/', houseImgs()[0] || FALLBACK)}
${topbar(l, '/gallery/')}
<section class="page-hero">
  <div class="wrap">
    <span class="eyebrow">${c.gallery_eyebrow}</span>
    <h1>${c.gallery_h1}</h1>
    <p class="lead">${c.gallery_p}</p>
  </div>
</section>
<section>
  <div class="wrap">${block(c.gallery_rooms, rooms)}${block(c.gallery_house, house)}</div>
</section>
${footer(l)}`;
};

const residencesIndex = (l) => {
  const c = C[l];

  const cards = RESIDENCES.map(r => `<a class="res-card" href="/${l}/private-residences/${r.slug}/">
    <img src="${firstRes(r.slug)}" alt="${r.name}" loading="lazy">
    <div class="meta">
      <span class="cap">${r.guests} ${c.guests} · ${r.bedrooms} ${c.res_fact_bedrooms.toLowerCase()}</span>
      <h3>${r.name}</h3>
      <p>${r.i18n[l].tagline}</p>
      <span class="go">${c.res_go}</span>
    </div>
  </a>`).join('\n');

  return `${head(l, '/private-residences/', RESIDENCES[0] ? firstRes(RESIDENCES[0].slug) : FALLBACK)}
${topbar(l, '/private-residences/')}
<section class="page-hero">
  <div class="wrap">
    <span class="eyebrow">${c.res_eyebrow}</span>
    <h1>${c.res_heading}</h1>
    <p class="lead">${c.res_intro}</p>
  </div>
</section>
<section>
  <div class="wrap"><div class="res-grid reveal">${cards}</div></div>
</section>
${footer(l)}`;
};

const residencePage = (l, r) => {
  const c = C[l];
  const t = r.i18n[l];
  const imgs = resImgs(r.slug);
  const hero = imgs[0] || FALLBACK;
  const rest = imgs.slice(1);

  const gallery = rest.length
    ? `<section class="room-gallery">
  <div class="wrap"><div class="gallery">${rest.map(src => `<img src="${src}" alt="${r.name}" loading="lazy">`).join('')}</div></div>
</section>`
    : '';

  return `${head(l, `/private-residences/${r.slug}/`, hero)}
${topbar(l, `/private-residences/${r.slug}/`)}
<section class="room-hero">
  ${heroPicture(hero, r.name)}
  <div class="veil"></div>
  <div class="wrap">
    <span class="eyebrow">${c.res_eyebrow}</span>
    <h1>${r.name}</h1>
  </div>
</section>
<section class="room-body">
  <div class="wrap">
    <p class="room-lead">${t.body}</p>
    <p class="room-lead">${t.body2}</p>
    <div class="room-facts">
      <div class="fact"><span>${c.res_fact_guests}</span><span>${r.guests}</span></div>
      <div class="fact"><span>${c.res_fact_bedrooms}</span><span>${r.bedrooms}</span></div>
      <div class="fact"><span>${c.res_fact_bathrooms}</span><span>${r.bathrooms}</span></div>
      <div class="fact"><span>${c.res_fact_size}</span><span>${r.size} m²</span></div>
    </div>
    <div class="res-amenities">
      <h3>${c.res_amenities}</h3>
      <ul class="amen-grid">${t.amenities.map(a => `<li class="amen-item">${a}</li>`).join('')}</ul>
    </div>
    <div class="contact-block res-contact">
      <h3>${c.contact_bookings}</h3>
      <a href="mailto:reservas@legasea.pt">reservas@legasea.pt</a>
    </div>
    <a class="backlink" href="/${l}/private-residences/">${c.res_back}</a>
  </div>
</section>
${gallery}
${footer(l)}`;
};

const experiencesPage = (l) => {
  const c = C[l];
  const items = Array.isArray(c.exp_items) ? c.exp_items : [];
  const cta = c.exp_cta || c.nav_contact;

  const rows = items.map((x, i) => {
    const file = x.img || EXP_IMGS[i] || '';
    const src = file ? '/assets/img/experiences/' + file : '';
    const has = !!src && existsSync('.' + src);
    const cls = ['exp-row', has ? '' : 'solo', i % 2 ? 'rev' : ''].filter(Boolean).join(' ');
    const media = has
      ? `<figure class="exp-media"><img src="${src}" alt="${x.h}" loading="lazy"></figure>`
      : '';

    return `<div class="${cls} reveal">
      ${media}
      <div class="exp-copy">
        <h2>${x.h}</h2>
        <p>${x.p}</p>
        <a class="exp-link" href="/${l}/contact/">${cta}</a>
      </div>
    </div>`;
  }).join('\n');

  return `${head(l, '/experiences/')}
${topbar(l, '/experiences/')}
<section class="page-hero">
  <div class="wrap">
    <span class="eyebrow">${c.exp_eyebrow}</span>
    <h1>${c.exp_h1}</h1>
    <p class="lead">${c.exp_p}</p>
  </div>
</section>
<section class="exp-section">
  <div class="wrap"><div class="exp-list">
${rows}
  </div></div>
</section>
<section class="dark">
  <div class="wrap">
    <div class="section-head reveal">
      <span class="eyebrow">${c.exp_note_eyebrow}</span>
      <h2>${c.exp_note_h}</h2>
      <p>${c.exp_note}</p>
    </div>
  </div>
</section>
${footer(l)}`;
};

const aboutPage = (l) => {
  const c = C[l];
  return `${head(l, '/about/', firstHouse())}
${topbar(l, '/about/')}
<section class="page-hero">
  <div class="wrap">
    <span class="eyebrow">${c.about_eyebrow}</span>
    <h1>${c.about_h1}</h1>
  </div>
</section>
<section>
  <div class="wrap split reveal">
    <img src="${firstHouse()}" alt="Legasea" loading="lazy" class="split-img">
    <div>
      <p>${c.about_p1}</p>
      <p>${c.about_p2}</p>
    </div>
  </div>
</section>
${footer(l)}`;
};

const faqPage = (l) => {
  const c = C[l];
  return `${head(l, '/faq/')}
${topbar(l, '/faq/')}
<section class="page-hero">
  <div class="wrap">
    <span class="eyebrow">${c.faq_eyebrow}</span>
    <h1>${c.faq_h1}</h1>
    <p class="lead">${c.faq_p}</p>
  </div>
</section>
<section>
  <div class="wrap narrow">
    <div class="faq-list reveal">
      ${c.faq.map(x => `<details class="faq-item">
        <summary class="faq-q">${x.q}</summary>
        <p class="faq-a">${x.a}</p>
      </details>`).join('\n')}
    </div>
  </div>
</section>
${footer(l)}`;
};

const termsPage = (l) => {
  const c = C[l];
  return `${head(l, '/terms/')}
${topbar(l, '/terms/')}
<section class="page-hero">
  <div class="wrap">
    <span class="eyebrow">${c.terms_eyebrow}</span>
    <h1>${c.terms_h1}</h1>
  </div>
</section>
<section>
  <div class="wrap narrow">
    <div class="terms-list reveal">
      ${c.terms.map(x => `<div class="term-item">
        <h3>${x.h}</h3>
        <p>${x.p}</p>
      </div>`).join('\n')}
    </div>
  </div>
</section>
${footer(l)}`;
};

const contactPage = (l) => {
  const c = C[l];
  return `${head(l, '/contact/')}
${topbar(l, '/contact/')}
<section class="page-hero">
  <div class="wrap">
    <span class="eyebrow">${c.contact_page_eyebrow}</span>
    <h1>${c.contact_page_h1}</h1>
    <p class="lead">${c.contact_page_p}</p>
  </div>
</section>
<section>
  <div class="wrap">
    <div class="contact-grid reveal">
      <div class="contact-block">
        <h3>${c.contact_bookings}</h3>
        <a href="mailto:reservas@legasea.pt">reservas@legasea.pt</a>
      </div>
      <div class="contact-block">
        <h3>${c.contact_phone}</h3>
        <a href="tel:+351968485495">+351 968 485 495</a>
      </div>
      <div class="contact-block">
        <h3>${c.contact_address}</h3>
        <p>${c.contact_address_v}</p>
      </div>
    </div>
  </div>
</section>
${enquiryForm(l)}
${footer(l)}`;
};

/* ── write ────────────────────────────────────────────────── */

const written = [];

const write = (path, content) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  written.push(path);
};

write('assets/css/main.css', CSS);
write('assets/js/main.js', JS);
write('assets/img/placeholder.svg', SVG);

mkdirSync('assets/img/house', { recursive: true });
mkdirSync('assets/img/rooms', { recursive: true });
mkdirSync('assets/img/residences', { recursive: true });
mkdirSync('assets/img/experiences', { recursive: true });

for (const l of LANGS) {
  write(`${l}/index.html`, home(l));
  write(`${l}/rooms/index.html`, roomsIndex(l));
  for (const r of ROOMS) {
    write(`${l}/rooms/${r.slug}/index.html`, roomPage(l, r));
  }
  write(`${l}/gallery/index.html`, galleryPage(l));
  write(`${l}/private-residences/index.html`, residencesIndex(l));
  for (const r of RESIDENCES) {
    write(`${l}/private-residences/${r.slug}/index.html`, residencePage(l, r));
  }
  write(`${l}/experiences/index.html`, experiencesPage(l));
  write(`${l}/about/index.html`, aboutPage(l));
  write(`${l}/faq/index.html`, faqPage(l));
  write(`${l}/terms/index.html`, termsPage(l));
  write(`${l}/contact/index.html`, contactPage(l));
}

write('index.html', `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="refresh" content="0;url=/en/">
<link rel="canonical" href="/en/">
<link rel="icon" href="/assets/img/brand/favicon.png" sizes="512x512" type="image/png">
</head>
<body></body>
</html>`);

const urls = [];
for (const l of LANGS) {
  urls.push(
    `/${l}/`, `/${l}/rooms/`, `/${l}/gallery/`, `/${l}/private-residences/`,
    `/${l}/experiences/`, `/${l}/about/`, `/${l}/faq/`, `/${l}/terms/`, `/${l}/contact/`
  );
  for (const r of ROOMS) urls.push(`/${l}/rooms/${r.slug}/`);
  for (const r of RESIDENCES) urls.push(`/${l}/private-residences/${r.slug}/`);
}

write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${BASE}${u}</loc></url>`).join('\n')}
</urlset>`);

/* ── integrity ────────────────────────────────────────────── */

const htmlFiles = written.filter(f => f.endsWith('.html'));
const missing = new Set();
const undefineds = new Set();
const dupCss = new Set();
const dupJs = new Set();
const footFails = [];
const ogFails = [];
const assistFails = [];
const contentGaps = [];
const roomGaps = [];
const amGaps = [];

for (const f of htmlFiles) {
  const html = readFileSync(f, 'utf8');

  for (const m of html.matchAll(/(?:src|href|srcset)="(\/assets\/[^"]+)"/g)) {
    const p = m[1].split('?')[0].slice(1);
    if (!existsSync(p)) missing.add(`${m[1]}  ←  ${f}`);
  }

  if (/>\s*undefined\s*</.test(html)) undefineds.add(f);

  if (f !== 'index.html') {
    const cssCount = (html.match(/<link rel="stylesheet"/g) || []).length;
    const jsCount = (html.match(/<script src=/g) || []).length;
    if (cssCount !== 1) dupCss.add(`${f} (${cssCount})`);
    if (jsCount !== 1) dupJs.add(`${f} (${jsCount})`);
  }

  if (f !== 'index.html') {
    const footCount = (html.match(/<\/footer>/g) || []).length;
    if (footCount !== 1) footFails.push(`footer closed ${footCount}× in ${f}`);
    if (html.indexOf('foot-mark') > html.indexOf('</footer>')) footFails.push(`foot-mark outside <footer> in ${f}`);
  }
  const ogm = html.match(/<meta property="og:image" content="([^"]+)"/);
  if (ogm && ogm[1].endsWith('placeholder.svg')) ogFails.push(f);
  if (html.includes('assistencia@legasea.pt')) assistFails.push(f);
}

const KEYS = [
  'title', 'desc', 'book', 'book_room', 'book_res',
  'hero_eyebrow', 'hero_h1', 'hero_p',
  'house_eyebrow', 'house_h2', 'house_p',
  'rooms_eyebrow', 'rooms_h2', 'rooms_p', 'rooms_go', 'guests',
  'how_eyebrow', 'how_h2',
  'how1_h', 'how1_p', 'how2_h', 'how2_p',
  'how3_h', 'how3_p', 'how4_h', 'how4_p',
  'loc_eyebrow', 'loc_h2', 'loc_p', 'soul_p',
  'contact_eyebrow', 'contact_h2', 'contact_p',
  'foot_line', 'foot_contact', 'foot_explore', 'foot_legal',
  'room_eyebrow', 'fact_cap', 'fact_checkin', 'fact_pay',
  'fact_checkin_v', 'fact_pay_v', 'backlink',
  'room_cta_h', 'room_cta_p', 'room_cta_btn',
  'rooms_page_eyebrow', 'rooms_page_h1', 'rooms_page_p',
  'gallery_eyebrow', 'gallery_h1', 'gallery_p',
  'gallery_rooms', 'gallery_house',
  'res_eyebrow', 'res_heading', 'res_intro', 'res_go', 'res_back',
  'res_amenities', 'res_fact_guests', 'res_fact_bedrooms',
  'res_fact_bathrooms', 'res_fact_size',
  'exp_eyebrow', 'exp_h1', 'exp_p', 'exp_note',
  'exp_note_eyebrow', 'exp_note_h', 'exp_cta',
  'about_eyebrow', 'about_h1', 'about_p1', 'about_p2',
  'faq_eyebrow', 'faq_h1', 'faq_p',
  'terms_eyebrow', 'terms_h1',
  'contact_page_eyebrow', 'contact_page_h1', 'contact_page_p',
'contact_bookings', 'contact_assistance', 'contact_address', 'contact_address_v', 'contact_phone',
  'form_name', 'form_email', 'form_msg', 'form_send', 'form_ok', 'form_err'
];

for (const l of LANGS) {
  for (const k of KEYS) {
    if (!C[l][k]) contentGaps.push(`${l}.${k}`);
  }
  if (!Array.isArray(C[l].faq) || !C[l].faq.length) contentGaps.push(`${l}.faq`);
  if (!Array.isArray(C[l].terms) || !C[l].terms.length) contentGaps.push(`${l}.terms`);
  if (!Array.isArray(C[l].exp_items) || !C[l].exp_items.length) contentGaps.push(`${l}.exp_items`);
}

for (const r of ROOMS) {
  const d = roomData(r.slug);
  if (!d) { roomGaps.push(`${r.slug} — no ROOM_DATA`); continue; }
  if (!d.size) roomGaps.push(`${r.slug}.size`);
  if (!d.cap) roomGaps.push(`${r.slug}.cap`);
  if (!d.beds || !ui('en').bed[d.beds]) roomGaps.push(`${r.slug}.beds`);

  if (d.annexe) {
    const rimgs = roomImgs(r.slug);
    for (const n of d.annexe.imgs) {
      if (!rimgs.some(p => p.includes(`-${n}.`))) roomGaps.push(`${r.slug}.annexe.img${n}`);
    }
    for (const l of LANGS) {
      const a = d.annexe.i18n[l];
      if (!a || !a.eyebrow || !a.name || !a.p) roomGaps.push(`${r.slug}.annexe.${l}`);
    }
  }

  for (const l of LANGS) {
    const t = d.i18n[l];
    if (!t || !t.name || !t.copy) { roomGaps.push(`${r.slug}.${l}`); continue; }
    if (!Array.isArray(t.story) || !t.story.length) roomGaps.push(`${r.slug}.${l}.story`);
    if (!t.story_title) roomGaps.push(`${r.slug}.${l}.story_title`);
  }
}

for (const l of LANGS) {
  for (const k of amenKeys()) {
    if (!ROOM_UI[l].am[k]) amGaps.push(`${l}.am.${k}`);
  }
  for (const k of ['size', 'beds', 'bath', 'bath_v', 'story_eyebrow', 'room_block', 'amenities_h', 'common_h', 'common_p']) {
    if (!ROOM_UI[l][k]) amGaps.push(`${l}.${k}`);
  }
}

/* ── report ───────────────────────────────────────────────── */

const fatal = [];
const warn = [];

if (missing.size) {
  fatal.push(`${missing.size} broken asset reference(s):`);
  [...missing].forEach(x => fatal.push('    ' + x));
}
if (undefineds.size) {
  fatal.push(`"undefined" rendered in ${undefineds.size} page(s):`);
  [...undefineds].forEach(x => fatal.push('    ' + x));
}
if (dupCss.size) {
  warn.push(`stylesheet count ≠ 1 in ${dupCss.size} page(s):`);
  [...dupCss].forEach(x => warn.push('    ' + x));
}
if (dupJs.size) {
  warn.push(`script count ≠ 1 in ${dupJs.size} page(s):`);
  [...dupJs].forEach(x => warn.push('    ' + x));
}
if (footFails.length) {
  fatal.push(`footer structure broken in ${footFails.length} page(s):`);
  footFails.forEach(x => fatal.push('    ' + x));
}
if (ogFails.length) {
  fatal.push(`og:image is the placeholder in ${ogFails.length} page(s):`);
  ogFails.forEach(x => fatal.push('    ' + x));
}
if (contentGaps.length) {
  warn.push(`${contentGaps.length} content key(s) missing from content.mjs:`);
  contentGaps.forEach(x => warn.push('    ' + x));
}

if (assistFails.length) {
  fatal.push(`assistencia@legasea.pt still present in ${assistFails.length} page(s):`);
  assistFails.forEach(x => fatal.push('    ' + x));
}

if (roomGaps.length) {
  warn.push(`room data incomplete (${roomGaps.length}):`);
  roomGaps.forEach(x => warn.push('    ' + x));
}
if (amGaps.length) {
  warn.push(`room UI label missing (${amGaps.length}):`);
  amGaps.forEach(x => warn.push('    ' + x));
}

console.log(`\n  Wrote ${written.length} files — ${htmlFiles.length} HTML pages, ${LANGS.length} languages.\n`);

if (warn.length) {
  console.log('  ! warnings:\n');
  warn.forEach(x => console.log('    ' + x));
  console.log('');
}

if (fatal.length) {
  console.log('  X blocking errors:\n');
  fatal.forEach(x => console.log('    ' + x));
  console.log('');
}

if (fatal.length && STRICT) {
  console.log('  --strict: aborting before deploy.\n');
  process.exit(1);
}

if (fatal.length && !STRICT) {
  console.log('  Deploying anyway. Run with --strict to block on errors.\n');
}

console.log('  ✓ assets written');
console.log(`  ✓ book buttons → ${BOOKING_BASE}/<lang>/`);
console.log(`  ✓ ${ROOMS.length} rooms × ${LANGS.length} languages`);
console.log(`  ✓ ${RESIDENCES.length} residences × ${LANGS.length} languages`);
console.log(`  ✓ amenities: ${amenKeys().length} per room`);
console.log(`  ✓ claims: ${INCLUDE_ORIGINAL_CLAIMS ? 'ORIGINAL' : 'brief-compliant'}`);
console.log('\n  Ready to deploy.\n');