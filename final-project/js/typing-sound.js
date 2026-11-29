// Real key taps sampled from the user's keyboard reference video.
export function createTypingSound(button,onReplay){
  let context=null,master=null,buffers=[],loading=null,failed=false,wanted=true,disposed=false,next=0;
  try{wanted=localStorage.getItem('bulleojwo-typing-muted')!=='1';}catch{}
  const Audio=window.AudioContext||window.webkitAudioContext;
  function paint(){
    if(disposed)return;
    if(!Audio){button.textContent='타이핑 소리 사용 불가';button.disabled=true;return;}
    button.disabled=!!loading;
    if(loading){button.textContent='타이핑 소리 준비 중';button.setAttribute('aria-pressed','false');return;}
    if(failed){button.textContent='타이핑 소리 다시 불러오기';button.setAttribute('aria-pressed','false');return;}
    const playing=wanted&&buffers.length>0&&context?.state==='running';
    button.textContent=playing?'타이핑 소리 끄기':'타이핑 소리 켜기';button.setAttribute('aria-pressed',String(!!playing));
    button.title=playing?'글자가 나타날 때 실제 키보드 소리를 재생해요.':'클릭하면 타이핑 소리와 함께 첫 문장을 다시 재생해요.';
  }
  function loadSamples(){
    if(buffers.length)return Promise.resolve();if(loading)return loading;
    loading=Promise.all([1,2,3,4].map(async i=>{const r=await fetch(new URL('../assets/keyboard-tap-'+i+'.wav',import.meta.url));if(!r.ok)throw new Error('키보드 소리를 읽을 수 없어요.');return context.decodeAudioData(await r.arrayBuffer());})).then(data=>{if(!disposed){buffers=data;failed=false;}}).catch(()=>{failed=true;}).finally(()=>{loading=null;paint();});
    paint();return loading;
  }
  function prepare(){
    if(context||!Audio||disposed)return;
    context=new Audio();master=context.createGain();master.gain.value=wanted?.30:0;master.connect(context.destination);context.addEventListener('statechange',paint);loadSamples();
  }
  function tap(){
    if(disposed||!wanted||!buffers.length||context?.state!=='running'||document.hidden)return;
    const source=context.createBufferSource();source.buffer=buffers[next++%buffers.length];source.connect(master);source.start();source.onended=()=>source.disconnect();
  }
  async function toggle(){
    if(disposed||!Audio)return;
    try{
      prepare();
      if(wanted&&buffers.length&&context.state==='running'){wanted=false;master.gain.setValueAtTime(0,context.currentTime);}
      else{wanted=true;await context.resume();await loadSamples();if(disposed)return;master.gain.setValueAtTime(.30,context.currentTime);if(buffers.length)onReplay();}
      try{localStorage.setItem('bulleojwo-typing-muted',wanted?'0':'1');}catch{}
    }catch{button.title='소리를 켜지 못했어요. 브라우저 소리 설정을 확인해주세요.';}
    paint();
  }
  button.addEventListener('click',toggle);try{prepare();}catch{}paint();
  return{tap,async start(){try{prepare();if(!context)return false;wanted=true;await context.resume();await loadSamples();if(disposed)return false;master.gain.setValueAtTime(.30,context.currentTime);try{localStorage.setItem('bulleojwo-typing-muted','0');}catch{}paint();return buffers.length>0&&context.state==='running';}catch{return false;}},dispose(){disposed=true;button.removeEventListener('click',toggle);if(context){context.removeEventListener('statechange',paint);context.close().catch(()=>{});}}};
}
