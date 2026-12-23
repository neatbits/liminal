// Byggerne for innredningen i butikkene i kjøpesenteret (core/object-catalog-shops.js), samlet for props.js.
import { perfumewall, perfumebar, sweetwall, sweetbar } from './props-boutique.js';
import { toywall, toytable, suitrail, mannequin, handbagwall, cakecase, menuboard, goodstable } from './props-boutique-more.js';
import { recordwall, recordbin, listeningbar } from './props-boutique-records.js';
import { jewelwall, jewelcase, clockstand } from './props-boutique-jewel.js';
import { shopposter, plinth } from './props-boutique-window.js';

export const BUILD = { perfumewall, perfumebar, sweetwall, sweetbar, toywall, toytable, suitrail, mannequin, handbagwall, cakecase, menuboard, goodstable, recordwall, recordbin, listeningbar, jewelwall, jewelcase, clockstand, shopposter, plinth };

/** Så mange utgaver hver har (o.v, ellers etter ruten). Få: like gjenstander deler geometri og tegnes samlet. */
export const VARIANTS = { perfumewall: 3, perfumebar: 2, sweetwall: 3, sweetbar: 2, toywall: 3, suitrail: 3, mannequin: 6, handbagwall: 3, cakecase: 2, goodstable: 3, recordwall: 3, recordbin: 3, listeningbar: 2, jewelwall: 3, jewelcase: 2, clockstand: 2, shopposter: 10, plinth: 10 };
