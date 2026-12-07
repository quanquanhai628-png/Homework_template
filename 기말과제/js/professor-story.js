import {professorSceneData} from './professor-story-model.js?v=rollcall-v3';
import {VoicePlayer} from './audio.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function createProfessorStory({host,scene,getProfile,getVoice,onPrepare,onClose}){
  const panel=document.createElement('section');panel.className='professor-dialog';panel.hidden=true;panel.setAttribute('aria-label','교수님과 이름을 배우는 이야기');host.insertBefore(panel,host.querySelector('.scene-bottom'));
  let active=false,index=0,data=null,epoch=0,player=new VoicePlayer(),voice=null;
  const synth=window.speechSynthesis;
  const professorAudio=new window.Audio();professorAudio.preload='auto';
  const fixedVoices={rollcall:'rollcall',wrong:'misheard',cry:'repeat',repair:'apology'};
  function playFile(file){stopVoice();professorAudio.src=new URL('../assets/hai-voices-v1/'+file+'.wav',import.meta.url).href;professorAudio.play().catch(()=>{});}
  function stopVoice(){synth?.cancel();player.stop();professorAudio.pause();}
  function speak(){if(!active||document.hidden)return;stopVoice();const step=data.steps[index];if(step.speaker==='me')return;
    if(step.id==='rollcall'||(data.name==='HAIQUANQUAN'&&data.reading==='하이취안취안'&&data.wrong==='하이콴콴')){playFile(fixedVoices[step.id]);return;}
    if(synth&&window.SpeechSynthesisUtterance){const u=new SpeechSynthesisUtterance(step.line);u.lang='ko-KR';u.rate=.83;u.pitch=1.02;const voices=synth.getVoices();const v=voices.find(v=>v.lang.toLowerCase().startsWith('ko')&&/Yuna|유나|SunHi|선희|Seoyeon|서연/i.test(v.name))||voices.find(v=>v.lang.toLowerCase().startsWith('ko'));if(v)u.voice=v;synth.speak(u);}}
  function render(){if(!active)return;const step=data.steps[index];stopVoice();scene.setEmotion(step.emotion);scene.showSpeech(step.speaker,step.bubble);scene.centerStoryActors();
    panel.innerHTML=`<div class="story-topline"><span>${data.name==='HAIQUANQUAN'?'HAIQUANQUAN · 교수님과 나 · 여자 예시 음성':'나의 이름으로 만드는 교실 이야기'}</span><span>${index+1} / ${data.steps.length}</span><button type="button" data-story="close" aria-label="이야기 닫기">×</button></div><div class="story-line"><span class="story-speaker">${step.speaker==='professor'?'교수님':'나'}</span><h2>${esc(step.title)}</h2><p>${esc(step.line)}</p><div class="story-thought" role="status">${esc(step.thought)}</div></div><div class="story-actions">${step.speaker==='professor'?'<button type="button" data-story="speak">교수 대사 듣기</button>':''}${step.id==='teach'&&data.name==='HAIQUANQUAN'?'<button type="button" data-story="reading">하이취안취안 · 올바른 발음 듣기</button>':''}${step.id==='teach'?(voice?'<button type="button" data-story="owner">내 실제 발음 들려드리기</button>':'<button type="button" data-story="prepare">내 이름과 발음 녹음하기</button>'):''}<button type="button" class="story-next" data-story="next">${esc(step.next)}</button>${step.id==='done'?'<button type="button" data-story="replay">처음부터 다시 보기</button>':''}</div>`;
  }
  async function start(){epoch++;const token=epoch;data=professorSceneData(getProfile());voice=null;index=0;active=true;host.classList.add('professor-story-active');panel.hidden=false;scene.setStoryMode(true);render();try{voice=await getVoice();}catch{voice=null;}if(token===epoch&&active&&data.steps[index].id==='teach')render();}
  function close(){epoch++;active=false;stopVoice();panel.hidden=true;host.classList.remove('professor-story-active');scene.setStoryMode(false);scene.setEmotion('neutral');scene.showSpeech(null,'');onClose?.();}
  panel.addEventListener('click',async e=>{const b=e.target.closest('[data-story]');if(!b)return;const a=b.dataset.story;if(a==='close'){close();return;}if(a==='speak'){speak();return;}if(a==='reading'){playFile('name-correct');return;}if(a==='owner'){if(voice){stopVoice();await player.play(voice).catch(()=>{});}return;}if(a==='prepare'){close();onPrepare();return;}if(a==='replay'){start();return;}if(a==='next'){if(index>=data.steps.length-1){close();return;}index++;render();if(data.steps[index].speaker==='professor')speak();}});
  const hidden=()=>{if(document.hidden)stopVoice();};document.addEventListener('visibilitychange',hidden);
  return{start,close,get active(){return active;},dispose(){close();document.removeEventListener('visibilitychange',hidden);player.context?.close().catch(()=>{});panel.remove();}};
}
