import {type ReadingProgress} from './course';
export type BookToken={ar:string;ru?:string};
import {readingWordKey,unusedReadingCardKey} from './word-key';
import {dictionaryEntryIdentity} from './course-lexicon';
export function existingReadingWord(reading:ReadingProgress,ar:string,ru?:string){const key=dictionaryEntryIdentity(ar,ru);return Object.entries(reading.cards).find(([,card])=>dictionaryEntryIdentity(card.ar,card.ru)===key)?.[0]}
export function addReadingWord(reading:ReadingProgress,word:BookToken):ReadingProgress{
 if(!word.ru||!readingWordKey(word.ar)||existingReadingWord(reading,word.ar,word.ru))return reading;
 const key=unusedReadingCardKey(reading.cards,word.ar);
 return {...reading,cards:{...reading.cards,[key]:{ar:word.ar,ru:word.ru,level:0,due:0,seen:0}}};
}
