// 手势识别在本机浏览器中运行；摄像头帧不上传，也不写入存储。
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function classifyHand(l) {
  const scale = Math.max(.04, distance(l[0], l[9]));
  const extended = [8, 12, 16, 20].map((tip, i) => distance(l[tip], l[0]) > distance(l[[6, 10, 14, 18][i]], l[0]) * 1.14);
  return { x: 1 - l[8].x, y: l[8].y, pinched: distance(l[4], l[8]) / scale < .32,
    thumbsUp: extended.every(v=>!v) && l[4].y<l[2].y-scale*.35 && distance(l[4],l[0])>distance(l[2],l[0])*1.25,
    openPalm: extended.every(Boolean), pointing: extended[0] && !extended[2] && !extended[3] };
}
export class HandInput {
  stream = null; landmarker = null; frame = 0; token = 0; active = false;
  constructor(video, canvas, onFrame, onError) { Object.assign(this, { video, canvas, onFrame, onError }); }
  async start() {
    const token = ++this.token;
    if (!window.isSecureContext || !navigator.mediaDevices) throw new Error('카메라는 localhost 또는 https 주소에서 사용할 수 있어요.');
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    if (token !== this.token) { stream.getTracks().forEach(t => t.stop()); return; }
    this.stream = stream; this.video.srcObject = stream;
    try {
      await this.video.play();
      if (token !== this.token) return;
      const { FilesetResolver, HandLandmarker } = await import('../vendor/mediapipe/vision_bundle.mjs');
      const files = await FilesetResolver.forVisionTasks(new URL('../vendor/mediapipe/wasm', import.meta.url).href);
      const options = { baseOptions: { modelAssetPath: new URL('../vendor/mediapipe/hand_landmarker.task', import.meta.url).href },
        runningMode: 'VIDEO', numHands: 1, minHandDetectionConfidence: .55, minTrackingConfidence: .55 };
      const detector = await HandLandmarker.createFromOptions(files, options);
      if (token !== this.token) { detector.close(); return; }
      this.landmarker = detector; this.active = true; this.loop();
    } catch (error) { if (token === this.token) this.stop(); throw error; }
  }
  loop() {
    let lastVideo = -1, lastTick = 0, history = [];
    const edges = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];
    const tick = now => {
      if (!this.active) return;
      if (now - lastTick > 45 && this.video.readyState >= 2 && this.video.currentTime !== lastVideo) {
        lastTick = now; lastVideo = this.video.currentTime;
        try {
          const result = this.landmarker.detectForVideo(this.video, now);
          const ctx = this.canvas.getContext('2d'), w = this.canvas.width, h = this.canvas.height;
          ctx.clearRect(0, 0, w, h);
          const l = result.landmarks[0];
          if (l) {
            ctx.lineWidth = 2; ctx.strokeStyle = '#fff4d8'; ctx.fillStyle = '#ef8d6a';
            for (const [a, b] of edges) { ctx.beginPath(); ctx.moveTo((1-l[a].x)*w,l[a].y*h); ctx.lineTo((1-l[b].x)*w,l[b].y*h);ctx.stroke(); }
            ctx.beginPath();ctx.arc((1-l[8].x)*w,l[8].y*h,5,0,Math.PI*2);ctx.fill();
            const hand = classifyHand(l);
            history.push({ x: hand.x, t: now }); history = history.filter(p => now - p.t < 800);
            const span = Math.max(...history.map(p => p.x)) - Math.min(...history.map(p => p.x));
            this.onFrame({ ...hand, waving: hand.openPalm && span > .16, now });
          } else { history = []; this.onFrame(null); }
        } catch (error) { this.stop(); this.onError(error); return; }
      }
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
  stop() {
    this.token++; this.active = false; cancelAnimationFrame(this.frame);
    this.stream?.getTracks().forEach(t => t.stop()); this.stream = null;
    this.video.srcObject = null; this.landmarker?.close(); this.landmarker = null;
    this.canvas.getContext('2d').clearRect(0,0,this.canvas.width,this.canvas.height);
  }
}
