export function makeLetters(text,width,height){
  const letters=Array.from(String(text).replace(/\s/g,'')).slice(0,12);
  return letters.map((letter,i)=>({letter,x:width*(.26+i*.045),y:height*.25,vx:(i%2?1:-1)*(35+i*9),vy:-45-i*8,r:Math.max(18,Math.min(30,height*.042)),angle:(i%3-1)*.13,spin:(i%2?1:-1)*.4,held:false}));
}
export function stepPapers(bodies,width,height,dt){
  dt=Math.max(0,Math.min(dt,.032));
  for(const b of bodies){if(b.held)continue;b.vy+=height*.85*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.angle+=b.spin*dt;
    if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx)*.65;}if(b.x>width-b.r){b.x=width-b.r;b.vx=-Math.abs(b.vx)*.65;}
    if(b.y>height*.94-b.r){b.y=height*.94-b.r;b.vy=-Math.abs(b.vy)*.38;b.vx*=.94;b.spin*=.95;if(Math.abs(b.vy)<8)b.vy=0;}
  }
  for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
    const a=bodies[i],b=bodies[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.001,min=a.r+b.r;
    if(d>=min)continue;const nx=dx/d,ny=dy/d,overlap=min-d,share=a.held||b.held?1:.5;
    if(!a.held){a.x-=nx*overlap*share;a.y-=ny*overlap*share;}if(!b.held){b.x+=nx*overlap*share;b.y+=ny*overlap*share;}
    const relative=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(relative<0){const impulse=-relative*.65;if(!a.held){a.vx-=impulse*nx;a.vy-=impulse*ny;}if(!b.held){b.vx+=impulse*nx;b.vy+=impulse*ny;}}
  }
}
export class GestureHold{
  constructor(duration=850){this.duration=duration;this.key='';this.since=0;this.latched=false;this.progress=0;}
  update(key,now){if(!key){this.key='';this.latched=false;this.progress=0;return false;}if(key!==this.key){this.key=key;this.since=now;this.latched=false;}this.progress=Math.min(1,(now-this.since)/this.duration);if(!this.latched&&this.progress===1){this.latched=true;return true;}return false;}
}
