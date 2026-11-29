import { validatePath } from './path.js';
const DB_NAME = 'bulleojwo-campus-v1';
let dbPromise;
function db() {
  return dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const d = req.result;
      d.createObjectStore('names', { keyPath: 'id' });
      d.createObjectStore('responses', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function run(table, mode, action) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(table, mode), req = action(tx.objectStore(table));
    let result;
    req.onsuccess = () => { result = req.result; };
    tx.oncomplete = () => resolve(result);
    tx.onabort = tx.onerror = () => reject(tx.error || req.error || new Error('저장하지 못했어요.'));
  });
}
export const listNames = () => run('names', 'readonly', s => s.getAll());
export const listResponses = () => run('responses', 'readonly', s => s.getAll());
export const putName = name => run('names', 'readwrite', s => s.put(name));
export const putResponse = response => run('responses', 'readwrite', s => s.put(response));
export const removeName = id => run('names', 'readwrite', s => s.delete(id));
export const removeResponse = id => run('responses', 'readwrite', s => s.delete(id));
export function validateRecord(r, response = false) {
  if (!r || typeof r.id !== 'string' || r.id.length > 100 || !Number.isFinite(r.duration) ||
      r.duration < .2 || r.duration > 25 || !(r.audio instanceof Blob) ||
      r.audio.size < 40 || r.audio.size > 8_000_000) throw new Error('녹음 정보를 읽을 수 없어요.');
  if (!response && r.id.startsWith('demo-')) throw new Error('체험용 이름의 식별자는 사용할 수 없어요.');
  if (!response && (typeof r.name !== 'string' || !r.name.trim() || r.name.length > 40)) throw new Error('이름을 확인해주세요.');
  if (response && (typeof r.nameId !== 'string' || r.nameId.length > 100)) throw new Error('응답의 이름을 확인해주세요.');
  const record = { id: r.id, duration: r.duration, audio: r.audio, path: validatePath(r.path, r.duration),
    createdAt: typeof r.createdAt === 'string' ? r.createdAt.slice(0, 40) : new Date().toISOString() };
  if (response) record.nameId = r.nameId;
  else {
    record.name = r.name.trim();
    record.avatar = ['grass', 'walk', 'cafe'].includes(r.avatar) ? r.avatar : 'grass';
    record.segments = Array.isArray(r.segments) ? r.segments.filter(s =>
      typeof s.text === 'string' && s.text.length < 40 && Number.isFinite(s.start) &&
      Number.isFinite(s.end) && s.start >= 0 && s.end > s.start && s.end <= r.duration).slice(0, 40) : [];
  }
  return record;
}
function blobData(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader(); fr.onload = () => resolve(fr.result); fr.onerror = () => reject(fr.error); fr.readAsDataURL(blob);
  });
}
export async function exportBundle(names, responses = []) {
  const encode = async r => ({ ...r, audio: await blobData(r.audio) });
  return JSON.stringify({ format: 'bulleojwo', version: 1, names: await Promise.all(names.filter(n => !n.demo).map(encode)),
    responses: await Promise.all(responses.map(encode)) });
}
export async function importBundle(text) {
  if (text.length > 25_000_000) throw new Error('파일은 25메가바이트 이하로 골라주세요.');
  let bundle;
  try { bundle = JSON.parse(text); } catch { throw new Error('이름 파일을 읽을 수 없어요.'); }
  if (bundle.format !== 'bulleojwo' || bundle.version !== 1 || !Array.isArray(bundle.names) ||
      bundle.names.length > 100 || !Array.isArray(bundle.responses) || bundle.responses.length > 200) throw new Error('불러줘 이름 파일이 아니에요.');
  function decode(r, response) {
    if (!r || typeof r.audio !== 'string' || !/^data:audio\/[a-z0-9.+;= -]+;base64,/i.test(r.audio)) throw new Error('오디오 형식을 확인해주세요.');
    const comma = r.audio.indexOf(','), mime = r.audio.slice(5, r.audio.indexOf(';')), raw = atob(r.audio.slice(comma + 1));
    return validateRecord({ ...r, audio: new Blob([Uint8Array.from(raw, c => c.charCodeAt(0))], { type: mime }) }, response);
  }
  // 全部校验通过后，才在同一事务中导入；避免半导入状态。
  const names = bundle.names.map(r => decode(r, false)), responses = bundle.responses.map(r => decode(r, true));
  const known = new Set([...names.map(n => n.id), ...(await listNames()).map(n => n.id), 'demo-minseo', 'demo-linh']);
  if (responses.some(r => !known.has(r.nameId))) throw new Error('응답에 연결된 이름이 파일에 없어요.');
  const d = await db();
  await new Promise((resolve, reject) => {
    const tx = d.transaction(['names', 'responses'], 'readwrite');
    names.forEach(n => tx.objectStore('names').put(n));
    responses.forEach(r => tx.objectStore('responses').put(r));
    tx.oncomplete = resolve; tx.onerror = tx.onabort = () => reject(tx.error);
  });
  return names.length;
}
