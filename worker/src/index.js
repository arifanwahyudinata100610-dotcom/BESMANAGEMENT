const MODULES = {
  santri: { title: "DATA SANTRI", id: "nis", columns: [["nis","NIS"],["nama","NAMA"],["kelas","KELAS"],["jk","JENIS KELAMIN"],["status","STATUS"],["no_hp","NO HP"],["alamat","ALAMAT"]] },
  kegiatan: { title: "KEGIATAN SANTRI", id: "id", columns: [["id","ID"],["nama_kegiatan","NAMA KEGIATAN"],["tanggal","TANGGAL"],["lokasi","LOKASI"],["penanggung_jawab","PENANGGUNG JAWAB"],["anggaran","ANGGARAN"],["status","STATUS"],["keterangan","KETERANGAN"]] },
  anggaran_tahunan: { title: "ANGGARAN KEGIATAN SANTRI PERTAHUN", id: "id", columns: [["id","ID"],["tahun","TAHUN"],["program","PROGRAM"],["anggaran","ANGGARAN"],["realisasi","REALISASI"],["keterangan","KETERANGAN"]] },
  anggaran_bulanan: { title: "ANGGARAN KEGIATAN SANTRI PERBULAN", id: "id", columns: [["id","ID"],["tahun","TAHUN"],["bulan","BULAN"],["bagian","BAGIAN"],["program","PROGRAM"],["anggaran","ANGGARAN"],["realisasi","REALISASI"],["keterangan","KETERANGAN"]] },
  kelalaian: { title: "KELALAIAN SANTRI", id: "id", columns: [["id","ID"],["tanggal","TANGGAL"],["nis","NIS"],["nama","NAMA"],["kelas","KELAS"],["jenis","JENIS KELALAIAN"],["uraian","URAIAN"],["tindakan","TINDAK LANJUT"],["status","STATUS"]] },
  absensi: { title: "ABSEN SANTRI", id: "id", columns: [["id","ID"],["tanggal","TANGGAL"],["nis","NIS"],["nama","NAMA"],["kelas","KELAS"],["kegiatan","KEGIATAN"],["status","KEHADIRAN"],["keterangan","KETERANGAN"]] }
};

const encoder = new TextEncoder();
let cachedGoogleToken = "";
let cachedGoogleTokenExpiry = 0;

