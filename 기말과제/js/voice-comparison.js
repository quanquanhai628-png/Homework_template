// Local MFCC/DTW comparison for a short-name practice game. Not a validated phonetic test.
const SR=16000,N=512,STEP=160,WINDOW=400,FILTERS=26;
function fftPower(input){const re=new Float64Array(N),im=new Float64Array(N);re.set(input);for(let i=1,j=0;i<N;i++){let bit=N>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j)[re[i],re[j]]=[re[j],re[i]];}for(let len=2;len<=N;len<<=1){const a=-2*Math.PI/len;for(let i=0;i<N;i+=len)for(let j=0;j<len/2;j++){const c=Math.cos(a*j),s=Math.sin(a*j),k=i+j+len/2,tr=re[k]*c-im[k]*s,ti=re[k]*s+im[k]*c;re[k]=re[i+j]-tr;im[k]=im[i+j]-ti;re[i+j]+=tr;im[i+j]+=ti;}}return Array.from({length:N/2+1},(_,i)=>re[i]*re[i]+im[i]*im[i]);}
const mel=f=>2595*Math.log10(1+f/700),hz=m=>700*(10**(m/2595)-1);
const edges=Array.from({length:FILTERS+2},(_,i)=>Math.floor((N+1)*hz(mel(80)+(mel(7600)-mel(80))*i/(FILTERS+1))/SR));
export function voiceFeatures(samples,sampleRate=SR){
 const len=Math.floor(samples.length*SR/sampleRate),signal=new Float32Array(len);let mean=0;for(let i=0;i<len;i++){const p=i*sampleRate/SR,j=Math.floor(p);signal[i]=(samples[j]||0)*(1-(p-j))+(samples[j+1]||0)*(p-j);mean+=signal[i];}mean/=Math.max(1,len);let peak=0;for(let i=0;i<len;i++){signal[i]-=mean;peak=Math.max(peak,Math.abs(signal[i]));}
 if(peak<.00015||len<3200)throw new Error('녹음에서 목소리가 들리지 않아요. 마이크를 선택하고 이름을 다시 녹음해 주세요.');
 const energies=[];for(let at=0;at+WINDOW<len;at+=STEP){let e=0;for(let j=0;j<WINDOW;j++)e+=signal[at+j]**2;energies.push(Math.sqrt(e/WINDOW));}
 const max=Math.max(...energies),threshold=Math.max(.00008,max*.065);let first=energies.findIndex(e=>e>threshold),last=energies.findLastIndex(e=>e>threshold);if(first<0||last-first<10)throw new Error('이름을 조금 더 길게, 또렷하게 읽고 정지해 주세요.');
 first=Math.max(0,first-3);last=Math.min(energies.length-1,last+3);const stride=Math.max(1,Math.ceil((last-first)/230)),frames=[];
 for(let f=first;f<=last;f+=stride){const at=f*STEP,frame=new Float64Array(N);for(let j=0;j<WINDOW;j++)frame[j]=((signal[at+j]||0)-.97*(signal[at+j-1]||0))/peak*(.54-.46*Math.cos(2*Math.PI*j/(WINDOW-1)));const power=fftPower(frame),logs=[];for(let m=1;m<=FILTERS;m++){let energy=0;for(let k=edges[m-1];k<edges[m+1];k++){const weight=k<edges[m]?(k-edges[m-1])/Math.max(1,edges[m]-edges[m-1]):(edges[m+1]-k)/Math.max(1,edges[m+1]-edges[m]);energy+=(power[k]||0)*weight;}logs.push(Math.log(Math.max(1e-9,energy)));}frames.push(Array.from({length:12},(_,i)=>logs.reduce((sum,v,j)=>sum+v*Math.cos(Math.PI*(i+1)*(j+.5)/FILTERS),0)/FILTERS));}
 // Mean subtraction reduces microphone colour; an utterance-wide scale keeps spectral shape.
 const means=Array.from({length:12},(_,k)=>frames.reduce((s,f)=>s+f[k],0)/frames.length);let variance=0;for(const f of frames)for(let k=0;k<12;k++){f[k]-=means[k];variance+=f[k]**2;}const scale=Math.sqrt(variance/(frames.length*12))||1;for(const f of frames)for(let k=0;k<12;k++)f[k]/=scale;
 return{frames,seconds:(last-first)*STEP/SR,peak};
}
// A moderate practice scale: raw similarity must reach about 19 to pass.
// Low similarity is no longer lifted to a passing mark. Not phonetic accuracy.
export function friendlyAudioScore(raw){return Math.round(100*Math.pow(Math.max(0,Math.min(100,raw))/100,.42));}
export function compareVoices(reference,reply){
 const a=reference.frames,b=reply.frames;if(!a?.length||!b?.length)throw new Error('비교할 녹음이 없어요.');
 const rows=Array.from({length:a.length+1},()=>new Float64Array(b.length+1).fill(Infinity)),steps=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1));rows[0][0]=0;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){const cost=Math.sqrt(a[i-1].reduce((s,v,k)=>s+(v-b[j-1][k])**2,0)/12);let pi=i-1,pj=j-1;if(rows[i-1][j]<rows[pi][pj]){pi=i-1;pj=j;}if(rows[i][j-1]<rows[pi][pj]){pi=i;pj=j-1;}rows[i][j]=rows[pi][pj]+cost;steps[i][j]=steps[pi][pj]+1;}
 const distance=rows[a.length][b.length]/steps[a.length][b.length],ratio=Math.min(reference.seconds,reply.seconds)/Math.max(reference.seconds,reply.seconds);
 const rawScore=Math.max(0,Math.min(100,100*Math.exp(-1.65*distance)*Math.sqrt(ratio)));
 const score=friendlyAudioScore(rawScore);
 return{score,rawScore,passed:score>=50,basis:'audio-similarity',distance,transcript:'',target:''};
}
export function featuresFromBuffer(buffer){return voiceFeatures(buffer.getChannelData(0),buffer.sampleRate||16000);}
export function encodeWav(buffer){const samples=buffer.getChannelData(0),array=new ArrayBuffer(44+samples.length*2),v=new DataView(array),write=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));};write(0,'RIFF');v.setUint32(4,array.byteLength-8,true);write(8,'WAVE');write(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,buffer.sampleRate||16000,true);v.setUint32(28,(buffer.sampleRate||16000)*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);write(36,'data');v.setUint32(40,samples.length*2,true);for(let i=0;i<samples.length;i++)v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);return new Blob([array],{type:'audio/wav'});}
