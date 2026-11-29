export const roles={
  professor:{id:'professor',title:'교수님',room:'classroom',scene:'이름을 건네는 교실',greeting:'교수님께 드리는 이름 초대장',target:'이 초대장을 받을 교수님',nameLabel:'교수님께서 불러주실 이름',intro:'정확한 이름으로 만나는 첫 인사',story:'교수님과 내 이름에 얽힌 이야기',symbol:'✎'},
  classmate:{id:'classmate',title:'한국 친구',room:'classroom',scene:'이름을 건네는 교실',greeting:'한국 친구에게 보내는 초대장',target:'이 초대장을 받을 한국 친구',nameLabel:'네가 나를 이렇게 불러줬으면 해',intro:'같은 교실, 조금 더 가까운 이름',story:'처음 내 이름을 불러줬던 날의 이야기',symbol:'☀'},
  closefriend:{id:'closefriend',title:'친한 친구',room:'attic',scene:'우리 둘만의 비밀 다락방',greeting:'너만을 위한 비밀 초대장',target:'이 초대장을 받을 친한 친구',nameLabel:'너에게 부탁하고 싶은 호칭',intro:'별명과 추억을 꺼내 놓는 우리만의 방',story:'우리만 아는 이름의 이야기',symbol:'♡'}
};
export function roleFor(value){return roles[value]||roles.classmate;}
export const profileKey=role=>'bulleojwo-relationship-'+roleFor(role).id;
export const clipKey=(role,kind)=>roleFor(role).id+':'+kind;
export function spokenName(profile,role){return role==='professor'?profile.original:role==='closefriend'?(profile.nickname||profile.preferred):profile.preferred;}

export const PLAYER_IDENTITY={original:'HAIQUANQUAN',preferred:'HAIQUANQUAN',reading:'하이취안취안',misheard:'하이콴콴'};
