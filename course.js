// The song and the course. Every obstacle sits on a beat, so the course follows the song.
// To use another song: change bpm / beats / files here, and move the beats in NOTES if needed.
import {sm,cr} from './rig.js';
const F1=[41,[65,69,72,76]],G1=[43,[67,71,74,79]],A1=[45,[69,72,76,79]],C1=[36,[67,72,76,79]];
export const SONGS=[
 {name:'朝の屋上',sub:'132 BPM・34秒',bpm:132,land:70,end:74,gauge:1,fg:1.25,loop:[16,48],files:['normal.mp3','fever.mp3'],chords:[F1,G1,A1,C1],
  notes:[[8,'low'],[12,'high'],[16,'gap'],[20,'low'],[22,'low'],[24,'high'],[28,'climb'],[32,'wall'],[36,'low'],[38,'high'],[40,'gap'],[44,'bar'],[48,'low'],[50,'high'],[52,'low'],[54,'gap'],[56,'climb'],[60,'step'],[61,'step'],[62,'step'],[63,'step'],[64,'step'],[66,'final']]},
 {name:'ノリノリ',sub:'156 BPM・62秒',bpm:156,land:152,end:160,gauge:.7,fg:1,loop:[8,136],files:['norinori.mp3','norinori-fever.mp3'],chords:[A1,F1,C1,G1],
  notes:[[8,'low'],[12,'high'],[16,'low'],[20,'gap'],[24,'low'],[26,'low'],[28,'high'],[32,'climb'],[36,'wall'],[40,'low'],[42,'high'],[44,'gap'],[48,'low'],[50,'low'],[52,'high'],[54,'low'],[56,'bar'],[60,'low'],[62,'high'],[64,'gap'],[68,'climb'],[72,'wall'],[76,'low'],[78,'low'],[80,'gap'],[84,'high'],[86,'low'],[88,'bar'],[92,'low'],[94,'high'],[96,'climb'],[100,'gap'],[104,'low'],[106,'high'],[108,'low'],[110,'high'],[112,'wall'],[116,'gap'],[120,'low'],[122,'low'],[124,'bar'],[128,'climb'],[132,'gap'],[136,'low'],[138,'high'],[142,'step'],[143,'step'],[144,'step'],[145,'step'],[146,'step'],[148,'final']]}];
// endless pieces: 32 beats each, starting and ending at the same height
const PIECES=[
 [[2,'low'],[6,'high'],[10,'low'],[12,'low'],[16,'gap'],[20,'high'],[24,'climb'],[29,'gap']],
 [[2,'low'],[4,'high'],[8,'wall'],[12,'low'],[14,'high'],[18,'gap'],[22,'low'],[24,'climb'],[29,'gap']],
 [[2,'high'],[6,'bar'],[10,'low'],[12,'low'],[14,'high'],[18,'climb'],[22,'wall'],[26,'low'],[28,'gap']],
 [[1,'low'],[3,'low'],[5,'high'],[7,'low'],[10,'gap'],[14,'low'],[16,'high'],[18,'low'],[20,'bar'],[25,'step'],[26,'step'],[27,'step'],[28,'step'],[30,'gap']],
 [[1,'low'],[3,'high'],[5,'low'],[7,'high'],[10,'climb'],[14,'climb'],[18,'wall'],[22,'bar'],[26,'low'],[28,'gap']],
 [[1,'low'],[3,'low'],[5,'high'],[7,'low'],[9,'high'],[12,'gap'],[15,'gap'],[18,'gap'],[22,'step'],[23,'step'],[24,'step'],[25,'step'],[26,'step'],[28,'gap']]];
export const EV=12,LEAD=8,PL=32;
export let SONG,SI=0,ENDLESS=false,B,NOTES,LAND,END,DUR,LAY,FIN,ST0,MODS=null;let TB=[],inst=[];
const lerp=(a,b,k)=>a+(b-a)*k,WALLX=4.5,BARX=5.4;
// moves that leave the steady pace: distance covered t seconds after the beat
export const ADV={climb(t){const D=WALLX,nx=D-.47;if(t<.42)return lerp(0,nx,sm(0,1,t/.42)*.6+t/.42*.4);if(t<.54)return nx;return cr([[0,nx],[.45,nx+.12],[.75,D+.2],[1,D+1.2]],Math.min(1,(t-.54)/.56))[0]},
 bar(t){const xa=BARX-.795,xb=BARX+.891;if(t<.38)return lerp(0,xa,t/.38);if(t<.93){const u=(t-.38)/.55,e=lerp(u,sm(0,1,u),.4);return BARX+Math.sin(lerp(-.92,1.1,e))}return lerp(xb,BARX+5.6,Math.min(1,(t-.93)/.5))}};
