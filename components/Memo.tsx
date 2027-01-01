import {Trash2,Check,ChevronDown,Feather,Send,Search,Users} from "lucide-react";
import {useEffect,useRef,useState} from "react";

type Line={id:string;author:string;text:string;time:string};
const date=new Intl.DateTimeFormat("ko-KR",{timeZone:"Asia/Seoul",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"});

export default function Memo({active,members}:{active:boolean;members:{name:string;guild:string;job:string}[]}){
 const [lines,setLines]=useState<Line[]>();
 const [selected,setAuthor]=useState("");
 const [query,setQuery]=useState("");
 const author=members.find(m=>m.name===selected)?.name||"";
 const matches=members.filter(m=>(m.name+" "+m.guild).toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name,"ko"));
 const picker=useRef<HTMLDetailsElement>(null);
 const [text,setText]=useState("");
 const [error,setError]=useState("");
 const [saving,setSaving]=useState(false);
 const generation=useRef(0);
 const writing=useRef(false);
 const paper=useRef<HTMLDivElement>(null);
 const pending=useRef<Pick<Line,"author"|"text"|"id">>();

 const [deleting,setDeleting]=useState("");
 async function sync(row?:Pick<Line,"author"|"text"|"id">,deleteId?:string){
   if(writing.current)return;
   const ticket=++generation.current;
   if(row||deleteId){writing.current=true;setSaving(true);setDeleting(deleteId||"")}
   try{
     const res=await fetch("/api/guild",{method:"POST",headers:{"Content-Type":"application/json"},
       body:JSON.stringify(deleteId?{action:"memoDelete",row:{id:deleteId}}:{action:row?"memoAppend":"memoRead",row})});
     const data=await res.json();
     if(ticket!==generation.current)return;
     if(!Array.isArray(data.lines))throw Error(data.error||"Code.gs 배포 버전을 확인하세요.");
     const el=paper.current;
     const follow=row||!el||el.scrollHeight-el.scrollTop-el.clientHeight<60;
     setLines(data.lines);
     setError("");
     if(row){
       pending.current=undefined;
       setText("");
       try{localStorage.setItem("guild.memo.member",row.author)}catch{}
     }
     if(follow)requestAnimationFrame(()=>{if(paper.current)paper.current.scrollTop=paper.current.scrollHeight});
   }catch(e){
     if(ticket===generation.current)setError(e instanceof TypeError?"연결을 확인하고 다시 시도하세요.":String(e instanceof Error?e.message:e));
   }finally{if(row||deleteId){writing.current=false;setSaving(false);setDeleting("")}}
 }
 useEffect(()=>{try{setAuthor(localStorage.getItem("guild.memo.member")||"")}catch{}},[]);
 useEffect(()=>{
   if(!active)return;
   const refresh=()=>{if(!document.hidden)void sync()};
   refresh();
   window.addEventListener("memo-refresh",refresh);
   const timer=setInterval(refresh,30000);
   return ()=>{clearInterval(timer);window.removeEventListener("memo-refresh",refresh)};
 },[active]);
 if(!active)return null;
 return <div className="stack notebook">
   <div className="page-head"><div><div className="eyebrow">RAVEN II / GUILD</div><h1>공유 메모장</h1>
   <p>길드원 목록에서 내 이름을 선택하고 함께 써 보세요.</p></div></div>
   <div className="panel">
    <div className="panel-title"><span><Feather size={18}/> 길드 메모</span> <small className="muted">한국 시간 · 30초마다 갱신</small></div>
    <div className="paper" ref={paper}>
     {lines?.map(line=><div key={line.id}><div><strong>{line.author}</strong> <time>{date.format(new Date(line.time))}</time></div><div className="memo-body"><p>{line.text}</p><button type="button" disabled={saving} onClick={()=>{if(window.confirm(line.author+" 님의 메모를 모두의 화면에서 삭제할까요?\n\n"+line.text.slice(0,100)))void sync(undefined,line.id)}}><Trash2 size={15}/>{deleting===line.id?"삭제 중":"삭제"}</button></div></div>)}
     {!lines?.length&&<div className="empty">{lines?"첫 메모를 남겨 주세요.":error?"메모를 불러오지 못했습니다.":"메모를 불러오는 중…"}</div>}
    </div>
    <form onSubmit={e=>{
      e.preventDefault();
      if(!author.trim()||!text.trim()||writing.current)return;
      if(pending.current?.author!==author||pending.current.text!==text)
        pending.current={author,text,id:crypto.randomUUID()};
      void sync(pending.current);
    }}>
     <details ref={picker} className="writer" onToggle={e=>{if(!e.currentTarget.open)setQuery("")}} onKeyDown={e=>{if(e.key==="Escape")e.currentTarget.open=false}}>
       <summary><Users size={17}/> {author?"작성자 · "+author:"작성할 길드원 선택"} <ChevronDown size={16}/></summary>
       <label><Search size={16}/><input type="search" aria-label="길드원 검색" placeholder="이름 또는 길드 검색" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")e.preventDefault()}}/></label>
       <div>{matches.map(m=><button key={m.name} type="button" disabled={saving} aria-pressed={author===m.name} onClick={()=>{
         setAuthor(m.name);
         if(picker.current){picker.current.open=false;picker.current.querySelector("summary")?.focus()}
       }}>{m.name}<small>{[m.guild,m.job].filter(Boolean).join(" · ")}</small>{author===m.name&&<Check size={16}/>}</button>)}
       {!matches.length&&<p>{members.length?"검색 결과가 없습니다.":"길드원 목록이 비어 있어요. 상단 새로고침을 눌러 주세요."}</p>}</div>
     </details>
     <textarea aria-label="메모 내용" placeholder="여기에 이어 쓰세요. 누구나 메모를 삭제할 수 있어요." rows={3} maxLength={2000} value={text} disabled={saving} onChange={e=>setText(e.target.value)}/>
     {error&&<span role="alert">{error}</span>}
     <footer><small>{text.length} / 2,000</small><button className="send" disabled={saving||!author.trim()||!text.trim()}><Send size={16}/>{saving&&!deleting?"저장 중…":"이어 쓰기"}</button></footer>
    </form>
   </div>
 </div>
}


