"use client";

import { useEffect, useState } from "react";
import Memo from "./Memo";
import { NotebookPen, LayoutDashboard, Users, Swords, CalendarDays, Dices, Menu, X, Plus, Trash2, Search, Pencil, Shield, Target, RefreshCw, Lock, ArrowUpDown } from "lucide-react";

type Member = { equipment:(number|null)[]; skills:string[]; guild:string; current:number|null; previous:number|null; id: string; name: string; job: string; power: number; defense: number; accuracy: number };
const getTotalPower = (m:Member) => m.power+m.defense+m.accuracy;
type BossRecord = { id: string; week: number; date: string; boss: string; score: number; participants: string[] };
type AppData = { members: Member[]; records: BossRecord[] };

const menus = [
  { key: "dashboard", label: "대시보드", icon: LayoutDashboard },
  { key: "members", label: "스펙 순위", icon: Users },
  { key: "boss", label: "보스 참여 기록", icon: Swords },
  { key: "stats", label: "참여율 기록", icon: CalendarDays },
  { key: "ladder", label: "사다리 게임", icon: Dices },
  { key: "memo", label: "메모장", icon: NotebookPen },
] as const;
type MenuKey = typeof menus[number]["key"];

async function request(action:string,row:Partial<BossRecord>={}){
 const password=action==="read"?undefined:prompt("관리자 비밀번호");
 if(password===null)return {error:{message:"취소했습니다."},data:null};
 try{
 const res=await fetch("/api/guild",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,row,password})});
 const result=await res.json();

 return result.error?{error:{message:result.error},data:null}:{error:null,data:action==="read"?result:result.data};
 }catch{return {error:{message:"연결 실패. 새로고침해 주세요."},data:null}}
}

export default function GuildManager() {
  const [active, setActive] = useState<MenuKey>("dashboard");
  const [data, setData] = useState<AppData>({ members: [], records: [] });
  const [loading, setLoading] = useState(true);


  const [ready,setReady]=useState(false);
  const [issue,setIssue]=useState("");
  const load=async()=>{
    if(!ready)setLoading(true);
    const result=await request("read");
    setLoading(false);
    if(result.error){setIssue(result.error.message);return;}
    setIssue("");setReady(true);setData(result.data);
  };
  useEffect(()=>{void load()},[]);
  useEffect(()=>{
    if(!ready||active!=="members")return;
    const timer=setInterval(()=>{if(!document.hidden)void load()},60000);
    return ()=>clearInterval(timer);
  },[ready,active]);
;



  const title = menus.find((m) => m.key === active)?.label || "대시보드";

  return (
    <div className="app">
      <header className="mast"><div className="rail">
        <div className="brand" role="img" aria-label="RAVEN II">
          <svg viewBox="0 0 206 62" width="206" height="62" aria-hidden="true">
            <g strokeLinejoin="round" strokeLinecap="round">
              <g fill="#fff" stroke="#c39366" strokeWidth="2.2">
                <path d="M13 28C-2 29-1 50 15 48C23 62 49 62 56 48C72 50 72 28 57 28C51 5 19 5 13 28Z"/>
                <path d="M14 31Q11 40 15 46M56 31Q59 40 55 46" stroke="#f3d6b7"/>
              </g>
              <g fill="#a4c878" stroke="#739948" strokeWidth="1.5">
                <circle cx="24" cy="11" r="8"/><circle cx="46" cy="11" r="8"/>
                <path d="M15 21Q35 0 55 21Q35 11 15 21Z" strokeWidth="3"/>
              </g>
              <g fill="#f7b4ad"><ellipse cx="20" cy="41" rx="5" ry="3"/><ellipse cx="50" cy="41" rx="5" ry="3"/></g>
              <g fill="#43342d">
                <circle cx="24" cy="10" r="2.8"/><circle cx="46" cy="10" r="2.8"/>
                <ellipse cx="25" cy="36" rx="2.8" ry="3.7"/><ellipse cx="45" cy="36" rx="2.8" ry="3.7"/>
                <ellipse cx="35" cy="39" rx="3.3" ry="2.2"/>
              </g>
              <path d="M35 40V43Q32 47 29 43M35 43Q38 47 41 43" stroke="#51382c" strokeWidth="1.8" fill="none"/>
              <g fill="none" stroke="#55723c" strokeWidth="5.6">
                <path d="M78 43V23H84C94 23 94 34 84 34H79M84 34L92 43"/>
                <path d="M99 43L106 23Q107 21 108 23L115 43M102 36H112"/>
                <path d="M119 23L126 43Q127 45 128 43L135 23"/>
                <path d="M153 23H142V43H154M142 33H151"/>
                <path d="M162 43V23L175 43V23"/>
              </g>
              <rect x="182" y="19" width="24" height="29" rx="10" fill="#ffe3a0"/>
              <path d="M190 27V40M198 27V40" stroke="#815624" strokeWidth="4.5"/>
              <path fill="#ed9484" d="M66 19C52 11 62 4 66 10C71 4 79 12 66 19Z"/>
            </g>
          </svg>
        </div>        <nav aria-label="길드 메뉴">{menus.map(({key,label,icon:Icon})=>
          <button key={key} aria-current={active===key?"page":undefined} onClick={()=>{setActive(key);window.scrollTo(0,0)}}><Icon size={17}/>{label}</button>)}</nav>
        <button className="refresh" onClick={()=>{void load();if(active==="memo")window.dispatchEvent(new Event("memo-refresh"))}} aria-label="새로고침" title="새로고침"><RefreshCw size={17}/></button>
      </div></header>
      <main className="main" aria-label={title}><section className="content">{issue && <p role="alert">{issue}</p>}
          <Memo members={data.members} active={active==="memo"}/>{active==="memo"?null:loading ? <div className="loading-page">데이터 불러오는 중...</div> : <>
            {active === "dashboard" && <Dashboard data={data} />}
            {active === "members" && <Members data={data} setData={setData} />}
            {active === "boss" && <BossRecords data={data} setData={setData} />}
            {active === "stats" && <Stats data={data} />}
            {active === "ladder" && <Ladder members={data.members} />}
          </>}
        </section>
      </main>
    </div>
  );
}