const H=1/240,read=(tb,T)=>{const f=Math.min(tb.length-1.001,Math.max(0,T/H)),i=Math.floor(f);return lerp(tb[i],tb[i+1],f-i)};
export const X=T=>{if(ENDLESS){if(T<=LEAD*B||!inst.length)return T*EV;let p=inst[0];for(const q of inst)if(T>=q.t)p=q;return p.x+read(p.mod.tb,T-p.t)}return T<=0?T*10.2:read(TB,T)};export const VEL=T=>(X(T+.01)-X(T-.01))/.02;
// lay the ground out from the beats
function gen(list,{endless,land,end}){const N=list.map(([q,k],i,a)=>({q,b:q*B,k,i,room:((a[i+1]?.[0]??q+9)-q)*B,j:null})),fin=endless?1e9:N[N.length-1].q,L=land,tb=[];const v0=T=>{if(endless)return EV;const v=10.2+3.2*Math.min(1,T/(fin*B));return T<L?v:v*Math.pow(Math.max(0,1-(T-L)/1.55),1.4)*.62};
 {let x=0,act=null,x0=0;const sp=N.filter(n=>ADV[n.k]);for(let i=0;i<=(end+(endless?.02:4))/H;i++){const T=i*H;const n=sp.find(n=>T>=n.b&&T<n.b+DUR[n.k]);if(n){if(act!==n){act=n;x0=x}x=x0+ADV[n.k](T-n.b)}else{if(act){x=x0+ADV[act.k](DUR[act.k]);act=null}x+=v0(T)*H}tb.push(x)}}
 const x=T=>read(tb,T),R=[],g=[];let y=20,x0=endless?0:-34,st=[],walls=0;const lastCut=[...N].reverse().find(n=>n.k==='gap');const top=()=>y+st.length*.62;
 const cut=(n,a,b,dy)=>{const t=top();R.push({x0,x1:a,y,steps:st.length?st:null});n.y=t;g.push({n,k:n.k,x0:a,x1:b,y0:t,y1:t+dy});n.gx=[a,b];y=t+dy;st=[];x0=b};
 for(const n of N){const X0=x(n.b);n.x=X0;n.y=top();if(n.k==='low')n.ox=x(n.b+.29);if(n.k==='high')n.ox=x(n.b+.24);if(n.k==='gap')cut(n,x(n.b+.16),x(n.b+.66),endless&&n===lastCut?20-top():n.i%3===0?-.6:-1.1);if(n.k==='climb')cut(n,X0+WALLX-2.3,X0+WALLX,3);if(n.k==='wall'){n.side=walls++%2?1:-1;cut(n,x(n.b+.15),x(n.b+1.12),-.4)}if(n.k==='bar')cut(n,X0+1.2,X0+BARX+5,-1);
  if(n.k==='step'){n.ox=x(n.b+.17);n.sy=[top(),top()+.62];st.push({x:n.ox,y:n.sy[1]})}
  if(n.k==='final')cut(n,x(n.b+.12),x(L-.16),-3.4)}
 const len=x(end);R.push({x0,x1:endless?len:x0+34,y,goal:!endless});return{N,LAY:{R,g},tb,len,fin}}
const made={};
export function setCourse(i,e=false){SI=i;ENDLESS=e;SONG=SONGS[i];B=60/SONG.bpm;const key=i+(e?'e':'');DUR={low:.72,high:.70,gap:.80,climb:1.10,wall:1.24,bar:1.43,step:.375,final:e?1:(SONG.land-SONG.notes[SONG.notes.length-1][0])*B};
 if(e){MODS=made[key]??=PIECES.map((p,k)=>{const m=gen(p,{endless:true,land:1e9,end:PL*B});for(const n of m.N)if(n.k==='wall'&&k%2)n.side*=-1;return{...m,k}});LAND=END=FIN=ST0=1e9;restart()}
 else{const m=made[key]??=gen(SONG.notes,{land:SONG.land*B,end:SONG.end*B});({N:NOTES,LAY,tb:TB}=m);LAND=SONG.land*B;END=SONG.end*B;FIN=m.fin;ST0=NOTES.find(n=>n.k==='step').q}}
