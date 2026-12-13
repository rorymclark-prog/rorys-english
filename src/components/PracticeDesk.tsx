"use client";
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {loadHomeworkDesk,loadPracticeDesk,type PracticeDeskData,type PracticeCard} from '@/lib/practice-desk';
import {isStudentPreview} from '@/lib/student-preview';
import PracticeExercise from './PracticeExercise';

type Filter='all'|'first'|'retry'|'revisit';
const labels:Record<PracticeCard['state'],string>={first:'First try',retry:'Try again',revisit:'Revisit',recent:'Recently practised'};
const filters:{id:Filter;label:string}[]=[{id:'all',label:'All'},{id:'first',label:'First try'},{id:'retry',label:'Try again'},{id:'revisit',label:'Revisit'}];
export default function PracticeDesk({code,name,teacher=false}:{code:string;name:string;teacher?:boolean}){
 const [result,setResult]=useState<{key:string;data:PracticeDeskData}|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[refresh,setRefresh]=useState(0),[filter,setFilter]=useState<Filter>('all'),[page,setPage]=useState(0),[saved,setSaved]=useState<string[]>([]);
 const [retryIds,setRetryIds]=useState<string[]>([]);
 const [homework,setHomework]=useState(false);
 const scope=`${code}:${teacher}:${homework}`,generation=useRef(0),disabled=teacher||isStudentPreview(code);
 useEffect(()=>{
  let active=true;const attempt=++generation.current;setLoading(true);setError('');setResult(null);setSaved([]);setRetryIds([]);setPage(0);setFilter('all');
  void (homework?loadHomeworkDesk:loadPracticeDesk)(code,teacher).then(data=>{if(active&&attempt===generation.current)setResult({key:scope,data});}).catch(err=>{if(active&&attempt===generation.current)setError(err instanceof Error?err.message:'Could not open your practice. Your saved work is safe.');}).finally(()=>{if(active&&attempt===generation.current)setLoading(false);});
  const changed=()=>{generation.current++;setResult(null);setSaved([]);setLoading(true);setRefresh(value=>value+1);};window.addEventListener('re-auth-change',changed);
  return()=>{active=false;generation.current++;window.removeEventListener('re-auth-change',changed);};
 },[code,teacher,refresh,scope,homework]);
 const data=result?.key===scope?result.data:null;
 const cards=data?.cards.filter(card=>filter==='all'||card.state===filter)||[],pages=Math.max(1,Math.ceil(cards.length/3)),currentPage=Math.min(page,pages-1),session=cards.slice(currentPage*3,currentPage*3+3),completed=session.filter(card=>saved.includes(card.id)).length;
 const retryCount=session.filter(card=>retryIds.includes(card.id)).length;
 const chooseFilter=(value:Filter)=>{setFilter(value);setPage(0);};
 const choosePage=(value:number)=>{setPage(value);};
 return <section className="practice-desk" aria-labelledby="practice-desk-title" aria-busy={loading}>
  <header className="practice-desk-header">
   <div><p className="work-eyebrow">Rory’s English &nbsp; / &nbsp; 5 min</p>
   <h2 id="practice-desk-title">{teacher?name+'’s practice desk':'Your practice desk'}</h2>
   <p>Try a sentence from your feedback, then compare.</p></div>
   <svg viewBox="0 0 220 132" className="desk-sketch" aria-hidden="true">
     <path d="M23 104Q41 52 6 55Q-7 58 13 77T65 103" fill="none" stroke="#cbc5fd" strokeDasharray="4 5" strokeWidth="2"/>
     <g transform="rotate(-9 115 74)" stroke="#211d45" strokeWidth="2.6" strokeLinejoin="round">
      <path d="M44 26Q74 16 117 37Q153 18 190 26V110Q142 104 117 124Q85 104 44 110Z" fill="#ffb59b"/>
      <path d="M50 18Q90 12 117 33Q148 11 184 18V99Q149 92 117 113Q84 93 50 99Z" fill="#fff9e8"/>
      <path d="M117 33V113" stroke="#a9a0d4"/>
      <path d="M63 40l39 6M63 54l39 6M63 68l26 4M132 45l39-7M132 59l32-6M132 73l35-6" stroke="#7974a9" strokeLinecap="round"/>
      <path d="M71 77l6 7 11-11" stroke="#216f55" strokeWidth="4" fill="none"/>
      <g transform="rotate(43 169 66)"><rect x="163" y="0" width="13" height="78" rx="3" fill="#ffcf67"/><path d="M163 15h13M163 78l6.5 14 6.5-14Z" fill="#fff4e9"/><path d="M163 9h13" stroke="#f68280" strokeWidth="6"/></g>
     </g>
     <path fill="#fadb87" d="M33 8l3 11 11 3-11 3-3 11-3-11-11-3 11-3Z M205 83l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/>
   </svg>
  </header>
  <div className="practice-source-switch" role="group" aria-label="Practice source">
   <button type="button" aria-pressed={!homework} onClick={()=>setHomework(false)}>Writing files</button>
   <button type="button" aria-pressed={homework} onClick={()=>setHomework(true)}>Typed homework</button>
  </div>
  {disabled&&<p className="practice-desk-notice" role="note">Read-only {teacher?'teacher view':'preview'}. Prompts and answer choices are available; attempts are saved only by the learner.</p>}
  {loading?<p className="practice-desk-loading" role="status">Finding practice from your saved feedback…</p>:error?<div className="practice-desk-notice"><p role="alert">{error}</p><button className="doc-secondary" onClick={()=>setRefresh(value=>value+1)}>Try loading again</button></div>:data&&<>
   {!!data.warnings.length&&<div className="practice-desk-notice" role="status"><strong>Some work could not be checked</strong>{data.warnings.map((warning,index)=><p key={index}>{warning}</p>)}<button className="doc-secondary" onClick={()=>setRefresh(value=>value+1)}>Retry loading</button></div>}
   {data.cards.length>1&&<div className="practice-desk-filters" role="group" aria-label="Choose practice"><span>Practise</span>{filters.map(item=><button key={item.id} type="button" aria-pressed={filter===item.id} onClick={()=>chooseFilter(item.id)}>{item.label}<span aria-hidden="true"> · {item.id==='all'?data.cards.length:data.cards.filter(card=>card.state===item.id).length}</span></button>)}</div>}
   {!data.cards.length?<div className="practice-desk-empty"><h3>Your next practice will start here</h3><p>{homework?'Returned typed assignments with practice prompts will appear here.':'Practice prompts from your uploaded writing will appear here.'}</p><Link href={`/s/${encodeURIComponent(code)}/progress/`}>Open feedback</Link></div>:!cards.length?<div className="practice-desk-empty"><h3>No prompts in this set</h3><p>Choose All to see the other prompts.</p><button className="doc-secondary" onClick={()=>chooseFilter('all')}>Show all practice</button></div>:<>
    <div className="practice-desk-session-status" role="status"><strong>{retryCount?'Saved · '+retryCount+' to try again':completed===session.length?'This short set is saved':`${session.length} ${session.length===1?'prompt':'prompts'} in this short set`}</strong><span>{completed} of {session.length} saved</span><progress max={session.length} value={completed} aria-label="Prompts saved in this set"/></div>
    <div className="practice-desk-grid">{session.map((card,index)=><section key={`${scope}:${refresh}:${filter}:${currentPage}:${card.id}`} className="practice-desk-card" aria-label={`Practice ${index+1}: ${card.exercise.focus}`}>
     <div className="practice-desk-card-meta"><span className={`practice-desk-state practice-desk-state-${card.state}`}>{retryIds.includes(card.id) ? labels.retry : saved.includes(card.id) ? "Practised" : labels[card.state]}</span>{saved.includes(card.id)&&<span className="practice-desk-saved">Saved this visit</span>}</div>
     <div className="practice-desk-source">{homework?<><strong>{card.sourceTitle}</strong></>:<><Link href={`/s/${encodeURIComponent(code)}/documents/?document=${encodeURIComponent(card.documentId)}`}>{card.sourceTitle}</Link></>}{card.lastPractised&&<small>Last saved try: {formatDay(card.lastPractised)}</small>}</div>
     <div className="document-practice"><PracticeExercise code={code} documentId={homework?card.documentId.slice('submission:'.length):card.documentId} version={card.version} sourceType={homework?'submission':'document'} disabled={disabled} teacher={teacher} exercise={card.exercise} index={index} attempts={card.attempts} hidePreviousUntilAttempt onSaved={attempt=>{
       setSaved(previous=>previous.includes(card.id)?previous:[...previous,card.id]);
       setRetryIds(previous=>{
        const remaining=previous.filter(id=>id!==card.id);
        return attempt.result.status==='try-again'?[...remaining,card.id]:remaining;
       });
      }}/></div>
    </section>)}</div>
    <footer className="practice-desk-session-footer"><p>{retryCount?'Read the example, change your answer and save another try.':completed===session.length?'You can stop here. Return another day for a fresh try.':'Your example appears after you save.'}</p>{pages>1&&<nav aria-label="Practice sets">{currentPage>0&&<button className="doc-secondary" onClick={()=>choosePage(currentPage-1)}>Previous set</button>}<span>Set {currentPage+1} of {pages}</span>{currentPage<pages-1&&<button className="doc-secondary" onClick={()=>choosePage(currentPage+1)}>Another short set</button>}</nav>}</footer>
   </>}
   {data.hasMore&&<p className="practice-desk-limits">{homework?'Showing the eight most recently returned assignments.':'This desk checks a small selection of recent saved work.'} {!homework&&<> <Link href={`/s/${encodeURIComponent(code)}/documents/`}>Open all saved work</Link> to find older practice.</>}</p>}
  </>}
  <details className="practice-desk-purpose"><summary>How practice works</summary>Practice is optional and ungraded. Revisit shows work last practised at least three days ago. Typed homework includes recent returned assignments with practice prompts.</details>
 </section>;
}
function formatDay(day:string){const date=new Date(day.length===10?day+'T12:00:00Z':day);return Number.isNaN(date.getTime())?day:new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Vienna'}).format(date);}
