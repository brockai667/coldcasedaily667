// The verbs of the stone sphere episode. state(t) is a pure function of time; every event starts on a spoken word ("beat:word" or "beat:word+0.2").
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const E={lin:x=>x,io:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,sin:x=>.5-.5*Math.cos(Math.PI*x),out:x=>1-Math.pow(1-x,3),in:x=>x*x*x,expo:x=>x>=1?1:1-Math.pow(2,-10*x),back:x=>1+2.4*Math.pow(x-1,3)+1.4*Math.pow(x-1,2)};
const D=Math.PI/180;
export function timeline(ep,W){
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9'-]/g,'');
 const at=s=>{if(typeof s==='number')return s;const m=s.match(/^(\w+):([^+-]+(?:-[a-z]+)?)?([+-][\d.]+)?$/i);if(m[1]==='END')return W.dur+(+(m[3]||0));
   const b=W.beats.find(x=>x.id===m[1]);let t=b.t0;if(m[2]){const w=W.words.find(x=>x.beat===m[1]&&norm(x.w)===norm(m[2]));if(!w)throw Error('no word '+s);t=w.t0;}return t+(+(m[3]||0));};
 // sub-times written as words get a numeric twin (hit -> hitT), so that the sound script can read them too
 const ev=ep.events.map(e=>{const o={...e,t:at(e.at),t1:e.until!==undefined?at(e.until):undefined};for(const k of['hit','two','line','n'])if(typeof e[k]==='string')o[k+'T']=at(e[k]);return o;});
 for(const e of ev)if(e.home)Object.entries(ep.start[e.do]).forEach(([k,v])=>{if(e[k]===undefined)e[k]=v;});
 const by=k=>ev.filter(e=>e.do===k).sort((a,b)=>a.t-b.t);
 const track=(keys,base)=>{const names=Object.keys(base);return t=>{const v={...base};for(const k of keys){if(t<k.t)break;const f=(E[k.ease]||E.io)(clamp((t-k.t)/(k.dur||.001)));for(const n of names)if(k[n]!==undefined)v[n]+=(k[n]-v[n])*f;}return v;};};
 const cam=track(by('cam'),{...ep.start.cam}),light=track(by('light'),{...ep.start.light}),inner=track(by('inner'),{int:ep.start.inner}),wall=track(by('wall'),{z:ep.start.wall}),turns=by('turn');
 const yaw=t=>{let y=0;for(const k of turns)y+=k.deg*(E[k.ease]||E.io)(clamp((t-k.t)/k.dur));return y*D;};
 const x={};for(const k of['blast','dud','mend','rough','peck','age','man','gauge','lift','rollin','plants','grid','five','lines','glow','ring'])x[k]=by(k)[0];
 const hits=[...Array(x.peck.hits)].map((_,i)=>x.peck.t+(x.peck.t1-x.peck.t)*i/(x.peck.hits-1));
 const texts=by('text');texts.forEach(q=>{if(q.more)q.moreT=at(q.more);});
 const on=(e,tail=0)=>t=>({on:t>=e.t&&t<e.t1+tail,up:t-e.t,down:t-e.t1});
 const man=on(x.man,.35),gauge=on(x.gauge,.4),roll=on(x.rollin,2.1),plants=on(x.plants,.8),five=on(x.five,2.2),grid=on(x.grid,.5);
 return {ev,at,texts,x,hits,
  state(t){const s={t,cam:cam(t),light:light(t),inner:inner(t).int,wall:wall(t).z,yaw:yaw(t)};
   s.tau=Math.max(0,t-x.blast.t);s.boom=t>=x.blast.t;s.fall=t-x.dud.t;s.mend=(t-x.mend.t)/x.mend.dur;s.end=t-x.glow.t;
   s.pcs=t<x.mend.t+x.mend.dur||s.end>=0;                                        // broken pieces are shown, otherwise the whole ball
   const pre=clamp(1-(x.blast.t-t)/.22);
   s.gap=s.end>=0?ep.start.gap*E.back(clamp(s.end/.42)):ep.start.gap*(1+.8*pre*pre);s.trem=s.end>=0?.35*clamp((s.end-.3)/.5):t<x.blast.t?.35+pre:0;
   s.gold=s.end>=0?1:1-clamp(s.fall/.42);s.glow=s.end>=0?clamp(s.end/.25):Math.exp(-Math.max(0,s.fall)/.10);
   s.rough=(t-x.rough.t)/x.rough.dur;s.flk=s.rough>0&&t<x.peck.t1+2.2;s.age=t<x.rough.t+x.rough.dur*.75?1:E.sin(clamp((t-x.age.t)/x.age.dur));
   // the heavy drop: up slowly, down with gravity, lands exactly on the word
   const L=x.lift,H=.36,g=13,tf=Math.sqrt(2*H/g),f=t-(L.hitT-tf);s.hit=t-L.hitT;s.lift=t<L.t?0:f<0?H*E.io(clamp((t-L.t)/(L.hitT-tf-L.t-.05))):s.hit<0?H-.5*g*f*f:.022*Math.max(0,Math.sin(Math.min(Math.PI,s.hit/.10*Math.PI)));
   const sh=(q,a,k)=>q>0?a*Math.exp(-q/k)*Math.sin(q*74.):0;s.shx=sh(s.tau,.050,.16)+sh(s.hit,.014,.12);s.shy=sh(s.tau*1.13,.040,.16)+sh(s.hit*1.1,.050,.13);
   s.man=man(t);s.gauge=gauge(t);s.roll=roll(t);s.plants=plants(t);s.five=five(t);const gr=grid(t);s.grid=gr.on?clamp(gr.up/.5)*(1-clamp(gr.down/.45)):0;
   const l=x.lines,out=clamp((t-l.t1)/.5),dr=(t0,d)=>t<t0?0:out>0?1+out*.9999:E.sin(clamp((t-t0)/d));
   s.seg=out>=1||t<l.t?null:{a:i=>dr(l.t+i*.20,.24),b:i=>dr(l.twoT+i*.20,.24),n:dr(l.lineT,.62),ar:dr(l.lineT+.58,.14),N:i=>dr(l.nT+i*.09,.12)};
   s.ring=x.ring&&t>=x.ring.t?[E.sin(clamp((t-x.ring.t)/x.ring.dur)),1-clamp((t-x.ring.t1)/.30)]:[0,0];
   s.wide=s.roll.on||s.plants.on||s.five.on||s.grid>0;s.fog=s.roll.on||s.plants.on?clamp(s.roll.up/.4)*(1-clamp(s.plants.down/.4)):0;
   return s;}};}
