import {useId} from 'react';
import {ArrowRight,BookOpen,Check} from 'lucide-react';
import {TeacherMascot} from './TeacherMascot';
import './lesson-vocabulary.css';

type Props={newCount:number;onLessons:()=>void;onPractice:()=>void};
function learnedWords(count:number){const last=count%10,pair=count%100;return count+' '+(last===1&&pair!==11?'новое слово':last>=2&&last<=4&&(pair<12||pair>14)?'новых слова':'новых слов')}

export function VocabularyCompletion({newCount,onLessons,onPractice}:Props){
 const title=useId(),hasWords=newCount>0;
 return <section className="vocabulary-completion" aria-labelledby={title}>
  <span className="vocabulary-completion-mark" aria-hidden="true"><Check size={28}/><svg className="reward-rays" viewBox="0 0 120 120">{Array.from({length:12},(_,i)=><path key={i} transform={`rotate(${i*30} 60 60)`} d={i%2?'M60 19v-7':'M60 17v-13'}/>)}</svg></span>
  <span className="eyebrow">ЕЩЁ ОДИН ШАГ ПО ПУТИ ЗНАНИЙ</span>
  <h1 id={title}>{hasWords?'Новые слова изучены':'Урок пройден'}</h1>
  <p>{hasWords?`${learnedWords(newCount)} теперь в вашем словаре. Закрепляйте знакомые слова и сравнивайте их формы в практике.`:'В этом уроке нет новых слов. Формы знакомых слов и упражнения ждут вас в практике.'}</p>
  <TeacherMascot compact emotion={hasWords?'proud':'encouraging'} message={hasWords?'Слова становятся знакомее с каждой встречей. Возвращайся к ним понемногу — и они останутся с тобой.':'Продолжай путь в своём темпе. Новые слова ждут в следующих уроках, а знакомые можно повторить в практике.'}/>
  <div className="vocabulary-completion-actions"><button className="primary" onClick={onLessons}><BookOpen size={17}/>К пути уроков</button><button className="textbtn" onClick={onPractice}>Открыть практику <ArrowRight size={16}/></button></div>
 </section>;
}
