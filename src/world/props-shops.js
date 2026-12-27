// Byggerne for innredningen i butikkene i kjøpesenteret (core/object-catalog-shops.js) og i supermarkedet
// (core/object-catalog-market.js), samlet for props.js.
import { perfumewall, perfumebar, sweetwall, sweetbar } from './props-boutique.js';
import { toywall, toytable, suitrail, mannequin, handbagwall, cakecase, menuboard, goodstable } from './props-boutique-more.js';
import { recordwall, recordbin, listeningbar } from './props-boutique-records.js';
import { jewelwall, jewelcase, clockstand } from './props-boutique-jewel.js';
import { shopposter, plinth } from './props-boutique-window.js';
import { marketaisle, chillerwall, freezerdoors, producestand, AISLE_GOODS } from './props-market.js';
import { palletrack, palletracktall, palletstack, shoppingcart, cartrow, promostack, deptsign, DEPARTMENTS } from './props-market-more.js';

export const BUILD = { perfumewall, perfumebar, sweetwall, sweetbar, toywall, toytable, suitrail, mannequin, handbagwall, cakecase, menuboard, goodstable, recordwall, recordbin, listeningbar, jewelwall, jewelcase, clockstand, shopposter, plinth,
  marketaisle, chillerwall, freezerdoors, producestand, palletrack, palletracktall, palletstack, shoppingcart, cartrow, promostack, deptsign };

/** Så mange utgaver hver har (o.v, ellers etter ruten). Få: like gjenstander deler geometri og tegnes samlet. */
export const VARIANTS = { perfumewall: 3, perfumebar: 2, sweetwall: 3, sweetbar: 2, toywall: 3, suitrail: 3, mannequin: 6, handbagwall: 3, cakecase: 2, goodstable: 3, recordwall: 3, recordbin: 3, listeningbar: 2, jewelwall: 3, jewelcase: 2, clockstand: 2, shopposter: 10, plinth: 10,
  marketaisle: AISLE_GOODS.length, chillerwall: 3, freezerdoors: 2, producestand: 2, palletrack: 3, palletracktall: 3, palletstack: 3, promostack: 2, deptsign: DEPARTMENTS.length };
