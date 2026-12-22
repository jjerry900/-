import { NextResponse } from "next/server";
export async function POST(req:Request){
 const {SHEET_URL:url,SHEET_KEY:key,ADMIN_PASSWORD:admin,GUILD_PASSWORD:viewer}=process.env;
 const fail=(error:string,status=400)=>NextResponse.json({error},{status});
 if(!url||!key||!viewer||!admin||viewer===admin) return fail("서버 환경변수 4개와 비밀번호 구분을 확인하세요.",503);
 try{
  const {action,row,password,access}=await req.json();
  if(access!==viewer)return fail("길드 비밀번호를 확인하세요.",401);
  if(action!=="read"&&password!==admin)return fail("관리자 비밀번호가 틀렸습니다.",403);
  const res=await fetch(url,{method:"POST",body:JSON.stringify({key,action,row}),cache:"no-store",signal:AbortSignal.timeout(25000)});
  return NextResponse.json(await res.json());
 }catch{return fail("Apps Script 배포 주소와 접근 권한을 확인하세요.",502)}
}