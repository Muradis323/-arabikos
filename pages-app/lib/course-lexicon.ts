import {words,isWordLearned,type Progress,type Word} from './course';
import {courseWordFamilies,type WordFormKind} from './course-word-families';
import {dictionaryReadingKey} from './word-key';
export type CourseForm={id:number;ar:string;ru:string;label:string;kind:WordFormKind};
export type CourseLexeme={key:string;base:string;ar:string;ru:string;ids:number[];forms:CourseForm[]};
const byName=new Map(words.map(w=>[w.key,w]));
const occupied=new Set<number>();
const raw:CourseLexeme[]=[];
for(const family of courseWordFamilies){
 const base=byName.get(family.base);if(!base)throw Error('Unknown dictionary base: '+family.base);
 const specs=[{key:family.base,label:'Основная форма',kind:'other' as WordFormKind},...family.forms.filter(f=>f.key!==family.base)];
 const explicitBase=family.forms.find(f=>f.key===family.base);if(explicitBase)specs[0]=explicitBase;
 const forms=specs.map(f=>{const w=byName.get(f.key);if(!w)throw Error('Unknown dictionary form: '+f.key);if(occupied.has(w.id))throw Error('Repeated dictionary form: '+f.key);occupied.add(w.id);return {id:w.id,ar:w.ar,ru:w.ru,label:f.label,kind:f.kind}});
 raw.push({key:'',base:family.base,ar:family.ar??base.ar,ru:family.ru??base.ru,ids:forms.map(f=>f.id),forms});
}
for(const w of words)if(!occupied.has(w.id))raw.push({key:'',base:w.key,ar:w.ar,ru:w.ru,ids:[w.id],forms:[{id:w.id,ar:w.ar,ru:w.ru,label:'Основная форма',kind:'other'}]});
const headwords=new Map<string,CourseLexeme[]>();
for(const lexeme of raw){const key=dictionaryReadingKey(lexeme.ar);headwords.set(key,[...(headwords.get(key)??[]),lexeme])}
for(const lexeme of raw){const key=dictionaryReadingKey(lexeme.ar);lexeme.key=(headwords.get(key)?.length??0)>1?key+'#'+lexeme.base:key}
export const courseLexemes=raw.sort((a,b)=>Math.min(...a.ids)-Math.min(...b.ids));
const byId=new Map(courseLexemes.flatMap(l=>l.ids.map(id=>[id,l] as const)));
export function courseWordIdentity(id:number){return byId.get(id)?.key??''}
export function courseLexemeForWord(id:number){return byId.get(id)}
export function learnedFormFamilies(p:Progress){return courseLexemes.map(l=>({...l,forms:l.forms.filter(f=>isWordLearned(p,f.id))})).filter(l=>l.forms.length>0&&(new Set(l.forms.map(f=>f.ar)).size>1||l.forms.some(f=>f.ar!==l.ar)))}
/** Keep internal vowels and shadda: مُدَرِّسَة and مَدْرَسَة are different words. */
const spelling=(ar:string)=>ar.normalize('NFKC').replace(/ٱ/g,'ا').replace(/[\u0640\u0670]/g,'').replace(/[^\u0621-\u063a\u0641-\u065f\s]/g,'').trim().replace(/\s+/g,' ');
const caseSpelling=(ar:string)=>spelling(ar).split(' ').map(token=>{const bare=token.replace(/[\u064b-\u065f]/g,'');if(!/^(الله|الذي|التي|الذين|اللاتي|اللائي|اللذان|اللتان)$/.test(bare))token=token.replace(/^(?:الْ?)(?=.)/u,'');return token.replace(/[\u064b-\u0652]+$/u,'')}).join(' ');
const meaning=(ru:string)=>ru.toLowerCase().replace(/\([^)]*\)/g,'').replace(/[!?.,:;«»—–/]/g,' ').trim().replace(/\s+/g,' ');
const exact=new Map<string,Set<CourseLexeme>>(),cases=new Map<string,Set<CourseLexeme>>(),skeletons=new Map<string,Set<CourseLexeme>>();
function index(map:Map<string,Set<CourseLexeme>>,key:string,lexeme:CourseLexeme){const list=map.get(key)??new Set<CourseLexeme>();list.add(lexeme);map.set(key,list)}
for(const l of courseLexemes)for(const ar of [l.ar,...l.forms.map(f=>f.ar)]){index(exact,spelling(ar),l);if(!l.forms.some(f=>f.kind==='verb'))index(cases,caseSpelling(ar),l);index(skeletons,dictionaryReadingKey(ar),l)}
function choose(list:Set<CourseLexeme>|undefined,ru?:string){if(!list?.size)return undefined;if(list.size===1)return [...list][0];if(ru){const gloss=meaning(ru),matches=[...list].filter(l=>[l.ru,...l.forms.map(f=>f.ru)].some(r=>meaning(r)===gloss));if(matches.length===1)return matches[0]}return undefined}
export function resolveCourseLexeme(ar:string,ru?:string):CourseLexeme|undefined{
 const direct=exact.get(spelling(ar));if(direct)return choose(direct,ru);
 const inflected=cases.get(caseSpelling(ar));if(inflected)return choose(inflected,ru);
 if(/[\u064b-\u0652]/.test(spelling(ar)))return undefined;
 const list=skeletons.get(dictionaryReadingKey(ar));
 if(ru&&list){const gloss=meaning(ru),matches=[...list].filter(l=>[l.ru,...l.forms.map(f=>f.ru)].some(r=>meaning(r)===gloss));return matches.length===1?matches[0]:undefined}
 return choose(list,ru);
}
/** Unknown ambiguous spellings stay independent rather than guessing their meaning. */
export function dictionaryEntryIdentity(ar:string,ru?:string){const known=resolveCourseLexeme(ar,ru);if(known)return known.key;const skeleton=dictionaryReadingKey(ar);return (skeletons.get(skeleton)?.size??0)>1?'saved:'+caseSpelling(ar)+':'+meaning(ru??''):caseSpelling(ar)}
export function canonicalCourseWord(id:number):Word|undefined{const w=words[id],l=byId.get(id);return w&&l?{...w,ar:l.ar,ru:l.ru}:w}
