// Tidsynkroniserte undertekster for intro-kassetten på nivå 1 (speech/intro_tape.mp3, ca. 79 s) på alle fem språk.
// Ren data og logikk – ingen DOM eller three.js.

export const INTRO_CUES = Object.freeze([
  { start: 0.8, end: 6.0, text: 'If you’re listening to this, you already stepped through the wall.' },
  { start: 6.2, end: 10.7, text: 'One moment it’s an ordinary Saturday — a small store,' },
  { start: 10.7, end: 15.2, text: 'the hum of a checkout, sunlight on the parking lot.' },
  { start: 15.5, end: 21.0, text: 'And then the trapdoor beneath our feet swings open.' },
  { start: 21.6, end: 26.0, text: 'We find ourselves in bottomless free fall.' },
  { start: 26.0, end: 33.0, text: 'We are lost in a great darkness, and there’s no one to send out a search party.' },
  { start: 34.8, end: 42.8, text: 'Given so harsh a reality, of course we’re tempted to shut our eyes and pretend that we’re safe and snug at home —' },
  { start: 43.2, end: 50.8, text: 'that the endless corridors, the buzzing lights, the fall itself, is only a bad dream.' },
  { start: 51.8, end: 56.2, text: 'You can stand still and wait for someone to call your name.' },
  { start: 56.2, end: 62.2, text: 'Many have tried. The lights keep humming either way.' },
  { start: 62.8, end: 69.2, text: 'So keep your eyes open. Keep walking. Look closely at the rooms that don’t quite belong —' },
  { start: 69.2, end: 78.6, text: 'because somewhere far ahead, past all the empty halls, there is still a door back to Saturday.' },
]);

export const INTRO_SUBTITLES = Object.freeze({
  en: Object.freeze(INTRO_CUES.map((c) => c.text)),
  de: Object.freeze([
    'Wenn du das hier hörst, bist du schon durch die Wand gegangen.',
    'Eben noch ist es ein ganz normaler Samstag — ein kleines Geschäft,',
    'das Summen einer Kasse, Sonnenlicht auf dem Parkplatz.',
    'Und dann schwingt die Falltür unter unseren Füßen auf.',
    'Wir befinden uns im bodenlosen freien Fall.',
    'Wir sind in einer großen Dunkelheit verloren, und niemand schickt einen Suchtrupp aus.',
    'Bei einer so harten Wirklichkeit sind wir natürlich versucht, die Augen zu schließen und so zu tun, als wären wir sicher und geborgen zu Hause —',
    'als wären die endlosen Flure, das summende Licht und der Fall selbst nur ein böser Traum.',
    'Du kannst stehen bleiben und warten, bis jemand deinen Namen ruft.',
    'Viele haben es versucht. Die Lichter summen trotzdem weiter.',
    'Also halte die Augen offen. Geh weiter. Sieh dir die Räume genau an, die nicht ganz dazugehören —',
    'denn irgendwo weit voraus, hinter all den leeren Hallen, gibt es noch immer eine Tür zurück zum Samstag.',
  ]),
  fr: Object.freeze([
    'Si tu écoutes ceci, tu as déjà traversé le mur.',
    'Un instant, c’est un samedi ordinaire — un petit magasin,',
    'le bourdonnement d’une caisse, le soleil sur le parking.',
    'Et puis la trappe sous nos pieds s’ouvre brusquement.',
    'Nous voilà en chute libre, sans fond.',
    'Nous sommes perdus dans une grande obscurité, et il n’y a personne pour envoyer une équipe de secours.',
    'Face à une réalité si dure, nous sommes bien sûr tentés de fermer les yeux et de faire comme si nous étions bien à l’abri chez nous —',
    'comme si les couloirs sans fin, les lumières qui grésillent et la chute elle-même n’étaient qu’un mauvais rêve.',
    'Tu peux rester immobile et attendre que quelqu’un appelle ton nom.',
    'Beaucoup ont essayé. Les lumières continuent de bourdonner quoi qu’il arrive.',
    'Alors garde les yeux ouverts. Continue de marcher. Observe bien les pièces qui ne semblent pas à leur place —',
    'car quelque part loin devant, au-delà de toutes ces salles vides, il existe encore une porte vers le samedi.',
  ]),
  es: Object.freeze([
    'Si estás escuchando esto, ya cruzaste la pared.',
    'En un instante es un sábado cualquiera — una pequeña tienda,',
    'el zumbido de una caja registradora, la luz del sol en el aparcamiento.',
    'Y entonces la trampilla bajo nuestros pies se abre de golpe.',
    'Nos encontramos en una caída libre sin fondo.',
    'Estamos perdidos en una gran oscuridad, y no hay nadie que envíe un grupo de búsqueda.',
    'Ante una realidad tan dura, claro que nos tienta cerrar los ojos y fingir que estamos a salvo y cómodos en casa —',
    'que los pasillos interminables, las luces que zumban y la propia caída son solo una pesadilla.',
    'Puedes quedarte quieto y esperar a que alguien diga tu nombre.',
    'Muchos lo han intentado. Las luces siguen zumbando de todos modos.',
    'Así que mantén los ojos abiertos. Sigue caminando. Fíjate bien en las habitaciones que no terminan de encajar —',
    'porque en algún lugar muy adelante, más allá de todos los salones vacíos, todavía hay una puerta de regreso al sábado.',
  ]),
  'pt-BR': Object.freeze([
    'Se você está ouvindo isto, já atravessou a parede.',
    'Num instante, é um sábado comum — uma pequena loja,',
    'o zumbido do caixa, a luz do sol no estacionamento.',
    'E então o alçapão sob nossos pés se abre.',
    'Nós nos vemos em queda livre, sem fundo.',
    'Estamos perdidos em uma grande escuridão, e não há ninguém para enviar uma equipe de busca.',
    'Diante de uma realidade tão dura, é claro que somos tentados a fechar os olhos e fingir que estamos seguros e confortáveis em casa —',
    'que os corredores sem fim, as luzes zumbindo e a própria queda são apenas um pesadelo.',
    'Você pode ficar parado e esperar que alguém chame o seu nome.',
    'Muitos tentaram. As luzes continuam zumbindo de qualquer jeito.',
    'Então mantenha os olhos abertos. Continue andando. Olhe com atenção para os cômodos que não parecem pertencer a este lugar —',
    'porque em algum lugar lá na frente, além de todos os salões vazios, ainda existe uma porta de volta para o sábado.',
  ]),
});

/** Returnerer aktiv undertekstlinje ved `elapsed` sekunder i `speech/intro_tape.mp3`, eller null i pauser. */
export function introCueAt(elapsed, lang = 'en') {
  const lines = INTRO_SUBTITLES[lang] ?? INTRO_SUBTITLES.en;
  for (let i = 0; i < INTRO_CUES.length; i++) {
    const c = INTRO_CUES[i];
    if (elapsed >= c.start && elapsed <= c.end) return lines[i] ?? c.text;
  }
  return null;
}

/** Full sammenhengende transkripsjon av intro-kassetten på valgt språk (til Walkman-dialogen). */
export function introFullText(lang = 'en') {
  return (INTRO_SUBTITLES[lang] ?? INTRO_SUBTITLES.en).join(' ');
}
