// Språkstøtte (ren logikk, ingen DOM/three.js): engelsk som kildespråk, pluss tysk, fransk, spansk
// og brasiliansk portugisisk. Ukjente nøkler faller stille tilbake til engelsk.
import { DE } from './lang/de.js';
import { DE_EDITOR } from './lang/de-editor.js';
import { FR } from './lang/fr.js';
import { FR_EDITOR } from './lang/fr-editor.js';
import { ES } from './lang/es.js';
import { ES_EDITOR } from './lang/es-editor.js';
import { PT_BR } from './lang/pt-br.js';
import { PT_BR_EDITOR } from './lang/pt-br-editor.js';

export const DEFAULT_LANG = 'en';

export const LANGUAGES = Object.freeze([
  ['en', 'English'],
  ['de', 'Deutsch'],
  ['fr', 'Français'],
  ['es', 'Español'],
  ['pt-BR', 'Português (Brasil)'],
]);

export const PACKS = Object.freeze({
  de: Object.freeze({ ...DE, ...DE_EDITOR }),
  fr: Object.freeze({ ...FR, ...FR_EDITOR }),
  es: Object.freeze({ ...ES, ...ES_EDITOR }),
  'pt-BR': Object.freeze({ ...PT_BR, ...PT_BR_EDITOR }),
});

export const LANG_IDS = Object.freeze(Object.keys(PACKS));

let current = DEFAULT_LANG;

/** Normaliserer språkkoder som 'de-DE', 'fr-CA', 'es-MX', 'pt' til støttet kode (ellers 'en'). */
export function normalizeLanguage(code) {
  if (typeof code !== 'string') return DEFAULT_LANG;
  const clean = code.trim().toLowerCase();
  if (clean === 'de' || clean.startsWith('de-')) return 'de';
  if (clean === 'fr' || clean.startsWith('fr-')) return 'fr';
  if (clean === 'es' || clean.startsWith('es-')) return 'es';
  if (clean === 'pt' || clean.startsWith('pt-')) return 'pt-BR';
  return DEFAULT_LANG;
}

export function getLanguage() {
  return current;
}

export function setLanguage(code) {
  current = normalizeLanguage(code);
  return current;
}

/**
 * Oversetter en engelsk tekstnøkkel til aktivt språk (med valgfri {variabel}-innsetting).
 * På engelsk eller ved manglende oppslag returneres den engelske teksten urørt.
 */
export function t(key, vars = null) {
  const raw = current === DEFAULT_LANG ? key : (PACKS[current]?.[key] ?? key);
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}
