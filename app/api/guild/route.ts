import { NextResponse } from "next/server";
export async function POST(req:Request){
 const {SHEET_URL:url,SHEET_KEY:key,ADMIN_PASSWORD:admin}=process.env;
 const fail=(error:string,status=400)=>NextResponse.json({error},{status});
 if(!url||!key)return fail("SHEET_URL 및 SHEET_KEY 설정을 확인하세요.",503);
 try{
  const {action,row,password}=await req.json();
  const publicAction=["read","memoRead","memoAppend","memoDelete","memoEdit"].includes(action);
  if(action==="memoEdit"&&(
    typeof row?.id!=="string"||!/^[a-f0-9-]{36}$/.test(row.id)||
    typeof row.text!=="string"||!row.text.trim()||row.text.length>2000||
    typeof row.original!=="string"||row.original.length>2000
  ))return fail("수정 내용을 확인하세요.");
  if(action==="memoDelete"&&(typeof row?.id!=="string"||!/^[a-f0-9-]{36}$/.test(row.id)))return fail("삭제할 메모를 확인하세요.");
  if(action==="memoAppend" && (
    typeof row?.author!=="string" || !row.author.trim() || row.author.length>256 ||
    typeof row.text!=="string" || !row.text.trim() || row.text.length>2000 ||
    typeof row.id!=="string" || !/^[a-f0-9-]{36}$/.test(row.id)
  )) return fail("길드원 선택과 메모 내용을 확인하세요.");
  if(!publicAction&&!admin)return fail("ADMIN_PASSWORD 설정이 필요합니다.",503);
  if(!publicAction&&password!==admin)return fail("관리자 비밀번호가 틀렸습니다.",403);
  const res=await fetch(url,{method:"POST",body:JSON.stringify({key,action,row}),cache:"no-store",signal:AbortSignal.timeout(25000)});
  return NextResponse.json(await res.json());
 }catch{return fail("Apps Script 배포 주소와 접근 권한을 확인하세요.",502)}
}



