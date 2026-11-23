import { mulberry32 } from '../core/rng.js';
import { radioBuffer } from './radio.js';
import { POOL_SOUNDS, poolBuffer } from './pool-buffers.js';

// Restrained original loops; no recordings/downloads. Gentle seams prevent looping clicks.
export function placedBuffer(ctx,kind) {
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
    else {
      const phase=t%8.0,notes=[330,440,392,523],note=notes[Math.floor(t/.25)%notes.length];
      const beat=(phase%.25)/.25,envelope=Math.sin(Math.PI*beat)**2;
      value=phase<.75?Math.sin(t*tau*note)*envelope*.20:0;
    }
    data[i]=value*seam;
  }
  return buffer;
}
