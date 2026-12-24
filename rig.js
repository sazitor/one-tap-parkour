import * as T from 'three';
// Character rig: poses, run cycle, and a solver that turns a pose into joint positions.
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const lerp=(a,b,k)=>a+(b-a)*k;
// ---------- pose: [pitch,roll,lean,twist,head,fpL,fpR, aL f,u,s, aR f,u,s, wL f,u,s, wR f,u,s]
const P=(o)=>[o.p||0,o.r||0,o.l||0,o.tw||0,o.h||0,...(o.f||[.6,.6]),...o.aL,...o.aR,...o.wL,...o.wR];
export const POSE={
 leap:P({l:.3,h:-.25,tw:.25,f:[.5,1.1],aL:[.62,-.42,.02],aR:[-.68,-.36,.05],wL:[.18,.02,.40],wR:[.44,.16,.14]}),
 leap2:P({l:.1,h:.1,tw:-.1,f:[.3,.7],aL:[.45,-.62,.04],aR:[-.1,-.62,.05],wL:[.36,.05,.26],wR:[.38,.08,.24]}),
 land:P({l:.25,h:.1,f:[0,0],aL:[.32,-.68,.04],aR:[.2,-.7,.04],wL:[.40,-.08,.12],wR:[.42,-.06,.10]}),
 crouch:P({l:.85,h:-.5,f:[.1,.35],aL:[.16,-.38,.06],aR:[-.08,-.38,.08],wL:[.40,-.26,.06],wR:[.34,-.28,.12]}),
 ball:P({l:1.1,h:.6,f:[.5,.5],aL:[.3,-.3,.02],aR:[.24,-.26,.02],wL:[.3,-.2,.02],wR:[.32,-.2,.02]}),
 dive:P({p:.75,l:.15,h:-.6,f:[1.2,1.2],aL:[-.35,-.7,.03],aR:[-.5,-.6,.03],wL:[.15,.5,.05],wR:[.15,.5,.05]}),
 kong:P({p:.95,l:.2,h:-.7,f:[1,1],aL:[.12,-.38,.1],aR:[.05,-.36,.1],wL:[.4,-.1,.04],wR:[.4,-.1,.04]}),
 through:P({p:-.1,l:.25,h:-.1,f:[.3,.3],aL:[.52,-.32,.03],aR:[.44,-.4,.03],wL:[-.2,-.35,.16],wR:[-.2,-.35,.16]}),
 speed:P({r:-.75,l:.3,h:-.1,f:[.5,.9],aL:[.35,-.5,-.1],aR:[-.25,-.62,.15],wL:[.1,-.52,.12],wR:[.36,.0,.22]}),
 slide:P({p:-.75,l:.25,h:.35,f:[-.2,.2],aL:[.42,-.72,.04],aR:[.32,-.38,.08],wL:[-.2,-.34,.25],wR:[.42,.0,.12]}),
 hang:P({l:.05,h:-.2,f:[.9,.9],aL:[-.1,-.82,.03],aR:[-.18,-.78,.03],wL:[.02,.54,.02],wR:[.02,.54,.02]}),
 hangF:P({l:.15,h:.1,f:[.8,.8],aL:[.42,-.7,.03],aR:[.36,-.74,.03],wL:[.02,.54,.02],wR:[.02,.54,.02]}),
 wallk:P({p:-.24,l:.05,h:-.45,f:[-1.1,-.9],aL:[.24,-.62,.05],aR:[.26,-.36,.1],wL:[.42,.15,.1],wR:[.25,.35,.2]}),
 fly:P({l:.1,h:-.4,f:[.7,.9],aL:[.25,-.5,.05],aR:[-.2,-.68,.08],wL:[.34,.26,.10],wR:[.38,.32,.06]}),
 mantle:P({l:.75,h:-.4,f:[.4,.9],aL:[.38,-.3,.1],aR:[-.05,-.8,.03],wL:[.2,-.45,.05],wR:[.2,-.45,.05]}),
 stand:P({l:.02,h:-.05,f:[0,0],aL:[.08,-.79,.07],aR:[-.1,-.79,.09],wL:[.02,-.5,.1],wR:[.02,-.5,.1]}),
};
export const cr=(K,p)=>{let i=0;while(i<K.length-2&&p>K[i+1][0])i++;const a=K[Math.max(0,i-1)],b=K[i],c=K[i+1],d=K[Math.min(K.length-1,i+2)],h=c[0]-b[0],u=(p-b[0])/h;
 return b.slice(1).map((_,j)=>{j++;const m0=(c[j]-a[j])/((c[0]-a[0])||1)*h,m1=(d[j]-b[j])/((d[0]-b[0])||1)*h,u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*b[j]+(u3-2*u2+u)*m0+(-2*u3+3*u2)*c[j]+(u3-u2)*m1})};
