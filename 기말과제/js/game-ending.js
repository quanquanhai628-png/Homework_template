export function closingBeat(role,index){
  const formal=role==='professor';
  return [
    {speaker:formal?'교수님':'한국 친구',title:'이름을 기억하고 싶은 마음',line:formal?'아직 완벽하진 않지만, 이름을 제대로 부르고 싶어요. 헷갈리면 다시 물어볼게요.':'아직 어렵지만, 네 이름을 제대로 부르고 싶어. 헷갈리면 다시 물어볼게.'},
    {speaker:'나',title:'다음 인사를 약속해요.',line:formal?'괜찮아요. 헷갈리면 다시 물어봐 주세요. 제 이름에 귀 기울여 주셔서 고마워요.':'괜찮아. 헷갈리면 다시 물어봐 줘. 내 이름에 귀 기울여 줘서 고마워.'}
  ][Math.max(0,Math.min(1,index))];
}
export const endingMessage='이름을 배우는 건, 한 사람을 존중하는 일이에요.';
export const endingArt='<svg viewBox="0 0 280 95" aria-hidden="true" fill="none"><path d="M47 72q90-42 181-4" stroke="#507968" stroke-width="3" stroke-linecap="round"/><path d="m33 24 72-8 6 56-73 5Z" fill="#ffe29a" stroke="#544a35" stroke-width="2"/><path d="m171 15 75 9-6 56-75-8Z" fill="#b9d3b8" stroke="#544a35" stroke-width="2"/><path d="m52 39 35-4m-33 17 21-2m112-12 34 4m-36 10 21 3" stroke="#547e68" stroke-width="4" stroke-linecap="round"/><path d="M141 45c-16-17-32 4 0 24 32-20 16-41 0-24Z" fill="#de8b71" stroke="#925d43" stroke-width="2"/></svg>';

export const endingMarkup='<small>오늘의 이름 연습 · 끝</small>'+endingArt+'<h2>다음 인사에서 만나요</h2><p>'+endingMessage+'</p>';

const escapeLetter=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function passingLetter({name,role,attempt}){
  const formal=role==='professor';
  return{name:String(name||''),heading:attempt===1?'한 번에 전해진 이름':'마침내 전해진 이름',sender:String(name||'이름 주인'),recipient:formal?'교수님께':'내 이름을 불러 준 친구에게',
    message:formal?'이제 제 이름을 잘 불러 주시네요. 제 목소리에 귀 기울여 주셔서 고마워요. 다음에 만나도 오늘처럼 불러 주세요.':'이제 내 이름을 잘 불러 주네! 내 목소리를 잘 듣고 따라 불러 줘서 고마워. 다음에 만나도 오늘처럼 불러 줘.',
    reply:formal?'다음에도 오늘처럼 불러드릴게요.':'다음에 만나도 꼭 기억할게.'};
}
export function successEnvelopeMarkup(data){const letter=passingLetter(data);return '<small>이름 주인이 보낸 편지</small><button type="button" class="ending-envelope" data-game="ending" aria-label="편지 열기"><span class="envelope-flap"></span><span class="envelope-seal" aria-hidden="true">✿</span></button><h2>편지가 도착했어요!</h2><p>'+escapeLetter(letter.recipient)+'</p><small>'+escapeLetter(letter.sender)+'의 마음을 담아</small>';}
export function passingLetterMarkup(data){const letter=passingLetter(data);return '<small>오늘의 이름 연습 · 끝</small><span class="letter-flower" aria-hidden="true">✿</span><h2>'+letter.heading+'</h2><p class="letter-to">'+escapeLetter(letter.recipient)+'</p><p class="letter-message">'+letter.message+'</p><small class="letter-from">— '+escapeLetter(letter.sender)+'</small><p class="letter-reply">“'+letter.reply+'”</p><p class="letter-conclusion">'+endingMessage+'</p>';}
