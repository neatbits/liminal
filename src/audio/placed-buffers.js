import { mulberry32 } from '../core/rng.js';
import { radioBuffer } from './radio.js';
import { POOL_SOUNDS, poolBuffer } from './pool-buffers.js';

const cache = new WeakMap();

// Restrained original loops; no recordings/downloads. Gentle seams prevent looping clicks.
export function placedBuffer(ctx,kind) {
  let byKind = cache.get(ctx);
  if (!byKind) cache.set(ctx, (byKind = new Map()));
  if (byKind.has(kind)) return byKind.get(kind);
  const out = buildPlacedBuffer(ctx, kind);
  byKind.set(kind, out);
  return out;
}

function buildPlacedBuffer(ctx,kind) {
  if(kind==='radio')return radioBuffer(ctx); // without the background worker (audio/eerie-pool.js)
  if(POOL_SOUNDS[kind])return poolBuffer(ctx,kind); // Pool Day: water, bubbles, jets, belt, wind
  const seconds=8,buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*seconds),ctx.sampleRate);
  const data=buffer.getChannelData(0),rand=mulberry32(61),tau=Math.PI*2;
  let low=0,pop=0;
  for(let i=0;i<data.length;i++) {
    const t=i/ctx.sampleRate,white=rand()*2-1;
    low+=(white-low)*(1-Math.exp(-tau*900/ctx.sampleRate));
    const seam=Math.min(1,t/.04,(seconds-t)/.04);
    let value;
    if(kind==='fountain')value=low*.55+white*.12+Math.sin(t*tau*230)*Math.sin(t*tau*3)*.025;
    else if(kind==='escalator')value=Math.sin(t*tau*50)*.13+Math.sin(t*tau*100)*.035+low*(.04+.025*Math.sin(t*tau*4));
    else if(kind==='breath') { // risten som puster inn (nivå 65): to lange innpust per løkke, stille imellom, bare inn – aldri ut
      const u=(t%4)/3.1,draw=u<1?Math.sin(Math.PI*u)**1.6*(0.6+0.4*u):0;
      value=(low*.9+white*.18*u)*draw*.55;
    }
    else if(kind==='fire') { // peisen: korte smell der veden sprekker, og et lavt sus fra flammene som stiger og synker
      if(rand()<22/ctx.sampleRate)pop=(0.25+rand()*0.75)*(rand()<.5?-1:1);
      pop*=.988;
      value=low*(.22+.08*Math.sin(t*tau*.35))+pop*(.5+.5*rand());
    }
    else if(kind==='lantern') { // gasslykta i leiren: et jevnt, lyst sus fra brenneren, som puster litt
      value=(white*.1+low*.05)*(0.92+0.08*Math.sin(t*tau*.5));
    }
    else if(kind==='projector') { // 35mm-filmfremviser: myk 24 Hz mekanisk klakking og jevn spolesurr
      const frame=(t*24)%1,tick=Math.exp(-frame*28)*(0.6+0.4*low);
      value=tick*.32+Math.sin(t*tau*96)*.035+low*.08;
    }
    else if(kind==='freezer') { // kjøledisk: lav 60/120 Hz kompressordur og jevn, kjølig susing
      value=Math.sin(t*tau*60)*.14+Math.sin(t*tau*120)*.06+Math.sin(t*tau*180)*.025+low*.07;
    }
    else if(kind==='train') { // parkert T-banevogn: dyp elektrisk transformator-summing og rolig ventilasjon
      const breath=0.85+0.15*Math.sin(t*tau*.25);
      value=(Math.sin(t*tau*50)*.16+Math.sin(t*tau*100)*.07+Math.sin(t*tau*150)*.03+low*.14)*breath;
    }
    else if(kind==='rain') { // regn mot ruter/taklys: myk sus og lette drypp
      if(rand()<42/ctx.sampleRate)pop=(0.15+rand()*0.45)*(rand()<.5?-1:1);
      pop*=.982;
      value=low*(.32+.06*Math.sin(t*tau*.25))+white*.06+pop*.35;
    }
    else if(kind==='mallmuzak') { // fjern, drømmende heismusikk fra høyttalere i taket (fire varme akkorder på 8 s)
      const chords=[[261.6,329.6,392,493.9],[220,261.6,329.6,392],[174.6,220,261.6,329.6],[196,246.9,293.7,392]];
      const c=chords[Math.floor(t/2)%chords.length],env=Math.sin(Math.PI*((t%2)/2))**0.6;
      value=(Math.sin(t*tau*c[0])+Math.sin(t*tau*c[1])*.8+Math.sin(t*tau*c[2])*.65+Math.sin(t*tau*c[3])*.45)*env*.07+low*.03;
    }
    else if(kind==='machinery') { // tung, rytmisk kjeller- og maskinromsdur
      const pulse=0.72+0.28*Math.sin(t*tau*.5);
      value=(Math.sin(t*tau*38)*.2+Math.sin(t*tau*76)*.09+Math.sin(t*tau*114)*.04+low*.16)*pulse;
    }
    else if(kind==='hallwind') { // svak, hul luftstrøm gjennom en stor tom hall
      const gust=0.45+0.55*Math.sin(t*tau*.125+0.6)**2;
      value=(low*.42+Math.sin(t*tau*(168+14*Math.sin(t*tau*.25)))*.035)*gust;
    }
    else {
      const phase=t%8.0,notes=[330,440,392,523],note=notes[Math.floor(t/.25)%notes.length];
      const beat=(phase%.25)/.25,envelope=Math.sin(Math.PI*beat)**2;
      value=phase<.75?Math.sin(t*tau*note)*envelope*.20:0;
    }
    data[i]=value*seam;
  }
  return buffer;
}
