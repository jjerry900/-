"use client";

import { useEffect, useState } from "react";
import { LayoutDashboard, Users, Swords, CalendarDays, Dices, Menu, X, Plus, Trash2, Search, Pencil, Shield, Target, RefreshCw, Lock, ArrowUpDown } from "lucide-react";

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
] as const;
type MenuKey = typeof menus[number]["key"];

async function request(action:string,row:Partial<BossRecord>={}){
 const password=action==="read"?undefined:prompt("관리자 비밀번호");
 if(password===null)return {error:{message:"취소했습니다."},data:null};
 try{
 const res=await fetch("/api/guild",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,row,password,access:sessionStorage.getItem("guild")})});
 const result=await res.json();
 if(res.status===401) sessionStorage.removeItem("guild");
 return result.error?{error:{message:result.error},data:null}:{error:null,data:action==="read"?result:result.data};
 }catch{return {error:{message:"연결 실패. 새로고침해 주세요."},data:null}}
}

export default function GuildManager() {
  const [active, setActive] = useState<MenuKey>("dashboard");
  const [sidebar, setSidebar] = useState(true);
  const [data, setData] = useState<AppData>({ members: [], records: [] });
  const [loading, setLoading] = useState(true);

  const [access,setAccess]=useState("");
  const [ready,setReady]=useState(false);
  const [issue,setIssue]=useState("");
  const load=async()=>{
    if(!ready)setLoading(true);
    const result=await request("read");
    setLoading(false);
    if(result.error){setIssue(result.error.message);return;}
    setIssue("");setReady(true);setData(result.data);
  };
  useEffect(()=>{if(sessionStorage.getItem("guild"))void load();else setLoading(false)},[]);
  useEffect(()=>{
    if(!ready||active!=="members")return;
    const timer=setInterval(()=>{if(!document.hidden)void load()},60000);
    return ()=>clearInterval(timer);
  },[ready,active]);
  if(!ready)return <main className="main"><form className="panel" onSubmit={e=>{e.preventDefault();sessionStorage.setItem("guild",access);setAccess("");void load()}}>
    <h2>RAVEN2 길드 관리</h2><p>{issue}</p><input type="password" required placeholder="길드 비밀번호" value={access} onChange={e=>setAccess(e.target.value)}/>
    <button className="primary" disabled={loading}>{loading?"연결 중":"입장"}</button></form></main>;



  const title = menus.find((m) => m.key === active)?.label || "대시보드";

  return (
    <div className="app">
      <aside className={`sidebar ${sidebar ? "open" : "closed"}`}>
        <div className="brand">
          <div className="brand-mark">🏰</div>
          <div><strong>레이븐2</strong><span>길드 관리 시스템</span></div>
          <button className="icon-btn mobile-only" onClick={() => setSidebar(false)}><X size={20} /></button>
        </div>
        <nav>
          {menus.map(({ key, label, icon: Icon }) => (
            <button key={key} className={`nav-item ${active === key ? "active" : ""}`} onClick={() => { setActive(key); if (window.innerWidth <= 900) setSidebar(false); }}>
              <Icon size={19} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="side-foot">RAVEN2 GUILD MANAGER</div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="icon-btn menu-toggle" onClick={() => setSidebar(!sidebar)}><Menu size={21} /></button>
          <div><div className="crumb">RAVEN2 / {title}</div><h1>{title}</h1></div>
          <button className="refresh" onClick={load} title="새로고침"><RefreshCw size={17} /></button>
        </header>
        <section className="content">{issue && <p role="alert">{issue}</p>}
          {loading ? <div className="loading-page">데이터 불러오는 중...</div> : <>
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
  const total = data.records.reduce((sum, r) => sum + r.participants.length, 0);
  return <div className="stack">
    <PageIntro title="🌸 길드 대시보드" desc="모든 길드원이 공유하는 Google Sheets 기반 길드 현황입니다." />
    <div className="cards">
      <StatCard icon={<Users />} label="총 길드원" value={`${data.members.length}명`} />
      <StatCard icon={<Swords />} label="평균 공격력" value={avg("power").toLocaleString()} />
      <StatCard icon={<Shield />} label="평균 방어력" value={avg("defense").toLocaleString()} />
      <StatCard icon={<Target />} label="평균 명중" value={avg("accuracy").toLocaleString()} />
    </div>
    <div className="grid-2">
      <div className="panel"><div className="panel-title"><span>⚔️ 최근 보스 기록</span><span className="muted">총 {data.records.length}건</span></div>
        {data.records.length ? <div className="table-wrap"><table className="dashboard-table"><thead><tr><th>날짜</th><th>보스</th><th>참여</th></tr></thead><tbody>{data.records.slice(0, 7).map(r => <tr key={r.id}><td>{r.date}</td><td className="strong">{r.boss}</td><td>{r.participants.length}명</td></tr>)}</tbody></table></div> : <Empty text="등록된 보스 기록이 없습니다." />}
      </div>
      <div className="panel"><div className="panel-title"><span>📊 전체 참여 현황</span><b>{total}회</b></div><TopMembers data={data} /></div>
    </div>
  </div>;
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="stat-card"><div className="stat-icon">{icon}</div><div><span>{label}</span><strong>{value}</strong></div></div>;
}

function TopMembers({ data }: { data: AppData }) {
  const counts: Record<string, number> = {};
  data.records.forEach(r => r.participants.forEach(p => { counts[p] = (counts[p] || 0) + 1; }));
  const rows = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return rows.length ? <div className="rank-list">{rows.map(([name, count], i) => <div className="rank" key={name}><b>{i + 1}</b><span>{name}</span><em>{count}회</em></div>)}</div> : <Empty text="아직 참여 데이터가 없습니다." />;
}

function Empty({ text }: { text: string }) { return <div className="empty">{text}</div>; }
function PageIntro({ title, desc }: { title: string; desc: string }) { return <div className="page-head"><div><div className="eyebrow">RAVEN2 GUILD</div><h2>{title}</h2><p>{desc}</p></div></div>; }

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
        return <tr key={m.id}>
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
    <PageIntro title="⚔️ 보스 참여 기록" desc="보스 참여 기록을 관리합니다." />
    <div className="panel">
      <div className="panel-title"><span>➕ 참여 기록 추가</span><div className="panel-actions"><Lock size={16} /><button className="danger-outline small" onClick={resetAll}>전체 초기화</button></div></div>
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
        <span>📋 전체 참여 기록</span>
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
          <td>{r.date}</td><td className="strong">{r.boss}</td><td>{r.score.toLocaleString()}</td><td>{r.participants.length ? r.participants.join(", ") : "-"}</td>
          <td><div className="actions"><button title="수정" onClick={() => startEdit(r)}><Pencil size={15} /></button><button title="삭제" className="danger" onClick={() => del(r.id)}><Trash2 size={15} /></button></div></td>
        </tr>)}</tbody>
      </table></div>
      {!data.records.length && <Empty text="등록된 기록이 없습니다." />}
    </div>

    {editing && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) resetEdit(); }}>
      <div className="member-edit-modal boss-edit-modal">
        <div className="modal-head"><div><div className="eyebrow">RAVEN2 BOSS RECORD</div><h3>✏️ 보스 참여 기록 수정</h3></div><button className="icon-btn" onClick={resetEdit}><X size={20} /></button></div>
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
  return <div className="stack"><PageIntro title="📅 참여율 기록" desc="길드원별 보스 참여 현황을 확인합니다." /><div className="cards"><StatCard icon={<CalendarDays />} label="전체 보스 기록" value={`${total}건`} /><StatCard icon={<Users />} label="전체 참여 횟수" value={`${data.records.reduce((a, r) => a + r.participants.length, 0)}회`} /></div><div className="panel"><div className="panel-title"><span>길드원별 참여 현황</span></div><div className="table-wrap"><table className="stats-table"><thead><tr><th>길드원</th><th>참여 횟수</th><th>참여율</th></tr></thead><tbody>{rows.map(r => <tr key={r.name}><td className="strong">{r.name}</td><td>{r.count}회</td><td><div className="mini-rate"><span>{total ? Math.round(r.count / total * 100) : 0}%</span><i style={{ width: `${total ? Math.min(100, r.count / total * 100) : 0}%` }} /></div></td></tr>)}</tbody></table></div>{!rows.length && <Empty text="길드원을 등록하면 참여율이 표시됩니다." />}</div></div>;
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
  return <div className="stack"><PageIntro title="🎲 사다리 게임" desc="사다리 게임은 관리자 비밀번호 없이 누구나 사용할 수 있습니다." /><div className="grid-2"><div className="panel"><div className="panel-title"><span>참가자</span><button className="small" onClick={() => { setPlayers([]); setOut(null); }}>초기화</button></div><div className="member-picker">{members.map(m => <button key={m.id} className={players.includes(m.name) ? "selected" : ""} onClick={() => setPlayers(s => s.includes(m.name) ? s.filter(x => x !== m.name) : [...s, m.name])}>{m.name}</button>)}</div></div><div className="panel"><div className="panel-title"><span>결과 항목</span><button className="small" onClick={() => setResults([...results, "새 결과"])}><Plus size={14} /> 추가</button></div><div className="result-list">{results.map((r, i) => <input key={i} value={r} onChange={e => setResults(results.map((x, j) => j === i ? e.target.value : x))} />)}</div><button className="primary full" onClick={shuffle}>🎲 사다리 돌리기</button></div></div>{out && <div className="panel"><div className="panel-title"><span>🎉 결과</span></div><div className="result-grid">{Object.entries(out).map(([p, r]) => <div className="result-card" key={p}><strong>{p}</strong><span>{r}</span></div>)}</div></div>}</div>;
}
