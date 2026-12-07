import {createClassroomFailure} from './classroom-failure.js?v=fall-v23';
export function resultStyle(score){
  if(score>=90)return{tier:'wonder',stamp:'정말 대단해요!',callout:'UNBELIEVABLE!',voice:'Unbelievable!',stars:3};
  if(score>=70)return{tier:'great',stamp:'참 잘했어요!',callout:'UNBELIEVABLE!',voice:'Unbelievable!',stars:2};
  if(score>=50)return{tier:'pass',stamp:'통과했어요!',callout:'UNBELIEVABLE!',voice:'Unbelievable!',stars:1};
  return{tier:'retry',stamp:'다시 도전!',callout:'한 번 더 들어볼까요?',voice:'',stars:0};
}
const star='<svg viewBox="0 0 50 50" aria-hidden="true"><path d="m25 3 6 14 16 2-12 11 3 16-13-8-14 8 3-16L3 19l16-2Z"/></svg>';
export function createScoreReveal(host,playCue){
  const failure=createClassroomFailure(host);
  const report=document.createElement('aside');report.className='score-reveal';report.hidden=true;report.setAttribute('aria-label','이름 부르기 성적표');host.append(report);
  const celebration=document.createElement('div');celebration.className='classroom-celebration';celebration.hidden=true;celebration.setAttribute('aria-hidden','true');host.append(celebration);
  let key='',frame=0,timer=0;
  const flower='<svg viewBox="0 0 64 94" fill="none"><path d="M32 88V35M31 72Q8 74 11 58q18-1 20 14Zm2-12q22 0 19-17-17 2-19 17Z" stroke="#386e50" stroke-width="3" fill="#75a879"/><g fill="var(--petal)" stroke="#713d35" stroke-width="1.4"><ellipse cx="32" cy="19" rx="9" ry="13"/><ellipse cx="46" cy="29" rx="9" ry="13" transform="rotate(60 46 29)"/><ellipse cx="41" cy="44" rx="9" ry="13" transform="rotate(145 41 44)"/><ellipse cx="23" cy="44" rx="9" ry="13" transform="rotate(-145 23 44)"/><ellipse cx="18" cy="29" rx="9" ry="13" transform="rotate(-60 18 29)"/></g><circle cx="32" cy="33" r="9" fill="#f8d34e" stroke="#8b5c31" stroke-width="2"/></svg>';
  function celebrate(score,attempt){
    if(score<50){
      failure.play(attempt);
      celebration.dataset.mood='retry';
      celebration.innerHTML='<span class="retry-cloud"><svg viewBox="0 0 110 72" fill="none"><path d="M20 48C0 46 5 19 26 24 31 2 65 0 72 22 98 13 112 45 91 50Z" fill="#a8bdbe" stroke="#496c72" stroke-width="2.5"/><path d="m40 36 7 2m16 0 7-2M48 47q7-8 15 0" stroke="#496c72" stroke-width="2.5" stroke-linecap="round"/><path d="m28 58-3 6m32-7-3 7m31-8-3 6" stroke="#83aebd" stroke-width="3" stroke-linecap="round"/></svg></span>'+Array.from({length:5},(_,i)=>'<i class="retry-paper" style="--x:'+(15+i*17)+'%;--delay:'+(i*.12)+'s"></i>').join('');
      const challenger=host.querySelector?.('.visitor');
      if(challenger?.append&&challenger.querySelector){
        const cloud=celebration.querySelector('.retry-cloud');if(cloud)challenger.append(cloud);
        challenger.classList.add('is-disappointed');
        const face=challenger.querySelector('.character-sheet');
        if(face&&!face.classList?.contains?.('ink-sheet')){const mouth=document.createElement('span');mouth.className='challenge-sad-mouth';mouth.innerHTML='<svg viewBox="0 0 100 40" aria-hidden="true"><ellipse cx="50" cy="20" rx="50" ry="20" fill="#ffc384"/><path d="M20 29Q50 5 80 29" fill="none" stroke="#302b28" stroke-width="8" stroke-linecap="round"/></svg>';face.append(mouth);}
      }
      celebration.hidden=false;timer=setTimeout(()=>{celebration.hidden=true;},3000);return;
    }
    host.querySelectorAll?.('.story-person')?.forEach(el=>el.classList.add('is-cheering'));
    celebration.dataset.mood='celebrate';
    celebration.dataset.perfect=String(score===100);
    celebration.innerHTML=Array.from({length:score>=90?7:4},(_,i)=>'<span class="bloom-flower" style="--x:'+(7+i*14)+'%;--delay:'+(i*.08)+'s;--petal:'+['#ed8b7e','#f2c65d','#e9a4b6'][i%3]+'">'+flower+'</span>').join('')+
      (score>=50?Array.from({length:score>=90?20:12},(_,i)=>'<i class="celebration-confetti" style="--x:'+(4+i*4.8)+'%;--delay:'+(i%7*.09)+'s;--drift:'+((i%2?1:-1)*(20+i*2))+'px;--petal:'+['#ef7755','#f5c94a','#63a49b','#dbaaab'][i%4]+'"></i>').join(''):'')+
      (score===100?[24,70].map((x,n)=>'<span class="mini-firework" style="left:'+x+'%;top:'+(27+n*12)+'%;--delay:'+(.15+n*.3)+'s">'+Array.from({length:12},(_,i)=>'<i style="--angle:'+i*30+'deg;--petal:'+['#f4c744','#ed8b7e','#83c1b7'][i%3]+'"></i>').join('')+'</span>').join(''):'');
    celebration.hidden=false;timer=setTimeout(()=>{celebration.hidden=true;host.querySelectorAll?.('.is-cheering')?.forEach(el=>el.classList.remove('is-cheering'));},3800);
  }
  function hide(){failure.reset();host.querySelectorAll?.('.is-cheering')?.forEach(el=>el.classList.remove('is-cheering'));host.querySelector?.('.visitor')?.classList?.remove('is-disappointed');host.querySelectorAll?.('.challenge-sad-mouth,.visitor > .retry-cloud')?.forEach(el=>el.remove());cancelAnimationFrame(frame);clearTimeout(timer);report.hidden=true;celebration.hidden=true;celebration.innerHTML='';key='';}
  function show(result,attempt){
    if(!result||!Number.isFinite(result.score)){hide();return;}const next=attempt+':'+result.score;if(next===key)return;hide();key=next;const style=resultStyle(result.score);report.dataset.tier=style.tier;
    report.innerHTML='<span class="report-pin" aria-hidden="true"></span><small class="report-eyebrow">이름 부르기 성적표</small><span class="report-weather" aria-hidden="true">'+(result.score<50?'<svg viewBox="0 0 80 60" fill="none"><path d="M14 43C0 36 8 19 22 22 27 2 54 4 59 22 78 17 87 42 65 46Z" fill="#b6cac9" stroke="#4e7477" stroke-width="2"/><path d="m29 34 5 2m13 0 5-2m-17 9q5-5 10 0" stroke="#4e7477" stroke-width="2" stroke-linecap="round"/></svg>':'<svg viewBox="0 0 70 70" fill="none"><path d="m35 4 5 20 21-6-15 16 18 12-22-1-6 22-7-22-22 5 17-16L7 22l22 3Z" fill="#edbd53" stroke="#ac7b3e" stroke-width="1.5"/><circle cx="35" cy="35" r="13" fill="#f9d877"/><path d="m28 34 2 0m10 0h2m-11 7q4 4 8 0" stroke="#815b3c" stroke-width="2" stroke-linecap="round"/></svg>')+'</span><div class="report-number" aria-hidden="true"><b>0</b><span>점</span></div><span class="sr-only">'+result.score+'점</span><div class="report-stars">'+Array.from({length:3},(_,i)=>'<i class="'+(i<style.stars?'earned':'')+'" style="--delay:'+(i*.12)+'s">'+star+'</i>').join('')+'</div><strong class="report-stamp">'+style.stamp+'</strong><span class="report-callout">'+style.callout+'</span><p class="report-basis">'+(result.basis==='audio-similarity'?'녹음 비교 · 연습 점수':'이름 비교 · 연습 점수')+'</p><span class="report-pass-line">50점부터 통과</span>';

    report.hidden=false;const count=report.querySelector('b'),duration=matchMedia('(prefers-reduced-motion:reduce)').matches?0:1100,started=performance.now();
    function animate(now){const p=duration?Math.min(1,(now-started)/duration):1;count.textContent=Math.round(result.score*(1-(1-p)**3));if(p<1)frame=requestAnimationFrame(animate);else{report.classList.add('is-stamped');celebrate(result.score,attempt);playCue(style,result.score);}}
    report.classList.remove('is-stamped');frame=requestAnimationFrame(animate);
  }
  return{show,hide};
}