// Endless: a plain piece, then a fork with two pieces side by side, then a plain piece again.
export const FZ=6.2;let seq=0,wait=null;const news=[];
const inUse=()=>inst.slice(-1).map(q=>q.mod.k);
function add(k,z,mult){const p=inst.at(-1),n=seq++,mod=MODS[k],o={n,mod,z,zt:0,mult,t:(LEAD+n*PL)*B,x:p?p.x+p.mod.len:LEAD*B*EV,fork:null};inst.push(o);if(inst.length>4)inst.shift();news.push(o);const mp=new Map();for(const s of mod.N){const c={...s,q:s.q+LEAD+n*PL,b:s.b+o.t,x:s.x+o.x,j:null,at0:0,aim:undefined,run:null,kd:null,at:s.at?.clone()};if(c.at){c.at.x+=o.x;c.at.z+=z}if(s.ox!==undefined)c.ox=s.ox+o.x;if(s.bx!==undefined)c.bx=s.bx+o.x;if(s.gx)c.gx=s.gx.map(v=>v+o.x);mp.set(s,c);NOTES.push(c)}
 for(const r of mod.LAY.R)LAY.R.push({...r,x0:r.x0+o.x,x1:r.x1+o.x,steps:r.steps&&r.steps.map(s=>({x:s.x+o.x,y:s.y}))});for(const q of mod.LAY.g)LAY.g.push({...q,n:mp.get(q.n),x0:q.x0+o.x,x1:q.x1+o.x});o.last=mp.get(mod.N.at(-1));if(!z){o.last.fork=true;o.last.owner=o}return o}
export function restart(){if(!ENDLESS)return[];inst=[];NOTES=[];seq=0;wait=null;news.length=0;LAY={R:[{x0:-34,x1:LEAD*B*EV,y:20}],g:[]};wait=add(0,0,1);return advance(0)}
// two routes: the walls of a route must be on its outer side
function pair(){const no=inst.slice(-2).map(q=>q.mod.k),A=[];for(const[H,Es,side]of[[[3,4,5],[0,1],'left'],[[3,5],[0,2],'right']])for(const h of H)for(const e of Es)if(!no.includes(h)&&!no.includes(e))A.push({hard:side,left:side==='left'?h:e,right:side==='left'?e:h});return A[Math.floor(Math.random()*A.length)]}
export function advance(T){if(!ENDLESS)return[];if(wait&&!wait.fork&&T>=wait.t-1.5){wait.fork=pair();wait.fork.x=wait.x+wait.mod.len;news.push({fork:wait.fork,owner:wait})}if(T>0&&NOTES.length>50){const x=X(T)-60;NOTES=NOTES.filter(n=>n.b>T-5);LAY.R=LAY.R.filter(r=>r.x1>x);LAY.g=LAY.g.filter(r=>r.x1>x)}return news.splice(0)}
export function choose(side,T){const p=wait,f=p.fork;f.side=side;p.zt=side==='left'?-FZ:FZ;p.ts=T;const no=[p.mod.k,f.left,f.right];add(f[side],p.zt,f.hard===side?2:1);const free=MODS.map((_,k)=>k).filter(k=>!no.includes(k));wait=add(free[Math.floor(Math.random()*free.length)],0,1);return f}
export const pending=()=>wait;const at=T=>{let p=inst[0];for(const q of inst)if(T>=q.t)p=q;return p};export const mult=T=>ENDLESS?at(T)?.mult??1:1;
export const zAt=T=>{if(!ENDLESS||!inst.length)return 0;const p=at(T),L=p.last.b;return lerp(p.z,p.zt,sm(Math.max(L,p.ts??0),L+.74,T))};
export const ground=x=>{for(const r of LAY.R)if(x>=r.x0-.05&&x<=r.x1+.02){let y=r.y;if(r.steps)for(const s of r.steps)if(x>=s.x)y=s.y;return y}return null};
export const base=x=>{const y=ground(x);if(y!==null)return y;const g=LAY.g.find(g=>x>=g.x0-.1&&x<=g.x1+.1);return g?lerp(g.y0,g.y1,Math.min(1,Math.max(0,(x-g.x0)/(g.x1-g.x0)))):20};
export const BAR={x:BARX,y:2.42},WALL_X=WALLX;
setCourse(0);
