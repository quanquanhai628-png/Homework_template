import {createTypingSound} from './typing-sound.js?v=rollcall-v3';
import {mountRelationship,relationshipProfile,relationshipVoice,saveRelationshipVoice} from './relationship.js?v=rollcall-v3';
import {createScene} from './fairy-scene.js?v=rollcall-v3';
import {createPronunciationGame} from './pronunciation-game.js?v=rollcall-v3';
import {roles,roleFor} from './roles.js?v=rollcall-v3';
import {installClickSound} from './ui-sounds.js?v=rollcall-v3';
const disposeClickSound=installClickSound();
const $=s=>document.querySelector(s);
const entrance=$('.entrance'),shell=$('.room-shell'),stage=$('.room-stage'),viewport=$('.room-viewport'),paper=$('.notebook'),content=$('.book-content'),shade=$('.paper-shade'),arrival=$('.arrival-note');
let role=null,dispose=null,messageTimer=0,introStarted=false,starting=false,professor=null;
const typingSound=createTypingSound($('.typing-toggle'),()=>showEntrance());
entrance.addEventListener('animationstart',e=>{if(e.animationName==='ink-letter'&&e.target.classList.contains('intro-letter')&&e.target.textContent.trim()&&!entrance.hidden)typingSound.tap();});
const scene=createScene({stage,viewport,open:openPage,getProfile:()=>relationshipProfile(role||'classmate'),isPaused:()=>!entrance.hidden||!paper.hidden||!arrival.hidden||professor?.active||document.hidden});
professor=createPronunciationGame({host:shell,scene,getProfile:()=>relationshipProfile('professor'),getVoice:()=>relationshipVoice('professor'),saveVoice:clip=>saveRelationshipVoice('professor',clip)});
function tell(message,duration=6000){clearTimeout(messageTimer);$('.sound-cue').textContent=message;$('.sound-cue').hidden=false;if(duration)messageTimer=setTimeout(()=>$('.sound-cue').hidden=true,duration);}
function closePaper(){dispose?.();dispose=null;paper.hidden=true;shade.hidden=true;scene.setPenalty(false);}
function startClassroomStory(){closePaper();arrival.hidden=true;professor.start();}
function openPage(page='invite'){
  if(!role){tell('먼저 나를 만나러 온 사람을 골라주세요.');return;}
  if(role==='professor'&&page==='invite'){startClassroomStory();return;}
  professor.close();closePaper();arrival.hidden=true;paper.hidden=false;shade.hidden=false;
  dispose=mountRelationship({content,onExit:closePaper,onProfile:()=>{scene.syncProfile();if(role==='professor'){closePaper();startClassroomStory();}},notify:tell,role,initialPage:page==='edit'?'setup':page,onState:s=>scene.setPenalty(s.page==='penalty',s.stars),onScene:()=>{if(role==='professor')startClassroomStory();else closePaper();}});
}
function enter(next){
  if(!roles[next])return;professor.close();closePaper();role=next;const c=roleFor(role);scene.load(role);entrance.hidden=true;shell.hidden=false;
  document.body.dataset.role=role;$('.scene-title').textContent=c.scene;$('.scene-type').textContent=c.title+'의 한 페이지';$('.arrival-to').textContent=c.greeting;arrival.hidden=role==='professor';$('.fairy-header nav').hidden=false;
  requestAnimationFrame(()=>{viewport.scrollLeft=(stage.clientWidth-viewport.clientWidth)/2;if(role==='professor')startClassroomStory();});
}
function showEntrance(replay=true){
  professor?.close();closePaper();arrival.hidden=true;entrance.hidden=false;shell.hidden=true;$('.fairy-header nav').hidden=true;$('.scene-title').textContent='이름이 사는 동화';$('.scene-type').textContent='우리 둘의 이야기';
  $('.start-curtain').hidden=introStarted;$('.entrance-main').hidden=!introStarted;entrance.scrollTop=0;
  if(replay&&introStarted){entrance.classList.remove('is-opening');void entrance.offsetWidth;entrance.classList.add('is-opening');}
}
async function startOpening(){if(starting)return;starting=true;const button=$('.start-sound');button.disabled=true;button.textContent='소리를 준비하고 있어요…';const audible=await typingSound.start();introStarted=true;showEntrance();if(!audible)tell('소리를 켜지 못했어요. 위의 타자 소리 버튼으로 다시 켤 수 있어요.',8000);starting=false;button.disabled=false;button.textContent='소리와 함께 시작';}
document.addEventListener('click',e=>{const card=e.target.closest('.role-door[data-role]');if(card){enter(card.dataset.role);return;}const control=e.target.closest('[data-ui]');if(!control)return;const a=control.dataset.ui;if(a==='start-sound')startOpening();else if(a==='entrance')showEntrance();else if(a==='close')closePaper();else if(a==='dismiss-arrival')arrival.hidden=true;else if(a==='prepare')openPage('setup');else if(a==='invite')openPage('invite');});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!paper.hidden)closePaper();else if(professor.active)professor.close();else if(!arrival.hidden)arrival.hidden=true;}});
entrance.addEventListener('animationend',e=>{if(e.target.matches('.entrance-foot'))entrance.classList.remove('is-opening');});
window.addEventListener('pagehide',e=>{dispose?.();professor.close();if(!e.persisted){typingSound.dispose();disposeClickSound();}});
showEntrance(false);
