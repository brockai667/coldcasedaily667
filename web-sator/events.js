// The verbs of the stone slab. state(t) is a pure function of time; every event starts on a spoken word ("beat:word" or "beat:word+0.2").
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,f)=>a+(b-a)*f;
export const E={lin:x=>x,io:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,sin:x=>.5-.5*Math.cos(Math.PI*x),out:x=>1-Math.pow(1-x,3),in:x=>x*x*x,expo:x=>x>=1?1:1-Math.pow(2,-10*x),back:x=>1+2.4*Math.pow(x-1,3)+1.4*Math.pow(x-1,2)};
export const rnd=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x);};
const ALL=[...Array(25).keys()],P=.365,X=i=>(i%5-2)*P,Y=i=>(2-Math.floor(i/5))*P;
// which letters a light run touches, and in what order: [cell, step number]
const line=l=>{const k=+l[1];if(l==='rows')return ALL.map(i=>[i,Math.floor(i/5)]);if(l==='all')return ALL.map(i=>[i,0]);if(l==='diag')return ALL.map(i=>[i,i%5+Math.floor(i/5)]);if(l==='out')return ALL.map(i=>[i,Math.max(Math.abs(i%5-2),Math.abs(Math.floor(i/5)-2))]);if(l==='in')return ALL.map(i=>[i,2-Math.max(Math.abs(i%5-2),Math.abs(Math.floor(i/5)-2))]);
 return [0,1,2,3,4].map(j=>[l[0]==='r'?k*5+j:j*5+k,j]);};
// 25 letters -> PATERNOSTER across and down with one shared N, two A and two O left over
export function crossMap(rows,pt=.172){const W='PATERNOSTER',T=[];for(let k=0;k<11;k++)T.push({c:W[k],x:(k-5)*pt,y:0,w:k===5?'n':'h',k});for(let k=0;k<11;k++)if(k!==5)T.push({c:W[k],x:0,y:(5-k)*pt,w:'v',k});
 T.push({c:'A',x:-.56,y:.56,w:'ao',k:0},{c:'O',x:.56,y:.56,w:'ao',k:1},{c:'A',x:-.56,y:-.56,w:'ao',k:2},{c:'O',x:.56,y:-.56,w:'ao',k:3});
 const S=rows.join(''),out=Array(25);for(const c of new Set(S)){const a=ALL.filter(i=>S[i]===c),b=T.filter(q=>q.c===c);if(a.length!==b.length)throw Error('letters do not fit '+c);let best=1e9,bp=null;const perm=(p,u)=>{if(p.length===a.length){let s=0;p.forEach((j,n)=>{s+=(X(a[n])-b[j].x)**2+(Y(a[n])-b[j].y)**2;});if(s<best){best=s;bp=p.slice();}return;}for(let j=0;j<b.length;j++)if(!u.has(j)){u.add(j);p.push(j);perm(p,u);p.pop();u.delete(j);}};perm([],new Set());a.forEach((i,n)=>out[i]=b[bp[n]]);}
 return out;}
