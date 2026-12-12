// Oversettelser av Ellis' hundre brev, blyantsvarene og slutteksten i Noclip (gen/letters.js,
// gen/letter-replies.js, gen/noclip-ending.js). Ren logikk; faller tilbake til engelsk.
import { getLanguage } from '../../core/i18n.js';
import * as de from './de.js';
import * as fr from './fr.js';
import * as es from './es.js';
import * as ptBr from './pt-br.js';

export const LETTER_PACKS = Object.freeze({
  de,
  fr,
  es,
  'pt-BR': ptBr,
});

export const translatedLetter = (n, lang = getLanguage()) => LETTER_PACKS[lang]?.LETTERS?.[n] ?? null;

export const translatedReply = (text, lang = getLanguage()) => LETTER_PACKS[lang]?.REPLIES?.[text] ?? text;

export const translatedEnding = (lang = getLanguage()) => LETTER_PACKS[lang]?.ENDING ?? null;
