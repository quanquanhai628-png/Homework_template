import {PLAYER_IDENTITY} from './roles.js?v=rollcall-v3';
export function professorSceneData(profile={}){
  const demo=!profile.original;
  const name=profile.original||PLAYER_IDENTITY.original;
  const isHai=name.toUpperCase()===PLAYER_IDENTITY.original;
  const wrong=profile.misheard&&profile.misheard!==name?profile.misheard:isHai?PLAYER_IDENTITY.misheard:'다른 이름';
  const reading=profile.reading||(isHai?PLAYER_IDENTITY.reading:name);
  return{demo,name,wrong,reading,steps:[
    {id:'rollcall',speaker:'professor',emotion:'neutral',title:'교실에서 내 이름을 기다리는 중',line:'자, 출석을 부를게요.',bubble:'출석을 부를게요.',thought:'곧 내 이름이 들리겠지?',next:'내 이름을 기다린다'},
    {id:'wrong',speaker:'professor',emotion:'sad',title:'그건… 내 이름이 아닌데.',line:isHai||profile.misheard?`${wrong} 학생, 왔나요?`:'출석부를 보며 내 이름을 다른 이름으로 부른다.',bubble:isHai||profile.misheard?`${wrong} 학생?`:'다른 이름으로 불렀다…',thought:'내 차례인데, 내 이름이 아니야.',next:'조용히 손을 든다'},
    {id:'cry',speaker:'professor',emotion:'cry',title:'한 번 더 틀리게 불렸을 때',line:isHai||profile.misheard?`${wrong} 학생? 안 들리나요?`:'교수님이 같은 이름으로 한 번 더 부른다.',bubble:isHai||profile.misheard?`${wrong}, 안 들리나요?`:'또 다른 이름으로…',thought:'또 틀렸어… 내 이름도 기억해 주면 좋겠어.',next:'울면서 내 이름을 알려드린다'},
    {id:'teach',speaker:'me',emotion:'sad',title:'내 목소리로 이름을 건넨다',line:`교수님, 제 이름은 ${name}입니다. 이렇게 읽어 주세요. ${reading}.`,bubble:`${name}입니다.`,thought:'이건 내가 불리고 싶은 이름이야.',next:'내 이름을 알려드렸어요'},
    {id:'repair',speaker:'professor',emotion:'relieved',title:'이번에는, 나의 이름',line:`미안해요, ${reading}. 다시 알려줘서 고마워요. 다음에는 꼭 기억할게요.`,bubble:`${name}, 미안해요.`,thought:'내 이름을 다시 불러 주셨어.',next:'마음이 조금 풀린다'},
    {id:'done',speaker:'me',emotion:'happy',title:'이제 내 이름으로 만나요.',line:`다음 수업에서도 내 이름을 기억해 주세요. ${name}.`,bubble:'네, 저 여기 있어요!',thought:'이름을 불러주는 일은, 나를 알아봐 주는 일이니까.',next:'교실을 둘러본다'}
  ]};
}