function Dashboard({ data }: { data: AppData }) {
  const avg = (key: "power" | "defense" | "accuracy") => data.members.length ? Math.round(data.members.reduce((sum, m) => sum + m[key], 0) / data.members.length) : 0;

  return <div className="stack">
    <div className="vista">
      <svg aria-hidden="true" viewBox="0 0 800 220" preserveAspectRatio="xMaxYMid slice">
       <defs><radialGradient id="sky" cx=".68" cy=".5" r=".58"><stop stopColor="#ffda89"/><stop offset=".52" stopColor="#70dacc"/><stop offset="1" stopColor="#c6f4ea"/></radialGradient></defs>
       <path fill="url(#sky)" d="M0 0H800V220H0Z"/>
       <g fill="none" stroke="#f1bc74" opacity=".5"><circle cx="535" cy="115" r="91"/><circle cx="535" cy="115" r="97" strokeDasharray="1 7"/><path d="M535 0v220M385 115h305"/></g>
       <circle cx="535" cy="115" r="70" fill="#fff3ad"/>
       <path fill="#80cab3" d="M140 196L320 94l23 7 56-33 37 44 25-12 42 45 70-19 46-42 16 8 62-53 103 96v85H140Z"/>
       <path fill="#429f96" d="M0 150L253 64l45 53 25-5 45 31 66-19 45 38 63-13 90-46 36 15 95-64 37 33v133H0Z"/>
       <path fill="#176666" d="M0 154l294-33 99 48 39-5 28 10 31-18v-38l-3-4 8-22 8 22-3 4v9h9V91l-3-5 9-30 9 30-3 5v11h6V71l-4-5 11-40 11 40-4 5v29h6V88l7-20 7 20v40h8v-18l7-19 7 19v45l46 17 73-42 97-11v101H0Z"/>
       <path fill="#f6b457" d="M534 80h2v10h-2zm0 20h2v8h-2zm-19 1h2v8h-2zm39 0h2v8h-2zm-59 26h2v6h-2zm81 0h2v6h-2z"/>
       <path fill="#104448" d="M0 105l283 36 132 56 103-29 93 25 62-37 127-78v142H0Z"/>
       <path fill="#151b25" d="M407 45l14 4 12-8-11 13zm33 21 9 2 8-5-8 9zm165-27 10 2 11-6-11 11z"/>
      </svg>
      <div><div className="eyebrow">RAVEN II &nbsp; / &nbsp; GUILD REPORT</div><h1>길드 현황</h1>
      <p>평균 스펙 합계 <b>{data.members.length?Math.round(data.members.reduce((n,m)=>n+getTotalPower(m),0)/data.members.length).toLocaleString():"–"}</b></p></div>
    </div>
    <div className="cards">
      <StatCard icon={<Users />} label="총 길드원" value={`${data.members.length}명`} />
      <StatCard icon={<Swords />} label="평균 공격력" value={avg("power").toLocaleString()} />
      <StatCard icon={<Shield />} label="평균 방어력" value={avg("defense").toLocaleString()} />
      <StatCard icon={<Target />} label="평균 명중" value={avg("accuracy").toLocaleString()} />
    </div>
    <div className="grid-2 power-boards">
      <PowerBoard members={data.members} />
      <PowerBoard members={data.members} growth />
    </div>
  </div>;
}
function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="stat-card"><div className="stat-icon">{icon}</div><div><span>{label}</span><strong>{value}</strong></div></div>;
}

