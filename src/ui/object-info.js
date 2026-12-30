// Gjenstandene i objektvelgeren (object-picker.js): grupper, ikoner og en kort beskrivelse av hva
// gjenstanden kan (bare data og tekst). Gjenstander som ikke står i en gruppe, havner under «Other».
import { OBJECTS } from '../core/objects.js';

export const OBJECT_GROUPS = [
  ['Furniture', ['sofa', 'classicsofa', 'classicarmchair', 'classictable','desk', 'desk2', 'moderndesk', 'table', 'officechair', 'dinerchair', 'dinerset', 'plasticchair', 'woodenchair', 'deckchair', 'tvbench', 'mallbench', 'indoorbench', 'gardenbench', 'cafe', 'cafetable', 'cafechair', 'tubchair', 'sidetable', 'plaidarmchair', 'foldingchair', 'smallbookshelf']],
  ['School & office', ['schoolcabinet', 'whiteboard', 'wallboard', 'desklamp', 'mug', 'halfwall', 'glasswall', 'copier', 'archiveshelf', 'bookshelf', 'hoop', 'hoopstand', 'scoreboard', 'elevator', 'chalkboard', 'cafeteriatable', 'watercooler', 'filecabinet', 'drawerunit', 'stool', 'deskphone', 'radio', 'cactus', 'cardbox', 'cardboxbig', 'corkboard', 'typewriter', 'fax', 'rolodex', 'papers', 'binder', 'coffeebrewer', 'exitsign', 'extinguisher']],
  ['Hotel', ['double_bed', 'nightstand', 'toilet', 'sink', 'mirror', 'washer', 'tablelamp', 'tablelamplit', 'deskbell', 'bellcart', 'suitcase']],
  ['Home', ['fridge', 'stove', 'woodstove', 'fireplace', 'logbasket', 'duckshelf', 'dryduck', 'kettle', 'homelamp', 'alarmclock', 'vase', 'figurine']],
  ['Hospital', ['hospitalbed', 'waitingchairs', 'medicalscreen', 'medicalcabinet', 'medicaltrolley', 'ortable', 'surgicallamp', 'morguewall', 'gurney', 'wheelchair', 'ventilator', 'computercart', 'hospitalbench', 'receptiondesk', 'mopbucket']],
  ['Parking', ['coveredcar', 'sedan', 'smallcar']],
  ['Outdoors', ['picketfence', 'picketfence3', 'housewindow', 'streetlamp', 'streetlampsign', 'snowlamp', 'lotlamp', 'stallrow', 'busshelter', 'snowpine', 'snowpinetall', 'snowpinewide', 'litwindow', 'towerface', 'rooftop', 'citymodel', 'modeltower', 'clothesline', 'trashcan', 'garbagebag', 'icecream']], // landskapet (gen/meadow.js)
  ['Airport', ['fids', 'departureboard', 'checkin', 'carousel', 'stanchion', 'luggagecart', 'luggage', 'airportseats', 'plane']],
  ['Basement', ['boiler', 'bunkbed', 'fusebox', 'metalshelf', 'metaldetector']],
  ['Markings', ['noclipmark', 'floorvent', 'darkwindow', 'letter', 'photo', 'walldoor', 'chalk', 'chalklow', 'chalkfloor', 'key', 'courtlines']],
  ['From the letters', ['peachtin', 'blanket', 'bellstand', 'walldrawer', 'drawing', 'receipt', 'letterrows', 'tallone', 'shoes', 'pen', 'chalkstick', 'note', 'clipboard', 'pricetag', 'boxname', 'fidsgate0', 'speaker', 'schoolclock', 'sheetchair', 'sheetarmchair', 'sheetsofa', 'sheetwardrobe', 'sheetpiano', 'sheetlamp']], // Noclip (gen/story.js, gen/story-more.js)
  ['People', ['cashier']],
  ['Electronics', ['tv', 'pc', 'retropcdesktop', 'retropctower', 'retropccompact', 'retropcterminal', 'laptop', 'console', 'gamepad', 'boombox', 'hifi', 'walkman', 'vhsplayer', 'cassette', 'arcade2', 'clawmachine', 'pinball', 'neonsign', 'register', 'soda', 'clock', 'fan']],
  ['Pool & water', ['divingboard', 'swimladder', 'flamingo', 'donut', 'duck', 'toyboat', 'boat', 'pier', 'lighthouse', 'lanerope', 'startblock', 'shower', 'ringpink', 'ringyellow', 'ringorange', 'ringmelon']],
  ['Plants', ['pottedpalm', 'pottedplant', 'pottedtree', 'yucca', 'palmplant', 'slimplant', 'leafyplant', 'pothos']],
  ['Play', ['playball', 'basketball', 'playground', 'softcube', 'softblock', 'softpillar', 'softbeam', 'softslab', 'softramp', 'softcylinder', 'softsteps', 'trampoline', 'trampolinesmall', 'trampolinelong', 'trampolinebig', 'duckbelt', 'controldesk', 'sconce', 'rug', 'fireglow']],
  ['Library', ['librarystack', 'librarybookcase', 'librarycabinet', 'librarytable', 'librarychair', 'libraryarmchair', 'bankerslamp', 'openbook']], // gen/furnish-library.js, gen/book-stacks.js
  ['Shop & food', ['malldirectory', 'payphone', 'mallclock', 'kiosk', 'shelf', 'wallshelf', 'cosmeticsshelf', 'pharmacyshelf', 'vhsshelf', 'minifridge', 'freezer', 'counter', 'gondola', 'displaytable', 'aislesign', 'popcorn', 'perfumewall', 'perfumebar', 'toywall', 'toytable', 'suitrail', 'mannequin', 'sweetwall', 'sweetbar', 'handbagwall', 'goodstable', 'cakecase', 'menuboard', 'recordwall', 'recordbin', 'listeningbar', 'jewelwall', 'jewelcase', 'clockstand', 'shopposter', 'plinth']],
  ['Supermarket', ['marketaisle', 'chillerwall', 'freezerdoors', 'producestand', 'promostack', 'palletrack', 'palletracktall', 'palletstack', 'shoppingcart', 'cartrow', 'deptsign']], // gen/market-hall.js, gen/furnish-biomes.js
  ['Walls & ceilings', ['pilaster', 'ceilingbeam', 'duct']], // gen/hall-trim.js
  ['Terminal, classroom, ward & arcade', ['airsign', 'airsignhigh', 'gatedesk', 'gatedoor', 'bagscreen', 'walkbelt', 'walkrail', 'pupildesk', 'pupilchair', 'worldmap', 'classposter', 'paperrow', 'coatpegs', 'bedcurtain', 'ivstand', 'bedpanel', 'nursestation', 'neonwave', 'neonring', 'airhockey', 'skeeball', 'tokenmachine', 'prizewall']], // object-catalog-dress.js
  ['Museum, hotel & cinema', ['museumplinth', 'museumpanel', 'lettercase', 'whalebones', 'hotelsconce', 'keyrack', 'steplight']], // object-catalog-museum.js
  ['Pool hall, theatre, gym, ballroom & minigolf', ['divetower', 'basinlight', 'poolladder', 'tierbench', 'theatrelamp', 'bleacher', 'gymvent', 'conveyor', 'conveyorgate', 'balltable', 'chandelier', 'parquet', 'golflane', 'golfmill']], // object-catalog-halls.js
  ['Car wash, party & water park', ['carwashportal', 'washbrush', 'washarch', 'floorarrow', 'washsign', 'boomgate', 'balloons', 'bunting', 'partyset', 'cakebox', 'partysign', 'shutter', 'stairgate', 'bedsign', 'serverrack', 'lifeguard', 'paspeaker', 'microphone', 'rock', 'rockpool', 'waterfall']], // Noclip 4–8, 19, 26
  ['Camping', ['campkit', 'tent', 'camplight', 'campmat', 'campillow']], // leiren i Noclip (core/camp.js)
  ['Subway, cinema & conservatory', ['subwaycar', 'oldmetrocar', 'subwaytrack', 'subwayedge', 'turnstile', 'cardmachine', 'subwaysign', 'cinemaseat', 'cinemascreen', 'projectorbooth', 'movieposter', 'conservatoryarch', 'gazebo', 'fountain', 'gardenlamp', 'pottingbench']],
  ['Transitions', ['liftportal', 'liftdoor', 'liftcab', 'liftnum', 'coldsign', 'stripbar', 'pvcstrip', 'frostunit', 'traincar', 'trainbench', 'trainstreak', 'revdrum', 'revwings', 'revcore', 'revpane', 'checkout', 'candyrack', 'basketstack', 'xraybelt', 'traytable', 'detector', 'detlamp', 'secscreen', 'boothfront', 'boothcurtain', 'boothinside', 'boothback', 'flyrail', 'ghostlight', 'stagecurtain', 'proscenium', 'stageboards', 'spotbeam', 'micstand', 'footlights', 'rollshutter', 'wallguard', 'oilstain', 'nopark', 'trafficcone', 'tallmirror', 'adframe', 'floorsign', 'stairrail', 'cablecab', 'metrocar', 'metrosleeve']], // overgangene med en scene i Noclip (gen/seam-pieces.js)
];

