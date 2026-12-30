// Undertekster for alle romlige PA-høyttalere i Noclip (audio/pa-speaker.js, view3d/noclip-notes.js):
// nivå 10 (T-bane), 26 (basseng), 41 (sykehuspost), 48 (kopi-butikk) og 62 (Gate 0), på alle fem språk.
// Ren data og logikk – ingen DOM eller three.js.

export const PA_SUBTITLES = Object.freeze({
  ellis: Object.freeze({
    en: '“Ellis…”',
    de: '„Ellis…“',
    fr: '« Ellis… »',
    es: '«Ellis…»',
    'pt-BR': '“Ellis…”',
  }),
  pa_metro: Object.freeze({
    en: '“Please stand behind the yellow line. The next train is not in service.”',
    de: '„Bitte treten Sie hinter die gelbe Linie zurück. Der nächste Zug ist nicht im Fahrgastbetrieb.“',
    fr: '« Veuillez rester derrière la ligne jaune. Le prochain train est hors service. »',
    es: '«Por favor, permanezca detrás de la línea amarilla. El próximo tren no está en servicio.»',
    'pt-BR': '“Por favor, permaneça atrás da faixa amarela. O próximo trem está fora de serviço.”',
  }),
  pa_ward41: Object.freeze({
    en: '“Ellis, room 41. Please remain seated.”',
    de: '„Ellis, Zimmer 41. Bitte bleiben Sie sitzen.“',
    fr: '« Ellis, chambre 41. Veuillez rester assis. »',
    es: '«Ellis, habitación 41. Por favor, permanezca sentado.»',
    'pt-BR': '“Ellis, quarto 41. Por favor, permaneça sentado.”',
  }),
  pa_closing: Object.freeze({
    en: '“Home & Home will be closing in five minutes. Please bring your items to the tills.”',
    de: '„Home & Home schließt in fünf Minuten. Bitte bringen Sie Ihre Artikel an die Kassen.“',
    fr: '« Home & Home fermera ses portes dans cinq minutes. Veuillez apporter vos articles aux caisses. »',
    es: '«Home & Home cerrará en cinco minutos. Por favor, lleve sus artículos a las cajas.»',
    'pt-BR': '“A Home & Home fechará em cinco minutos. Por favor, leve seus itens aos caixas.”',
  }),
  pa_gate0: Object.freeze({
    en: '“Final boarding call. Gate zero. No destination listed.”',
    de: '„Letzter Aufruf zum Einsteigen. Gate null. Kein Reiseziel angegeben.“',
    fr: '« Dernier appel à l’embarquement. Porte zéro. Aucune destination indiquée. »',
    es: '«Última llamada de embarque. Puerta cero. Sin destino indicado.»',
    'pt-BR': '“Última chamada para embarque. Portão zero. Nenhum destino informado.”',
  }),
});

/** Returnerer undertekst for PA-høyttalerklippet `clip` på valgt språk (eller null for ukjent klipp). */
export function paSubtitle(clip, lang = 'en') {
  const entry = PA_SUBTITLES[clip];
  return entry ? (entry[lang] ?? entry.en) : null;
}
