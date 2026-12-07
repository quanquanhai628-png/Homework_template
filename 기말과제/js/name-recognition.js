// Recognition supplements actual recordings. Missing recognition never becomes a score.
export class NameRecognition {
  constructor(language='ko-KR',Recognition=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition){this.language=language;this.Recognition=Recognition;this.text='';this.error='';this.service=null;}
  async start(){
    if(!this.Recognition){this.error='unsupported';return;}
    const service=new this.Recognition();this.service=service;service.lang=this.language;service.continuous=true;service.interimResults=false;service.maxAlternatives=1;
    const ready=new Promise(resolve=>this.resolveReady=resolve);this.done=new Promise(resolve=>this.resolveDone=resolve);
    service.onstart=()=>this.resolveReady?.();
    service.onresult=e=>{this.text=Array.from(e.results).filter(r=>r.isFinal).map(r=>r[0].transcript).join(' ');};
    service.onerror=e=>{this.error=e.error;this.resolveReady?.();};
    service.onend=()=>{this.service=null;this.resolveReady?.();this.resolveDone?.();};
    try{service.start();}catch{this.error='unavailable';this.resolveReady?.();this.resolveDone?.();}
    await Promise.race([ready,new Promise(resolve=>{this.readyTimer=setTimeout(resolve,1500);})]);clearTimeout(this.readyTimer);
  }
  async stop(){try{this.service?.stop();}catch{}if(this.done)await Promise.race([this.done,new Promise(resolve=>{this.endTimer=setTimeout(resolve,1800);})]);clearTimeout(this.endTimer);this.cancel();return this.text;}
  cancel(){clearTimeout(this.readyTimer);clearTimeout(this.endTimer);try{this.service?.abort();}catch{}this.service=null;this.resolveReady?.();this.resolveDone?.();}
}
