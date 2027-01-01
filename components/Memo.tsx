import {Pencil,X,Trash2,Check,ChevronDown,Feather,Send,Search,Users} from "lucide-react";
import {useEffect,useRef,useState} from "react";

type Line={id:string;author:string;text:string;time:string;edited?:string};
const date=new Intl.DateTimeFormat("ko-KR",{timeZone:"Asia/Seoul",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"});

export default function Memo({active,members}:{active:boolean;members:{name:string;guild:string;job:string}[]}){
 const [lines,setLines]=useState<Line[]>();
 const [filter,setFilter]=useState("");
 const keyword=filter.trim().toLowerCase();
 const visible=lines?.filter(l=>!keyword||l.author.toLowerCase().includes(keyword)||l.text.toLowerCase().includes(keyword));
 const [editing,setEditing]=useState<Line|null>(null);
 const [draft,setDraft]=useState("");
 const [editError,setEditError]=useState("");
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(active&&editing)dialog.current?.showModal()},[editing,active]);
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
 async function sync(row?:Pick<Line,"author"|"text"|"id">,deleteId?:string,edit?:Line){
   if(writing.current)return;
   const ticket=++generation.current;
   if(row||deleteId||edit){writing.current=true;setSaving(true);setDeleting(deleteId||"")}
   try{
     const res=await fetch("/api/guild",{method:"POST",headers:{"Content-Type":"application/json"},
       body:JSON.stringify(edit?{action:"memoEdit",row:{id:edit.id,text:draft,original:edit.text,version:edit.edited}}:deleteId?{action:"memoDelete",row:{id:deleteId}}:{action:row?"memoAppend":"memoRead",row})});
     const data=await res.json();
     if(ticket!==generation.current)return;
     if(!Array.isArray(data.lines))throw Error(data.error||"Code.gs 배포 버전을 확인하세요.");
     const el=paper.current;
     const follow=row||(!edit&&(!el||el.scrollHeight-el.scrollTop-el.clientHeight<60));
     setLines(data.lines);
     if(edit){dialog.current?.close();setEditing(null)}
     setError("");
     if(row){
       pending.current=undefined;
       setText("");setFilter("");
       try{localStorage.setItem("guild.memo.member",row.author)}catch{}
     }
     if(follow)requestAnimationFrame(()=>{if(paper.current&&(row||paper.current.dataset.filtered!=="true"))paper.current.scrollTop=paper.current.scrollHeight});
   }catch(e){
     if(ticket===generation.current)(edit?setEditError:setError)(e instanceof TypeError?"연결을 확인하고 다시 시도하세요.":String(e instanceof Error?e.message:e));
   }finally{if(row||deleteId||edit){writing.current=false;setSaving(false);setDeleting("")}}
 }
 useEffect(()=>{try{setAuthor(localStorage.getItem("guild.memo.member")||"")}catch{}},[]);
 useEffect(()=>{
   if(!active)return;
   const refresh=()=>{if(!document.hidden&&!editing)void sync()};
   refresh();
   window.addEventListener("memo-refresh",refresh);
   const timer=setInterval(refresh,30000);
   return ()=>{clearInterval(timer);window.removeEventListener("memo-refresh",refresh)};
 },[active,editing]);
 if(!active)return null;
 return <div className="stack notebook">
   <div className="page-head"><div><div className="eyebrow">RAVEN II / GUILD</div><h1>공유 메모장</h1>
   <p>길드원 목록에서 내 이름을 선택하고 함께 써 보세요.</p></div></div>
   <div className="panel">
    <div className="panel-title"><span><Feather size={18}/> 길드 메모</span> <small className="muted">한국 시간 · 30초마다 갱신</small></div>
    <div className="memo-search">
      <Search size={18}/>
      <input aria-label="작성자 또는 메모 내용 검색" placeholder="작성자 또는 메모 내용 검색" value={filter} onChange={e=>setFilter(e.target.value)}/>
      {filter&&<button type="button" aria-label="검색 초기화" onClick={()=>setFilter("")}><X size={16}/></button>}
      <small role="status">{keyword?(visible?.length||0)+" / ":"전체 "}{lines?.length||0}건</small>
    </div>
    <div className="paper" ref={paper} data-filtered={!!keyword} key={keyword}>
     {keyword&&!!lines?.length&&!visible?.length&&<div className="empty">검색 결과가 없습니다.</div>}
     {visible?.map(line=><div key={line.id}><div><strong>{line.author}</strong> <time>{date.format(new Date(line.time))}</time>{line.edited&&<small>수정됨</small>}</div><div className="memo-body"><p>{line.text}</p><div className="memo-tools"><button type="button" disabled={saving} onClick={()=>{setEditing(line);setDraft(line.text);setEditError("")}}><Pencil size={14}/>수정</button><button type="button" disabled={saving} onClick={()=>{if(window.confirm(line.author+" 님의 메모를 모두의 화면에서 삭제할까요?\n\n"+line.text.slice(0,100)))void sync(undefined,line.id)}}><Trash2 size={15}/>{deleting===line.id?"삭제 중":"삭제"}</button></div></div></div>)}
     {!lines?.length&&<div className="empty">{lines?"첫 메모를 남겨 주세요.":error?"메모를 불러오지 못했습니다.":"메모를 불러오는 중…"}</div>}
    </div>
    <dialog className="edit-note" ref={dialog} aria-label="메모 수정" onCancel={e=>{if(saving)e.preventDefault()}} onClose={()=>setEditing(null)}>
      <h3>{editing?.author} 님의 메모 수정</h3>
      <p>저장하면 모두에게 변경된 내용이 표시됩니다.</p>
      <textarea aria-label="수정할 내용" rows={6} maxLength={2000} value={draft} disabled={saving} onChange={e=>setDraft(e.target.value)}/>
      {editError&&<p role="alert">{editError}</p>}
      <div><button disabled={saving} onClick={()=>dialog.current?.close()}>취소</button>
      <button className="send" disabled={saving||!draft.trim()||draft.trim()===editing?.text} onClick={()=>editing&&void sync(undefined,undefined,editing)}>저장</button></div>
    </dialog>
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
     <textarea aria-label="메모 내용" placeholder="여기에 이어 쓰세요. 누구나 메모를 수정하거나 삭제할 수 있어요." rows={5} maxLength={2000} value={text} disabled={saving} onChange={e=>setText(e.target.value)}/>
     {error&&<span role="alert">{error}</span>}
     <footer><small>{text.length} / 2,000</small><button className="send" disabled={saving||!author.trim()||!text.trim()}><Send size={16}/>{saving&&!deleting?"저장 중…":"이어 쓰기"}</button></footer>
    </form>
   </div>
 </div>
}




