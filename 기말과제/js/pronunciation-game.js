import {VoiceRecorder,VoicePlayer} from './audio.js';
import {submitAttempt,MAX_ATTEMPTS} from './pronunciation-model.js?v=rollcall-v3';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function createPronunciationGame({host,scene,getProfile,getVoice,saveVoice}){
  const panel=document.createElement('section');panel.className='professor-dialog pronunciation-dialog';panel.hidden=true;panel.setAttribute('aria-label','교수님과 이름 발음 연습');host.insertBefore(panel,host.querySelector('.scene-bottom'));
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  const player=new VoicePlayer(),audio=new Audio();audio.preload='auto';
  let active=false,phase='waiting',profile,owner=null,reply=null,attempts=[],demo=false,heard=false,notice='',busy=false,recording=null,recordKind='',recognition=null,recognitionDone=null,transcript='',recognitionError='',epoch=0,timer=0,tick=0,fx=null;
  const button=(text,action,primary=false)=>`<button type="button" data-practice="${action}"${primary?' class="story-next"':''}>${text}</button>`;
  function stopAudio(){player.stop();audio.pause();audio.onended=null;window.speechSynthesis?.cancel();}
  function playFile(file,ended){stopAudio();audio.src=new URL('../assets/hai-voices-v1/'+file+'.wav',import.meta.url).href;audio.onended=ended||null;return audio.play().then(()=>true).catch(()=>{busy=false;notice='소리를 재생하려면 듣기 버튼을 다시 눌러주세요.';render();});}
  function effect(pass){try{fx||=new(window.AudioContext||window.webkitAudioContext)();fx.resume();const t=fx.currentTime;const notes=pass?[523,659,784]:[294,220,147];for(let i=0;i<notes.length;i++){const o=fx.createOscillator(),g=fx.createGain();o.type='triangle';o.frequency.value=notes[i];g.gain.setValueAtTime(.0001,t+i*.14);g.gain.exponentialRampToValueAtTime(.09,t+i*.14+.015);g.gain.exponentialRampToValueAtTime(.0001,t+i*.14+.18);o.connect(g);g.connect(fx.destination);o.start(t+i*.14);o.stop(t+i*.14+.2);}}catch{}}
  function cancelRecording(){clearTimeout(timer);clearInterval(tick);recording?.cancel();recording=null;recognition?.abort();recognition=null;recognitionDone?.();recognitionDone=null;busy=false;}
  function act(){
    const result=attempts.at(-1);
    scene.setEmotion(phase==='waiting'||phase==='called'?'sad':phase==='result'?result?.passed?'relieved':attempts.length>=2?'cry':'sad':phase==='practice'&&attempts.length>0?attempts.length>=2?'cry':'sad':'neutral');
    scene.setBlocking(phase==='waiting'||phase==='called'?'hesitate':recording&&recordKind==='attempt'?'professor-speaking':'settled');
    const lines={waiting:'출석을 부를게요.',called:`${profile.misheard||'하이콴콴'} 학생?`,reference:'교수님, 제 이름은…',practice:'이번에는 잘 불러볼게요.',result:result?.passed?'이제 내 이름으로 불러주셨어!':'제 이름은… 조금 달라요.'};
    scene.showSpeech(['reference','result'].includes(phase)?'me':'professor',lines[phase]||'');
  }
  function render(){
    if(!active)return;act();
    const last=attempts.at(-1),finished=last?.passed||attempts.length>=MAX_ATTEMPTS;
    let title='',line='',thought='',actions='';
    if(phase==='waiting'){title='내 이름을 기다리는 시간';line='교수님은 강단 뒤에서 출석부를 보고 계신다.';thought='말씀드릴까…? 나는 옆에서 몇 걸음 맴돈다.';actions=button('출석 부르는 소리 듣기','rollcall')+button('교수님이 나를 부른다','called',true);}
    if(phase==='called'){title='그건… 내 이름이 아닌데.';line=`“${profile.misheard||'하이콴콴'} 학생, 왔나요?”`;thought='손을 들까, 말까. 내 이름을 바로잡고 싶어.';actions=button('다시 듣기','misheard')+button('조심스럽게 이름을 알려드린다','reference',true);}
    if(phase==='reference'){
      title='먼저, 내 진짜 목소리로';line=`${profile.original} · ${profile.reading}`;thought='이름만 천천히 읽고, 교수님께 먼저 들려드려요.';
      actions=button(recording?'내 녹음 마치기':owner?'내 발음 다시 녹음':'내 올바른 발음 녹음',recording?'stop':'record-owner',true)+(owner?button('내 목소리 먼저 듣기','listen-owner'):'')+(heard?button('교수님 차례 · 세 번의 기회','practice',true):'')+(!recording?button('먼저 예시로 체험','demo'):'');
    }
    if(phase==='practice'){title='교수님, 이제 제 이름을 불러주세요.';line=profile.reading;thought=demo?'예시 체험 중 · 첫 두 번은 틀린 발음, 세 번째는 바른 발음이에요.':'마이크를 교수님에게 건네주세요. 이름만 한 번 읽고 녹음을 마쳐요.';
      actions=demo?button('교수님의 예시 발음 듣고 채점','demo-attempt',true):button(recording?'발음 마치고 채점':'교수님 목소리 녹음',recording?'stop':'record-attempt',true);
      actions+=button(demo?'바른 예시 다시 듣기':'내 발음 다시 들려드리기','listen-owner');
    }
    if(phase==='result'){
      title=last.passed?'이번에는 내 이름이 들렸어!':finished?'오늘은 여기까지, 다시 배워봐요.':'조금 달랐어요. 한 번 더 들어주세요.';
      line=`${last.score}점 · ${last.passed?'통과':'50점 미만'}`;
      thought=last.passed?'고쳐 불러주셔서 고마워요. 다음 수업에서도 기억해 주세요.':finished?'세 번의 기회를 모두 사용했어요. 내 발음을 듣고 다시 시작할 수 있어요.':`아직 ${MAX_ATTEMPTS-attempts.length}번 남았어요. “취안”을 기억해 주세요.`;
      actions=button(demo?'바른 예시 다시 듣기':'내 발음 다시 듣기','listen-owner')+(reply?button('방금 녹음 다시 듣기','listen-reply'):'')+(finished?button('세 번의 기회 새로 시작','reset',true):button('한 번 더 불러주세요','practice',true))+button('교실 둘러보기','close');
    }
    panel.innerHTML=`<div class="story-topline"><span>${demo?'예시 음성 체험':'HAIQUANQUAN · 교수님과 나'}</span><span class="attempts" aria-label="남은 기회 ${MAX_ATTEMPTS-attempts.length}번">${Array.from({length:3},(_,i)=>`<i class="${i<attempts.length?(attempts[i].passed?'passed':'used'):''}">${i+1}</i>`).join('')}</span><button type="button" data-practice="close" aria-label="연습 닫기">×</button></div><div class="story-line"><h2>${esc(title)}</h2><p${phase==='result'?' class="practice-score '+(last.passed?'passed':'failed')+'"':''}>${esc(line)}</p><div class="story-thought">${esc(thought)}</div></div>${phase==='result'?`<div class="transcript-result">${demo?'예시 음성의 대사':'음성 인식 결과'}: <strong>${esc(last.transcript)}</strong> <span>부탁한 발음: ${esc(profile.reading)}</span></div>`:''}<div class="practice-status" role="status" aria-live="polite">${esc(notice)}${recording?' · 녹음 중 <span class="record-clock">0.0</span>초 · 최대 6초':''}</div><div class="story-actions">${actions}</div>${['reference','practice','result'].includes(phase)?`<p class="practice-note">${demo?'예시 대사로 점수와 표정을 미리 보는 체험이에요. 실제 마이크 채점과 구분돼요.':'50점부터 통과 · 인식된 글자와 읽는 법을 비교한 연습 점수예요. 음성학적 정확도는 아니에요.'}</p>`:''}${!demo&&phase==='practice'?`<p class="practice-note">${Recognition?'한국어 음성 인식은 브라우저 서비스로 전송될 수 있어요.':'이 브라우저는 음성 인식을 지원하지 않아요. Chrome/Safari에서 같은 링크를 열거나 예시를 체험해 주세요.'}</p>`:''}`;
    panel.querySelectorAll('[data-practice]').forEach(b=>{if(busy&&b.dataset.practice!=='close')b.disabled=true;else if(recording&&!['stop','close'].includes(b.dataset.practice))b.disabled=true;else if(!demo&&phase==='practice'&&!Recognition&&b.dataset.practice==='record-attempt')b.disabled=true;});
  }
  function beginRecognition(token){
    transcript='';recognitionError='';
    const service=new Recognition();recognition=service;service.lang='ko-KR';service.continuous=false;service.interimResults=false;service.maxAlternatives=1;
    const done=new Promise(resolve=>{recognitionDone=resolve;service.onend=()=>{if(recognition===service)recognition=null;resolve();};});
    service.onresult=e=>{if(token!==epoch||!active)return;transcript=Array.from(e.results).filter(r=>r.isFinal).map(r=>r[0].transcript).join(' ');};
    service.onerror=e=>{recognitionError=e.error;};
    try{service.start();}catch{recognitionError='unavailable';recognition=null;recognitionDone?.();}
    return done;
  }
  async function startRecord(kind){
    if(busy||recording||!active)return;if(kind==='attempt'&&!Recognition){notice='한국어 음성 인식이 가능한 브라우저에서 열어주세요. 기회는 줄지 않았어요.';render();return;}
    stopAudio();busy=true;notice='마이크를 준비하고 있어요…';render();const token=epoch,session=new VoiceRecorder();recording=session;recordKind=kind;
    try{await session.prepare();if(token!==epoch||!active){session.cancel();return;}await session.start();if(token!==epoch||!active){session.cancel();return;}
      if(kind==='attempt')session.recognitionResult=beginRecognition(token);
      busy=false;notice='';render();tick=setInterval(()=>{const el=panel.querySelector('.record-clock');if(el)el.textContent=session.elapsed().toFixed(1);},100);timer=setTimeout(()=>finish(),6000);
    }catch(e){session.cancel();if(token===epoch&&active){recording=null;busy=false;notice=e.name==='NotAllowedError'?'마이크 권한을 허용한 뒤 다시 눌러주세요. 기회는 줄지 않았어요.':e.message;render();}}
  }
  async function finish(){
    if(!recording||busy)return;busy=true;clearTimeout(timer);clearInterval(tick);const token=epoch,session=recording,kind=recordKind;notice=kind==='owner'?'내 목소리를 확인하고 있어요…':'한국어 발음을 인식하고 있어요…';render();
    try{
      try{recognition?.stop();}catch{}
      const clip=await session.stop();recording=null;
      if(kind==='attempt')await Promise.race([session.recognitionResult,new Promise(resolve=>setTimeout(resolve,1800))]);
      if(token!==epoch||!active)return;
      recognition?.abort();recognition=null;
      const buffer=await player.buffer({id:crypto.randomUUID(),...clip});if(token!==epoch||!active)return;
      const pcm=buffer.getChannelData(0);let energy=0;for(let i=0;i<pcm.length;i++)energy+=pcm[i]*pcm[i];
      if(clip.duration<.3||Math.sqrt(energy/pcm.length)<.004)throw new Error('목소리가 너무 짧거나 들리지 않았어요. 기회를 쓰지 않고 다시 녹음해 주세요.');
      const record={id:crypto.randomUUID(),...clip};
      if(kind==='owner'){owner=record;heard=false;notice='내 목소리를 녹음했어요. 교수님께 먼저 들려주세요.';try{await saveVoice(owner);}catch{notice='녹음은 이번 화면에서 사용할 수 있어요. 브라우저에 저장하지 못했어요.';}}
      else{
        if(!transcript)throw new Error(recognitionError==='network'?'음성 인식 서비스에 연결하지 못했어요. 기회는 줄지 않았어요. Chrome/Safari에서 다시 해주세요.':'이름을 인식하지 못했어요. 기회를 쓰지 않고 이름만 다시 읽어주세요.');
        reply=record;commit(transcript);return;
      }
    }catch(e){if(token===epoch&&active)notice=e.message||'녹음하지 못했어요. 기회는 줄지 않았어요.';}
    finally{if(token===epoch&&active){recording=null;busy=false;render();}}
  }
  function commit(text){const state=submitAttempt(attempts,text,profile.reading);attempts=state.attempts;phase='result';notice='';busy=false;effect(state.result.passed);render();}
  async function start(){close();active=true;const token=epoch;profile=getProfile();phase='waiting';owner=null;heard=false;attempts=[];reply=null;demo=false;notice='';panel.hidden=false;host.classList.add('professor-story-active');scene.setStoryMode(true);render();try{const saved=await getVoice();if(token===epoch&&active){owner=saved;if(phase==='reference')render();}}catch{}}
  function close(){epoch++;active=false;cancelRecording();stopAudio();panel.hidden=true;host.classList.remove('professor-story-active');scene.setStoryMode(false);scene.setEmotion('neutral');scene.showSpeech(null,'');}
  panel.addEventListener('click',async e=>{const b=e.target.closest('[data-practice]');if(!b||b.disabled)return;const a=b.dataset.practice;
    if(a==='close'){close();return;}if(busy)return;
    if(a==='record-owner'||a==='record-attempt'){await startRecord(a==='record-owner'?'owner':'attempt');return;}if(a==='stop'){await finish();return;}
    if(a==='rollcall'){playFile('rollcall');return;}if(a==='misheard'){playFile('misheard');return;}
    if(a==='listen-owner'){stopAudio();if(demo){await playFile('name-correct');}else if(owner){try{await player.play(owner);heard=true;notice='내 목소리를 먼저 들려드렸어요.';}catch{notice='녹음을 재생하지 못했어요. 다시 녹음해 주세요.';}}render();return;}
    if(a==='listen-reply'&&reply){stopAudio();player.play(reply).catch(()=>{notice='녹음을 재생하지 못했어요.';render();});return;}
    if(a==='demo-attempt'){
      busy=true;notice='예시 음성을 듣고 있어요…';render();const token=epoch,text=attempts.length<2?'하이콴콴':profile.reading;
      await playFile(attempts.length<2?'name-misheard':'name-correct',()=>{if(active&&token===epoch){commit(text);}});return;
    }
    stopAudio();notice='';
    if(a==='called'){phase='called';render();playFile('misheard');return;}
    if(a==='reference'){phase='reference';}
    if(a==='practice'){if(!demo&&(!owner||!heard))return;phase='practice';}
    if(a==='demo'){profile={...profile,original:'HAIQUANQUAN',reading:'하이취안취안',misheard:'하이콴콴'};demo=true;attempts=[];phase='practice';}
    if(a==='reset'){attempts=[];reply=null;phase=demo?'practice':'reference';}
    render();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active){stopAudio();if(busy&&!recording){busy=false;notice='예시 음성을 멈췄어요. 다시 들을 수 있어요.';render();}if(recording){epoch++;cancelRecording();notice='화면을 떠나 녹음을 멈췄어요. 기회는 줄지 않았어요.';render();}}});
  return{start,close,get active(){return active;}};
}