function json(data, status, cors) {
  return new Response(JSON.stringify(data), { status: status || 200, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors } });
}
function b64url(input) {
  const bytes = typeof input === "string" ? encoder.encode(input) : input;
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
function fromB64url(value) {
  const padded = value.replace(/-/g,"+").replace(/_/g,"/") + "===".slice((value.length + 3) % 4);
  return atob(padded);
}
function constantTimeEqual(a,b) {
  a=String(a||""); b=String(b||"");
  let diff=a.length^b.length;
  const n=Math.max(a.length,b.length);
  for(let i=0;i<n;i++) diff |= (a.charCodeAt(i)||0) ^ (b.charCodeAt(i)||0);
  return diff===0;
}
async function hmac(value, secret) {
  const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC",key,encoder.encode(value))));
}
async function issueSession(env, username) {
  const payload=b64url(JSON.stringify({sub:username,exp:Math.floor(Date.now()/1000)+43200}));
  return payload+"."+await hmac(payload,env.SESSION_SECRET);
}
async function verifySession(request, env) {
  const auth=request.headers.get("Authorization")||"";
  const token=auth.startsWith("Bearer ")?auth.slice(7):"";
  const parts=token.split(".");
  if(parts.length!==2||!env.SESSION_SECRET)return false;
  const expected=await hmac(parts[0],env.SESSION_SECRET);
  if(!constantTimeEqual(parts[1],expected))return false;
  try { const payload=JSON.parse(fromB64url(parts[0])); return Boolean(payload.sub&&payload.exp>Date.now()/1000&&payload.sub===env.ADMIN_USERNAME); }
  catch { return false; }
}
function corsHeaders(request, env) {
  const origin=request.headers.get("Origin")||"";
  const allowed=env.CORS_ORIGIN||"";
  return origin&&origin===allowed?{"Access-Control-Allow-Origin":origin,"Vary":"Origin","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Authorization,Content-Type"}:{};
}
function pemBytes(pem) {
  const clean=pem.replace(/-----BEGIN PRIVATE KEY-----/g,"").replace(/-----END PRIVATE KEY-----/g,"").replace(/\s/g,"");
  const binary=atob(clean);const bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  return bytes;
}
async function googleAccessToken(env) {
  if(cachedGoogleToken&&cachedGoogleTokenExpiry>Date.now()+60000)return cachedGoogleToken;
  if(!env.GOOGLE_SERVICE_ACCOUNT_JSON)throw new Error("Secret GOOGLE_SERVICE_ACCOUNT_JSON belum disetel.");
  let account;
  try{account=JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON);}catch{throw new Error("Isi GOOGLE_SERVICE_ACCOUNT_JSON bukan JSON service account yang valid.");}
  const now=Math.floor(Date.now()/1000);
  const head=b64url(JSON.stringify({alg:"RS256",typ:"JWT"}));
  const claim=b64url(JSON.stringify({iss:account.client_email,scope:"https://www.googleapis.com/auth/spreadsheets",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600}));
  const unsigned=head+"."+claim;
  const key=await crypto.subtle.importKey("pkcs8",pemBytes(account.private_key),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
  const signature=new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,encoder.encode(unsigned)));
  const assertion=unsigned+"."+b64url(signature);
  const response=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})});
  const data=await response.json();
  if(!response.ok)throw new Error("Google OAuth gagal: "+(data.error_description||data.error||response.status));
  cachedGoogleToken=data.access_token;cachedGoogleTokenExpiry=Date.now()+Number(data.expires_in||3600)*1000;
  return cachedGoogleToken;
}
async function googleRequest(env,path,options) {
  if(!env.GOOGLE_SHEET_ID)throw new Error("Secret GOOGLE_SHEET_ID belum disetel.");
  const token=await googleAccessToken(env);
  const response=await fetch("https://sheets.googleapis.com/v4/spreadsheets/"+encodeURIComponent(env.GOOGLE_SHEET_ID)+path,{...options,headers:{Authorization:"Bearer "+token,"Content-Type":"application/json",...(options&&options.headers||{})}});
  const text=await response.text();let data={};
  try{data=text?JSON.parse(text):{};}catch{data={};}
  if(!response.ok)throw new Error("Google Sheets API: "+(data.error&&data.error.message||response.status));
  return data;
}
async function spreadsheetSheets(env) {
  const data=await googleRequest(env,"?fields=sheets.properties(sheetId,title)",{method:"GET"});
  return data.sheets||[];
}
async function setupSheets(env) {
  let sheets=await spreadsheetSheets(env);
  const existing=new Set(sheets.map(s=>s.properties.title));
  const missing=Object.values(MODULES).filter(m=>!existing.has(m.title));
  if(missing.length){
    await googleRequest(env,":batchUpdate",{method:"POST",body:JSON.stringify({requests:missing.map(m=>({addSheet:{properties:{title:m.title}}}))})});
    sheets=await spreadsheetSheets(env);
  }
  const ids=new Map(sheets.map(s=>[s.properties.title,s.properties.sheetId]));
  for(const module of Object.values(MODULES)){
    const headerRange=encodeURIComponent("'"+module.title+"'!A1");
    await googleRequest(env,"/values/"+headerRange+"?valueInputOption=RAW",{method:"PUT",body:JSON.stringify({range:"'"+module.title+"'!A1",majorDimension:"ROWS",values:[module.columns.map(c=>c[1])]})});
  }
  return {created:missing.map(m=>m.title),tabs:Object.keys(ids).length};
}
async function readRecords(env,module) {
  const range=encodeURIComponent("'"+module.title+"'!A:Z");
  const data=await googleRequest(env,"/values/"+range,{method:"GET"});
  const rows=data.values||[];
  return rows.slice(1).map(row=>{
    const record={};
    module.columns.forEach((column,index)=>{record[column[0]]=row[index]??"";});
    return record;
  }).filter(record=>Object.values(record).some(v=>String(v)!==""));
}
function sheetRow(module,record) {
  return module.columns.map(column=>record[column[0]]??"");
}
async function sheetIdFor(env,title) {
  const sheets=await spreadsheetSheets(env);
  const found=sheets.find(s=>s.properties.title===title);
  if(!found)throw new Error("Tab Google Sheets tidak ditemukan: "+title+". Jalankan setup database terlebih dahulu.");
  return found.properties.sheetId;
}
async function writeRecord(env,module,record) {
  const all=await readRecords(env,module);const id=String(record[module.id]??"");
  if(!id)throw new Error("Kolom identitas "+module.id+" wajib diisi.");
  const duplicate=all.find(r=>String(r[module.id])===id);
  if(duplicate)throw new Error("ID data sudah digunakan. Periksa kembali NIS atau ID.");
  const range=encodeURIComponent("'"+module.title+"'!A:Z");
  await googleRequest(env,"/values/"+range+":append?valueInputOption=RAW&insertDataOption=INSERT_ROWS",{method:"POST",body:JSON.stringify({majorDimension:"ROWS",values:[sheetRow(module,record)]})});
}
async function updateRecord(env,module,id,record) {
  const all=await readRecords(env,module);const index=all.findIndex(r=>String(r[module.id])===String(id));
  if(index<0)throw new Error("Data yang akan diubah tidak ditemukan.");
  record[module.id]=id;
  const rowNumber=index+2;const lastColumn=String.fromCharCode(64+module.columns.length);
  const range=encodeURIComponent("'"+module.title+"'!A"+rowNumber+":"+lastColumn+rowNumber);
  await googleRequest(env,"/values/"+range+"?valueInputOption=RAW",{method:"PUT",body:JSON.stringify({majorDimension:"ROWS",values:[sheetRow(module,record)]})});
}
async function deleteRecord(env,module,id) {
  const all=await readRecords(env,module);const index=all.findIndex(r=>String(r[module.id])===String(id));
  if(index<0)throw new Error("Data yang akan dihapus tidak ditemukan.");
  const sheetId=await sheetIdFor(env,module.title);
  const rowIndex=index+1;
  await googleRequest(env,":batchUpdate",{method:"POST",body:JSON.stringify({requests:[{deleteDimension:{range:{sheetId,dimension:"ROWS",startIndex:rowIndex,endIndex:rowIndex+1}}}]})});
}
async function handle(request,env) {
  const cors=corsHeaders(request,env);
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers:{...cors,"Access-Control-Max-Age":"86400"}});
  const url=new URL(request.url);const path=url.pathname;
  if(path==="/api/health"&&request.method==="GET")return json({ok:true,service:"BES Management API",database:"Google Sheets",configured:Boolean(env.GOOGLE_SHEET_ID&&env.GOOGLE_SERVICE_ACCOUNT_JSON)},200,cors);
  if(path==="/api/login"&&request.method==="POST"){
    if(!env.ADMIN_USERNAME||!env.ADMIN_PASSWORD||!env.SESSION_SECRET)return json({error:"Akun administrator belum dikonfigurasi di Cloudflare Worker."},503,cors);
    if(!env.GOOGLE_SHEET_ID||!env.GOOGLE_SERVICE_ACCOUNT_JSON)return json({error:"Database Google Sheets belum dikonfigurasi di Cloudflare Worker."},503,cors);
    try{await spreadsheetSheets(env);}catch(e){return json({error:"Koneksi Google Sheets belum siap: "+e.message},503,cors);}
    let body;try{body=await request.json();}catch{return json({error:"Format permintaan tidak valid."},400,cors);}
    if(!constantTimeEqual(body.username,env.ADMIN_USERNAME)||!constantTimeEqual(body.password,env.ADMIN_PASSWORD))return json({error:"Nama pengguna atau kata sandi salah."},401,cors);
    return json({ok:true,token:await issueSession(env,env.ADMIN_USERNAME),expiresIn:43200},200,cors);
  }
  if(!await verifySession(request,env))return json({error:"Sesi tidak valid atau sudah berakhir. Silakan masuk kembali."},401,cors);
  if(path==="/api/me"&&request.method==="GET")return json({ok:true,user:env.ADMIN_USERNAME},200,cors);
  if(path==="/api/setup"&&request.method==="POST"){
    try{return json({ok:true,...await setupSheets(env)},200,cors);}catch(e){return json({error:e.message},500,cors);}
  }
  if(path==="/api/data"&&request.method==="GET"){
    const key=url.searchParams.get("module");const module=MODULES[key];
    if(!module)return json({error:"Modul tidak dikenal."},400,cors);
    try{return json({ok:true,records:await readRecords(env,module)},200,cors);}catch(e){return json({error:e.message},500,cors);}
  }
  if(path==="/api/data"&&request.method==="POST"){
    let body;try{body=await request.json();}catch{return json({error:"Format permintaan tidak valid."},400,cors);}
    const module=MODULES[body.module];if(!module)return json({error:"Modul tidak dikenal."},400,cors);
    try{
      if(body.action==="create"){await writeRecord(env,module,body.record||{});return json({ok:true,message:"Data ditambahkan."},201,cors);}
      if(body.action==="update"){await updateRecord(env,module,body.id,body.record||{});return json({ok:true,message:"Data diperbarui."},200,cors);}
      if(body.action==="delete"){await deleteRecord(env,module,body.id);return json({ok:true,message:"Data dihapus."},200,cors);}
      return json({error:"Aksi tidak dikenal."},400,cors);
    }catch(e){return json({error:e.message},500,cors);}
  }
  return json({error:"Endpoint tidak ditemukan."},404,cors);
}
export default { fetch: (request,env) => handle(request,env).catch(error => json({error:error.message||"Terjadi kesalahan server."},500,corsHeaders(request,env))) };