export const partnerName=role=>role==='professor'?'교수님':'한국 친구';
export const canRecordReply=s=>Boolean(s.reference&&s.heard&&s.delivered&&!s.listening);
export function cardOverTarget(card,target){
  if(!card||!target||target.width<=0||target.height<=0)return false;
  const cx=card.left+card.width/2,cy=card.top+card.height/2;
  if(cx>=target.left&&cx<=target.right&&cy>=target.top&&cy<=target.bottom)return true;
  const overlap=Math.max(0,Math.min(card.right,target.right)-Math.max(card.left,target.left))*Math.max(0,Math.min(card.bottom,target.bottom)-Math.max(card.top,target.top));
  return overlap>=Math.min(card.width*card.height,target.width*target.height)*.3;
}
