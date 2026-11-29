import {cardOverTarget} from './exchange-flow.js?v=exchange-v10';
import {makeLetters,stepPapers} from './paper-physics.js?v=interactive-v7';
export function createNamePapers({stage,onListen,onDeliver}){
  const canvas=document.createElement('canvas');canvas.className='paper-canvas';canvas.setAttribute('aria-label','움직일 수 있는 이름 종이 조각');canvas.setAttribute('role','img');stage.append(canvas);
  const card=document.createElement('button');card.type='button';card.className='physical-name-card';card.hidden=true;card.innerHTML='<small>내가 불리고 싶은 이름</small><strong></strong><span>눌러서 듣기</span>';stage.append(card);
  const target=document.createElement('div');target.className='name-receiver';target.hidden=true;target.innerHTML='<span>여기에 카드를 놓아 주세요</span>';stage.append(target);
  const arrival=document.createElement('div');arrival.className='name-handoff';arrival.hidden=true;arrival.setAttribute('role','status');stage.append(arrival);let arrivalTimer=0;
  const cursor=document.createElement('div');cursor.className='hand-cursor';cursor.hidden=true;stage.append(cursor);
  const ctx=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
  let identity='',w=1,h=1,bodies=[],state={active:false,phase:''},x=.64,y=.66,drag=null,level=0,collected=false,collectedAt=0,lastPhase='',lastTime=performance.now(),press=null,dragged=false;
  const palette=['#f5d66d','#e7957a','#94b9ad','#6d9cae','#fff3c8'];
  function size(){const oldW=w,oldH=h;w=stage.clientWidth||1;h=stage.clientHeight||1;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(dpr,0,0,dpr,0,0);for(const b of bodies){b.x*=w/oldW;b.y*=h/oldH;}place();}
  function restingPoint(){return state.role==='professor'?{x:.30,y:.565}:{x:.84,y:.62};}
  function arrive(){const p=restingPoint();arrival.style.left=p.x*100+'%';arrival.style.top=p.y*100+'%';arrival.innerHTML='<span class="handoff-seal">✓</span><span class="handoff-note">'+(state.role==='professor'?'이름 카드, 잘 받았어요.':'네 이름, 잘 들을게!')+'</span>'+Array.from({length:7},(_,i)=>'<i style="--angle:'+i*51+'deg;--delay:'+i*.025+'s">✦</i>').join('');arrival.hidden=false;card.classList.remove('just-delivered');void card.offsetWidth;card.classList.add('just-delivered');document.dispatchEvent(new Event('name-card-delivered'));clearTimeout(arrivalTimer);arrivalTimer=setTimeout(()=>{arrival.hidden=true;card.classList.remove('just-delivered');},2300);}
  function targetPoint(){const r=target.getBoundingClientRect(),s=stage.getBoundingClientRect();return{x:(r.left+r.width/2-s.left)/s.width,y:(r.top+r.height/2-s.top)/s.height};}
  function nearTarget(){return !target.hidden&&cardOverTarget(card.getBoundingClientRect(),target.getBoundingClientRect());}
  function snap(){const p=targetPoint();if(Number.isFinite(p.x)&&Number.isFinite(p.y)){x=p.x;y=p.y;}place();}
  function fitName(){
    const label=card.querySelector('strong');
    if(card.hidden||!card.clientWidth)return;
    label.style.fontSize='22px';
    const style=getComputedStyle(label),cardStyle=getComputedStyle(card);
    const available=card.clientWidth-parseFloat(cardStyle.paddingLeft)-parseFloat(cardStyle.paddingRight);
    ctx.font=style.font;
    const measured=ctx.measureText(label.textContent).width;
    label.style.fontSize=Math.max(12,Math.min(22,22*available/Math.max(1,measured))).toFixed(2)+'px';
  }
  function place(){card.style.left=x*100+'%';card.style.top=y*100+'%';fitName();}
  document.fonts?.ready.then(fitName);
  function point(e){const r=stage.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};}
  function hit(p){if(!card.hidden&&Math.abs(p.x-x)*w<card.offsetWidth*.56&&Math.abs(p.y-y)*h<card.offsetHeight*.58)return'card';for(let i=bodies.length-1;i>=0;i--)if(Math.hypot(p.x*w-bodies[i].x,p.y*h-bodies[i].y)<bodies[i].r*1.2)return i;return null;}
  function begin(p){const found=hit(p);if(found===null)return false;drag=found;document.dispatchEvent(new Event('name-paper-tap'));dragged=false;press=p;if(typeof drag==='number'){bodies[drag].held=true;bodies[drag].vx=0;bodies[drag].vy=0;}card.classList.toggle('is-grabbed',drag==='card');return true;}
  function move(p){if(drag===null)return;if(press&&Math.hypot(p.x-press.x,p.y-press.y)>.012)dragged=true;if(drag==='card'){x=Math.max(.1,Math.min(.9,p.x));y=Math.max(.18,Math.min(.89,p.y));place();target.classList.toggle('is-near',nearTarget());}else{const b=bodies[drag];b.x=p.x*w;b.y=p.y*h;b.vx=0;b.vy=0;}}
  function end(cancel=false){if(drag===null)return;const was=drag;drag=null;card.classList.remove('is-grabbed');target.classList.remove('is-near');if(typeof was==='number'){bodies[was].held=false;return;}if(cancel)return;document.dispatchEvent(new Event('name-paper-tap'));if(!dragged){if(state.phase==='transfer')onDeliver();else onListen();return;}if(nearTarget()){snap();onDeliver();} }
  stage.addEventListener('pointerdown',e=>{if(!state.active||e.target.closest('button')&&e.target.closest('button')!==card)return;const p=point(e);if(begin(p)){e.preventDefault();stage.setPointerCapture(e.pointerId);}});
  stage.addEventListener('pointermove',e=>{if(drag!==null){e.preventDefault();move(point(e));}});stage.addEventListener('pointerup',()=>end());stage.addEventListener('pointercancel',()=>end(true));
  card.addEventListener('click',e=>{if(e.detail===0){if(state.phase==='transfer')onDeliver();else onListen();}});
  function update(next){const received=next.active&&next.delivered&&!state.delivered;target.dataset.partner=next.role||'';if(!next.active||identity!==next.profile?.id){end(true);bodies=[];collected=false;identity=next.profile?.id||'';}if(!next.active){clearTimeout(arrivalTimer);arrival.hidden=true;}state=next;card.hidden=!next.active||['waiting','called','greeting','closing','ended'].includes(next.phase);target.hidden=!next.active||next.delivered||next.phase!=='transfer';card.querySelector('strong').textContent=next.profile?.original||next.profile?.preferred||'';card.title=card.querySelector('strong').textContent;card.querySelector('small').textContent=next.phase==='success'?'이렇게 불러 주세요':'내가 불리고 싶은 이름';card.querySelector('span').textContent=next.listening?'듣고 있어요…':next.phase==='transfer'?'이름을 건네주세요':'눌러서 듣기';card.classList.toggle('is-heard',!!next.heard);card.classList.toggle('is-complete',next.phase==='success');canvas.hidden=!next.active;
    if(next.phase!==lastPhase){if(['closing','ended'].includes(next.phase))bodies=[];if(next.failed&&next.phase==='result'){bodies=makeLetters(next.profile?.reading||next.profile?.original,w,h);collected=false;}if(next.phase==='transfer'){x=.67;y=.74;bodies=[];collected=false;}if(next.delivered&&['reference','practice','recorded'].includes(next.phase)){const p=restingPoint();x=p.x;y=p.y;bodies=[];}if(next.phase==='success'){collected=true;collectedAt=performance.now();x=.84;y=.66;}if(!next.active){end(true);bodies=[];}lastPhase=next.phase;}card.classList.toggle('is-delivered',!!next.delivered);place();if(received)arrive();
  }
  function frame(now){const dt=Math.min(.032,(now-lastTime)/1000);lastTime=now;ctx.clearRect(0,0,w,h);if(state.active){
    if(!reduce.matches&&!document.hidden){if(collected){bodies.forEach((b,i)=>{const tx=w*(.60+i*.018),ty=h*.83;b.x+=(tx-b.x)*Math.min(1,dt*6);b.y+=(ty-b.y)*Math.min(1,dt*6);b.angle*=.9;});}else stepPapers(bodies,w,Math.min(h,stage.parentElement.clientHeight-stage.offsetTop)/.97,dt);}
    bodies.forEach((b,i)=>{ctx.save();ctx.globalAlpha=collected?Math.max(0,1-(now-collectedAt)/1300):1;ctx.translate(b.x,b.y);ctx.rotate(b.angle);ctx.fillStyle='#2d261e25';ctx.fillRect(-b.r+3,-b.r+4,b.r*2,b.r*2);ctx.fillStyle=palette[i%palette.length];ctx.strokeStyle='#342d29';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-b.r,-b.r,b.r*2,b.r*2,5);ctx.fill();ctx.stroke();ctx.fillStyle='#342d29';ctx.font='700 '+(b.r*1.25)+'px Gaegu, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(b.letter,0,1);ctx.restore();});
    if(state.recording||level>.02){const t=now/1000;for(let i=0;i<3;i++){const r=(.025+((t*.25+i/3)%1)*.13)*h;ctx.beginPath();ctx.arc(x*w,y*h,r,0,Math.PI*2);ctx.strokeStyle='rgba(52,112,108,'+((1-r/(h*.16))*.6)+')';ctx.lineWidth=2+level*6;ctx.stroke();}}}
    requestAnimationFrame(frame);
  }
  new ResizeObserver(size).observe(stage);size();requestAnimationFrame(frame);
  return{update,setLevel(v){level=v;card.style.setProperty('--voice-level',String(v));},deliver(){if(state.phase==='transfer'){snap();onDeliver();}else onListen();},hand(p,pinch){cursor.hidden=!p;if(!p){end(true);return;}cursor.style.left=p.x*100+'%';cursor.style.top=p.y*100+'%';cursor.classList.toggle('is-pinched',pinch);if(pinch&&drag===null)begin(p);if(pinch)move(p);else end();},hideHand(){cursor.hidden=true;end(true);}};
}
