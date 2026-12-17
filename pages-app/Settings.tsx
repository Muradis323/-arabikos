import {useState} from 'react';
import {Listen} from './Listen';
import type {Speech} from './lib/pronunciation';
import {hapticsSupported} from './lib/haptics';
import {ProgressSettings} from './ProgressSettings';
import {Moon,Sun,Volume2} from 'lucide-react';
import {type Progress} from './lib/course';
type Props={audio?:Speech;progress:Progress;sound:boolean;haptics:boolean;setHaptics:(v:boolean)=>void;dark:boolean;palette:string;setSound:(v:boolean)=>void;setDark:(v:boolean)=>void;setPalette:(v:string)=>void;onImport:(p:Progress)=>void};
export function SettingsPage({audio,progress,sound,haptics,setHaptics,dark,palette,setSound,setDark,setPalette,onImport}:Props){
 const [motion,setMotion]=useState(()=>typeof document==='undefined'||document.documentElement?.dataset?.motion!=='reduced');
 function toggleMotion(){
  const next=motion?'reduced':'auto';
  document.documentElement.dataset.motion=next;
  setMotion(!motion);
  try{localStorage.setItem('arabikos-motion',next)}catch{}
 }
 return <><div className="eyebrow">ВАШЕ ОБУЧЕНИЕ</div><h1>Настройки</h1><div className="settings-grid"><section className="settings-panel simple-setting"><h2>Темы</h2><div className="settings-content"><div className="setting-options"><button className={!dark?'chosen':''} aria-pressed={!dark} onClick={()=>setDark(false)}><Sun size={18}/>День</button><button className={dark?'chosen':''} aria-pressed={dark} onClick={()=>setDark(true)}><Moon size={18}/>Ночь</button></div><h3>Цвет</h3><div className="setting-options palettes">{[['forest','Лес'],['sand','Песок'],['ink','Чернила'],['rose','Роза'],['neon','Неон']].map(([key,label])=><button key={key} className={palette===key?'chosen':''} aria-pressed={palette===key} onClick={()=>{setPalette(key);if(key==='neon')setDark(true)}}><i className={'palette-dot '+key}/>{label}</button>)}</div><label className="sound-setting"><input type="checkbox" checked={motion} onChange={toggleMotion}/>Анимации и переходы</label></div></section><section className="settings-panel simple-setting"><h2>Звук</h2><div className="settings-content"><label className="sound-setting"><input type="checkbox" checked={sound} onChange={event=>setSound(event.target.checked)}/><Volume2 size={18}/>Включить звук</label>{audio&&<div className="voice-settings">
 <h3>Арабское произношение</h3>
 <div className="voice-sample"><Listen audio={audio} label="Послушать" text="هَٰذَا كِتَابٌ"/><span lang="ar" dir="rtl">هَٰذَا كِتَابٌ</span></div>
 <div className="setting-options tempo" role="group" aria-label="Скорость речи">{[.75,1,1.15].map(n=><button key={n} aria-pressed={audio.rate===n} className={audio.rate===n?'chosen':''} onClick={()=>audio.changeRate(n)}>{String(n).replace('.',',')}×</button>)}</div>
 <p className="source">Встроенный арабский голос. Для своих слов можно использовать арабский голос устройства.</p>
 </div>}<label className="sound-setting haptics-setting"><input type="checkbox" checked={haptics} onChange={event=>setHaptics(event.target.checked)}/>Тактильные сигналы</label><p className="source">{hapticsSupported()?'Мягкие сигналы при выборе и ответах.':'В этом браузере вибрация недоступна. Подсветка ответов работает.'}</p></div></section><section className="settings-panel simple-setting"><h2>Восстановление прогресса</h2><div className="settings-content"><ProgressSettings progress={progress} onImport={onImport}/></div></section></div></>;
}