function powerRanking(members:Member[],growth:boolean){
  const sorted=members.map(m=>{
    const total=getTotalPower(m);
    const value=growth ? (m.previous===null ? 0 : total-m.previous) : total;
    return {m,total,value};
  }).filter(row=>!growth||row.value>0)
    .sort((a,b)=>b.value-a.value||a.m.name.localeCompare(b.m.name,"ko"));
  let rank=0;
  return sorted.map((row,i)=>{
    if(!i||row.value!==sorted[i-1].value)rank=i+1;
    return {...row,rank};
  }).filter(row=>row.rank<=5);
}

function PowerBoard({members,growth=false}:{members:Member[];growth?:boolean}){
  const rows=powerRanking(members,growth);
  return <section className="panel power-board">
    <div className="panel-title"><span>{growth?"투력 상승 순위":"현재 투력 순위"}</span><small>TOP 5</small></div>
    <p>{growth?"이전 기록보다 투력이 많이 오른 순서예요.":"공격력, 방어력, 명중을 더한 수치예요."}</p>
    {rows.length ? <div>{rows.map(({m,total,value,rank})=>
      <div className="rank" key={m.id} data-place={rank}>
        <b>{rank}위</b><span>{m.name}</span>
        <em>{growth&&<small>{m.previous?.toLocaleString()} → {total.toLocaleString()}</small>}
        {growth?"+":""}{value.toLocaleString()}</em>
      </div>)}</div> :
      <Empty text={!growth?"길드원 정보가 없습니다.":members.some(m=>m.previous!==null)?"이전 기록보다 투력이 오른 길드원이 없습니다.":"스펙시트 J열에 이전 투력을 입력하면 비교할 수 있어요."}/>}
  </section>;
}
function Empty({ text }: { text: string }) { return <div className="empty">{text}</div>; }
function PageIntro({ title, desc }: { title: string; desc: string }) { return <div className="page-head"><div><div className="eyebrow">RAVEN2 GUILD</div><h1>{title}</h1><p>{desc}</p></div></div>; }

