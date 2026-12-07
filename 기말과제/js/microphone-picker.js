export function createMicrophonePicker(host){
 const label=document.createElement('label');label.className='microphone-picker';label.innerHTML='마이크 선택<select aria-label="마이크 선택"><option value="">기본 마이크</option></select><small>녹음할 때 소리가 들어오는 마이크를 골라주세요.</small>';host.prepend(label);const select=label.querySelector('select');
 select.addEventListener('change',()=>{if(select.value)localStorage.setItem('bulleojwo-microphone',select.value);else localStorage.removeItem('bulleojwo-microphone');});
 async function refresh(){try{const devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput');select.replaceChildren(new Option('기본 마이크',''));devices.forEach((d,i)=>select.add(new Option(d.label||'마이크 '+(i+1),d.deviceId)));const chosen=localStorage.getItem('bulleojwo-microphone')||'';if(Array.from(select.options).some(o=>o.value===chosen))select.value=chosen;else localStorage.removeItem('bulleojwo-microphone');}catch{}}
 refresh();navigator.mediaDevices?.addEventListener?.('devicechange',refresh);return{refresh};
}
