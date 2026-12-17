import {useEffect,useState,useRef} from 'react';
export function voiceGender(voice:Pick<SpeechSynthesisVoice,'name'>){
 const n=voice.name.toLowerCase();
 if(/female|laila|leila|salma|hoda|zeina|mariam|mouna|fatima|amina|noura|sana|zariyah/.test(n))return 'female';
 if(/male|maged|majed|tarik|hammad|naayf|ali(?:\b|neural)|omar|hamdan|ismail|bassel|fahed|jamal|moaz|saleh/.test(n))return 'male';
 return 'unknown';
}
import {voiceIndex} from './voice-index';

export function speechKey(text:string){
 return text.normalize('NFC').trim().replace(/^[«“]+|[»”.!،؛؟:]+$/gu,'').replace(/\s+/g,' ');
}
const isArabic=(voice:SpeechSynthesisVoice)=>/^ar(?:[-_]|$)/i.test(voice.lang);
export function arabicVoices(){
 return typeof window==='undefined'?[]:window.speechSynthesis?.getVoices().filter(isArabic)??[];
}
export function selectVoice(voices:SpeechSynthesisVoice[],choice:string){
 function quality(v:SpeechSynthesisVoice){
  return (v.voiceURI===choice?100:0)+(voiceGender(v)===choice?20:0)+
   (/neural|premium|natural|enhanced|online/i.test(v.name)?8:0)+
   (/^ar[-_]SA$/i.test(v.lang)?4:0)+(v.localService?1:0);
 }
 return voices.filter(isArabic).sort((a,b)=>quality(b)-quality(a))[0];
}
const packs=new Map<string,Promise<Blob>>();
async function getClip([file,start,size]:[string,number,number]){
 let pack=packs.get(file);
 if(!pack){
  const request=fetch('./assets/'+file).then(async response=>{
   if(!response.ok)throw Error('Voice unavailable');
   return response.blob();
  });
  packs.set(file,request);pack=request;
  if(packs.size>4)packs.delete(packs.keys().next().value!);
 }
 try{
  const blob=(await pack).slice(start,start+size,'audio/mpeg');
  if(blob.size!==size)throw Error('Incomplete voice pack');
  return blob;
 }catch(error){packs.delete(file);throw error}
}
export type Speech=ReturnType<typeof usePronunciation>;
export function usePronunciation(sound:boolean,choice='auto'){
 const [voices,setVoices]=useState<SpeechSynthesisVoice[]>([]);
 const [message,setMessage]=useState(''),[playing,setPlaying]=useState('');
 const [slowed,setSlowed]=useState(false);
 const [rate,setRate]=useState(()=>{
  try{const n=Number(localStorage.getItem('arabikos-rate'));if([.75,1,1.15].includes(n))return n}catch{}
  return 1;
 });
 const player=useRef<HTMLAudioElement|null>(null);
 const session=useRef(0),url=useRef(''),speaking=useRef(false);
 function release(){
  session.current++;
  if(player.current){
   player.current.onended=player.current.onerror=null;
   player.current.pause();
  }
  if(url.current){URL.revokeObjectURL(url.current);url.current=''}
  if(speaking.current){speaking.current=false;window.speechSynthesis?.cancel()}
 }
 function stop(){release();setPlaying('');setMessage('')}
 function changeRate(next:number){
  stop();setRate(next);
  try{localStorage.setItem('arabikos-rate',String(next))}catch{}
 }
 useEffect(()=>{
  const synth=window.speechSynthesis,update=()=>setVoices(arabicVoices());
  update();synth?.addEventListener?.('voiceschanged',update);
  window.addEventListener('pagehide',stop);
  return ()=>{release();synth?.removeEventListener?.('voiceschanged',update);window.removeEventListener('pagehide',stop)};
 },[]);
 useEffect(()=>{if(!sound)stop()},[sound]);
 function speak(text:string,slow=false){
  stop();
  const key=speechKey(text);
  if(!sound||!/[ء-ي]/u.test(key))return;
  const token=session.current,speed=slow?.68:rate,clip=voiceIndex.get(key);
  function finish(message=''){
   if(token!==session.current)return;
   speaking.current=false;stop();setMessage(message);
  }
  function fallback(){
   if(token!==session.current||speaking.current)return;
   const voice=selectVoice(arabicVoices(),choice);
   if(!voice||typeof SpeechSynthesisUtterance==='undefined'){
    finish(clip?'Не удалось загрузить озвучку. Проверьте соединение и попробуйте снова.':'Для этого слова нужен арабский голос в настройках устройства.');
    return;
   }
   const utterance=new SpeechSynthesisUtterance(key);
   utterance.lang=voice.lang;utterance.voice=voice;
   utterance.rate=.88*speed;
   utterance.onend=()=>finish();
   utterance.onerror=()=>finish('Не удалось озвучить слово. Попробуйте ещё раз.');
   speaking.current=true;
   window.speechSynthesis.speak(utterance);
  }
  setPlaying(text.normalize('NFC'));setSlowed(slow);
  if(!clip||typeof Audio==='undefined'){fallback();return}
  // Keep a single media element across gestures, including Safari unlock.
  const audio=player.current??=new Audio();
  if(!audio.src){
   audio.src='data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
   void audio.play().catch(()=>{});
  }
  void getClip(clip).then(blob=>{
   if(token!==session.current)return;
   url.current=URL.createObjectURL(blob);
   audio.src=url.current;audio.preservesPitch=true;audio.playbackRate=speed;
   audio.onended=()=>finish();
   audio.onerror=fallback;
   return audio.play();
  }).catch(error=>{
   if(error.name==='NotAllowedError')finish('Нажмите на динамик, чтобы включить произношение.');
   else fallback();
  });
 }
 return {available:voices.length>0||typeof Audio!=='undefined',voices,message,speak,playing,slowed,rate,changeRate,stop,sound};
}
