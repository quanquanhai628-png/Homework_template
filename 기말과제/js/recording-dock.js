export function createRecordingDock(host,onStop){
  const dock=document.createElement('aside');dock.className='recording-dock';dock.hidden=true;dock.setAttribute('aria-label','녹음 제어');
  dock.innerHTML='<div><strong class="dock-title"></strong><span class="dock-clock">0.0초</span><p class="dock-message"></p><div class="dock-level" aria-hidden="true"><i></i></div></div><button type="button" class="dock-stop">■ 녹음 정지</button>';
  host.append(dock);const title=dock.querySelector('.dock-title'),clock=dock.querySelector('.dock-clock'),message=dock.querySelector('.dock-message'),level=dock.querySelector('.dock-level i'),button=dock.querySelector('button');
  button.addEventListener('click',onStop);
  return{update(phase,seconds=0,volume=0,label='내 이름'){
    dock.hidden=phase==='idle';dock.dataset.state=phase;button.disabled=phase==='stopping';
    title.textContent=phase==='preparing'?'마이크 준비 중':phase==='stopping'?'녹음 정지됨':label+' 녹음 중';
    button.textContent=phase==='preparing'?'■ 준비 취소':phase==='stopping'?'저장 중…':'■ 녹음 정지';
    clock.textContent=seconds.toFixed(1)+'초';level.style.width=Math.max(0,Math.min(100,volume*100))+'%';
    message.textContent=phase==='preparing'?'준비 중에도 취소할 수 있어요.':phase==='stopping'?'마이크를 껐어요. 녹음을 저장하고 있어요.':volume>.015?'목소리가 들려요. 다 읽으면 빨간 버튼을 눌러 주세요.':'이름을 읽어 주세요. 다 읽으면 빨간 버튼을 눌러 주세요.';
  },hide(){dock.hidden=true;}};
}
