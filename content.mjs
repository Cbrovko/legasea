import en from './i18n/en.mjs';
import pt from './i18n/pt.mjs';
import fr from './i18n/fr.mjs';
import es from './i18n/es.mjs';

export const LANGS = ['en', 'pt', 'fr', 'es'];
export const BASE = 'https://legasea-demo.pages.dev';
export const BOOKING_BASE = 'https://www.secure-hotel-booking.com/smart/Legasea-Cascais-Guesthouse/JI9T';
export const INCLUDE_ORIGINAL_CLAIMS = false;

export const AMENITIES = ['aircon','water','wifi','hairdryer','hygiene','kettle','nosmoking','safe'];

export const ROOMS = [
  { slug: 'fisherman' },
  { slug: 'captain' },
  { slug: 'varina' },
  { slug: 'diver' },
  { slug: 'sailor' },
];

const SRC = { en, pt, fr, es };

export const C = {};
for (const l of LANGS) {
  C[l] = {
    ...SRC[l].ui,
    faq: SRC[l].faq,
    terms: SRC[l].terms,
    exp_items: SRC[l].exp_items,
  };
}

const RES_FACTS = {
  'blue-tide':    { name: 'Blue Tide',    guests: 4, bedrooms: 2, bathrooms: 1, size: 78  },
  'casa-rosario': { name: 'Casa Rosário', guests: 6, bedrooms: 3, bathrooms: 2, size: 105 },
};

export const RESIDENCES = Object.entries(RES_FACTS).map(([slug, facts]) => ({
  slug,
  ...facts,
  i18n: Object.fromEntries(LANGS.map(l => [l, SRC[l].residences[slug]])),
}));