// This is a transcript matching practice score, not a phonetic assessment.
export const PASS_SCORE=50;
export const MAX_ATTEMPTS=3;
export const cleanReading=s=>String(s||'').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}]/gu,'');
export function editDistance(a,b){
  let row=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));row=next;}return row[b.length];
}
export function scoreTranscript(transcript,target){
  const actual=cleanReading(transcript),expected=cleanReading(target);
  if(!actual||!expected)throw new Error('인식된 이름이 없어요. 기회를 쓰지 않고 다시 해볼 수 있어요.');
  const similarity=(a,b)=>Math.max(0,1-editDistance(a,b)/Math.max(a.length,b.length));
  // Nearby syllables receive more partial credit in this casual game.
  const similarityScore=.7*similarity(actual,expected)+.3*similarity(actual.normalize('NFD'),expected.normalize('NFD'));
  const score=Math.round(100*Math.pow(similarityScore,.65));
  return{score,passed:score>=PASS_SCORE,transcript:String(transcript).trim(),target};
}
export function submitAttempt(attempts,transcript,target){
  if(attempts.length>=MAX_ATTEMPTS||attempts.some(a=>a.passed))throw new Error('이번 연습은 끝났어요. 새로 시작해 주세요.');
  const result=scoreTranscript(transcript,target);
  const next=[...attempts,result];return{attempts:next,result,remaining:MAX_ATTEMPTS-next.length,finished:result.passed||next.length===MAX_ATTEMPTS};
}