function Members({ data, setData }: { data: AppData; setData: React.Dispatch<React.SetStateAction<AppData>> }) {
  const [q, setQ] = useState("");
  const [guild,choose]=useState("");
  const [sort,order]=useState("current");
  const pool=data.members.filter(m=>!guild||m.guild===guild);
  const scores=pool.map(getTotalPower).sort((a,b)=>b-a);
  const prior=pool.flatMap(m=>m.previous===null?[]:[m.previous]).sort((a,b)=>b-a);
  const list=pool.filter(m=>(m.name+" "+m.job).toLowerCase().includes(q.trim().toLowerCase())).sort((a,b)=>sort==="name"?a.name.localeCompare(b.name,"ko"):sort==="job"?a.job.localeCompare(b.job,"ko"):getTotalPower(b)-getTotalPower(a));
  function change(x:number|null){
    return <small className={x===null||!x?"steady":x>0?"gain":"loss"}>{x===null?"신규":x===0?"–":(x>0?"▲ ":"▼ ")+Math.abs(x)}</small>
  }
  return <div className="stack">
    <PageIntro title="스펙 순위" desc="공격력 + 방어력 + 명중 기준 · 이전 합산 대비 · 1분마다 갱신"/>
    <div className="panel">
      <div className="specTools"><strong>{guild||"전체 길드"} · {list.length}명</strong>
      <select aria-label="길드" value={guild} onChange={e=>choose(e.target.value)}><option value="">전체 길드</option>{Array.from(new Set(data.members.map(m=>m.guild))).filter(Boolean).map(x=><option key={x}>{x}</option>)}</select>
      <select aria-label="정렬" value={sort} onChange={e=>order(e.target.value)}><option value="current">순위순</option><option value="name">아이디순</option><option value="job">직업순</option></select>
      <input placeholder="아이디 또는 직업 검색" value={q} onChange={e=>setQ(e.target.value)}/></div>
      <div className="table-wrap"><table className="specRanks"><thead><tr>{["순위","아이디","합계","길드","직업","공","방","명","성의","사역마","무기","1장 전스","2장 전스"].map(x=><th key={x}>{x}</th>)}</tr></thead>
      <tbody>{list.map(m=>{
        const total=getTotalPower(m),rank=scores.indexOf(total)+1;
        const before=m.previous===null?null:prior.indexOf(m.previous)+1;
        return <tr key={m.id} data-rank={rank}>
         <td><b>{rank}위</b>{change(before===null?null:before-rank)}</td>
         <td className="strong">{m.name}</td>
         <td><b>{total.toLocaleString()}</b>{change(m.previous===null?null:total-m.previous)}</td>
         {[m.guild,m.job,m.power,m.defense,m.accuracy,...m.equipment,m.skills[0],m.skills[1]].map((v,i)=><td key={i}>{v??"–"}</td>)}
        </tr>
      })}</tbody></table></div>
      {!list.length&&<Empty text="조건에 맞는 길드원이 없습니다."/>}
    </div></div>
}