export const OBJECT_ICONS = {
  liftportal: '🛗', liftdoor: '🛗', liftcab: '🛗', liftnum: '🔢', coldsign: '❄️', stripbar: '➖', pvcstrip: '🧊', frostunit: '❄️', traincar: '🚇', trainbench: '💺', trainstreak: '✨', revdrum: '🚪', revwings: '🔄', revcore: '⏺️', revpane: '🪟', checkout: '🛒', candyrack: '🍬', basketstack: '🧺', xraybelt: '🧳', traytable: '🗃️', detector: '🚥', detlamp: '🟢', secscreen: '🪟', boothfront: '📸', boothcurtain: '🎭', boothinside: '📸', boothback: '📸', flyrail: '🪢', ghostlight: '💡', stagecurtain: '🎭', proscenium: '🎭', stageboards: '🪵', spotbeam: '🔦', micstand: '🎤', footlights: '💡', rollshutter: '🏚️', wallguard: '🚧', oilstain: '⚫', nopark: '🚫', trafficcone: '🚧', tallmirror: '🪞', adframe: '🖼️', floorsign: '🔢', stairrail: '➖', cablecab: '🚡', metrocar: '🚇', metrosleeve: '⬛',
  museumplinth: '🏛️', museumpanel: '🖼️', lettercase: '✉️', whalebones: '🐋', hotelsconce: '💡', keyrack: '🗝️', steplight: '💡',
  divetower: '🏊', basinlight: '💡', poolladder: '🪜', tierbench: '🪑', theatrelamp: '💡', bleacher: '🏟️', gymvent: '▦', conveyor: '📦', conveyorgate: '📦', balltable: '🍽️', chandelier: '🕯️', parquet: '🟫', golflane: '⛳', golfmill: '⛳',
  plane: '🛩️', campkit: '🎒', tent: '⛺', camplight: '🏮', campmat: '🛏️', campillow: '💤',
  carwashportal: '🚗', washbrush: '🧽', washarch: '🚿', floorarrow: '⬆️', washsign: '🚦', boomgate: '🚧', balloons: '🎈', bunting: '🎏', partyset: '🎉', cakebox: '🎂', partysign: '🪧', shutter: '🏬', stairgate: '🚧', bedsign: '🏷️', serverrack: '🖥️', lifeguard: '🛟', paspeaker: '📢', microphone: '🎙️', rock: '🪨', rockpool: '🪨', waterfall: '🌊',
  halfwall: '▰', glasswall: '🪟', copier: '🖨️', archiveshelf: '🗄️', elevator: '🛗',
  bookshelf: '📚', librarystack: '📚', librarybookcase: '📚', librarycabinet: '🗄️', librarytable: '🪵', librarychair: '🪑', libraryarmchair: '🪑', bankerslamp: '💡', openbook: '📖', hoop: '🏀', hoopstand: '🏀', snowlamp: '💡', lotlamp: '💡', snowpine: '🌲', snowpinetall: '🌲', snowpinewide: '🌲', stallrow: '🅿️', busshelter: '🚏', litwindow: '🪟', scoreboard: '🔢', courtlines: '🏐', ortable: '🏥', surgicallamp: '💡', morguewall: '🗄️', gurney: '🛏️', coveredcar: '🚗', boiler: '🔥', bunkbed: '🛏️',
  chalk: '🖍️', chalklow: '🖍️', chalkfloor: '🖍️', peachtin: '🥫', blanket: '🧣', bellstand: '🛎️', walldrawer: '🗄️', drawing: '🖼️',
  receipt: '🧾', letterrows: '✉️', tallone: '👤', key: '🗝️', radio: '📻',
  shoes: '👞', pen: '🖊️', chalkstick: '🖍️', note: '📝', clipboard: '📋', pricetag: '🏷️', boxname: '📦', fidsgate0: '🛫', speaker: '🔈', schoolclock: '🕒', sheetchair: '👻', sheetarmchair: '👻', sheetsofa: '👻', sheetwardrobe: '👻', sheetpiano: '👻', sheetlamp: '👻',
  pinball: '🕹️', luggage: '🧳', cardbox: '📦', cardboxbig: '📦', wheelchair: '🦽', cafeteriatable: '🍽️', chalkboard: '🟩', watercooler: '🚰',
  filecabinet: '🗄️', drawerunit: '🗃️', stool: '🪑', deskphone: '☎️', cactus: '🌵',
  double_bed: '🛏️', nightstand: '🗄️', toilet: '🚽', sink: '🚰', mirror: '🪞', noclipmark: '⬚', letter: '✉️', photo: '🖼️', walldoor: '🚪', floorvent: '▦', darkwindow: '⬛', cashier: '🧍', washer: '🧺',
  sedan: '🚘', smallcar: '🚙', classicsofa: '🛋️', classicarmchair: '🛋️', classictable: '🪵',
  cafetable: '☕', cafechair: '🪑', tubchair: '🛋️', sidetable: '🪵', plaidarmchair: '🛋️', foldingchair: '🪑', smallbookshelf: '📚',
  corkboard: '📌', typewriter: '⌨️', fax: '📠', rolodex: '📇', papers: '📄', binder: '📒', coffeebrewer: '☕', exitsign: '🚪', extinguisher: '🧯',
  tablelamp: '💡', tablelamplit: '💡', deskbell: '🛎️', bellcart: '🛒', suitcase: '🧳', fridge: '🧊', stove: '🍳', kettle: '🫖', homelamp: '💡', alarmclock: '⏰', vase: '🏺', figurine: '🐂',
  ventilator: '🩺', computercart: '🖥️', hospitalbench: '💺', receptiondesk: '🛎️', mopbucket: '🪣', streetlamp: '🏮', streetlampsign: '🏮', clothesline: '👕',
  trashcan: '🗑️', garbagebag: '🗑️', icecream: '🍦', airportseats: '💺', fusebox: '⚡', metalshelf: '🗄️', ringpink: '🛟', ringyellow: '🛟', ringorange: '🛟', ringmelon: '🍉',
  pilaster: '🏛️', ceilingbeam: '➖', duct: '🌀', airsign: '🪧', airsignhigh: '🪧', gatedesk: '🛫', gatedoor: '🚪', bagscreen: '🖥️', walkbelt: '➡️', walkrail: '🪟',
  pupildesk: '✏️', pupilchair: '🪑', worldmap: '🗺️', classposter: '🔤', paperrow: '🖍️', coatpegs: '🧥', bedcurtain: '🛏️', ivstand: '💧', bedpanel: '💡', nursestation: '🩺',
  neonwave: '🌈', neonring: '⭕', airhockey: '🏒', skeeball: '🎳', tokenmachine: '🪙', prizewall: '🧸',
  marketaisle: '🥫', chillerwall: '🥛', freezerdoors: '🧊', producestand: '🍎', promostack: '🍑', palletrack: '📦', palletracktall: '📦', palletstack: '📦', shoppingcart: '🛒', cartrow: '🛒', deptsign: '🪧',
  gondola: '🛒', displaytable: '🛍️', perfumewall: '🌸', perfumebar: '🌸', toywall: '🧸', toytable: '🚂', suitrail: '👔', mannequin: '👗', sweetwall: '🍬', sweetbar: '🍭', handbagwall: '👜', goodstable: '👚', cakecase: '🍰', menuboard: '📋', recordwall: '💿', recordbin: '📀', listeningbar: '🎧', jewelwall: '💎', jewelcase: '⌚', clockstand: '🕰️', shopposter: '🖼️', plinth: '🎁',
  table: '🗄️', fids: '🛫', departureboard: '🛫', metaldetector: '🔍', oldmetrocar: '🚃', checkin: '🛄', carousel: '🧳', stanchion: '🚧', luggagecart: '🛒',
  vhsshelf: '📼', vhsplayer: '📼', minifridge: '🧊',
  hifi: '🎶', walkman: '📼', retropcdesktop: '🖥️', retropctower: '🖥️', retropccompact: '🖥️', retropcterminal: '🖥️',
  malldirectory: '🗺️', payphone: '📞', mallclock: '🕰️',
  mallbench: '🪑', indoorbench: '🪑', woodstove: '🔥', fireplace: '🔥', logbasket: '🪵', duckshelf: '🦆', dryduck: '🦆', pottedpalm: '🌴', pottedplant: '🪴', pottedtree: '🌳', yucca: '🪴', palmplant: '🌿', slimplant: '🌱', leafyplant: '🌿', pothos: '🪴',
  moderndesk: '🗄️', mug: '☕', desklamp: '💡', schoolcabinet: '🗃️', whiteboard: '📋', wallboard: '📋',
  hospitalbed: '🛏️', waitingchairs: '💺', medicalscreen: '🏥', medicalcabinet: '🗄️', medicaltrolley: '🏥',
  picketfence: '🏡', picketfence3: '🏡', housewindow: '🪟',
  playball: '🔴', basketball: '🏀', duckbelt: '🦆', controldesk: '🎛️', sconce: '💡', rug: '🟫', fireglow: '🔥',
  sofa: '🛋️', desk: '🗄️', desk2: '🗄️', officechair: '💺', dinerchair: '🪑', dinerset: '🍽️', plasticchair: '🪑', woodenchair: '🪑',
  deckchair: '🏖️', tvbench: '📺', cafe: '☕', tv: '📺', pc: '🖥️', laptop: '💻', console: '🎮', gamepad: '🕹️',
  boombox: '📻', cassette: '📼', arcade2: '👾', register: '💵', soda: '🥤', clock: '🕒', fan: '🌀',
  divingboard: '🤸', swimladder: '🪜', flamingo: '🦩', donut: '🍩', duck: '🦆', toyboat: '⛵', boat: '🛥️', pier: '🪵', lighthouse: '🗼', lanerope: '🏊', startblock: '🏁', shower: '🚿', playground: '🛝',
  trampoline: '🤸', trampolinesmall: '🤸', trampolinelong: '🤸', trampolinebig: '🤸',
  softcube: '🟥', softblock: '🟦', softpillar: '🟨', softbeam: '🟩',
  softslab: '🟪', softramp: '🔺', softcylinder: '🟠', softsteps: '🪜', kiosk: '🏪', shelf: '🛒', wallshelf: '🧺', cosmeticsshelf: '🧴', pharmacyshelf: '💊', counter: '🧾',
  subwaycar: '🚇', subwaytrack: '🛤️', subwayedge: '🟨', turnstile: '🚧', cardmachine: '🎫', subwaysign: '🪧',
  cinemaseat: '💺', popcorn: '🍿', cinemascreen: '🎬', projectorbooth: '📽️', movieposter: '🎞️',
  conservatoryarch: '🏛️', gazebo: '⛺', fountain: '⛲', gardenlamp: '🏮', gardenbench: '🪑', pottingbench: '🪴',
  towerface: '🏢', rooftop: '📡', citymodel: '🏙️', modeltower: '🏢',
  aislesign: '🏷️', freezer: '🧊', clawmachine: '🕹️', neonsign: '✨',
};

