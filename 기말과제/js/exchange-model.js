export const blankNameCard=()=>({id:'',original:'',reading:'',preferred:'',nickname:'',story:'',misheard:'',language:'ko-KR'});
export function normalizeNameCard(input={}){
  const p=blankNameCard();for(const key of ['id','original','reading','preferred','nickname','story','misheard'])p[key]=String(input[key]||'').trim().slice(0,key==='story'?900:80);
  p.language=['ko-KR','zh-CN','en-US','ja-JP'].includes(input.language)?input.language:'ko-KR';
  p.preferred||=p.original;return p;
}
export const nameSignature=p=>[p.original,p.preferred||p.original,p.reading,p.language].join('\n');
export function validateNameCard(input){const p=normalizeNameCard(input);if(!p.original)throw new Error('먼저 이름 주인의 이름을 적어주세요.');if(!p.id)p.id=crypto.randomUUID();return p;}
