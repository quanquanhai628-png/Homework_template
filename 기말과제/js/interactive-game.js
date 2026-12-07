import {VoicePlayer,VoiceRecorder,withAudioTimeout} from './audio.js?v=stop-v11';
import {createRecordingDock} from './recording-dock.js?v=stop-v11';
import {NameRecognition} from './name-recognition.js?v=exchange-v10';
import {MAX_ATTEMPTS} from './pronunciation-model.js?v=ending-v19';
import {canRecordReply,partnerName} from './exchange-flow.js?v=exchange-v10';
import {createScoreReveal} from './score-reveal.js?v=fall-v23';
import {scoreRecordedName} from './reply-score.js?v=letter-v25';
import {closingBeat,endingMarkup,successEnvelopeMarkup,passingLetterMarkup} from './game-ending.js?v=letter-v25';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function createInteractiveGame({host,scene,getProfile,getVoice,saveReply,onState,onLevel,onSwap,onPrepare,onFinish}){
  const panel=document.createElement('section');panel.className='interaction-panel';panel.hidden=true;panel.setAttribute('aria-label','이름 부르기 게임');host.append(panel);
  const endingCard=document.createElement('aside');endingCard.className='story-ending-card';endingCard.hidden=true;endingCard.setAttribute('aria-label','게임 마무리');endingCard.innerHTML=endingMarkup;host.append(endingCard);
  let closingIndex=0,rewardTimer=0;
  const player=new VoicePlayer();let active=false,role='professor',phase='waiting',profile={},owner=null,reply=null,heard=false,delivered=false,listening=false,attempts=[],lastResult=null,recording=null,recognition=null,busy=false,epoch=0,tick=0,playTick=0,notice='',soundContext=null,voiceTimer=0,manualVerified=false;
  const cueAudio=typeof window.Audio==='function'?new window.Audio():null;
  const report=createScoreReveal(host,(style,score)=>{
    clearTimeout(voiceTimer);
    if(cueAudio){cueAudio.pause();cueAudio.src='./assets/game-cues/'+(score>=50?'unbelievable-xiaoxiaole.mp3':'retry.wav')+'?v=joy-v21';cueAudio.currentTime=0;cueAudio.volume=.85;cueAudio.play().catch(()=>tone(score>=50));}
    else tone(score>=50);
    if(score>=50){clearTimeout(rewardTimer);const mine=epoch,result=lastResult;rewardTimer=setTimeout(()=>{if(active&&mine===epoch&&phase==='result'&&lastResult===result&&result?.passed){manualVerified=false;phase='success';notice='편지가 도착했어요. 봉투를 눌러 열어 보세요.';render();}},2400);}
  });
  const dock=createRecordingDock(host,()=>finish());
  const button=(label,action,primary=false)=>'<button type="button" data-game="'+action+'"'+(primary?' class="primary"':'')+'>'+label+'</button>';
  function state(){return{active,role,phase,profile,reference:!!owner,heard,delivered,listening,recording:!!recording,failed:!!lastResult&&!lastResult.passed,attempts:attempts.slice(),result:lastResult};}
  function stopSound(){cueAudio?.pause();player.stop();window.speechSynthesis?.cancel();clearTimeout(voiceTimer);clearInterval(playTick);scene.setSpeaking(false);onLevel(0);}
  function tone(pass){try{soundContext||=new(window.AudioContext||window.webkitAudioContext)();soundContext.resume();const t=soundContext.currentTime;for(const [i,f] of (pass?[523,659,784,1046]:[294,220,147]).entries()){const o=soundContext.createOscillator(),g=soundContext.createGain();o.type=pass?'sine':'triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,t+i*.12);g.gain.exponentialRampToValueAtTime(.09,t+i*.12+.015);g.gain.exponentialRampToValueAtTime(.0001,t+i*.12+.23);o.connect(g);g.connect(soundContext.destination);o.start(t+i*.12);o.stop(t+i*.12+.25);}}catch{}}
  function speak(text){stopSound();if(!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(text);u.lang='ko-KR';u.rate=.85;const voices=window.speechSynthesis.getVoices();u.voice=voices.find(v=>v.lang.startsWith('ko')&&/Yuna|유나|SunHi|선희|Seoyeon|서연/i.test(v.name))||voices.find(v=>v.lang.startsWith('ko'))||null;u.onstart=()=>scene.setSpeaking(true);u.onend=u.onerror=()=>scene.setSpeaking(false);window.speechSynthesis.speak(u);}
  function enact(){scene.setPeerInteraction(!['waiting','called','greeting'].includes(phase));let emotion=['waiting','called'].includes(phase)?'sad':'neutral';if(phase==='result'&&lastResult)emotion=lastResult.passed?'relieved':attempts.length>=2?'cry':'sad';if(['success','closing','ended'].includes(phase))emotion='happy';scene.setEmotion(emotion);scene.setBlocking(['waiting','called'].includes(phase)?'hesitate':recording?'professor-speaking':'settled');const bubbles={waiting:'출석을 부를게요.',called:profile.misheard?profile.misheard+' 학생?':'이 이름은 어떻게 읽으면 될까요?',greeting:'이름을 어떻게 부르면 될까요?',transfer:'제 이름을 들어 보실래요?',reference:'제 목소리를 먼저 들어 주세요.',practice:role==='professor'?'다시 한번 불러 볼게요.':'이렇게 부르면 될까요?',result:lastResult?.passed?'기억해 줘서 고마워요!':'한 번만 더 들어 주세요.',recorded:'함께 발음을 확인해 주세요.',success:'다음에도 이렇게 불러 주세요!'};if(phase==='closing'){const beat=closingBeat(role,closingIndex);scene.showSpeech(closingIndex===0?'professor':'me',beat.line);return;}scene.showSpeech(['waiting','called','greeting','practice'].includes(phase)?'professor':'me',bubbles[phase]||'');}
  function render(){if(!active)return;enact();const envelope=phase==='success'&&!manualVerified;endingCard.hidden=phase!=='ended'&&!envelope;endingCard.classList.toggle('is-envelope',envelope);endingCard.classList.toggle('is-letter',phase==='ended'&&!!lastResult?.passed);if(!endingCard.hidden){const data={name:profile.original||profile.preferred,role,attempt:attempts.length};endingCard.innerHTML=envelope?successEnvelopeMarkup(data):lastResult?.passed?passingLetterMarkup(data):endingMarkup;}host.dataset.ending=String(phase==='ended'||envelope);const partner=partnerName(role),finished=attempts.length>=MAX_ATTEMPTS;let title='',detail='',actions='';
    if(phase==='waiting'){title='교수님의 출석 시간';detail='교수님이 강단 뒤에서 출석부를 펼칩니다. 내 이름이 불리기를 기다려요.';actions=button('출석 듣기','called',true);}
    if(phase==='called'){title=profile.misheard?'그건… 내 이름이 아닌데.':'교수님께 내 이름을 알려드려요.';detail='미리 녹음한 내 이름을 교수님께 들려드려요.';actions=button('내 이름 알려드리기','raise',true);}
    if(phase==='greeting'){title='처음 만난 한국 친구';detail=profile.story||'서로의 이름을 알려 주기로 했어요. 먼저 내 이름을 녹음한 카드를 건네주세요.';actions=button('내 이름 카드 건네기','raise',true);}
    if(phase==='transfer'){title=partner+'에게 이름 카드를 건네주세요.';detail='작은 이름 카드를 점선 안에 놓아 주세요. 카드가 놓이면 내 녹음을 들려줄 수 있어요.';actions=button('카드를 건네고 계속하기','deliver',true);}
    if(phase==='reference'){title=listening?'내 이름을 듣고 있어요…':'이제 '+partner+' 역할의 참여자가 들어 주세요.';detail=listening?'녹음이 끝날 때까지 들어 주세요. 다 들으면 따라 부를 수 있어요.':'이름을 알려 준 사람이 녹음한 실제 목소리예요. 끝까지 듣고 따라 불러요.';actions=button(listening?'녹음 재생 중…':'녹음한 이름 끝까지 듣기','listen',true);}
    if(phase==='practice'){title=recording?partner+' 역할의 목소리를 녹음하고 있어요.':partner+' 역할의 참여자가 따라 불러 주세요.';detail=recording?'들은 이름만 말한 뒤 녹음 끝내기를 눌러 주세요.':'기기를 상대방에게 넘겨주세요. 들은 이름만 따라 부르고 녹음을 끝내면 성적표가 나와요.';actions=button(recording?'녹음 끝내고 점수 보기':'들은 이름 따라 부르기',recording?'stop':'record',true)+(!recording?button('본인 발음 다시 듣기','listen'):'');}
    if(phase==='result'){title=lastResult.passed?'이름이 제대로 전해졌어요!':finished?'세 번의 도전을 마쳤어요.':'아직 조금 달라요. 다시 들어볼까요?';detail=(lastResult.basis==='audio-similarity'?'본인 녹음과 비교한 소리 유사도예요.':'따라 부른 이름: '+lastResult.transcript+' · ')+(lastResult.passed?'잠시 후 축하 편지가 도착해요.':finished?'세 번의 도전이 끝났어요. 마지막 대화를 보고 오늘의 게임을 마무리해요.':(MAX_ATTEMPTS-attempts.length)+'번 더 도전할 수 있어요.');actions=button('따라 부른 녹음 듣기','replay')+(lastResult.passed?'':button(finished?'마지막 이야기 보기':'다시 듣고 따라 부르기',finished?'ending':'retry',true)+(finished?button('다시 도전하기','reset'):''));}
    if(phase==='closing'){const beat=closingBeat(role,closingIndex);title=beat.title;detail='“'+beat.line+'”';actions=button(closingIndex===0?'내 대답 전하기':'이야기 마치기','ending-next',true);}
    if(phase==='ended'){title='오늘의 게임이 끝났어요.';detail='다음에 만났을 때, 오늘 들은 이름을 다시 불러 주세요.';actions=button('게임 마치기','finish-game',true)+button('다시 도전하기','reset');}
    if(phase==='recorded'){title='목소리는 녹음됐지만 점수는 아직 없어요.';detail=notice||'자동 음성 인식 결과가 없어요. 서로 녹음을 들어 보고 발음을 확인해 주세요.';actions=button('따라 부른 녹음 듣기','replay')+button('본인 발음 듣기','listen')+button('다시 따라 부르기','retry',true)+button('본인이 듣고 발음 확인하기','confirm');}
    if(phase==='success'){title=manualVerified?'서로의 발음을 직접 확인했어요.':'이름을 기억해 줘서 고마워요!';detail=manualVerified?'자동 점수 없이, 이름을 알려 준 사람이 녹음을 듣고 확인했어요.':'오늘 들은 이름을 다음 인사에서도 불러 주세요.';actions=button(manualVerified?'게임 마무리하기':'편지 열고 게임 마무리하기','ending',true)+button('역할 바꾸기','swap');}
    const ownerSpeaking=['transfer','reference','success','ended'].includes(phase)||phase==='closing'&&closingIndex===1,speaker=phase==='closing'?(closingIndex===0?partner:profile.original||profile.preferred):ownerSpeaking?(profile.original||profile.preferred):partner;
    panel.style.setProperty('--badge-art','url("./assets/'+(ownerSpeaking?'owner-ink-v18.png':role==='professor'?'professor-ink-v18.png':'classmate-ink-v18.png')+'")');
    const step=['waiting','called','greeting','transfer'].includes(phase)?1:phase==='reference'?2:phase==='practice'?3:4;
    panel.innerHTML='<div class="interaction-heading"><span class="interaction-owner">'+esc(speaker)+'</span><div class="exchange-progress" aria-label="진행 단계 '+step+'/4"><span class="done">내 이름 녹음</span><span class="'+(step>=2?'done':'')+'">듣기</span><span class="'+(step>=3?'done':'')+'">따라 부르기</span><span class="'+(step>=4?'done':'')+'">성적표</span></div><div class="attempts" aria-label="남은 기회 '+(MAX_ATTEMPTS-attempts.length)+'번">'+Array.from({length:3},(_,i)=>'<i class="'+(i<attempts.length?(attempts[i].passed?'passed':'used'):'')+'">'+(i+1)+'</i>').join('')+'</div></div><h2>'+esc(title)+'</h2><p class="interaction-detail">'+esc(detail)+'</p><div class="interaction-status" role="status">'+esc(notice)+(recording?' <span class="record-clock">0.0</span>초':'')+'</div><div class="interaction-actions">'+actions+'</div>'+(['practice','result','recorded'].includes(phase)?'<small class="interaction-note">50점부터 통과하는 가벼운 연습 점수예요 · 인식된 이름을 비교하고, 인식 결과가 없으면 본인 녹음과 소리 유사도를 비교해요. 연습 점수이며 발음의 정확도를 보장하지 않아요. 녹음은 이 브라우저에 저장돼요. 자동 인식 시 브라우저의 음성 서비스가 사용돼요.</small>':'');
    panel.querySelectorAll('button').forEach(b=>b.disabled=b.dataset.game==='stop'&&recording?false:busy||listening);onState(state());if(phase==='result'&&lastResult)report.show(lastResult,attempts.length);else report.hide();
  }
  async function listen(){if(!active||busy||recording||listening||!owner||!delivered)return;const mine=epoch,previous=phase;stopSound();listening=true;notice='';render();try{await player.play(owner);if(mine!==epoch||!active)return;playTick=setInterval(()=>onLevel(player.level()),80);const completed=await player.whenEnded();if(mine!==epoch||!active)return;if(completed){heard=true;if(['reference','transfer'].includes(previous))phase='practice';notice='본인의 녹음을 끝까지 들었어요.';}else notice='녹음을 끝까지 들어야 따라 부를 수 있어요.';}catch{notice='녹음을 재생하지 못했어요. 이름을 다시 녹음해 주세요.';}finally{if(mine===epoch&&active){listening=false;clearInterval(playTick);onLevel(0);render();}}}
  function deliver(){if(!active||busy||!owner||!['transfer','reference'].includes(phase))return;delivered=true;phase=heard?'practice':'reference';notice='이름 카드가 도착했어요. 이제 본인의 녹음을 들어 주세요.';render();}
  function cancelRecord(){clearInterval(tick);recording?.cancel();recording=null;recognition?.cancel();recognition=null;busy=false;dock.hide();onLevel(0);scene.setSpeaking(false);}
  async function record(){
    if(!active||recording||busy||phase!=='practice'||!canRecordReply(state())||attempts.length>=MAX_ATTEMPTS||lastResult?.passed)return;
    stopSound();busy=true;notice='마이크를 준비하고 있어요. 빨간 취소 버튼으로 멈출 수 있어요.';
    const mine=epoch,session=new VoiceRecorder(),capture=new NameRecognition(profile.language);recording=session;recognition=capture;dock.update('preparing',0,0,partnerName(role));render();
    try{
      await session.prepare();if(mine!==epoch||!active)return;await session.start();if(mine!==epoch||!active)return;
      busy=false;notice='들은 이름만 말한 뒤 빨간 녹음 정지 버튼을 눌러 주세요.';dock.update('recording',session.elapsed(),session.level(),partnerName(role));render();
      tick=setInterval(()=>{const clock=panel.querySelector('.record-clock');if(clock)clock.textContent=session.elapsed().toFixed(1);const volume=session.level();onLevel(volume);scene.setSpeaking(volume>.035);dock.update('recording',session.elapsed(),volume,partnerName(role));},80);
      capture.start().catch(()=>{});
    }catch(e){if(mine===epoch&&active){session.cancel();capture.cancel();recording=null;recognition=null;busy=false;dock.hide();notice=e.name==='NotAllowedError'?'마이크 사용을 허용해 주세요. 기회는 줄지 않았어요.':e.message;render();}}
  }
  async function finish(){
    if(!recording)return;
    const session=recording,capture=recognition;
    if(session.recorder?.state!=='recording'){epoch++;cancelRecord();notice='준비를 취소하고 마이크를 껐어요. 다시 시작할 수 있어요.';render();return;}
    const mine=++epoch;busy=true;clearInterval(tick);onLevel(0);scene.setSpeaking(false);recording=null;recognition=null;
    const clipPromise=session.stop(),recognizedPromise=capture?.stop().catch(()=> '');notice='녹음을 멈췄어요. 목소리를 저장하고 있어요…';dock.update('stopping',session.elapsed(),0,partnerName(role));render();
    try{
      const clip=await clipPromise,transcript=await recognizedPromise;if(mine!==epoch||!active)return;
      const item={id:crypto.randomUUID(),...clip,transcript:transcript||''};
      if(clip.duration<.3||!clip.audio.size)throw new Error('녹음이 너무 짧아요. 기회를 쓰지 않고 다시 녹음해 주세요.');
      reply=item;try{await withAudioTimeout(saveReply(item),3000,'');}catch{}
      let buffer;try{buffer=await withAudioTimeout(player.buffer(item),2500,'');}catch{phase='recorded';notice='녹음은 끝났어요. 자동 분석을 마치지 못했어요. 녹음을 다시 듣고 확인해 주세요.';return;}
      if(mine!==epoch||!active)return;const values=buffer.getChannelData(0);
      if(Math.sqrt(values.reduce((sum,v)=>sum+v*v,0)/values.length)<.00001)throw new Error('소리가 들리지 않아요. 마이크를 확인하고 다시 녹음해 주세요. 기회는 줄지 않았어요.');
      const target=profile.reading||owner.transcript||profile.original;
      notice='녹음을 저장했어요. 성적표를 만들고 있어요…';render();
      const result=await scoreRecordedName({transcript,target,owner,replyBuffer:buffer,decodeReference:clip=>withAudioTimeout(player.buffer(clip),3000,'본인 녹음을 읽지 못했어요. 이름 카드에서 다시 확인해 주세요.')});
      if(mine!==epoch||!active)return;
      lastResult=result;attempts.push(lastResult);phase='result';
      notice=result.basis==='audio-similarity'?'음성 인식 결과 대신, 처음 저장한 본인 녹음과 소리 유사도를 비교했어요.':'성적표가 나왔어요!';
    }catch(e){if(mine===epoch&&active)notice=e.message||'녹음은 멈췄어요. 다시 녹음해 주세요.';}
    finally{if(mine===epoch&&active){recording=null;recognition=null;busy=false;dock.hide();render();}}
  }
  async function start(nextRole='professor',reference){close();role=nextRole;profile=getProfile();if(!profile.original)return;const mine=epoch;const clip=reference||await getVoice();if(mine!==epoch)return;if(!clip){onPrepare?.();return;}owner=clip;active=true;phase=role==='classmate'?'greeting':'waiting';reply=null;heard=false;delivered=false;listening=false;attempts=[];lastResult=null;manualVerified=false;closingIndex=0;notice='';panel.hidden=false;host.classList.add('interactive-active');scene.setStoryMode(true);render();}
  function close(){clearTimeout(rewardTimer);endingCard.hidden=true;epoch++;active=false;cancelRecord();stopSound();listening=false;report.hide();panel.hidden=true;host.classList.remove('interactive-active');scene.setStoryMode(false);scene.setEmotion('neutral');scene.showSpeech(null,'');onState(state());}
  async function action(a){if(!active)return;if(a==='stop'){await finish();return;}if(busy||listening||recording)return;
    if(a==='ending'&&phase==='success'){stopSound();phase='ended';notice='';render();return;}
    if(a==='ending'&&phase==='result'&&!lastResult?.passed&&attempts.length>=MAX_ATTEMPTS){stopSound();closingIndex=0;phase='closing';notice='';render();return;}
    if(a==='ending-next'&&phase==='closing'){stopSound();if(closingIndex===0)closingIndex=1;else phase='ended';render();return;}
    if(a==='finish-game'&&phase==='ended'){close();onFinish?.();return;}
    if(a==='called'||a==='rollcall'){phase='called';notice='';render();speak(profile.misheard?profile.misheard+' 학생, 왔나요?':'이 이름은 어떻게 읽으면 될까요?');return;}
    if(a==='raise'&&['waiting','called','greeting'].includes(phase)){stopSound();phase='transfer';notice='';render();return;}if(a==='listen'){await listen();return;}if(a==='deliver'){deliver();return;}if(a==='record'){await record();return;}
    if(a==='replay'&&reply){stopSound();try{await player.play(reply);scene.setSpeaking(true);playTick=setInterval(()=>{if(!player.active){scene.setSpeaking(false);clearInterval(playTick);onLevel(0);}else onLevel(player.level());},80);}catch{notice='녹음을 재생하지 못했어요.';render();}return;}
    stopSound();notice='';if(a==='retry'&&['recorded','result'].includes(phase)){if(attempts.length>=MAX_ATTEMPTS)return;lastResult=null;heard=false;phase='reference';}
    if(a==='reset'){clearTimeout(rewardTimer);closingIndex=0;attempts=[];lastResult=null;manualVerified=false;heard=false;phase=delivered?'reference':'transfer';}
    if(a==='confirm'&&(phase==='recorded'||phase==='result'&&lastResult?.passed)){manualVerified=phase==='recorded';phase='success';tone(true);}if(a==='swap'){close();onSwap();return;}render();}
  endingCard.addEventListener('click',e=>{if(e.target.closest('[data-game=ending]'))action('ending');});
  panel.addEventListener('click',e=>{const b=e.target.closest('[data-game]');if(b&&!b.disabled)action(b.dataset.game);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active){stopSound();if(recording){epoch++;cancelRecord();notice='화면을 떠나 녹음을 취소했어요. 기회는 줄지 않았어요.';render();}}});
  return{start,close,listen,deliver,action,state,get active(){return active;},gesture(kind){if(kind==='retry'&&phase==='result'&&!lastResult?.passed)action(attempts.length>=MAX_ATTEMPTS?'ending':'retry');if(kind==='listen'&&phase==='reference')action('listen');if(kind==='raise'&&['waiting','called','greeting'].includes(phase))action('raise');if(kind==='confirm'&&(phase==='recorded'||phase==='result'&&lastResult?.passed))action('confirm');}};
}