const LEG=[[0,.4,0,-.15],[.05,.21,0,0],[.12,-.05,0,.05],[.18,-.28,.05,.35],[.24,-.5,.17,.85],[.38,-.62,.5,1.25],[.5,-.32,.7,1.1],[.64,.18,.62,.7],[.78,.5,.42,.35],[.9,.56,.17,0],[1,.4,0,-.15]];
export const DC=4.0;
export const hipH=ph=>.85+.04*Math.cos(4*Math.PI*(ph-.37));
export function runPose(ph,o={}){const w=x=>((x%1)+1)%1,h=hipH(ph),A=cr(LEG,w(ph)),B=cr(LEG,w(ph+.5)),s=Math.cos(2*Math.PI*(ph-.02)); // s=1: L foot front -> R arm front
 const arm=k=>[lerp(-.22,.40,(k+1)/2),lerp(-.33,.02,(k+1)/2),lerp(.12,-.05,(k+1)/2)];
 let wl=arm(-s),wr=arm(s);if(o.beam){wl=[.24-s*.08,-.04+.09*s,.40];wr=[.24+s*.08,-.04-.09*s,.40]}
 return P({l:o.l??.24,tw:-.28*s,h:-.12,r:o.r||0,f:[A[2],B[2]],aL:[A[0],-h+.09+A[1],o.beam?-.05:.0],aR:[B[0],-h+.09+B[1],o.beam?-.05:.0],wL:wl,wR:wr});}
// pins: [{limb:'wL'|'wR', k:'bar'|'top'|'ledge', w:0..1, p:Vector3}] hold a hand on a world point
export const ik=(a,c,l1,l2,pole)=>{const d=c.clone().sub(a);let L=d.length();const m=(l1+l2)*.998;if(L>m){d.multiplyScalar(m/L);L=m}if(L<.12){L=.12;d.setLength(.12)}const e=a.clone().add(d);const n=d.clone().normalize();
 const h=(l1*l1-l2*l2+L*L)/(2*L),r=Math.sqrt(Math.max(0,l1*l1-h*h));const q=pole.clone().addScaledVector(n,-pole.dot(n)).normalize();return[a.clone().addScaledVector(n,h).addScaledVector(q,r),e]};
export function solve(pel,q,yaw=0,pins=[]){const s={yaw};const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
 const Q=new T.Quaternion().setFromAxisAngle(Y,-s.yaw).multiply(new T.Quaternion().setFromAxisAngle(X,q[1])).multiply(new T.Quaternion().setFromAxisAngle(Z,-q[0]));
 const L=(f,u,sd)=>V(f,u,sd).applyQuaternion(Q);
 const l1=q[2]*.5,l2=q[2]*1.15,waist=pel.clone().add(L(.2*Math.sin(l1),.2*Math.cos(l1),0)),up=L(Math.sin(l2),Math.cos(l2),0),chest=waist.clone().addScaledVector(up,.26);
 const Qc=Q.clone().multiply(new T.Quaternion().setFromAxisAngle(Z,-l2)).multiply(new T.Quaternion().setFromAxisAngle(Y,-q[3]));
 const o={pel,waist,chest,Q,Qc};const f=L(1,0,0);
 for(const[S,sg,ai,wi,fi]of[['L',-1,7,13,5],['R',1,10,16,6]]){
  const hip=pel.clone().add(L(0,-.03,sg*.109)),an=pel.clone().add(L(q[ai],q[ai+1],sg*(.09+q[ai+2])));
  const[kn,ank]=ik(hip,an,.427,.42,L(1,.25,sg*.12));o['hip'+S]=hip;o['kn'+S]=kn;o['an'+S]=ank;
  o['toe'+S]=ank.clone().add(L(Math.cos(q[fi])*.17,-Math.sin(q[fi])*.17,sg*.015));o['heel'+S]=ank.clone().add(L(-Math.sin(q[fi])*.0-.05*Math.cos(q[fi]),.05*Math.sin(q[fi]),0));
  o['sole'+S]=L(-Math.sin(q[fi]),-Math.cos(q[fi]),0);
  const sh=chest.clone().add(V(.01,-.03,sg*.188).applyQuaternion(Qc));let w=sh.clone().add(V(q[wi],q[wi+1],sg*q[wi+2]).applyQuaternion(Qc));
  const fw=V(1,0,0).applyQuaternion(Qc),inn=V(0,-.15,-sg).applyQuaternion(Qc);let hf=null,hn=inn.clone(),cur=.98,hk=0;
  for(const p of pins)if(p.limb==='w'+S){const k=p.w;if(k>0){const[f0,n0,c0]=p.k==='bar'?[V(.35,.9,0),V(.95,-.3,0),1.15]:p.k==='ledge'?[V(.30,.95,0),V(.97,-.25,0),1.05]:[V(1,.05,-sg*.25),V(.05,-1,0),.06];f0.normalize();n0.normalize();
    w.lerp(p.p.clone().addScaledVector(f0,-.095).addScaledVector(n0,-.022),k);if(k>hk){hk=k;o['led'+S]=p.k==='ledge'?k:0;hf=f0;hn=inn.clone().lerp(n0,k).normalize();cur=lerp(.98,c0,k)}}}
  o['hf'+S]=hf;o['hn'+S]=hn;o['hk'+S]=hk;o['cur'+S]=cur;
  const[el,wr]=ik(sh,w,.255,.264,V(-.8,-.6,sg*.45).applyQuaternion(Qc).lerp(V(-.1,-.55,sg*1.3),o['led'+S]||0));o['sh'+S]=sh;o['el'+S]=el;o['wr'+S]=wr;}
 const hq=Qc.clone().multiply(new T.Quaternion().setFromAxisAngle(Z,-q[4]+l2*.55)).multiply(new T.Quaternion().setFromAxisAngle(Y,q[3]));o.neck=chest.clone().addScaledVector(up,.04);o.head=chest.clone().add(V(.03,.235,0).applyQuaternion(hq));o.Qh=hq;return o;}
