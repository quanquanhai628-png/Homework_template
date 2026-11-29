import {HandInput} from './hands.js?v=interactive-v7';
import {GestureHold} from './paper-physics.js?v=interactive-v7';
export function createGesturePlay({button,host,viewport,stage,game,papers,notify}){
  const dock=document.createElement('aside');dock.className='gesture-dock';dock.hidden=true;dock.setAttribute('aria-label','카메라 손동작');dock.innerHTML='<div class="camera-frame"><video autoplay muted playsinline></video><canvas width="192" height="144"></canvas></div><p class="gesture-hint">카메라에 손을 보여 주세요.</p><div class="gesture-progress"><span></span></div><small>카메라 영상은 저장하지 않아요</small>';host.append(dock);
  const hint=dock.querySelector('.gesture-hint'),bar=dock.querySelector('.gesture-progress span'),hold=new GestureHold(850);let busy=false,active=false,point=null,lastHint='';
  function placement(){dock.style.top=Math.max(8,viewport.offsetTop+viewport.clientHeight-dock.offsetHeight-12)+'px';}
  function desired(){const s=game.state();if(s.recording)return'녹음을 마치면 정지 버튼을 눌러주세요.';if(['waiting','called','greeting'].includes(s.phase))return'손바닥을 보이고 잠시 멈춰 주세요.';if(s.phase==='transfer')return'엄지와 검지를 모아 이름 카드를 잡고 점선 안에 놓아 주세요.';if(s.phase==='reference')return s.listening?'본인의 녹음이 끝날 때까지 들어 주세요.':'손바닥을 펼쳐 본인의 녹음을 들어보세요.';if(s.phase==='result'&&s.failed)return'손바닥을 펼쳐 다시 듣고 도전해 보세요.';if(['recorded','result'].includes(s.phase))return'발음을 확인했다면 엄지를 들어 주세요.';return'이름 종이를 잡고 움직여 보세요.';}
  function frame(hand){const s=game.state();if(!s.active||s.recording||s.listening){papers.hideHand();hold.update('',performance.now());bar.style.width='0%';return;}const message=hand?desired():'손이 보이지 않아요. 카메라에 손을 보여주세요.';if(message!==lastHint){hint.textContent=message;lastHint=message;}
    if(!hand){point=null;papers.hideHand();hold.update('',performance.now());bar.style.width='0%';return;}
    point=point?{x:point.x*.55+hand.x*.45,y:point.y*.55+hand.y*.45}:{x:hand.x,y:hand.y};const vr=viewport.getBoundingClientRect(),sr=stage.getBoundingClientRect();papers.hand({x:(vr.left+point.x*vr.width-sr.left)/sr.width,y:(vr.top+point.y*vr.height-sr.top)/sr.height},hand.pinched);
    const key=hand.openPalm&&['waiting','called','greeting'].includes(s.phase)?'raise':hand.openPalm&&s.phase==='reference'?'listen':hand.openPalm&&s.phase==='result'&&s.failed?'retry':hand.thumbsUp&&['recorded','result'].includes(s.phase)&&(!s.failed)?'confirm':'';
    if(hold.update(key,hand.now))game.gesture(key);bar.style.width=hold.progress*100+'%';
  }
  const hands=new HandInput(dock.querySelector('video'),dock.querySelector('canvas'),frame,e=>{stop();notify(e.message||'손동작을 읽지 못했어요. 마우스로 계속할 수 있어요.');});
  async function start(){if(active||busy)return;busy=true;button.disabled=true;button.textContent='카메라 준비 중…';dock.hidden=false;placement();try{await hands.start();active=hands.active;button.textContent=active?'카메라 끄기':'카메라 켜기';if(active)notify('손바닥을 보이면 게임이 진행돼요. 엄지와 검지로 카드를 잡아 보세요.');else dock.hidden=true;}catch(e){stop();notify(e.name==='NotAllowedError'?'카메라 사용을 허용하면 손으로 조작할 수 있어요. 마우스로도 사용할 수 있어요.':e.message||'카메라를 켜지 못했어요.');}finally{busy=false;button.disabled=false;}}
  function stop(){hands.stop();active=false;busy=false;dock.hidden=true;papers.hideHand();hold.update('',performance.now());button.disabled=false;button.textContent='카메라 켜기';}
  button.addEventListener('click',()=>active?stop():start());new ResizeObserver(placement).observe(viewport);window.addEventListener('pagehide',stop);
  return{stop,refresh(){if(active){hint.textContent=desired();placement();}},get active(){return active;}};
}
