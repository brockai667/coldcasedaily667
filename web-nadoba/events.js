// The verbs of ep05. state(t) is a pure function of time; every event starts on a spoken word ("beat:word" or "beat:word+0.2").
// Every id in ep.start (cam, light, wall, jar, tube, rod, tar, liq, spark, wire, lamp, roll, glow) is a value track; an event {"do":id,"at":..,"dur":..,"ease":..,values} moves it, "home":true moves it back.
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const E={lin:x=>x,io:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,sin:x=>.5-.5*Math.cos(Math.PI*x),out:x=>1-Math.pow(1-x,3),in:x=>x*x*x,expo:x=>x>=1?1:1-Math.pow(2,-10*x),back:x=>1+2.4*Math.pow(x-1,3)+1.4*Math.pow(x-1,2)};
export function timeline(ep,W){
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9'-]/g,'');
 const at=s=>{if(typeof s==='number')return s;const m=s.match(/^(\w+):([^+-]+(?:-[a-z]+)?)?([+-][\d.]+)?$/i);if(m[1]==='END')return W.dur+(+(m[3]||0));
   const b=W.beats.find(x=>x.id===m[1]);if(!b)throw Error('no beat '+s);let t=b.t0;if(m[2]){const w=W.words.find(x=>x.beat===m[1]&&norm(x.w)===norm(m[2]));if(!w)throw Error('no word '+s);t=w.t0;}return t+(+(m[3]||0));};
 const ev=ep.events.map(e=>({...e,t:Math.max(0,at(e.at)),t1:e.until!==undefined?at(e.until):undefined}));
 for(const e of ev)if(e.home)Object.entries(ep.start[e.do]).forEach(([k,v])=>{if(e[k]===undefined)e[k]=v;});
 const by=k=>ev.filter(e=>e.do===k).sort((a,b)=>a.t-b.t);
 const track=(keys,base)=>{const names=Object.keys(base);return t=>{const v={...base};for(const k of keys){if(t<k.t)break;const f=(E[k.ease]||E.io)(clamp((t-k.t)/(k.dur||.001)));for(const n of names)if(k[n]!==undefined)v[n]+=(k[n]-v[n])*f;}return v;};};
 const ids=Object.keys(ep.start),TR=Object.fromEntries(ids.map(k=>[k,track(by(k),ep.start[k])])),burst=by('burst')[0],close=by('close')[0],gone=by('gone')[0],fall=by('fall')[0],shake=by('shake')[0],bolts=by('bolt');
 const texts=by('text');texts.forEach(x=>{if(x.more)x.moreT=at(x.more);if(x.to)x.toT=at(x.to);});
 return {ev,at,texts,burst,close,bolts,state(t){const s={t};for(const k of ids)s[k]=TR[k](t);
   s.tau=!burst||t<burst.t?0:close&&t>=close.t?(t>=close.t+close.dur?0:1.45*(1-E.sin(Math.pow((t-close.t)/close.dur,.85)))):t-burst.t;s.trem=burst&&t<burst.t?clamp(1-(burst.t-t)/.3):shake&&t>shake.t&&t<shake.t+shake.dur?Math.sin(Math.PI*(t-shake.t)/shake.dur):0;
   s.gone=!!gone&&t>=gone.t&&t<gone.t1;s.back=gone&&t>=gone.t1?t-gone.t1:-1;s.fall=fall?t-fall.t:-1;return s;}};}
