// Page glue: loading, input, resizing and the frame loop.
const $=i=>document.getElementById(i),bar=$('bar').firstElementChild,film=new URLSearchParams(location.search).has('film');
const paint=()=>new Promise(r=>film?setTimeout(r,0):requestAnimationFrame(()=>setTimeout(r,0)));
try{
bar.style.width='15%';const[{createGame},body]=await Promise.all([import('./game.js?v=2'),fetch('body.json').then(r=>{if(!r.ok)throw Error('body '+r.status);return r.json()})]);bar.style.width='55%';await paint();
const gl=$('gl'),ui=$('ui'),box=$('box'),touch=matchMedia('(pointer:coarse)').matches;let dpr=Math.min(devicePixelRatio||1,2),q=touch?.62:.75;
const size=()=>[Math.round(box.clientWidth*dpr),Math.round(box.clientHeight*dpr)];let[w,h]=film?[1080,1920]:size();ui.width=w;ui.height=h;
const cfg=film?window.FILM||{}:{};const G=createGame({gl,ui,body,opt:film?{w:cfg.w||1080,h:cfg.h||1920,hq:true,msaa:4,far:260,film:true,...cfg.game,hud:{top:62}}:{w:Math.round(w*q),h:Math.round(h*q),pc:!touch,hq:false,msaa:touch?2:4,far:200,bad:new URLSearchParams(location.search).get('bad')}});
window.G=G;bar.style.width='100%';G.resize(w,h,film?(cfg.w||1080)/1080:q);
if(!film){G.step(1/60);G.render();const check=()=>{while(G.E.level<3&&!G.E.healthy()){G.E.simplify();G.render()}};check();await paint();$('wait').remove();let seen=0;if(!touch)try{ui.focus({preventScroll:true,focusVisible:false})}catch{}
 let last=performance.now(),acc=0,n=0;const loop=now=>{requestAnimationFrame(loop);let dt=(now-last)/1000;last=now;if(dt>.25){dt=.016;n=acc=0}acc+=dt;if(++n===45){const ms=acc/n*1000;if(ms>23&&q>.36){q*=ms>40?.7:.84;G.resize(w,h,q)}n=acc=0}
  dt=Math.min(dt,.05);const k=dt>.024?2:1;for(let i=0;i<k;i++)G.step(dt/k);G.render();ask();if((G.mode==='menu'||G.mode==='run')&&++seen<900&&seen%90===30)check()};requestAnimationFrame(loop);
 new ResizeObserver(()=>{dpr=Math.min(devicePixelRatio||1,2);[w,h]=size();if(w&&h)G.resize(w,h,q)}).observe(box);
 const at=e=>{const r=ui.getBoundingClientRect();return[(e.clientX-r.left)/r.width*ui.width,(e.clientY-r.top)/r.height*ui.height]};
 // judge a tap by when the finger landed, not by when the next picture is drawn
 const when=e=>{const d=(e.timeStamp-last)/1000;return G.T()+(Math.min(.05,Math.max(-.05,d))-.012)*G.rate()};
 ui.addEventListener('pointerdown',e=>{e.preventDefault();ui.focus({preventScroll:true,focusVisible:false});G.A.unlock();const[x,y]=at(e);G.hit(x,y,when(e),e.pointerId,e.timeStamp);try{ui.setPointerCapture(e.pointerId)}catch{}});
 ui.addEventListener('pointermove',e=>{const[x,y]=at(e);G.move(e.pointerId,x,y,when(e))});for(const k of['pointerup','pointercancel'])ui.addEventListener(k,e=>G.up(e.pointerId,when(e)));
 const nm=document.getElementById('nm'),nmi=document.getElementById('nmi');const close=()=>{nm.hidden=true;nmi.blur();ui.focus({preventScroll:true})};nm.querySelector('form').addEventListener('submit',e=>{e.preventDefault();if(G.setName(nmi.value))close();else nmi.focus()});document.getElementById('nmx').addEventListener('click',close);
 const ask=()=>{if(G.ask&&nm.hidden&&(G.mode!=='over'||G.ot>1.1)){G.ask=false;nmi.value=G.name;document.getElementById('nmn').textContent=G.net?.st==='ng'?'その名前は使えません。別の名前にしてください':G.online?'8文字まで。ランキングで全員に公開されます。本名は使わないでください':'8文字まで。ランキングに表示されます';nm.hidden=false;nmi.focus({preventScroll:true})}};
 addEventListener('keydown',e=>{if(!nm.hidden){if(e.key==='Escape')close();return}if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='Escape'||e.code==='KeyP'){if(G.mode==='set'||G.mode==='cal'){G.ui(G.mode==='cal'?'calx':'back');return}G.mode==='pause'?G.ui('resume'):G.pause();return}const k={Space:'tap',Enter:'tap',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[e.code];if(!k)return;e.preventDefault();if(G.mode==='run')G.keys(()=>G.adv?G.key(k,true,when(e)):k==='left'||k==='right'?G.down('k',k==='left'?0:ui.width,0,when(e)):G.tap(when(e)));else if(G.mode==='cal'){if(k==='tap')G.calTap(e.timeStamp)}else if(k==='tap'){const b=G.hud.hits.find(h=>h.id==='go'||h.id==='resume');if(b&&!(G.mode==='over'&&G.ot<.35))G.ui(b.id)}});
 addEventListener('keyup',e=>{const k={Space:'tap',Enter:'tap'}[e.code];if(k&&G.mode==='run')G.keys(()=>G.key(k,false,when(e)))});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){G.pause();G.A.suspend(true)}else if(!G.held())G.A.suspend(false)});
}else window.ready=1;
}catch(e){console.error(e);const m=$('msg');if(m)m.textContent='読み込めませんでした。3D表示に対応したブラウザで開き直してください。';$('bar').style.display='none'}
