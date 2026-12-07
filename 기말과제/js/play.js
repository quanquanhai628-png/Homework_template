import {createTypingSound} from './typing-sound.js?v=interactive-v7';
import {installClickSound} from './ui-sounds.js?v=handoff-v22';
import {createScene} from './fairy-scene.js?v=joy-v21';
import {participantProfile,participantVoice,saveParticipantReply,createNameEditor} from './name-exchange.js?v=handoff-v22';
import {createInteractiveGame} from './interactive-game.js?v=letter-v25';
import {createNamePapers} from './name-papers.js?v=fall-v23';
import {createDialoguePortraits} from './dialogue-portraits.js?v=handoff-v22';
const $=s=>document.querySelector(s),entrance=$('.entrance'),shell=$('.room-shell'),stage=$('.room-stage'),viewport=$('.room-viewport');
let role='classmate',introStarted=false,starting=false,game=null,papers=null,editor=null,noticeTimer=0;
const disposeClicks=installClickSound();
function notify(text,duration=6500){clearTimeout(noticeTimer);$('.sound-cue').textContent=text;$('.sound-cue').hidden=false;if(duration)noticeTimer=setTimeout(()=>$('.sound-cue').hidden=true,duration);}
const typing=createTypingSound($('.typing-toggle'),()=>showEntrance(true));
entrance.addEventListener('animationstart',e=>{if(e.animationName==='ink-letter'&&e.target.classList.contains('intro-letter')&&e.target.textContent.trim()&&!entrance.hidden)typing.tap();});
const scene=createScene({stage,viewport,getProfile:participantProfile,isPaused:()=>!entrance.hidden||game?.active||document.hidden,open:()=>{if(!game?.active)enter(role);else game.action(['waiting'].includes(game.state().phase)?'called':'raise');}});
const portraits=createDialoguePortraits(stage);
game=createInteractiveGame({host:shell,scene,getProfile:participantProfile,getVoice:participantVoice,saveReply:saveParticipantReply,onLevel:v=>papers?.setLevel(v),onState:s=>{papers?.update(s);portraits.update(s);document.body.dataset.phase=s.phase;},onSwap:()=>editName(true),onFinish:()=>showEntrance(false),onPrepare:()=>{editName(false);notify('내 이름을 먼저 녹음해 주세요.');}});
papers=createNamePapers({stage,onListen:()=>game.listen(),onDeliver:()=>game.deliver()});
function ready(p){$('.name-setup').hidden=true;$('.name-ready').hidden=false;$('.ready-name').textContent=p.original||p.preferred;$('.ready-reading').textContent=p.reading||p.original;}
editor=createNameEditor({host:$('.name-setup'),onReady:p=>{ready(p);notify('이름 카드를 만들었어요. 함께 만날 사람을 골라주세요.');},notify});
if(participantProfile().original)participantVoice().then(clip=>{if(clip&&!clip.quiet)ready(participantProfile());}).catch(()=>{});
function showEntrance(replay=false){game?.close();editor?.cancel();shell.hidden=true;entrance.hidden=false;$('.fairy-header nav').hidden=true;document.body.dataset.view='entrance';$('.start-curtain').hidden=introStarted;$('.entrance-main').hidden=!introStarted;entrance.classList.remove('is-opening');if(replay&&introStarted){void entrance.offsetWidth;entrance.classList.add('is-opening');}entrance.scrollTop=0;}
function editName(fresh=false){showEntrance(false);$('.name-setup').hidden=false;$('.name-ready').hidden=true;editor.edit(fresh);$('.name-setup h2').textContent=fresh?'이번에는 다른 사람의 이름을 알려 주세요.':'어떤 이름으로 불러 드릴까요?';}
async function enter(next){if(!['professor','classmate'].includes(next))return;if(!participantProfile().original){editName(false);notify('먼저 이름 카드를 만들어 주세요.');return;}const reference=await participantVoice();if(!reference){editName(false);notify('게임을 시작하기 전에 내 이름을 먼저 녹음해 주세요.');return;}editor.cancel();clearTimeout(noticeTimer);$('.sound-cue').hidden=true;role=next;scene.load(role);entrance.hidden=true;shell.hidden=false;$('.fairy-header nav').hidden=false;document.body.dataset.view='room';document.body.dataset.role=role;game.start(role,reference);}
async function opening(){if(starting)return;starting=true;const b=$('.start-sound');b.disabled=true;b.textContent='소리를 준비하고 있어요…';const ok=await typing.start();introStarted=true;showEntrance(true);b.disabled=false;b.textContent='소리 켜고 시작하기';starting=false;if(!ok)notify('타이핑 소리를 켜려면 위의 소리 버튼을 다시 눌러주세요.');}
document.addEventListener('click',e=>{const door=e.target.closest('.role-door[data-role]');if(door){enter(door.dataset.role);return;}const b=e.target.closest('[data-ui]');if(!b)return;const a=b.dataset.ui;if(a==='start-sound')opening();if(a==='entrance')showEntrance(true);if(a==='edit-name')editName(false);if(a==='new-name')editName(true);});
window.addEventListener('pagehide',e=>{game.close();editor.cancel();if(!e.persisted){typing.dispose();disposeClicks();}});
showEntrance(false);
