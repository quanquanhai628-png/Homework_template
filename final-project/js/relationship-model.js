import { spokenName } from './roles.js?v=rollcall-v3';
export const emptyProfile = {target:'',original:'',reading:'',preferred:'',nickname:'',misheard:'',story:'',place:'cafe',color:'#638b8a'};
export function normalizeProfile(input) {
  const result={...emptyProfile};
  for(const key of ['target','original','reading','preferred','nickname','misheard','story']) result[key]=String(input[key]||'').trim().slice(0,key==='story'?1200:60);
  if(['cafe','grass','walk'].includes(input.place))result.place=input.place;
  if(/^#[0-9a-f]{6}$/i.test(input.color))result.color=input.color;
  return result;
}
export function roundsFor(p,role){
  if(role){
    if(role==='professor'&&p.reading&&p.misheard&&p.reading!==p.misheard)return[{prompt:'교수님, 내 이름을 어떻게 읽을까요?',answer:p.reading,other:p.misheard,kind:'pronunciation'}];
    const answer=spokenName(p,role);
    const other=role==='professor'?p.preferred:p.original;
    return answer&&answer!==other?[{prompt:role==='professor'?'교수님께서 출석을 부를 때, 나의 이름은?':role==='closefriend'?'너에게 허락한 우리만의 호칭은?':'같은 교실에서 내가 부탁한 호칭은?',answer,other,kind:role}]:[];
  }
  const rounds=[{prompt:'처음 수업에서 내 이름을 소개할 때',answer:p.original,other:p.preferred,kind:'formal'},
    {prompt:'우리 둘이 만났을 때, 내가 부탁한 호칭은?',answer:p.preferred,other:p.original,kind:'preferred'}];
  if(p.nickname)rounds.push({prompt:'내가 너에게 허락한 별명은?',answer:p.nickname,other:p.original,kind:'nickname'});
  return rounds.filter(r=>r.answer!==r.other);
}
export function penalize(stars, mistakes){return {stars:Math.max(0,stars-1),mistakes:mistakes+1};}
