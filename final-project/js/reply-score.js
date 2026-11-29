import {scoreTranscript,cleanReading} from './pronunciation-model.js?v=ending-v19';
import {featuresFromBuffer,compareVoices} from './voice-comparison.js?v=letter-v25';
// Only the participant's saved recording is used for the audio fallback.
export async function scoreRecordedName({transcript,target,owner,replyBuffer,decodeReference}){
  const text=String(transcript||'').trim(),expected=String(target||'').trim();
  const script=s=>/\p{Script=Hangul}/u.test(s)?'ko':/\p{Script=Han}/u.test(s)?'zh':/\p{Script=Hiragana}|\p{Script=Katakana}/u.test(s)?'ja':/\p{Script=Latin}/u.test(s)?'latin':'';
  if(cleanReading(text)&&cleanReading(expected)&&script(text)===script(expected))return {...scoreTranscript(text,expected),basis:'transcript'};
  if(!owner?.audio?.size)throw new Error('비교할 본인 녹음이 없어요. 이름 카드에서 다시 녹음해 주세요.');
  const reference=owner.features||featuresFromBuffer(await decodeReference(owner));
  const reply=featuresFromBuffer(replyBuffer),result=compareVoices(reference,reply);
  owner.features=reference;
  return {...result,transcript:text,target:expected};
}
