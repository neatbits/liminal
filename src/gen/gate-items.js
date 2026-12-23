// Sperren mellom nivåene i Noclip (gen/noclip-gates.js, view3d/noclip-gate.js): på hvert av nivåene 1–99 er døren ut låst til man har
// funnet nivåets ting og brukt den (E). Én ting per nivå, alltid den samme. Noen ligner hverandre (en vekkerklokke, en bjelle), men
// hver har sitt eget: det man gjør (verb), og hva som skjer – en tekst (text), en lyd (sound) eller noe i rommet (event: dim, dark,
// flicker, turn, vanish, far, behind, echo, everywhere, hush – lydpunktene med hush stopper (nivå 9), night – natt i landskapet,
// page – et ark ut av faksen, feed – TV-ene viser deg selv, view3d/noclip-cctv.js; se view3d/noclip-gate.js). hint: lyden tingen lager av og til, så man kan
// lete etter den (audio/eerie.js; ring, radio og static er telefonens og radioens, og ding, till, typewriter, riffle, clunk og blip er
// tingenes egne, audio/gate-sounds.js – en resepsjonsklokke plinger, den ringer ikke som en skoleklokke). strike: lyden tingen selv
// lager der den står, før det som skjer (man hører sin egen klokke før svaret langt borte). Ren data.

/** Hvor tingen står: oppå noe (et bord, en pult) om det går, på veggen, eller på gulvet. */
export const PLACE = {
  wall: ['clock', 'fusebox', 'exitsign', 'extinguisher', 'corkboard'],
  floor: ['suitcase', 'luggage', 'mopbucket', 'cardbox', 'soda'],
};

/** Lyden tingen lager mens den venter (kan overstyres per ting). */
export const HINTS = {
  alarmclock: 'tick', clock: 'tick', deskbell: 'ding', kettle: 'drip', mug: 'drip', vase: 'drip', mopbucket: 'drip', typewriter: 'typewriter',
  laptop: 'typing', fax: 'printer', rolodex: 'riffle', suitcase: 'keys', register: 'till', radio: 'radio', deskphone: 'ring', tablelamp: 'buzz', tablelamplit: 'buzz',
  homelamp: 'buzz', exitsign: 'buzz', vhsplayer: 'buzz', soda: 'buzz', tv: 'static', fusebox: 'transformer', figurine: 'creak', binder: 'creak',
  cassette: 'musicbox', walkman: 'musicbox', boombox: 'muzak', coffeebrewer: 'gurgle', papers: 'wind', corkboard: 'wind', openbook: 'wind', bankerslamp: 'buzz', librarychair: 'creak',
  cactus: 'wind', extinguisher: 'rattle', cardbox: 'rattle', luggage: 'trolley', gamepad: 'blip', clipboard: 'wind', walldrawer: 'creak', sheetarmchair: 'creak',
};

const g = (id, verb, does, text, more = {}) => ({ id, verb, does, text, ...more });

