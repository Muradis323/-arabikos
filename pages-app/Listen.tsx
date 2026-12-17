import {Volume2,Turtle} from 'lucide-react';
import type {Speech} from './lib/pronunciation';

export function Listen({audio,text,slow=false,label,inline=false}:{audio:Speech;text:string;slow?:boolean;label?:string;inline?:boolean}){
 const active=audio.playing===text.normalize('NFC')&&audio.slowed===slow;
 const title=slow?'Слушать медленно':label||'Озвучить по-арабски';
 return <button type="button" className={'listen'+(inline?' inline-listen':'')} disabled={!audio.sound}
  aria-label={title} title={audio.sound?title:'Звук выключен'} data-playing={active} onClick={()=>audio.speak(text,slow)}>
  {active?<span aria-hidden="true" className="equalizer"><i/><i/><i/><i/><i/></span>:slow?<Turtle aria-hidden="true" size={20}/>:<Volume2 aria-hidden="true" size={19}/>}
  {label&&<span>{label}</span>}
 </button>;
}
