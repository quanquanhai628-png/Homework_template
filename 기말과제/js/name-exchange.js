import {VoiceRecorder,VoicePlayer,withAudioTimeout} from './audio.js?v=complete-v12';
import {featuresFromBuffer,encodeWav} from './voice-comparison.js?v=complete-v12';
import {createMicrophonePicker} from './microphone-picker.js?v=complete-v12';
import {createRecordingDock} from './recording-dock.js?v=stop-v11';
import {blankNameCard,normalizeNameCard,validateNameCard,nameSignature} from './exchange-model.js?v=handoff-v22';
import {readExchangeClip,writeExchangeClip} from './relationship.js?v=interactive-v7';
const KEY='bulleojwo-participant-name-v1';
export function participantProfile(){try{return normalizeNameCard(JSON.parse(localStorage.getItem(KEY)||'{}'));}catch{return blankNameCard();}}
export const participantVoice=()=>readExchangeClip(participantProfile().id,'owner');
export const saveParticipantReply=clip=>writeExchangeClip(participantProfile().id,'reply',clip);
export function createNameEditor({host,onReady}){
  const form=host.querySelector('form'),status=host.querySelector('.name-editor-status'),recordButton=host.querySelector('[data-name=record]'),listenButton=host.querySelector('[data-name=listen]'),saveButton=form.querySelector('[type=submit]');
  const stopButton=document.createElement('button');stopButton.type='button';stopButton.className='record-stop';stopButton.dataset.name='stop';stopButton.textContent='■ 녹음 정지';stopButton.hidden=true;recordButton.after(stopButton);
  const audio=document.createElement('audio');audio.controls=true;audio.className='name-recording-preview';audio.hidden=true;audio.setAttribute('aria-label','내 이름 녹음 다시 듣기');host.querySelector('.setup-recording').after(audio);
  const downloadButton=document.createElement('button');downloadButton.type='button';downloadButton.dataset.name='download';downloadButton.textContent='녹음 파일 내려받기';downloadButton.hidden=true;listenButton.after(downloadButton);const mic=createMicrophonePicker(host.querySelector('.setup-recording'));
  const player=new VoicePlayer();let profile=participantProfile(),owner=null,signature='',recording=null,recognition=null,busy=false,recordPhase='idle',token=0,tick=0,previewId='',previewUrl='',storedOwnerId='',storedProfileId='';
  const dock=createRecordingDock(host,()=>stop());
  const fields=()=>normalizeNameCard({...Object.fromEntries(Array.from(form.elements).filter(e=>e.name).map(e=>[e.name,e.value])),id:profile.id});
  function fill(p){for(const e of form.elements)if(e.name)e.value=p[e.name]||'';}
  function update(){
    const active=!!recording;recordButton.hidden=active||recordPhase==='stopping';recordButton.textContent=owner?'내 이름 다시 녹음하기':'내 이름 녹음하기';recordButton.disabled=busy;
    stopButton.hidden=!active;stopButton.disabled=false;stopButton.textContent=recordPhase==='preparing'?'■ 준비 취소':'■ 녹음 정지';
    listenButton.hidden=!owner;listenButton.disabled=busy||active;saveButton.disabled=busy||active||!owner;saveButton.textContent=recordPhase==='stopping'?'녹음 저장 중…':owner?'녹음 저장하고 역할 선택하기':'먼저 내 이름을 녹음해 주세요';downloadButton.hidden=!owner;downloadButton.disabled=busy||active;
    host.querySelectorAll('input,textarea,select').forEach(e=>e.disabled=busy||active);host.dataset.hasVoice=String(!!owner);host.dataset.recordState=recordPhase;
    audio.hidden=!owner||active||busy;if(owner&&owner.id!==previewId){audio.pause();if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(owner.audio);audio.src=previewUrl;previewId=owner.id;}
    if(recordPhase==='idle')dock.hide();
  }
  function error(e){status.dataset.kind='error';status.textContent=e.name==='NotAllowedError'?'마이크 사용을 허용한 뒤 다시 눌러 주세요.':e.message||'녹음하지 못했어요. 다시 녹음해 주세요.';update();}
  function cancel(){token++;clearInterval(tick);recognition?.cancel();recognition=null;recording?.cancel();recording=null;busy=false;recordPhase='idle';audio.pause();player.stop();dock.hide();update();}
  async function stop(){
    if(!recording||recordPhase==='stopping')return;
    const session=recording,capture=recognition;
    if(session.recorder?.state!=='recording'){cancel();status.dataset.kind='';status.textContent='준비를 취소하고 마이크를 껐어요. 다시 녹음할 수 있어요.';return;}
    const mine=++token;clearInterval(tick);busy=true;recordPhase='stopping';recording=null;recognition=null;status.dataset.kind='';status.textContent='녹음은 멈췄어요. 녹음 파일을 저장하고 있어요.';
    const clipPromise=session.stop();const transcriptPromise=capture?.stop().catch(()=> '');dock.update('stopping',session.elapsed());update();
    try{
      const clip=await clipPromise;if(mine!==token)return;
      if(clip.duration<.3||!clip.audio.size)throw new Error('녹음이 너무 짧아요. 이름을 읽은 뒤 빨간 정지 버튼을 눌러 주세요.');
      const item={id:crypto.randomUUID(),...clip,transcript:''};const buffer=await withAudioTimeout(player.buffer(item),3500,'녹음을 읽지 못했어요. 다시 녹음해 주세요.');item.features=featuresFromBuffer(buffer);item.audio=encodeWav(buffer);item.duration=buffer.duration;item.quiet=item.features.peak<.008;
      if(mine!==token)return;owner=item;signature=nameSignature(fields());const p=validateNameCard(fields());await withAudioTimeout(writeExchangeClip(p.id,'owner',item),4000,'녹음 저장을 완료하지 못했어요. 다시 저장해 주세요.');localStorage.setItem(KEY,JSON.stringify(p));profile=p;storedOwnerId=item.id;storedProfileId=p.id;status.dataset.kind=item.quiet?'warning':'success';status.textContent=item.quiet?'녹음이 끝났어요. 소리가 작을 수 있으니 아래에서 다시 들어보세요. 잘 들리면 다음으로, 아니면 다시 녹음해 주세요.':'✓ 저장 완료 · 이 브라우저에 저장했어요. 내 녹음을 들어보고 역할을 선택해 주세요.';
      transcriptPromise?.then(text=>{if(owner!==item)return;item.transcript=text||'';if(storedOwnerId===item.id&&storedProfileId)writeExchangeClip(storedProfileId,'owner',item).catch(()=>{});});
    }catch(e){if(mine===token)error(e);}finally{if(mine===token){busy=false;recording=null;recognition=null;recordPhase='idle';dock.hide();update();}}
  }
  async function record(){
    if(recording){await stop();return;}if(busy)return;const p=fields();if(!p.original){error(new Error('먼저 이름을 적어 주세요.'));return;}
    audio.pause();player.stop();owner=null;busy=true;recordPhase='preparing';const mine=++token,session=new VoiceRecorder(),capture=null;recording=session;recognition=capture;status.dataset.kind='';status.textContent='마이크를 준비하고 있어요. 빨간 취소 버튼으로 언제든 멈출 수 있어요.';dock.update('preparing');update();
    try{
      await session.prepare();mic.refresh();if(mine!==token)return;await session.start();if(mine!==token)return;
      busy=false;recordPhase='recording';status.textContent='이름만 읽고 빨간 녹음 정지 버튼을 눌러 주세요.';dock.update('recording',session.elapsed(),session.level());update();
      tick=setInterval(()=>{const seconds=session.elapsed();status.textContent=`내 이름 녹음 중 · ${seconds.toFixed(1)}초 · ${seconds>2&&session.level()<.002?'소리가 작아요. 마이크 선택을 확인해 주세요.':'다 읽으면 빨간 정지 버튼을 눌러 주세요.'}`;dock.update('recording',seconds,session.level());},100);
      // The reference recording uses one microphone stream; recognition belongs to the later practice step.

    }catch(e){if(mine===token){session.cancel();capture?.cancel();recording=null;recognition=null;busy=false;recordPhase='idle';dock.hide();error(e);}}
  }
  async function load(){const mine=++token;fill(profile);try{const clip=profile.id?await readExchangeClip(profile.id,'owner'):null;if(mine!==token)return;owner=clip;if(clip&&!clip.features){try{clip.features=featuresFromBuffer(await player.buffer(clip));}catch{owner=null;}}signature=nameSignature(profile);status.dataset.kind='';status.textContent=owner?'저장된 내 녹음이 있어요. 아래 재생 버튼으로 확인해 주세요.':clip?'이전 녹음에서 목소리를 확인하지 못했어요. 마이크를 선택하고 다시 녹음해 주세요.':'먼저 내 이름을 녹음해 주세요. 녹음 중에는 빨간 정지 버튼이 표시돼요.';update();}catch{update();}}
  form.addEventListener('input',e=>{if(e.target.name==='original'){const preferred=form.elements.namedItem('preferred');if(preferred)preferred.value=e.target.value;}if(owner&&nameSignature(fields())!==signature){owner=null;audio.pause();status.textContent='이름이나 읽는 법이 바뀌었어요. 다시 녹음해 주세요.';update();}});
  form.addEventListener('submit',async e=>{e.preventDefault();if(recording||busy)return;try{const p=validateNameCard(fields());if(!owner||signature!==nameSignature(p))throw new Error('내 이름을 먼저 녹음해 주세요.');busy=true;update();status.textContent='이름 카드를 준비하고 있어요…';await withAudioTimeout(writeExchangeClip(p.id,'owner',owner),4000,'저장하지 못했어요. 이 화면에서 다시 다음 단계를 눌러 주세요.');storedOwnerId=owner.id;storedProfileId=p.id;localStorage.setItem(KEY,JSON.stringify(p));profile=p;busy=false;update();onReady(p);}catch(e){busy=false;error(e);}});
  host.addEventListener('click',async e=>{const a=e.target.closest('[data-name]')?.dataset.name;if(a==='record')await record();if(a==='stop')await stop();if(a==='download'&&owner){const url=URL.createObjectURL(owner.audio),link=document.createElement('a');link.href=url;link.download='my-name-recording.wav';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}if(a==='listen'&&owner){try{await audio.play();}catch(e){error(e);}}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&recording){cancel();status.textContent='화면을 떠나 녹음을 취소했어요. 마이크는 꺼졌어요. 다시 녹음해 주세요.';}});
  load();update();return{edit(fresh=false){cancel();profile=fresh?blankNameCard():participantProfile();owner=null;signature='';status.textContent='';load();},cancel,get recording(){return !!recording;}};
}
