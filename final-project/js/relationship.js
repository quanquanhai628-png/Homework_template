import { VoicePlayer, VoiceRecorder } from './audio.js';
import { emptyProfile, normalizeProfile, roundsFor, penalize } from './relationship-model.js?v=interactive-v7';
import { roleFor, profileKey, clipKey, spokenName, PLAYER_IDENTITY } from './roles.js?v=interactive-v7';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function relationshipProfile(role='classmate'){
  let p={...emptyProfile};
  try{p=normalizeProfile(JSON.parse(localStorage.getItem(profileKey(role))||(role==='classmate'?localStorage.getItem('bulleojwo-relationship'):null)||'{}'));}catch{}
  if(!p.original)return {...p,...PLAYER_IDENTITY};
  if(p.original.toUpperCase()==='HAIQUANQUAN')return {...p,reading:p.reading||PLAYER_IDENTITY.reading,misheard:p.misheard||PLAYER_IDENTITY.misheard};
  return p;
}
const signature=p=>[p.original,p.reading,p.preferred,p.nickname].join('\n');
let database;
function db(){return database ||=new Promise((resolve,reject)=>{const r=indexedDB.open('bulleojwo-relationship-clips',1);r.onupgradeneeded=()=>r.result.createObjectStore('clips');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function clipStore(mode,key,value){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('clips',mode),s=t.objectStore('clips'),r=mode==='readonly'?s.get(key):s.put(value,key);t.oncomplete=()=>resolve(r.result);t.onerror=t.onabort=()=>reject(t.error);});}
export function mountRelationship({content,onExit,onProfile,notify,role='classmate',initialPage,onState=()=>{},onScene=()=>{}}){
  let profile=relationshipProfile(role);const config=roleFor(role);
  const voiceKey=kind=>clipKey(role,kind);
  let legacyVoice=false;try{legacyVoice=role==='classmate'&&!localStorage.getItem(profileKey(role));}catch{}
  const called=()=>spokenName(profile,role);
  let demoPlaying=false;
  const rounds=()=>demoPlaying?[{prompt:'내 이름은 리나예요. 어떤 이름으로 불러줄까요?',answer:'리나',other:'리라'}]:roundsFor(profile,role);
  let page=initialPage||(profile.target?'invite':'setup'),stars=3,mistakes=0,index=0,penalty=false,heard=false,voiceJudged=false;
  let owner=null,reply=null,recording=null,recordKind='',disposed=false,recordToken=0,busy=false,timer=0,ownerChanged=false,notice='',ownerSignature=signature(profile);
  const player=new VoicePlayer();
  const readingAudio=new window.Audio(new URL('../assets/hai-voices-v1/name-correct.wav',import.meta.url));
  const places={cafe:config.scene,grass:config.scene,walk:config.scene};
  const btn=(label,action,cls='')=>`<button type="button" class="rel-button ${cls}" data-rel="${action}">${label}</button>`;
  const field=(label,key,placeholder='',required=true)=>`<label class="rel-field">${label}<input name="${key}" maxlength="60" value="${escape(profile[key])}" placeholder="${escape(placeholder)}" ${required?'required':''}></label>`;
  function capture(){if(!content.querySelector('#relationship-form'))return;const data=Object.fromEntries(new FormData(content.querySelector('form')));profile=normalizeProfile(data);}
  function render(){
    if(disposed)return;
    content.classList.add('relationship-content');
    onState({page,stars,mistakes});
    document.querySelector('.paper-owner').textContent=page==='setup'?config.greeting:page==='listen'?'내 목소리':page==='names'?'이름과 읽는 법':page==='story'?'우리의 이야기':`${profile.target||config.title}에게 보내는 초대`;
    const status=notice?`<p class="rel-notice" role="status">${escape(notice)}</p>`:'';
    const readingButton=()=>profile.original.toUpperCase()==='HAIQUANQUAN'?btn('한국어 읽는 법 듣기 · 예시 음성','korean-reading'):'';
    const top=`<div class="rel-eyebrow">불러 주세요 · ${escape(config.title)}의 한 페이지</div>`;
    if(page==='setup'){
      content.innerHTML=top+'<h2>한 사람에게<br>내 이름을 건네기.</h2><p class="book-small">실제로 함께한 한 사람을 떠올려줘.<br>이름과 이야기는 이 브라우저에만 남아.</p>'+status+
      `${btn('받은 초대 파일 열기','import')}<form id="relationship-form">${field(config.target,'target','이름 또는 호칭')}${field('내 이름 · 원문','original','내 언어로 적은 이름')}${field('정확한 읽는 법','reading','한글 독음 또는 발음 안내')}${role==='professor'?field('교수님이 잘못 불렀던 이름 · 선택','misheard','예: 리라',false):''}${field(config.nameLabel,'preferred','이 사람이 사용해 주길 바라는 호칭')}${role==='closefriend'?field('너에게 허락한 별명 · 선택','nickname','없으면 비워둬도 괜찮아',false):''}<label class="rel-field">${escape(config.story)}<textarea name="story" maxlength="1200" required placeholder="처음 이름을 잘못 불렀던 날, 별명이 생긴 이유, 기억에 남은 순간…">${escape(profile.story)}</textarea></label><section class="rel-record-area"><b>내 이름의 진짜 목소리 · 선택</b><p class="book-small">원문 이름과 이 사람에게 부탁할 호칭을 읽어줘.<br>글로 적은 독음은 실제 발음과 다를 수 있어.</p>${btn(recording?'녹음 마치기':owner?'다시 녹음하기':'내 발음 녹음하기',recording?'stop':'record-owner')}${owner?btn('내 발음 듣기','owner'):''}<span class="rel-record-status" role="status">${recording?'녹음 중 · 최대 15초':owner?'내 목소리가 준비됐어':'마이크 없이도 초대장을 만들 수 있어'}</span></section><button class="rel-button primary" type="submit" ${busy?'disabled':''}>초대장 만들기</button></form>`;
    }else if(page==='invite'){
      content.innerHTML=top+`<p class="rel-to">${escape(profile.target||config.title)}에게,</p><h2>내가 어떤 이름으로<br>불리고 싶은지<br>너에게 알려주고 싶어.</h2><div class="rel-seal" aria-hidden="true">${escape(Array.from(profile.preferred)[0]||'나')}</div><p>우리의 이야기를 읽고,<br>내 이름을 네 목소리로 불러줄래?</p><p class="book-small rel-margin">${escape(places[profile.place])}에서 만나는 우리 둘을 위한 초대.</p>`+(owner?btn('먼저 내 발음 들어볼래?','owner','primary'):'')+btn('너의 이야기를 읽을게','story','primary')+btn('이름과 이야기 고치기','edit')+btn('목소리 초대 파일로 보내기','export')+btn('받은 초대 파일 열기','import');
    }else if(page==='story'){
      if(!profile.story){content.innerHTML=top+'<h2>이름 때문에<br>속상했던 날.</h2><p>여기는 이름에 얽힌 기억을 꺼내 놓는 곳이야.</p><p class="book-small rel-margin">'+(role==='professor'?'교수님이 내 이름을 틀리게 불렀을 때, 나는 어떤 마음이었을까? 예시 교실 이야기를 먼저 체험해봐.':'아직 우리의 이야기를 적지 않았어. 이름이 잘못 불렸던 날이나 별명이 생긴 순간을 남겨봐.')+'</p>'+btn(role==='professor'?'그날의 교실 체험하기':'우리의 이야기 적기',role==='professor'?'scene':'edit','primary');}else content.innerHTML=top+`<h2>이 이름에는<br>우리의 기억이 있어.</h2><blockquote class="rel-story">${escape(profile.story)}</blockquote><p class="book-small">이제 왜 이 이름이 중요한지 알겠지?</p>`+btn('어떻게 부르면 좋을까?','names','primary');
    }else if(page==='names'){
      if(!profile.original){content.innerHTML=top+'<h2>어떤 이름이<br>맞는 이름일까?</h2><div class="rel-name-card"><span>예시 이름 · 실제 사용자의 이름이 아니에요</span><strong>리나</strong><small>리 · 나</small></div><p>교수님은 자꾸 “리라”라고 불러.<br>내가 부탁한 이름을 기억해줄래?</p>'+btn('예시 이름 맞혀보기','demo-quiz','primary')+btn('내 이름으로 카드 만들기','edit');}else content.innerHTML=top+'<h2>이렇게<br>불러 주세요.</h2>'+nameCard('내 원문 이름',profile.original)+nameCard('정확한 읽는 법',profile.reading)+readingButton()+nameCard('네가 불러줬으면 하는 호칭',profile.preferred)+(role==='closefriend'&&profile.nickname?nameCard('내가 너에게 허락한 별명',profile.nickname):(role==='closefriend'?'<p class="book-small">별명은 아직 정하지 않았어. 내가 원하는 호칭으로 불러줘.</p>':''))+
      `${role==='closefriend'?'<p class="book-small rel-margin">별명은 내가 선택해. 친밀도 점수로 정하지 않아.</p>':''}${owner?btn('이름 주인의 실제 발음 듣기','owner'): '<p class="rel-notice">아직 본인 녹음이 없어. 읽는 법을 보고, 둘이 직접 소리를 확인해줘.</p>'}${status}`+btn('이제 내가 불러볼게','begin','primary');
    }else if(page==='listen'){
      content.innerHTML=top+'<h2>내 목소리를<br>먼저 들어줄래?</h2><p>글로 적은 독음보다, 내가 직접 들려주는 소리로 기억해줘.</p>'+status+readingButton()+(owner?btn('내 실제 발음 재생하기','owner','primary'):'<div class="rel-notice">아직 내 이름 녹음이 없어. 내 이름을 준비한 뒤 여기에서 목소리를 남길 수 있어.</div>')+(profile.original?btn(recording?'녹음 마치기':owner?'발음 다시 녹음하기':'내 발음 녹음하기',recording?'stop':'record-owner'):btn('이름과 발음 준비하기','edit','primary'));
    }else if(page==='demo-result'){
      content.innerHTML=top+'<h2>맞아, 리나야!</h2><p>비슷해 보여도, 이름 주인이 부탁한 소리를 기억해줘.</p>'+btn('교수님과 교실 이야기 시작하기','scene','primary')+btn('내 이름으로 바꿔보기','edit');
    }else if(page==='quiz'){
      const r=rounds()[index];
      content.innerHTML=top+score()+`<p class="rel-progress">호칭 연습 ${index+1} / ${rounds().length}</p><h2>${escape(r.prompt)}</h2><p class="book-small">내가 부탁한 이름을 골라줘.</p><div class="rel-choices">${[r.answer,r.other].sort((a,b)=>a.localeCompare(b)).map(n=>btn(escape(n),n===r.answer?'correct':'wrong')).join('')}</div>`;
    }else if(page==='penalty'){
      content.innerHTML=top+score()+`<div class="rel-oops" aria-hidden="true">앗!</div><h2>조금 다르게<br>불리고 싶었어.</h2><p>앗, 작은 버섯으로 변했어!<br>별 하나를 쉬게 하고, 다시 들어보자.<br>다시 도전하면 원래 모습으로 돌아와.</p><div class="rel-name-card"><span>이번에 기억할 이름</span><strong>${escape(penalty==='voice'?called():rounds()[index].answer)}</strong><small>${escape(profile.reading)}</small></div>${owner?btn('이름 주인의 발음 다시 듣기','penalty-listen'):btn('읽는 법을 소리 내어 읽었어','penalty-listen')}<p class="rel-penalty-note" role="status">${heard?'좋아. 다시 도전해보자.':'먼저 발음을 다시 확인해줘.'}</p><button class="rel-button primary" type="button" data-rel="retry" ${heard?'':'disabled'}>한 번 더 도전하기</button>`;
    }else if(page==='voice'){
      content.innerHTML=top+score()+`<p class="rel-progress">마지막 · 너의 목소리</p><h2>${escape(profile.target)},<br>이제 나를 불러줄래?</h2><div class="rel-name-card"><span>이렇게 불러줘</span><strong>${escape(called())}</strong><small>${escape(profile.reading)}</small></div>${owner?btn('이름 주인의 발음 듣기','owner'):''}<p class="book-small">네 목소리로 불러보고, 이름 주인에게 확인받아.<br>자동 발음 채점은 하지 않아.</p>${status}${btn(recording?'녹음 마치기':reply?'다시 불러서 녹음하기':'내 목소리로 불러보기',recording?'stop':'record-reply','primary')}${reply?btn('내 응답 들어보기','reply'):''}${!reply?btn('마이크 없이, 앞에서 직접 불렀어요','live'):''}${voiceJudged?`<section class="rel-judge"><b>이름 주인이 확인해 주세요</b><p class="book-small">방금 들은 발음이 내가 부탁한 이름인가요?</p>${btn('맞아, 이렇게 불러줘','pass','primary')}${btn('아직 달라. 다시 불러줘','voice-wrong')}</section>`:''}<span class="rel-record-status" role="status">${recording?'녹음 중 · 최대 15초':''}</span>`;
    }else if(page==='done'){
      content.innerHTML=top+score()+`<div class="rel-seal" aria-hidden="true">✓</div><h2>이제 내 이름을<br>기억해 줬구나.</h2><p>${escape(profile.target)}, 다음에 ${escape(places[profile.place])}에서 만나면<br><strong>“${escape(called())}”</strong> 하고 불러줘.</p><p class="book-small rel-margin">이름 주인이 확인한 인사 · ${mistakes}번 다시 연습했어.<br>별이 없어져도 다시 배우면 끝까지 올 수 있어.</p>${owner?btn('내가 알려준 발음','owner'):''}${reply?btn('네가 불러준 목소리','reply'):''}${!reply?'<p class="book-small">이번 인사는 직접 말로 나눴어. 녹음은 남기지 않았어.</p>':''}${btn('다시 만나 연습하기','begin','primary')}${btn('우리의 방으로','exit')}${btn('이름과 이야기 고치기','edit')}${btn('목소리 초대 파일로 보내기','export')}${btn('받은 초대 파일 열기','import')}`;
    }
    content.insertAdjacentHTML('beforeend','<input type="file" class="rel-import" accept=".json,application/json" hidden>');
    content.scrollTop=0;window.scrollTo({top:0,behavior:'instant'});
  }
  function nameCard(label,value){return `<div class="rel-name-card"><span>${label}</span><strong>${escape(value)}</strong></div>`;}
  function score(){return `<div class="rel-score" aria-label="남은 별 ${stars}개"><span>${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</span><small>다시 연습 ${mistakes}회</small></div>`;}
  function wrong(kind){({stars,mistakes}=penalize(stars,mistakes));penalty=kind;heard=false;page='penalty';render();}
  async function start(kind){
    if(busy||recording)return;
    if(page==='setup')capture();
    busy=true;const token=++recordToken;recording=new VoiceRecorder();recordKind=kind;const session=recording;
    try{await session.prepare();if(disposed||token!==recordToken){session.cancel();return;}await session.start();notice='';render();timer=setTimeout(()=>finish().catch(showError),15000);}
    catch(e){session.cancel();if(token===recordToken){recording=null;showError(e);}}
    finally{busy=false;}
  }
  function showError(e){if(disposed)return;notice=e.name==='NotAllowedError'?'마이크를 허용하지 않았어. 마이크 없이 직접 말해도 괜찮아.':e.message||'녹음하지 못했어. 다시 시도해줘.';render();}
  async function finish(){
    if(!recording||busy)return;busy=true;clearTimeout(timer);const session=recording,token=recordToken;const kind=recordKind;if(page==='setup')capture();
    try{const clip=await session.stop();if(disposed||token!==recordToken)return;if(clip.duration<.3||clip.audio.size<40)throw new Error('이름을 말한 뒤 녹음을 마쳐줘.');
      const saved={...clip,id:crypto.randomUUID()};if(kind==='owner'){owner=saved;ownerChanged=true;ownerSignature=signature(profile);if(page==='listen')await clipStore('readwrite',voiceKey('owner'),owner);}else{reply=saved;voiceJudged=true;}notice='녹음을 남겼어. 다시 들어볼 수 있어.';
    }catch(e){session.cancel();if(!disposed)notice=e.message;}
    finally{if(token===recordToken){recording=null;busy=false;render();}}
  }
  async function click(e){
    const b=e.target.closest('[data-rel]');if(!b||b.disabled)return;
    const action=b.dataset.rel;
    if(recording&&action!=='stop'){notify('먼저 녹음을 마쳐줘.');return;}
    try{
      if(action==='scene'){onExit();onScene();return;}
      if(action==='demo-quiz'){demoPlaying=true;stars=3;mistakes=0;index=0;page='quiz';render();return;}
      if(action==='export'){await exportInvitation();return;}
      if(action==='import'){content.querySelector('.rel-import').click();return;}
      if(action==='exit'){onExit();return;}
      if(action==='record-owner'||action==='record-reply'){await start(action==='record-owner'?'owner':'reply');return;}
      if(action==='stop'){await finish();return;}
      if(action==='owner'||action==='penalty-listen'){if(page==='setup')capture();if(owner)await player.play(owner);if(action==='penalty-listen'){heard=true;const note=content.querySelector('.rel-penalty-note');if(note)note.textContent='발음을 확인했어. 다시 도전해보자.';content.querySelector('[data-rel="retry"]').disabled=false;}return;}
      if(action==='korean-reading'){player.stop();readingAudio.currentTime=0;readingAudio.play().catch(()=>notify('재생 버튼을 다시 눌러주세요.'));return;}
      if(action==='reply'){await player.play(reply);return;}
      player.stop();readingAudio.pause();notice='';
      if(action==='edit'){demoPlaying=false;page='setup';}
      else if(action==='begin'){stars=3;mistakes=0;index=0;reply=null;voiceJudged=false;page=rounds().length?'quiz':'voice';}
      else if(action==='correct'){index++;page=index<rounds().length?'quiz':demoPlaying?'demo-result':'voice';}
      else if(action==='wrong'){wrong('quiz');return;}
      else if(action==='voice-wrong'){voiceJudged=false;reply=null;wrong('voice');return;}
      else if(action==='retry'&&heard)page=penalty==='voice'?'voice':'quiz';
      else if(action==='live')voiceJudged=true;
      else if(action==='pass'){page='done';try{await clipStore('readwrite',voiceKey('reply'),reply); }catch{notice='응답은 이번 화면에서만 들을 수 있어.';}}
      else if(['story','names'].includes(action))page=action;
      render();
    }catch(e){showError(e);}
  }
  async function submit(e){
    if(e.target.id!=='relationship-form')return;e.preventDefault();if(recording||busy){notify('먼저 녹음을 마쳐줘.');return;}
    capture();
    if(role==='professor'&&profile.misheard&&profile.misheard===profile.original){notify('틀리게 불린 이름은 올바른 이름과 다르게 적어줘.');return;}
    try{
      if(signature(profile)!==ownerSignature)owner=null;
      await clipStore('readwrite',voiceKey('owner'),owner);await clipStore('readwrite',voiceKey('reply'),null);
      localStorage.setItem(profileKey(role),JSON.stringify(profile));onProfile(profile);page='invite';notice='';render();
    }catch{notice='저장 공간을 사용할 수 없어. 브라우저의 일반 창에서 다시 열어줘.';render();}
  }
  async function exportInvitation(){
    const audio=owner?await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(owner.audio);}):null;
    const blob=new Blob([JSON.stringify({format:'bulleojwo-invitation',version:1,role,profile,voice:owner?{audio,duration:owner.duration}:null})],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='bulleojwo-voice-invitation.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    notify('초대 파일을 내려받았어. 친구에게 보내고, 같은 웹페이지에서 “받은 초대 파일 열기”를 눌러달라고 해줘. 이름과 이야기, 녹음이 함께 들어 있어.',10000);
  }
  async function importInvitation(e){
    if(!e.target.matches('.rel-import'))return;const file=e.target.files[0];if(!file)return;
    try{
      if(file.size>8000000)throw new Error('8MB 이하의 초대 파일을 골라줘.');
      const b=JSON.parse(await file.text());if(b.format!=='bulleojwo-invitation'||b.version!==1)throw new Error('불러줘 목소리 초대 파일이 아니야.');
      if(b.role&&b.role!==role)throw new Error('이 초대장은 '+roleFor(b.role).title+'에게 보내는 파일이야. 입구에서 그 관계를 선택한 뒤 열어줘.');
      const p=normalizeProfile(b.profile||{});if(!p.target||!p.original||!p.preferred||!p.reading||!p.story)throw new Error('이름과 이야기가 들어 있는 초대 파일을 골라줘.');
      let clip=null;if(b.voice){
        if(typeof b.voice.audio!=='string'||!/^data:audio\/[a-z0-9.+;= -]+;base64,/i.test(b.voice.audio)||!Number.isFinite(b.voice.duration)||b.voice.duration<.3||b.voice.duration>20)throw new Error('녹음 정보를 읽을 수 없어.');
        const raw=atob(b.voice.audio.slice(b.voice.audio.indexOf(',')+1)),mime=b.voice.audio.slice(5,b.voice.audio.indexOf(';'));
        if(raw.length<40||raw.length>6000000)throw new Error('녹음 크기를 확인해줘.');
        const audio=new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:mime});
        const context=new (window.AudioContext||window.webkitAudioContext)();try{await context.decodeAudioData(await audio.arrayBuffer());}finally{await context.close();}
        clip={id:crypto.randomUUID(),audio,duration:b.voice.duration};
      }
      if(disposed)return;
      if(profile.target&&!confirm('현재 초대장을 이 파일의 초대장으로 바꿀까요? 남겨두려면 취소하고 먼저 초대 파일로 내려받아주세요.'))return;
      await clipStore('readwrite',voiceKey('owner'),clip);await clipStore('readwrite',voiceKey('reply'),null);
      localStorage.setItem(profileKey(role),JSON.stringify(p));profile=p;owner=clip;reply=null;ownerChanged=true;ownerSignature=signature(p);onProfile(profile);page='invite';render();
    }catch(e){showError(e);}
  }
  content.addEventListener('change',importInvitation);
  content.addEventListener('click',click);content.addEventListener('submit',submit);
  render();
  Promise.all([clipStore('readonly',voiceKey('owner')).then(a=>a||(legacyVoice?clipStore('readonly','owner'):null)),clipStore('readonly',voiceKey('reply'))]).then(([a,b])=>{if(disposed||ownerChanged||recording)return;owner=a||null;reply=b||null;if(page==='setup')capture();render();}).catch(()=>{});
  const hide=()=>{if(document.hidden){recordToken++;clearTimeout(timer);recording?.cancel();recording=null;busy=false;player.stop();readingAudio.pause();if(!disposed){if(page==='setup')capture();notice='화면을 떠나 녹음을 중지했어. 다시 시작할 수 있어.';render();}}};
  document.addEventListener('visibilitychange',hide);
  return ()=>{disposed=true;recordToken++;clearTimeout(timer);recording?.cancel();player.stop();readingAudio.pause();player.context?.close().catch(()=>{});document.removeEventListener('visibilitychange',hide);content.removeEventListener('change',importInvitation);content.removeEventListener('click',click);content.removeEventListener('submit',submit);content.classList.remove('relationship-content');};
}

export async function relationshipVoice(role='classmate'){const own=await clipStore('readonly',clipKey(role,'owner'));if(own)return own;let legacy=false;try{legacy=role==='classmate'&&!localStorage.getItem(profileKey(role));}catch{}return legacy?clipStore('readonly','owner'):null;}
export async function saveRelationshipVoice(role,clip){await clipStore('readwrite',clipKey(role,'owner'),clip);}
export async function saveRelationshipReply(role,clip){await clipStore('readwrite',clipKey(role,'reply'),clip);}
export const readExchangeClip=(id,kind)=>id?clipStore('readonly','exchange:'+id+':'+kind):Promise.resolve(null);
export const writeExchangeClip=(id,kind,clip)=>clipStore('readwrite','exchange:'+id+':'+kind,clip);
