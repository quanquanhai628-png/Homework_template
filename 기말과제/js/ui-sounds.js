export function installClickSound(root=document){
  let context=null,last=0;
  async function tap(){const stamp=performance.now();if(stamp-last<45)return;last=stamp;try{context||=new(window.AudioContext||window.webkitAudioContext)();if(context.state!=='running')await context.resume();const t=context.currentTime,o=context.createOscillator(),g=context.createGain();o.type='triangle';o.frequency.setValueAtTime(760,t);o.frequency.exponentialRampToValueAtTime(330,t+.045);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.08,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+.055);o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+.06);}catch{}}
  function receive(){try{context||=new(window.AudioContext||window.webkitAudioContext)();context.resume();const t=context.currentTime;[660,880].forEach((f,i)=>{const o=context.createOscillator(),g=context.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t+i*.09);g.gain.exponentialRampToValueAtTime(.07,t+i*.09+.012);g.gain.exponentialRampToValueAtTime(.0001,t+i*.09+.2);o.connect(g);g.connect(context.destination);o.start(t+i*.09);o.stop(t+i*.09+.22);});}catch{}}
  root.addEventListener('name-card-delivered',receive);
  function click(e){const b=e.target.closest('button,[role="button"]');if(b&&!b.disabled&&b.getAttribute('aria-disabled')!=='true')tap();}
  root.addEventListener('click',click,{capture:true});root.addEventListener('name-paper-tap',tap);
  return()=>{root.removeEventListener('name-card-delivered',receive);root.removeEventListener('click',click,{capture:true});root.removeEventListener('name-paper-tap',tap);context?.close().catch(()=>{});};
}