function BossRecords({ data, setData }: { data: AppData; setData: React.Dispatch<React.SetStateAction<AppData>> }) {
  const [date, setDate] = useState(new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Seoul"}));
  const [boss, setBoss] = useState("");
  const [score, setScore] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<BossRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [sortBy, setSortBy] = useState<"date" | "boss" | "score">("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const sortedRecords = [...data.records].sort((a, b) => {
    let result = 0;
    if (sortBy === "date" || sortBy === "boss") result = String(a[sortBy] || "").localeCompare(String(b[sortBy] || ""), "ko");
    else result = Number(a.score) - Number(b.score);
    return sortDir === "asc" ? result : -result;
  });

  const resetEdit = () => {
    setEditing(null);
    setDate(new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Seoul"}));
    setBoss("");
    setScore("");
    setSelected([]);
  };

  const add = async () => {
    if (!boss.trim()) return window.alert("보스명을 입력해주세요.");

    setSaving(true);
const {data:record,error}=await request("add",{date,boss:boss.trim(),score:Number(score)||0,participants:selected});
    setSaving(false);
    if (error) return window.alert(error.message);
    setData(d => ({ ...d, records: [record as BossRecord, ...d.records] }));
    setBoss(""); setScore(""); setSelected([]);
  };

  const startEdit = (r: BossRecord) => {

    setEditing(r);
    setDate(r.date);
    setBoss(r.boss);
    setScore(String(r.score));
    setSelected(r.participants || []);
  };

  const saveEdit = async () => {
    if (!editing) return;
    if (!boss.trim()) return window.alert("보스명을 입력해주세요.");
    setSaving(true);
const {data:record,error}=await request("edit",{id:editing.id,date,boss:boss.trim(),score:Number(score)||0,participants:selected});

    setSaving(false);
    if (error) return window.alert(`수정 실패: ${error.message}`);
    setData(d => ({ ...d, records: d.records.map(r => r.id === editing.id ? record as BossRecord : r) }));
    resetEdit();
  };

  const del = async (id: string) => {

    if (!window.confirm("이 기록을 삭제할까요?")) return;
const {error}=await request("delete",{id});
    if (error) return window.alert(`삭제 실패: ${error.message}`);
    setData(d => ({ ...d, records: d.records.filter(r => r.id !== id) }));
  };

  const resetAll = async () => {

    if (!window.confirm("모든 보스 참여 기록을 정말 초기화할까요?\n\n삭제한 기록은 복구할 수 없습니다.")) return;
const {error}=await request("reset");
    if (error) return window.alert(`전체 초기화 실패: ${error.message}`);
    setData(d => ({ ...d, records: [] }));
    resetEdit();
  };

  const toggle = (name: string) => setSelected(s => s.includes(name) ? s.filter(x => x !== name) : [...s, name]);

  return <div className="stack">
    <PageIntro title="보스 참여 기록" desc="보스 참여 기록을 관리합니다." />
    <div className="panel">
      <div className="panel-title"><span>참여 기록 추가</span><div className="panel-actions"><Lock size={16} /><button className="danger-outline small" onClick={resetAll}>전체 초기화</button></div></div>
      <div className="form-grid boss-form">
        <input type="date" value={date} onChange={e => setDate(e.target.value)} />
        <input placeholder="보스 이름" value={boss} onChange={e => setBoss(e.target.value)} />
        <input type="number" placeholder="보스 점수" value={score} onChange={e => setScore(e.target.value)} />
      </div>
      <div className="member-picker">{data.members.map(m => <button key={m.id} className={selected.includes(m.name) ? "selected" : ""} onClick={() => toggle(m.name)}>{m.name}</button>)}</div>
      <button className="primary" disabled={saving} onClick={add}><Plus size={16} /> {saving ? "저장 중..." : `참여 기록 저장 (${selected.length}명)`}</button>
    </div>

    <div className="panel table-panel">
      <div className="panel-title">
        <span>전체 참여 기록</span>
        <div className="sort-control">
          <ArrowUpDown size={15} />
          <select value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)} aria-label="보스 기록 정렬 기준">
            <option value="date">날짜</option>
            <option value="boss">보스 이름</option>
            <option value="score">점수</option>
          </select>
          <button className="sort-dir" onClick={() => setSortDir(d => d === "asc" ? "desc" : "asc")} title={sortDir === "asc" ? "내림차순으로 변경" : "오름차순으로 변경"}>
            {sortDir === "asc" ? "오름차순" : "내림차순"}
          </button>
        </div>
      </div>
      <div className="table-wrap"><table className="boss-table"><thead><tr><th>날짜</th><th>보스</th><th>점수</th><th>참여자</th><th>관리</th></tr></thead>
        <tbody>{sortedRecords.map(r => <tr key={r.id}>
          <td>{r.date}</td><td className="strong">{r.boss}</td><td>{r.score.toLocaleString()}</td><td data-count={"참여자 "+r.participants.length+"명"}>{r.participants.length ? r.participants.join(", ") : "-"}</td>
          <td><div className="actions"><button title="수정" onClick={() => startEdit(r)}><Pencil size={15} /></button><button title="삭제" className="danger" onClick={() => del(r.id)}><Trash2 size={15} /></button></div></td>
        </tr>)}</tbody>
      </table></div>
      {!data.records.length && <Empty text="등록된 기록이 없습니다." />}
    </div>

    {editing && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) resetEdit(); }}>
      <div className="member-edit-modal boss-edit-modal">
        <div className="modal-head"><div><div className="eyebrow">RAVEN2 BOSS RECORD</div><h3>보스 참여 기록 수정</h3></div><button className="icon-btn" onClick={resetEdit}><X size={20} /></button></div>
        <div className="edit-grid boss-edit-grid">
          <label>날짜<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
          <label>보스 이름<input value={boss} onChange={e => setBoss(e.target.value)} /></label>
          <label>보스 점수<input type="number" value={score} onChange={e => setScore(e.target.value)} /></label>
        </div>
        <div className="boss-edit-participants"><span>참여자</span><div className="member-picker">{data.members.map(m => <button key={m.id} className={selected.includes(m.name) ? "selected" : ""} onClick={() => toggle(m.name)}>{m.name}</button>)}</div></div>
        <div className="modal-actions"><button className="secondary" onClick={resetEdit}>취소</button><button className="primary" disabled={saving} onClick={saveEdit}>{saving ? "저장 중..." : "수정 저장"}</button></div>
      </div>
    </div>}
  </div>;
}