/** Nivå n bruker GATES[n − 1]. */
export const GATES = [
  /* 1 */ g('alarmclock', 'switch off the alarm clock', 'text', 'Click. The ringing stops – and somewhere ahead, a lock turns over.', { hint: 'bell' }), // en vekkerklokke ringer med en hammer mot en bjelle
  g('register', 'look in the till', 'text', 'Empty, except for a receipt for a reading lamp. On the back, in pen: Ask for June.'),
  g('kettle', 'touch the kettle', 'text', 'Still warm. Someone was here a minute ago.'),
  g('cardmachine', 'press the green button', 'text', 'PROGRAM 4 – COMPLETE. Nothing in the wash moved. The receipt it prints is blank.', { hint: 'blip' }), // 4: bilvasken (gen/scene-carwash.js)
  g('cakebox', 'lift the lid', 'text', 'A birthday cake, iced and untouched. Across the top, in careful letters: SEE YOU TOMORROW.', { hint: 'musicbox' }), // 5: selskapsrommene (gen/scene-party.js)
  g('deskphone', 'lift the receiver', 'event', 'Nobody there. Only the sound of the room you are standing in – a second late.', { event: 'behind', sound: 'footsteps' }),
  g('clock', 'set the clock', 'event', 'The hands spin back to 3:10. The lights notice.', { event: 'dim' }),
  g('alarmclock', 'look at the alarm clock', 'event', 'Set for seven. It is long past seven, and nobody woke you. The sun has moved across the bed.', { event: 'dim', hint: 'tick' }), // 8: sengebutikken (gen/scene-beds.js)
  g('boombox', 'switch off the music', 'event', 'The song stops. A bar later, somewhere behind the walls, it stops too.', { event: 'hush' }),
  g('fusebox', 'flip the switch', 'event', 'Everything goes out. When it comes back, it comes back slightly yellower.', { event: 'dark' }),
  /* 11 */ g('rolodex', 'turn the card file', 'text', 'Every card has the same name on it, in different handwriting: OCCUPANT.'),
  g('tablelamp', 'switch on the lamp', 'event', 'You switch it on. Outside, all at once, the day goes out.', { event: 'night' }), // landskapet: natt med måne
  g('figurine', 'pick up the figurine', 'event', 'It is warmer than the room. You put it back facing the other way – or did you?', { event: 'turn' }),
  g('officechair', 'touch the chair', 'text', 'The seat is warm. Every other chair in the room is cold.', { hint: 'creak' }), // scenen: gen/scene-office.js
  g('cassette', 'play the tape', 'event', null, { event: 'far', sound: 'musicbox' }),
  g('suitcase', 'open the suitcase', 'text', 'Packed for a long stay. Folded on top: a visitor badge with no name on it.'),
  g('binder', 'open the binder', 'event', 'Floor plans. Hundreds of them. Every one has a small X in the same place: where you are standing.', { event: 'pulse' }),
  g('exitsign', 'touch the sign', 'event', 'For a moment, the arrow points the other way.', { event: 'flicker' }),
  g('register', 'ring up nothing', 'sound', null, { sound: 'till' }),
  g('coffeebrewer', 'start the brewer', 'sound', 'It brews nothing at all. It sounds pleased anyway.', { sound: 'gurgle' }),
  /* 21 */ g('papers', 'leaf through the papers', 'text', 'A form. Reason for visit: someone has filled it in. “Looking for the way back.”'),
  g('tv', 'switch on the TV', 'event', 'A test card. In the corner, a clock that keeps saying now.', { event: 'flicker', sound: 'static' }),
  g('walkman', 'press play', 'event', 'The headphones play it quietly. Then it is playing behind you instead.', { event: 'behind', sound: 'musicbox' }),
  g('extinguisher', 'open the cabinet', 'text', 'No extinguisher. Inside the door, in pencil, a tally of lines. You stop counting at ninety-nine.'),
  g('luggage', 'check the tags', 'text', 'Every bag is tagged for a different flight. All of them leave from gate 0.'),
  g('microphone', 'speak into the microphone', 'event', 'You lean in to say something. The speaker over the water clicks off before you do.', { event: 'hush', hint: 'static' }), // 26: badelandet (gen/scene-waterpark.js)
  g('cactus', 'touch the cactus', 'text', 'Plastic. Someone has watered it anyway, every day, for years.'),
  g('register', 'open the till', 'sound', 'Empty, apart from a receipt for one bag of nothing, paid in full.', { sound: 'till' }),
  g('corkboard', 'read the notes', 'text', 'LOST: one afternoon. If found, please do not return it.'),
  g('bankerslamp', 'pull the chain', 'event', null, { event: 'dark' }), // 30: lesesalene i biblioteket (gen/noclip-levels.js LIBRARY_LEVELS)
  /* 31 */ g('gamepad', 'pick up the controller', 'event', 'Player 2 is already holding START.', { event: 'surge', sound: 'blip' }),
  g('vhsplayer', 'eject the tape', 'event', 'There is no tape. The machine whirs as if it is giving something back.', { event: 'flicker' }),
  g('mopbucket', 'move the bucket', 'sound', 'The floor under it is wet in the shape of footprints, walking away.', { sound: 'splash' }),
  g('alarmclock', 'wind the alarm clock', 'event', null, { event: 'echo', sound: 'tick' }),
  g('laptop', 'open the laptop', 'event', 'One unsent email. Subject: “still here”. The cursor blinks at the end of it.', { event: 'surge' }),
  g('cardbox', 'open the box', 'text', 'Packing peanuts and one shoe. Your size.'),
  g('deskbell', 'ring the bell twice', 'event', 'Someone rings back. Twice. Far away, patient.', { event: 'far', sound: 'ding2', strike: 'ding2' }),
  g('kettle', 'switch on the kettle', 'event', 'It clicks off before it starts. The water inside has already boiled.', { event: 'fog' }),
  g('soda', 'press a button', 'sound', 'A can drops. It is warm, and the flavour printed on it is just: Thursday.', { sound: 'clunk' }),
  g('clock', 'look at the clock', 'event', 'It is 3:10. When you look back, there is only a pale square on the wall.', { event: 'vanish' }),
  /* 41 */ g('clipboard', 'read the clipboard', 'text', 'ELLIS – waiting.'), // på den siste sengen (gen/story-more.js); de andre er blanke
  g('figurine', 'turn the figurine', 'event', null, { event: 'turn' }),
  g('vase', 'tap the vase', 'event', 'It rings like a doorbell. Somewhere, a chime answers.', { event: 'everywhere', sound: 'chime', strike: 'dingsoft' }),
  g('fusebox', 'reset the breaker', 'event', 'The lights lean down, then stand up again, one row at a time.', { event: 'dim' }),
  g('radio', 'switch on the radio', 'event', 'A weather report for a town that is not on any map. Fine, all week.', { event: 'echo', sound: 'radio' }),
  g('suitcase', 'lift the suitcase', 'text', 'Too light to have anything in it. Too heavy to be empty.'),
  g('deskphone', 'dial 0', 'event', 'It rings somewhere else in the building. Nobody picks up there either.', { event: 'far', sound: 'ring' }),
  g('tablelamp', 'read the price tag', 'text', 'The price tag is still on. The lamp you wanted, for the same price as then. You leave it on the shelf.', { dress: 'pricetag' }), // 48: gen/story-more.js dressGate
  g('rolodex', 'flip to the last card', 'text', 'Blank, apart from a phone number made of zeroes. It feels like it would work.'),
  g('openbook', 'read the open page', 'event', 'Every page is blank except the last. In your handwriting: keep writing.', { event: 'pulse' }), // 50: bokgangen (gen/book-stacks.js)
  /* 51 */ g('binder', 'read the last page', 'text', 'Visitors are reminded that the building is larger on the inside. Please keep to the corridors.'),
  g('cassette', 'turn the tape over', 'event', 'You put it down to look at something else. It is gone. Far off, side B begins.', { event: 'vanish', sound: 'musicbox' }),
  g('walkman', 'rewind the tape', 'event', null, { event: 'behind', sound: 'whisper' }),
  g('typewriter', 'read what it typed', 'text', 'Typed, word for word: “June – I’m writing this on the back of the receipt for the lamp.” The first letter.'), // gen/scene-checkin.js
  g('exitsign', 'tap the sign', 'event', 'It is the only light left. Then it isn’t. Then everything is back.', { event: 'dark' }),
  g('coffeebrewer', 'pour a cup', 'event', 'Hot water comes out, smelling faintly of chlorine.', { event: 'fog', sound: 'gurgle' }),
  g('mug', 'turn the mug over', 'text', 'On the bottom, in marker: 57. You don’t remember counting.'),
  g('walldoor', 'knock', 'text', 'No answer. Only the hum, and your knock coming back off the concrete a moment late.', { strike: 'knock', hint: 'creak' }), // gen/scene-surveyor.js
  g('tablelamplit', 'turn the lamp off', 'event', 'Click. The little room goes dark. When you look back from the doorway, the lamp is on again.', { event: 'dark' }), // gen/scene-surveyor.js
  g('alarmclock', 'check the time', 'event', 'The alarm is set for 3:10. Every alarm clock here is.', { event: 'pulse' }),
  /* 61 */ g('boombox', 'turn up the volume', 'event', null, { event: 'everywhere', sound: 'muzak' }),
  g('luggage', 'turn over a tag', 'text', 'GATE 0. Boarding: now. Boarding: now. Boarding: now.'),
  g('smallcar', 'look inside the car', 'text', 'The keys are in it. On the passenger seat lies a receipt for one reading lamp.', { hint: 'tick' }), // gen/scene-collage.js: motoren tikker
  g('walldrawer', 'open the drawer', 'sound', 'It squeaks exactly right. Inside: string, a dead battery, a birthday candle. You close it carefully.', { sound: 'squeak' }),
  g('vhsplayer', 'press rewind', 'event', 'The counter runs backwards past zero and keeps going.', { event: 'flicker', sound: 'tick' }),
  g('laptop', 'wake the laptop', 'event', 'A login screen. The username is already filled in. It is yours.', { event: 'surge' }),
  g('deskbell', 'press the bell gently', 'sound', null, { sound: 'dingsoft' }),
  g('soda', 'shake the machine', 'sound', 'Something rolls inside, a long way down.', { sound: 'clunk' }),
  g('figurine', 'lift the figurine', 'text', 'Underneath, a price sticker from the store. Reduced. Then reduced again.'),
  g('fax', 'read the fax', 'text', '“Please confirm receipt.” It is addressed to this room.'),
  /* 71 */ g('vase', 'listen at the vase', 'event', 'Like a seashell: a draught, from a very large room.', { event: 'far', sound: 'wind' }),
  g('cardbox', 'look in the box', 'text', 'Crayons worn down to stubs, and a drawing of a door.'),
  g('tv', 'switch off the TV', 'event', 'The screen keeps glowing for a while after the lights go.', { event: 'dark' }),
  g('classicarmchair', 'touch the armchair', 'text', 'An ordinary armchair beside the warm water. The seat is still warm. Someone left not long ago.', { strike: 'creak' }),
  g('binder', 'check the register', 'text', 'A sign-in sheet. The last name on it is on the next line down.'),
  g('deskbell', 'tap the bell', 'event', 'Far down the line, another bell answers.', { event: 'far', sound: 'ding', strike: 'ding' }),
  g('tablelamp', 'switch off the lamp', 'event', null, { event: 'dim' }),
  g('suitcase', 'unzip the pocket', 'text', 'A boarding pass. Where the destination should be, a long dash.'),
  g('radio', 'switch the radio off', 'event', 'It goes quiet. Then it comes on again in the next room.', { event: 'echo', sound: 'radio' }),
  g('mopbucket', 'look in the bucket', 'event', 'Your reflection takes a moment to look up.', { event: 'fog' }),
  /* 81 */ g('papers', 'pick up a letter', 'text', 'It is one of the hundred. You put it back where it belongs.'),
  g('clock', 'wind the clock', 'event', null, { event: 'echo', sound: 'tick' }),
  g('homelamp', 'switch on the lamp', 'event', 'It lights a small circle. The rest of the room seems further away.', { event: 'surge' }),
  g('alarmclock', 'stop the ticking', 'event', 'It stops. When you look down, it is gone – and the ticking goes on somewhere else.', { event: 'vanish', sound: 'tick' }),
  g('gamepad', 'press start', 'event', 'PRESS START. You did. It asks again, kindly.', { event: 'pulse', sound: 'blip' }),
  g('coffeebrewer', 'switch it off', 'text', 'It was never plugged in.'),
  g('exitsign', 'look at the arrow', 'event', 'It points the way you came.', { event: 'flicker' }),
  g('deskphone', 'listen', 'sound', 'Static, and under it a hundred phones ringing in a building you cannot see.', { sound: 'static' }),
  g('walldoor', 'push the bar', 'text', 'It gives a finger’s width, and stops. Not yet.'),
  g('cactus', 'turn the pot', 'text', 'Sand. Fine, pale sand, all the way down.'),
  /* 91 */ g('mug', 'drink', 'event', 'It tastes like the smell of a swimming pool.', { event: 'fog' }),
  g('vhsplayer', 'press play', 'event', 'A home video of this room, filmed from the far end. Someone walks towards the camera. You.', { event: 'feed', sound: 'static' }),
  g('librarychair', 'push the chair in', 'event', 'You push it in. Somewhere further in, another chair scrapes out.', { event: 'far', sound: 'creak' }), // 93: magasinet i biblioteket
  g('figurine', 'put it down', 'event', 'You set it down facing the wall. It is not facing the wall.', { event: 'turn' }),
  g('fax', 'press start', 'event', 'A page slides out. Blank, except for the time it was sent: tomorrow.', { event: 'page', sound: 'printer' }), // et ark mates ut (flyttet hit fra nivå 14, der den varme stolen er)
  g('vase', 'straighten the vase', 'event', null, { event: 'dim' }),
  g('typewriter', 'type your name', 'event', 'The keys type something else: ALMOST.', { event: 'pulse', sound: 'typewriter' }),
  g('tablelamp', 'touch the shade', 'event', 'Warm. As if someone switched it off a moment ago. Everywhere.', { event: 'surge' }),
  g('deskbell', 'ring for service', 'event', 'A chime, and a voice begins an announcement – then thinks better of it.', { event: 'everywhere', sound: 'chime', strike: 'ding' }),
];

/** Det som sies når tingen ikke har en egen tekst (hver gang en annen). */
export const UNLOCKED = ['Somewhere ahead, a door unlocks.', 'A lock turns over, far away.', 'Somewhere, a bolt slides back.', 'Ahead of you, something lets go.'];

/** Tingen på nivå `depth` (1–99), med lyden den lager mens den venter, eller null. */
export function gateItem(depth) {
  const item = GATES[depth - 1];
  return item ? { ...item, hint: item.hint ?? HINTS[item.id] ?? 'tick' } : null;
}