/** Gruppene med alle gjenstandene i katalogen: [[overskrift, [id, …]], …]. */
export function objectGroups() {
  const listed = new Set(OBJECT_GROUPS.flatMap(([, ids]) => ids));
  const rest = Object.keys(OBJECTS).filter((id) => !listed.has(id));
  const groups = OBJECT_GROUPS.map(([label, ids]) => [label, ids.filter((id) => OBJECTS[id])]);
  return rest.length ? [...groups, ['Other', rest]] : groups;
}

const metres = (v) => `${+v.toFixed(v < 0.2 ? 2 : 1)}`;

/** «1.5 × 5.2 m, 1.7 m tall · Walk out on it and jump (Space)» – størrelse og hva den kan. */
export function objectInfo(id) {
  const o = OBJECTS[id];
  if (!o) return '';
  const [w, h, d] = o.size;
  const traits = [
    o.walk && 'Walk out on it and jump (Space)',
    id === 'swimladder' && 'Climb in and out of the pool (E)',
    o.floats && 'Floats in the water',
    o.mount === 'ceiling' && 'Hangs from the ceiling',
    o.mount === 'wall' && 'Hangs on the wall behind it',
    o.surface && 'Small things can stand on it',
    o.soft && 'Stacks on other blocks; can be pushed over',
    o.loose && 'Light – you can push it around',
    o.loose?.radius && 'Rolls and bounces; can rest on ball pits',
    o.spin && 'Spins',
  ].filter(Boolean);
  return [`${metres(w)} × ${metres(d)} m, ${metres(h)} m tall`, ...traits].join(' · ');
}
