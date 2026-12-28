// The verbs. state(t) is a pure function of time; every event starts on a spoken word ("beat:word" or "beat:word+0.2").
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const E={lin:x=>x,io:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,sin:x=>.5-.5*Math.cos(Math.PI*x),out:x=>1-Math.pow(1-x,3),in:x=>x*x*x,expo:x=>x>=1?1:1-Math.pow(2,-10*x),back:x=>1+2.4*Math.pow(x-1,3)+1.4*Math.pow(x-1,2)};
const D=Math.PI/180;
export function timeline(ep,W){
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9'-]/g,'');
 const at=s=>{if(typeof s==='number')return s;const m=s.match(/^(\w+):([^+-]+(?:-[a-z]+)?)?([+-][\d.]+)?$/i);if(m[1]==='END')return W.dur+(+(m[3]||0));
   const b=W.beats.find(x=>x.id===m[1]);let t=b.t0;if(m[2]){const w=W.words.find(x=>x.beat===m[1]&&norm(x.w)===norm(m[2]));if(!w)throw Error('no word '+s);t=w.t0;}return t+(+(m[3]||0));};
 const ev=ep.events.map(e=>({...e,t:at(e.at),t1:e.until!==undefined?at(e.until):undefined}));
 for(const e of ev)if(e.home)Object.entries(ep.start[e.do]).forEach(([k,v])=>{if(e[k]===undefined)e[k]=v;});
 const by=k=>ev.filter(e=>e.do===k).sort((a,b)=>a.t-b.t);
 // value tracks: keys {t,dur,ease,...values}; every key blends from whatever was reached before
 const track=(keys,base)=>{const names=Object.keys(base);return t=>{const v={...base};for(const k of keys){if(t<k.t)break;const f=(E[k.ease]||E.io)(clamp((t-k.t)/(k.dur||.001)));for(const n of names)if(k[n]!==undefined)v[n]+=(k[n]-v[n])*f;}return v;};};
 const cam=track(by('cam'),{...ep.start.cam}),light=track(by('light'),{...ep.start.light}),inner=track(by('inner'),{int:ep.start.inner}),wall=track(by('wall'),{z:ep.start.wall}),pose=track(by('pose'),{x:0,y:0,z:0,s:1,tx:0,tz:0,piv:0}),turns=by('turn');
 const total=turns.reduce((a,k)=>a+k.deg,0),goal=Math.round((total+W.dur*ep.start.drift)/360)*360,drift=(goal-total)/W.dur;
 const yaw=t=>{let y=drift*t;for(const k of turns)y+=k.deg*(E[k.ease]||E.io)(clamp((t-k.t)/k.dur));return y*D;};
 const one=k=>by(k)[0],burst=one('burst'),close=one('close'),mult=one('multiply'),sizes=one('sizes'),handle=one('handle'),knit=one('thread'),gauge=one('gauge');
 const parts=by('parts'),holes=one('holes'),trace=one('trace'),rock=one('rock'),flip=one('turnpart'),clean=track(by('clean'),{v:0}),lift=track(by('lift'),{v:0}),run=one('ringrun'),recap=one('recap'),lost=ep.lost?{u:at(ep.lost.until),f:at(ep.lost.from)}:null,mud=track(by('mud').map(e=>({...e,v:e.to})),{v:ep.start.mud||0});
 const texts=by('text');texts.forEach(x=>{if(x.more)x.moreT=at(x.more);});
 return {ev,drift,at,texts,burst,close,mult,sizes,handle,knit,
  state(t){const s={t,cam:cam(t),light:light(t),inner:inner(t).int,wall:wall(t).z,pose:pose(t),yaw:yaw(t)};
   // soil: tau = seconds since the shell broke; runs backwards at the end
   let tau=0,trem=0;
   if(burst&&t>=burst.t)tau=t-burst.t;else if(burst)trem=clamp(1-(burst.t-t)/.34);
   if(close&&t>=close.t){const f=clamp((t-close.t)/(close.dur));tau=1.25*(1-E.sin(Math.pow(f,.8)));trem=0;}
   s.tau=tau;s.trem=trem;s.soilOn=tau<2.2;
   s.mult=mult?{wave:t-at(mult.wave),on:t>=mult.t&&t<(mult.t1+.8),up:t-mult.t,down:t-mult.t1,off:mult.off?clamp((t-at(mult.off))/(at(mult.offTo)-at(mult.off))):0}:{on:false};
   s.sizes=sizes?{on:t>=sizes.t&&t<sizes.t1+.5,up:t-sizes.t,down:t-sizes.t1}:{on:false};
   s.handle=handle?{on:t>=handle.t&&t<handle.t1,a:t-handle.t,swing:t-at(handle.swing),drop:t-at(handle.drop)}:{on:false};
   s.gauge=gauge?{on:t>=gauge.t&&t<gauge.t1+.4,up:t-gauge.t,down:t-gauge.t1}:{on:false};
   s.knit=knit?{on:t>=knit.t&&t<knit.t1+1.3,a:clamp((t-knit.t)/knit.dur),tight:clamp((t-at(knit.tight))/.18),off:t-knit.t1,turns:Math.max(0,(yaw(Math.min(t,at(knit.tight)))-yaw(knit.t))/6.28318),a0:-.68+yaw(knit.t)}:{on:false};
   s.mud=mud(t).v;const hid=parts.find(e=>e.hide);s.holes=holes?(hid&&t<hid.t+.15?999:39*Math.max(0,(t-holes.t)/holes.dur)):0;s.back=holes&&t>=holes.t?clamp((at('holes:buried')+.45-t)/.3):0;
   s.trace=null;if(trace&&t>trace.t&&t<at(trace.winter)+.85){const a=.70,ts=at(trace.summer),tw=at(trace.winter)+.12,u=E.sin(clamp((t-trace.t-.15)/(ts-trace.t-.10))),d=E.io(clamp((t-ts-.12)/(tw-ts-.12))),an=-a+2*a*u-2*a*d;s.trace={an,lo:-a,hi:-a+2*a*u,k:clamp((t-trace.t)/.2)*clamp((tw+.72-t)/.35)};}
   s.clean=clean(t).v;s.lift=lift(t).v;s.run=run?{f:(t-run.t)/run.dur,t0:run.t}:null;const ri=recap?Math.floor((t-recap.t)/recap.step):-1;s.recap=ri>=0&&ri<3?{i:ri,u:t-recap.t-ri*recap.step,step:recap.step}:null;
   s.gr=1;s.left=1;if(lost){s.gr=t<lost.u?1:t<lost.f?1-clamp((t-lost.u)/.3):clamp((t-lost.f)/.3);s.left=t<lost.u?0:t<lost.f?1:1-clamp((t-lost.f)/.3);}else s.gr=0;
   s.rock=rock&&t>rock.t?Math.sin((t-rock.t)*6.2)*.24*clamp((t-rock.t)/.3)*clamp((rock.t1+.3-t)/.3):0;s.flip=flip?E.io(clamp((t-flip.t)/flip.dur))*(1-E.io(clamp((t-flip.t1)/.4))):0;
   // parts: every part is out (0) or in (1); the last command before t wins
   s.part=(name,i,n)=>{let v=1,hit=-1;for(const e of parts){const li=e.show||e.hide,k=li.indexOf(name);if(k<0)continue;const t0=e.t+(e.stagger||0)*(name==='dots'?i:k);if(t<t0)continue;const f=clamp((t-t0)/e.dur);v=e.show?Math.max(0,E.back(f)):1-E.in(f);hit=e.show?t-t0:-1;}return{v,hit};};
   return s;}};}
