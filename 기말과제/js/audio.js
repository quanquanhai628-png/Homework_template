export function withAudioTimeout(promise,ms,message){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),ms);})]).finally(()=>clearTimeout(timer));}
export class VoicePlayer {
  context = null; analyser = null; source = null; generation = 0; cache = new Map(); active = null;
  get element(){if(typeof window.Audio!=='function')return null;if(!this.native){this.native=new window.Audio();this.native.controls=true;this.native.preload='auto';this.native.className='scene-audio-player';}return this.native;}
  async contextReady(resume=true) {
    this.context ||= new (window.AudioContext || window.webkitAudioContext)();
    if (resume && this.context.state !== 'running') await withAudioTimeout(this.context.resume(),1800,'소리를 재생하려면 재생 버튼을 다시 눌러 주세요.');
    return this.context;
  }
  whenEnded() { return this.completion || Promise.resolve(false); }
  stop() {
    this.finishPlayback?.(false); this.finishPlayback = null;
    this.generation++;
    this.native?.pause();if(this.nativeUrl){URL.revokeObjectURL(this.nativeUrl);this.nativeUrl='';}
    if (this.source) { this.source.onended = null; try { this.source.stop(); this.source.disconnect(); } catch {} }
    this.source = null; this.active = null;
  }
  async buffer(record) {
    const ctx = await this.contextReady(false), key = record.id + ':' + record.audio.size;
    if (!this.cache.has(key)) this.cache.set(key, ctx.decodeAudioData(await record.audio.arrayBuffer()).catch(error => { this.cache.delete(key); throw error; }));
    return this.cache.get(key);
  }
  async play(record, from = 0, to = record.duration, loop = false) {
    this.stop(); const generation = this.generation;
    if(this.element){
      const audio=this.element;this.nativeUrl=URL.createObjectURL(record.audio);audio.src=this.nativeUrl;audio.loop=loop;audio.muted=false;audio.volume=1;
      this.completion=new Promise(resolve=>this.finishPlayback=resolve);this.active={id:record.id,start:from,end:to,loop};
      const complete=ok=>{if(generation!==this.generation)return;this.active=null;this.finishPlayback?.(ok);this.finishPlayback=null;};
      audio.onended=()=>complete(true);audio.onerror=()=>complete(false);audio.onloadedmetadata=()=>{if(from)audio.currentTime=from;};
      audio.ontimeupdate=()=>{if(!loop&&Number.isFinite(to)&&to<record.duration&&audio.currentTime>=to){audio.pause();complete(true);}};
      try{await audio.play();}catch(e){complete(false);throw e;}return;
    }
    const buffer = await this.buffer(record);
    if (generation !== this.generation) return;
    const ctx = await this.contextReady(); if (generation !== this.generation) return; const end = Math.min(buffer.duration, to), start = Math.max(0, Math.min(from, end - .01));
    if (end <= start) return;
    const source = ctx.createBufferSource(); source.buffer = buffer;
    if (!this.analyser) { this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 256; this.analyser.connect(ctx.destination); }
    source.connect(this.analyser);
    source.loop = loop; source.loopStart = start; source.loopEnd = end;
    this.source = source;
    this.completion = new Promise(resolve => { this.finishPlayback = resolve; });
    this.active = { id: record.id, start, end, loop, clock: ctx.currentTime, duration: buffer.duration };
    source.onended = () => { source.disconnect(); if (this.source === source) { this.source = null; this.active = null; this.finishPlayback?.(true); this.finishPlayback = null; } };
    if (loop) source.start(0, start); else source.start(0, start, end - start);
  }
  level() {
    if(this.native)return 0;
    if (!this.analyser || !this.active) return 0;
    const values = new Uint8Array(this.analyser.fftSize); this.analyser.getByteTimeDomainData(values);
    return Math.min(1, Math.sqrt(values.reduce((sum,n) => sum + ((n-128)/128)**2, 0)/values.length)*6);
  }
  time() {
    if(this.native)return this.active?this.native.currentTime:null;
    if (!this.active || !this.context) return null;
    const a = this.active, delta = this.context.currentTime - a.clock, span = a.end - a.start;
    return a.loop ? a.start + delta % span : Math.min(a.end, a.start + delta);
  }
}
export class VoiceRecorder {
  stream = null; recorder = null; context = null; analyser = null; chunks = []; started = 0; token = 0;
  async prepare() {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw new Error('카메라와 마이크는 localhost 또는 https 주소에서 사용할 수 있어요.');
    if (!window.MediaRecorder) throw new Error('이 브라우저에서는 녹음을 지원하지 않아요. 최신 Chrome 또는 Safari를 이용해주세요.');
    const token = ++this.token;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, ...(globalThis.localStorage?.getItem('bulleojwo-microphone')?{deviceId:{exact:localStorage.getItem('bulleojwo-microphone')}}:{})} });
    if (token !== this.token) { stream.getTracks().forEach(t => t.stop()); throw new Error('녹음을 취소했어요.'); }
    this.stream = stream;
    try {
      this.context = new (window.AudioContext || window.webkitAudioContext)();
      this.context.resume().catch(() => {});
      this.analyser = this.context.createAnalyser(); this.analyser.fftSize = 256;
      this.context.createMediaStreamSource(stream).connect(this.analyser);
    } catch { /* 音量提示不可用时不阻止实际录音。 */ }
  }
  async start() {
    const supported = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t));
    this.chunks = [];
    this.recorder = new MediaRecorder(this.stream, supported ? { mimeType: supported } : {});
    this.recorder.ondataavailable = e => { if (e.data.size) this.chunks.push(e.data); };
    await withAudioTimeout(new Promise((resolve,reject)=>{
      this.recorder.onstart=()=>{this.started=performance.now();resolve();};
      this.recorder.onerror=e=>reject(e.error||new Error('녹음을 시작할 수 없어요.'));
      this.recorder.start(100);
    }),5000,'녹음을 시작하지 못했어요. 마이크를 끄고 다시 시도해 주세요.');
  }
  elapsed() { return this.started ? (performance.now() - this.started) / 1000 : 0; }
  level() {
    if (!this.analyser) return 0;
    const values = new Uint8Array(this.analyser.fftSize); this.analyser.getByteTimeDomainData(values);
    return Math.min(1, Math.sqrt(values.reduce((s, n) => s + ((n - 128) / 128) ** 2, 0) / values.length) * 6);
  }
  async stop(flushTimeout=3000) {
    const duration=this.elapsed(),rec=this.recorder;
    if(!rec||rec.state==='inactive'){this.release();throw new Error('진행 중인 녹음이 없어요.');}
    try{
      const flushed=new Promise((resolve,reject)=>{
        rec.onstop=()=>resolve(new Blob(this.chunks,{type:rec.mimeType||'audio/webm'}));
        rec.onerror=e=>reject(e.error||new Error('녹음을 마칠 수 없어요.'));
        rec.stop();
      });
      const audio=await withAudioTimeout(flushed,flushTimeout,'녹음은 멈췄어요. 파일을 저장하지 못해 다시 녹음해 주세요.');
      return{audio,duration};
    }finally{this.release();}
  }
  release() {
    this.stream?.getTracks().forEach(t => t.stop()); this.stream = null;
    this.context?.close().catch(() => {}); this.context = null; this.analyser = null;
  }
  cancel() {
    this.token++;
    if (this.recorder?.state === 'recording') { this.recorder.onstop = null; this.recorder.stop(); }
    this.release(); this.recorder = null; this.started = 0;
  }
}