function Stats({ data }: { data: AppData }) {
  const total = data.records.length;
  const rows = data.members.map(m => ({ name: m.name, count: data.records.filter(r => r.participants.includes(m.name)).length })).sort((a, b) => b.count - a.count);
  return <div className="stack"><PageIntro title="참여율 기록" desc="길드원별 보스 참여 현황을 확인합니다." /><div className="cards"><StatCard icon={<CalendarDays />} label="전체 보스 기록" value={`${total}건`} /><StatCard icon={<Users />} label="전체 참여 횟수" value={`${data.records.reduce((a, r) => a + r.participants.length, 0)}회`} /></div><div className="panel"><div className="panel-title"><span>길드원별 참여 현황</span></div><div className="table-wrap"><table className="stats-table"><thead><tr><th>길드원</th><th>참여 횟수</th><th>참여율</th></tr></thead><tbody>{rows.map(r => <tr key={r.name}><td className="strong">{r.name}</td><td data-total={" / "+total+"회"}>{r.count}회</td><td><div className="mini-rate"><span>{total ? Math.round(r.count / total * 100) : 0}%</span><i style={{width: (total ? r.count / total * 100 : 0)+"%", "--fraction":total ? r.count/total : 0} as React.CSSProperties} /></div></td></tr>)}</tbody></table></div>{!rows.length && <Empty text="길드원을 등록하면 참여율이 표시됩니다." />}</div></div>;
}

function Ladder({ members }: { members: Member[] }) {
  const [players, setPlayers] = useState<string[]>([]);
  const [results, setResults] = useState<string[]>(["당첨", "꽝"]);
  const [out, setOut] = useState<Record<string, string> | null>(null);
  const shuffle = () => {
    if (!players.length) return window.alert("참가자를 추가해주세요.");
    if (results.length < players.length) return window.alert("결과 항목을 참가자 수만큼 추가해주세요.");
    const a = [...results].sort(() => Math.random() - 0.5);
    const m = [...players].sort(() => Math.random() - 0.5);
    const map: Record<string, string> = {};
    m.forEach((p, i) => { map[p] = a[i]; });
    setOut(map);
  };
  return <div className="stack"><PageIntro title="사다리 게임" desc="참가자를 고르고 결과 항목을 입력하세요." /><div className="grid-2"><div className="panel"><div className="panel-title"><span>참가자</span><button className="small" onClick={() => { setPlayers([]); setOut(null); }}>초기화</button></div><div className="member-picker">{members.map(m => <button key={m.id} className={players.includes(m.name) ? "selected" : ""} onClick={() => setPlayers(s => s.includes(m.name) ? s.filter(x => x !== m.name) : [...s, m.name])}>{m.name}</button>)}</div></div><div className="panel"><div className="panel-title"><span>결과 항목</span><button className="small" onClick={() => setResults([...results, "새 결과"])}><Plus size={14} /> 추가</button></div><div className="result-list">{results.map((r, i) => <input key={i} value={r} onChange={e => setResults(results.map((x, j) => j === i ? e.target.value : x))} />)}</div><button className="primary full" onClick={shuffle}>사다리 돌리기</button></div></div>{out && <div className="panel"><div className="panel-title"><span>결과</span></div><div className="result-grid">{Object.entries(out).map(([p, r]) => <div className="result-card" key={p}><strong>{p}</strong><span>{r}</span></div>)}</div></div>}</div>;
}





