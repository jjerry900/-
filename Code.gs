const BOOK='1DhdyynPEUJxkQXYvaFEvYLUoWoKm6BO-O2iGW3urJFI';
const HEAD=['ID','날짜','보스','점수','참여자 JSON'];
function reply(x){
 return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
}
const gear=['성의','사역마','무기'];
function setupSpecs(){
 const sh=SpreadsheetApp.openById(BOOK).getSheetByName('스펙시트');
 const titles=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
 if(titles[11]!=='전스'||titles[4]!=='이름') throw Error('E열 이름과 L열 전스를 확인하세요.');
 function rule(items){return SpreadsheetApp.newDataValidation().requireValueInList(items,true).setAllowInvalid(false).build()}
 const stages=rule(Array.from({length:11},(_,i)=>String(i)));
 for(const key of gear){
  let col=titles.indexOf(key)+1;
  if(!col){
   col=sh.getLastColumn()+1;
   if(col>sh.getMaxColumns())sh.insertColumnAfter(col-1);
   sh.getRange(1,col).setValue(key);
  }
  sh.getRange(2,col,sh.getMaxRows()-1,1).setDataValidation(stages);
 }
 sh.getRange(2,12,sh.getMaxRows()-1,1).setDataValidation(rule(['O / O','O / X','X / O','X / X']));
}
function members(sheet){
 const rows=sheet.getRange(1,1,Math.max(1,sheet.getLastRow()),sheet.getLastColumn()).getValues();
 const titles=rows[0];
 if(rows.shift().slice(3,8).join()!=='직업,이름,공격력,방어력,명중') throw Error('스펙시트 D~H 열을 확인하세요.');
 const names=new Set();
 const num=x=>Number(String(x).replace(/,/g,''))||0;
 return rows.filter(r=>String(r[4]).trim()).map(r=>{
  const name=String(r[4]).trim();
  if(names.has(name)) throw Error('스펙시트에 중복 이름이 있습니다. '+name);
  names.add(name);
  const equipment=gear.map(k=>{
   const v=r[titles.indexOf(k)];
   return /^(10|[0-9])$/.test(String(v))?Number(v):null;
  });
  const skills=String(r[11]||'').toUpperCase().replace(/\s/g,'').split('/').map(x=>['O','○','◯','ㅇ'].includes(x)?'유':['X','×','✕'].includes(x)?'무':'–');
  return {equipment,skills,id:name,name,guild:String(r[1]),job:String(r[3]),power:num(r[5]),defense:num(r[6]),accuracy:num(r[7]),current:r[8]===''?null:num(r[8]),previous:String(r[9]).trim()!==''&&Number.isFinite(Number(String(r[9]).replace(/,/g,'')))?num(r[9]):null};
 });
}
function doPost(e){
 const lock=LockService.getScriptLock();
 try{
  const {key,action,row}=JSON.parse(e.postData.contents);
  if(!key||key!==PropertiesService.getScriptProperties().getProperty('SHEET_KEY')) return reply({error:'연결 키를 확인하세요.'});
  lock.waitLock(10000);
  const book=SpreadsheetApp.openById(BOOK);
  if(action==='memoRead'||action==='memoAppend'||action==='memoDelete'||action==='memoEdit') return memo(book,action,row);
  let tab=book.getSheetByName('RAVEN2_보스기록');
  if(!tab&&action==='add'){
   tab=book.insertSheet('RAVEN2_보스기록');
   tab.appendRow(HEAD);
  }
  const values=tab?tab.getDataRange().getValues():[];
  if(tab&&values.shift().join()!==HEAD.join()) return reply({error:'보스 기록 열 구성이 다릅니다.'});
  if(action==='read'){
   const records=values.filter(r=>r[0]).map(([id,date,boss,score,p])=>({id,date:date instanceof Date?Utilities.formatDate(date,'Asia/Seoul','yyyy-MM-dd'):String(date),boss,score,participants:JSON.parse(p)}));
   return reply({members:members(book.getSheetByName('스펙시트')),records:records.sort((a,b)=>b.date.localeCompare(a.date))});
  }
  if(action==='reset'){
   if(values.length) tab.getRange(2,1,values.length,5).clearContent();
   return reply({ok:true});
  }
  const index=values.findIndex(r=>r[0]===row.id);
  if(action!=='add'&&index<0) return reply({error:'새로고침 후 다시 시도하세요.'});
  if(action==='delete'){tab.deleteRow(index+2);return reply({ok:true});}
  if(!['add','edit'].includes(action)||!row.boss||/^[=+@-]/.test(row.boss)||!/^\d{4}-\d\d-\d\d$/.test(row.date)||!Array.isArray(row.participants)||!Number.isFinite(row.score)) return reply({error:'기록 입력값을 확인하세요.'});
  const id=action==='add'?Utilities.getUuid():row.id;
  const n=action==='add'?tab.getLastRow()+1:index+2;
  if(n>tab.getMaxRows())tab.insertRowAfter(n-1);
  tab.getRange(n,2).setNumberFormat('@');
  tab.getRange(n,1,1,5).setValues([[id,row.date,row.boss,row.score,JSON.stringify(row.participants)]]);
  return reply({data:{...row,id}});
 }catch(err){return reply({error:'시트 처리 실패. '+err.message});}
 finally{if(lock.hasLock()){SpreadsheetApp.flush();lock.releaseLock();}}
}
function memo(book,action,row){
 const name='RAVEN2_메모장';
 const header=['ID','작성 시각','닉네임','내용'];
 let sheet=book.getSheetByName(name);
 if(!sheet){
   if(action==='memoEdit')return reply({error:'메모가 삭제되었습니다.'});
   if(action!=='memoAppend')return reply({lines:[]});
   sheet=book.insertSheet(name);
   sheet.appendRow(header);
   sheet.setFrozenRows(1);
 }
 const rows=sheet.getDataRange().getValues();
 const titles=rows.shift().join();
 if(titles!==header.join()&&titles!==header.concat('수정 시각').join())return reply({error:'메모장 열 구성을 확인하세요.'});
 if(action==='memoEdit'){
   if(!row||typeof row.id!=='string'||!/^[a-f0-9-]{36}$/.test(row.id)||typeof row.text!=='string'||!row.text.trim()||row.text.length>2000)
     return reply({error:'수정 내용을 확인하세요.'});
   const index=rows.findIndex(r=>r[0]===row.id);
   if(index<0)return reply({error:'이미 삭제된 메모입니다.'});
   const r=rows[index];
   if(String(r[3])!==row.original||String(r[4]||'')!==(row.version||'')){
     return reply({error:'다른 사람이 먼저 수정했습니다. 내용을 복사해 두고 취소한 뒤 최신 메모를 확인하세요.'});
   }
   if(titles===header.join())sheet.getRange(1,5).setValue('수정 시각');
   const stamp=new Date().toISOString();
   r[3]=row.text.trim();
   r[4]=stamp;
   sheet.getRange(index+2,4,1,2).setNumberFormat('@').setValues([["'"+r[3],stamp]]);
 }
 if(action==='memoDelete'){
   if(!row||typeof row.id!=='string'||!/^[a-f0-9-]{36}$/.test(row.id))return reply({error:'삭제할 메모를 확인하세요.'});
   const index=rows.findIndex(r=>r[0]===row.id);
   if(index!==-1){
     sheet.deleteRow(index+2);
     rows.splice(index,1);
   }
 }
 const lines=rows.filter(r=>r[0]).map(([id,time,author,text,edited])=>({id,time,author:String(author),text:String(text),edited:String(edited||"")} ));
 if(action==='memoAppend'&&!lines.some(line=>line.id===row.id)){
   const author=row.author.trim(),text=row.text.trim();
   if(!author||author.length>256||!text||text.length>2000||!/^[a-f0-9-]{36}$/.test(row.id))
     return reply({error:'입력 내용을 확인하세요.'});
   if(!members(book.getSheetByName('스펙시트')).some(m=>m.name===author))
     return reply({error:'현재 길드원 명단에 없는 이름입니다. 상단 새로고침 후 다시 선택하세요.'});
   const time=new Date().toISOString();
   const n=sheet.getLastRow()+1;
   if(n>sheet.getMaxRows())sheet.insertRowAfter(n-1);
   // Force literal text even when a memo starts with a formula.
   sheet.getRange(n,1,1,4).setNumberFormat('@').setValues([[row.id,time,"'"+author,"'"+text]]);
   lines.push({id:row.id,time,author,text});
 }
 return reply({lines});
}