export function timeline(ep,W,rows){
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9'-]/g,'');
 const at=s=>{if(typeof s==='number')return s;const m=s.match(/^(\w+):([^+-]+(?:-[a-z]+)?)?([+-][\d.]+)?$/i);if(m[1]==='END')return W.dur+(+(m[3]||0));
   const b=W.beats.find(x=>x.id===m[1]);let t=b.t0;if(m[2]){const w=W.words.find(x=>x.beat===m[1]&&norm(x.w)===norm(m[2]));if(!w)throw Error('no word '+s);t=w.t0;}return t+(+(m[3]||0));};
 const ev=ep.events.map(e=>({...e,t:at(e.at),t1:e.until!==undefined?at(e.until):undefined}));
 for(const e of ev)if(e.home)Object.entries(ep.start[e.do]).forEach(([k,v])=>{if(e[k]===undefined)e[k]=v;});
 const by=k=>ev.filter(e=>e.do===k).sort((a,b)=>a.t-b.t),one=k=>by(k)[0];
 // value tracks: keys {t,dur,ease,...values}; every key blends from whatever was reached before
 const track=(keys,base)=>{const names=Object.keys(base);return t=>{const v={...base};for(const k of keys){if(t<k.t)break;const f=(E[k.ease]||E.io)(clamp((t-k.t)/(k.dur||.001)));for(const n of names)if(k[n]!==undefined)v[n]+=(k[n]-v[n])*f;}return v;};};
 const cam=track(by('cam'),{...ep.start.cam}),light=track(by('light'),{...ep.start.light}),set=track(by('set'),{...ep.start.set});
 // light runs through the letters
 const IG=[];by('run').forEach(e=>line(e.line).forEach(([i,k])=>{const m=e.line==='diag'?8:4,q=(e.rev?m-k:k),t=e.t+q*(e.step??.1);IG.push({i,t,t1:(e.t1??t+.5)+q*(e.out??0),p:e.peak??1,f:e.fade??.3,dust:e.dust??1});}));
 const glow=t=>{const a=new Array(25).fill(0);for(const q of IG){const u=t-q.t;if(u<=0)continue;const v=q.p*clamp(u/.06)*(1+.8*Math.exp(-u/.10))*(t<q.t1?1:Math.exp(-(t-q.t1)/q.f));if(v>a[q.i])a[q.i]=v;}return a;};
 const days=one('days'),sw=one('swap'),back=one('back'),cr=one('cross'),burn=one('burn'),thr=one('throw'),arms=by('arm'),map=crossMap(rows);
 const texts=by('text');texts.forEach(x=>{if(x.more)x.moreT=at(x.more);});
 const X3=cr?{l:cr.t,f:at(cr.form),d:at(cr.drop),e:at(cr.end)}:null;if(cr){cr.fm=X3.f;cr.dr=X3.d;cr.land=map.map((g,i)=>+(X3.d+.26*rnd(i,42)+.10*Math.abs(g.y+.2)+Math.sqrt(2*(g.y+.984)/11)).toFixed(3));}
 return {ev,at,texts,IG,map,cross:X3,thr,
  state(t){const s={t,cam:cam(t),light:light(t),v:set(t),g:glow(t),yaw:0,slab:1,plate:null,cross:null,arm:{h:-1,v:-1,ao:-1}},v=s.v,L=s.light;
   for(let i=0;i<25;i++)s.g[i]=Math.max(s.g[i],v.ember*(.82+.18*Math.sin(t*2*Math.PI*Math.round(W.dur*(.5+.35*rnd(i,3)))/W.dur+i*2.1)));   // embers breathe; whole number of waves = the loop closes
   if(days&&t>days.t-.2&&t<days.t1+.45){const w=clamp((t-days.t+.2)/.25)*clamp((days.t1+.45-t)/.45),u=Math.max(0,(t-days.t)/(days.t1-days.t)*days.n),f=clamp(u>=days.n?1:u%1),h=Math.sin(Math.PI*f);L.az=mix(L.az,-80+160*f,w);L.el=mix(L.el,10+44*h,w);L.int=mix(L.int,.22+2.9*Math.pow(h,.7),w);L.red=mix(L.red,.62*Math.pow(1-h,2),w);L.fill=mix(L.fill,.06+.17*h,w);}
   if(sw&&t>=sw.t&&t<back.t){const u=E.io(clamp((t-sw.t)/sw.dur));if(u<.5)s.yaw=u*Math.PI;else{s.slab=0;const n=ALL.map(i=>t-burn.t-i*burn.step);s.plate={yaw:(u-1)*Math.PI,ink:n.map(a=>clamp(a/.10)),em:n.map(a=>a<=0?0:clamp(a/.05)*(Math.exp(-a/.14)*1.2+.42*Math.exp(-a/.26))),fly:t-thr.t,hot:v.hot,n};}}
   if(X3&&t>=X3.l&&t<X3.e)s.cross={l:t-X3.l,f:t-X3.f,d:t-X3.d};arms.forEach(a=>{if(t>=a.t)s.arm[a.w]=t-a.t;});
   return s;}};}
