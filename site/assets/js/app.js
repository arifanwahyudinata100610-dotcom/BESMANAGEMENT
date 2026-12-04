(() => {
  "use strict";
  const config = window.BES_CONFIG || {};
  const apiBase = String(config.API_BASE_URL || "").replace(/\/+$/, "");
  const apiReady = Boolean(apiBase && !apiBase.includes("YOUR-WORKER"));
  const tokenKey = "bes_admin_session";
  const state = { token: sessionStorage.getItem(tokenKey) || "", module: "santri", records: [], editingId: null, counts: {}, connected: false };

  const modules = {
    santri: { title: "Data Santri", description: "Identitas, kelas, dan informasi santri.", icon: "♙", id: "nis", fields: [
      f("nis","NIS","text",true), f("nama","Nama Lengkap","text",true), f("kelas","Kelas","select",true,["X","XI","XII"]), f("jk","Jenis Kelamin","select",true,["Laki-laki","Perempuan"]), f("status","Status","select",false,["Aktif","Tidak Aktif"]), f("no_hp","Nomor HP","tel"), f("alamat","Alamat","textarea")
    ]},
    kegiatan: { title: "Kegiatan Santri", description: "Agenda, pelaksanaan, dan penanggung jawab kegiatan.", icon: "▣", id: "id", fields: [
      f("nama_kegiatan","Nama Kegiatan","text",true), f("tanggal","Tanggal","date",true), f("lokasi","Lokasi","text"), f("penanggung_jawab","Penanggung Jawab","text"), f("anggaran","Anggaran (Rp)","number"), f("status","Status","select",false,["Perencanaan","Berjalan","Selesai","Ditunda"]), f("keterangan","Keterangan","textarea")
    ]},
    anggaran_tahunan: { title: "Anggaran Tahunan", description: "Perencanaan dan realisasi anggaran kegiatan per tahun.", icon: "▤", id: "id", fields: [
      f("tahun","Tahun","number",true), f("program","Program/Kegiatan","text",true), f("anggaran","Anggaran (Rp)","number",true), f("realisasi","Realisasi (Rp)","number"), f("keterangan","Keterangan","textarea")
    ]},
    anggaran_bulanan: { title: "Anggaran Bulanan", description: "Rincian anggaran bulanan menurut bagian dan program.", icon: "▥", id: "id", fields: [
      f("tahun","Tahun","number",true), f("bulan","Bulan","select",true,["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"]), f("bagian","Bagian","text",true), f("program","Program/Kegiatan","text",true), f("anggaran","Anggaran (Rp)","number",true), f("realisasi","Realisasi (Rp)","number"), f("keterangan","Keterangan","textarea")
    ]},
    kelalaian: { title: "Kelalaian Santri", description: "Catatan pembinaan dan tindak lanjut kedisiplinan.", icon: "⚑", id: "id", fields: [
      f("tanggal","Tanggal","date",true), f("nis","NIS","text"), f("nama","Nama Santri","text",true), f("kelas","Kelas","select",false,["X","XI","XII"]), f("jenis","Jenis Kelalaian","text",true), f("uraian","Uraian","textarea",true), f("tindakan","Tindak Lanjut","textarea"), f("status","Status","select",false,["Perlu Tindak Lanjut","Selesai"])
    ]},
    absensi: { title: "Absensi Santri", description: "Daftar kehadiran santri pada kegiatan organisasi.", icon: "✓", id: "id", fields: [
      f("tanggal","Tanggal","date",true), f("nis","NIS","text"), f("nama","Nama Santri","text",true), f("kelas","Kelas","select",false,["X","XI","XII"]), f("kegiatan","Kegiatan","text",true), f("status","Kehadiran","select",true,["Hadir","Izin","Sakit","Alpa"]), f("keterangan","Keterangan","textarea")
    ]}
  };
  function f(key,label,type,required,options){ return {key,label,type,required:Boolean(required),options:options||[]}; }
  const $ = id => document.getElementById(id);
  const money = v => "Rp " + Number(v || 0).toLocaleString("id-ID");
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const headers = () => ({ "Content-Type":"application/json", "Authorization":"Bearer " + state.token });
  function toast(message){ const el=$("toast"); el.textContent=message; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2600); }
  function setConnection(online){ state.connected=online; $("connectionDot").classList.toggle("online",online); $("connectionLabel").textContent=online?"Database terhubung":"Belum terhubung"; $("setupBanner").hidden=online; $("logoutButton").hidden=!online; $("setupDatabaseButton").hidden=!online; $("loginButton").hidden=online; }
  async function api(path,options){
    if(!apiReady) throw new Error("Alamat Cloudflare Worker belum diatur. Ikuti panduan pada README.");
    const response=await fetch(apiBase+path,{...options,headers:{...(options&&options.headers||{}),...(state.token?{"Authorization":"Bearer "+state.token}:{})}});
    const data=await response.json().catch(()=>({error:"Respons server tidak dapat dibaca."}));
    if(!response.ok) throw new Error(data.error || "Permintaan gagal ("+response.status+").");
    return data;
  }
  function showView(view){
    $("dashboardView").hidden=view!=="dashboard"; $("moduleView").hidden=view==="dashboard";
    document.querySelectorAll(".nav-link[data-view],.nav-link[data-module]").forEach(b=>b.classList.toggle("active",(view==="dashboard"&&b.dataset.view==="dashboard")||b.dataset.module===view));
    if(view==="dashboard"){ $("breadcrumbCurrent").textContent="Dashboard"; $("pageTitle").textContent="Dashboard"; $("pageDescription").textContent="Ringkasan data dan aktivitas organisasi."; renderDashboard(); }
    else { state.module=view; const m=modules[view]; $("breadcrumbCurrent").textContent=m.title; $("pageTitle").textContent=m.title; $("pageDescription").textContent=m.description; $("tableTitle").textContent=m.title; loadModule(view); }
    $("sidebar").classList.remove("open");
  }
  function renderDashboard(){
    const total=Object.values(state.counts).reduce((a,b)=>a+b,0);
    const cards=[["Total Data Santri",state.counts.santri||0,"♙","Database identitas"],["Kegiatan Tercatat",state.counts.kegiatan||0,"▣","Agenda organisasi"],["Catatan Anggaran",(state.counts.anggaran_tahunan||0)+(state.counts.anggaran_bulanan||0),"Rp","Tahunan dan bulanan"],["Absensi & Kelalaian",(state.counts.absensi||0)+(state.counts.kelalaian||0),"✓","Pencatatan kedisiplinan"]];
    $("statsGrid").innerHTML=cards.map(c=>'<div class="stat-card"><div class="stat-top"><span>'+c[0]+'</span><span class="stat-icon">'+c[2]+'</span></div><div class="stat-value">'+Number(c[1]).toLocaleString("id-ID")+'</div><div class="stat-foot">'+c[3]+'</div></div>').join("");
    $("moduleCards").innerHTML=Object.entries(modules).map(([key,m])=>'<button class="module-card" data-module="'+key+'"><span class="module-card-icon">'+m.icon+'</span><span><strong>'+m.title+'</strong><small>'+ (state.counts[key]??"—")+' data tersimpan</small></span><em>→</em></button>').join("");
  }
  async function loadDashboardCounts(){
    if(!apiReady||!state.token){ renderDashboard(); return; }
    await Promise.all(Object.keys(modules).map(async key=>{try{const r=await api("/api/data?module="+encodeURIComponent(key));state.counts[key]=r.records.length;}catch(e){state.counts[key]=0;}}));
    renderDashboard();
  }
  async function loadModule(key){
    $("tableBody").innerHTML=""; $("tableEmpty").hidden=true; $("recordCount").textContent="Memuat...";
    if(!state.token){ state.records=[]; renderTable(); return; }
    try{const result=await api("/api/data?module="+encodeURIComponent(key));state.records=result.records||[];state.counts[key]=state.records.length;renderTable();}
    catch(e){state.records=[];renderTable();toast(e.message);if(/sesi|token|login|unauthorized/i.test(e.message)){state.token="";sessionStorage.removeItem(tokenKey);setConnection(false);}}
  }
  function renderTable(){
    const m=modules[state.module], query=($("searchInput").value||"").toLowerCase();
    const filtered=state.records.filter(r=>Object.values(r).some(v=>String(v??"").toLowerCase().includes(query)));
    const columns=m.fields.slice(0,7);
    $("tableHead").innerHTML="<tr>"+columns.map(c=>"<th>"+esc(c.label.toUpperCase())+"</th>").join("")+"<th>AKSI</th></tr>";
    $("tableBody").innerHTML=filtered.map(record=>"<tr>"+columns.map(c=>"<td title='"+esc(record[c.key]??"")+"'>"+esc(c.key.includes("anggaran")||c.key==="realisasi"?money(record[c.key]):(record[c.key]??"—"))+"</td>").join("")+"<td><div class='row-actions'><button class='row-action' data-edit='"+esc(record[m.id]??"")+"' aria-label='Edit'>Edit</button><button class='row-action delete' data-delete='"+esc(record[m.id]??"")+"' aria-label='Hapus'>Hapus</button></div></td></tr>").join("");
    $("recordCount").textContent=filtered.length+" dari "+state.records.length+" data";
    $("tableEmpty").hidden=filtered.length>0;
  }
  function openRecord(record){
    const m=modules[state.module]; state.editingId=record?String(record[m.id]??""):null;
    $("formTitle").textContent=record?"Ubah "+m.title:"Tambah "+m.title; $("recordError").textContent="";
    $("formFields").innerHTML=m.fields.map(c=>{
      const value=record?.[c.key]??"";
      let control="";
      if(c.type==="select") control='<select class="field-control" name="'+c.key+'" '+(c.required?"required":"")+'><option value="">Pilih '+esc(c.label)+'</option>'+c.options.map(o=>'<option '+(String(value)===o?"selected":"")+' value="'+esc(o)+'">'+esc(o)+'</option>').join("")+'</select>';
      else if(c.type==="textarea") control='<textarea class="field-control" rows="2" name="'+c.key+'" '+(c.required?"required":"")+'>'+esc(value)+'</textarea>';
      else control='<input class="field-control" name="'+c.key+'" type="'+c.type+'" value="'+esc(value)+'" '+(c.required?"required":"")+(c.type==="number"?' min="0" step="any"':"")+'>';
      return '<label class="'+(c.type==="textarea"?"full":"")+'">'+esc(c.label)+(c.required?' <span>*</span>':"")+control+'</label>';
    }).join("");
    $("recordModal").hidden=false;
  }
  function closeRecord(){ $("recordModal").hidden=true; $("recordForm").reset(); state.editingId=null; }
  async function submitRecord(event){
    event.preventDefault(); const m=modules[state.module]; const data=Object.fromEntries(new FormData($("recordForm")).entries());
    m.fields.forEach(c=>{if(c.type==="number"&&data[c.key]!=="")data[c.key]=Number(data[c.key]);});
    if(m.id==="id"&&!state.editingId)data.id=crypto.randomUUID();
    try{
      const action=state.editingId?"update":"create";
      await api("/api/data",{method:"POST",headers:headers(),body:JSON.stringify({action,module:state.module,id:state.editingId,record:data})});
      closeRecord();toast("Data berhasil disimpan.");await loadModule(state.module);loadDashboardCounts();
    }catch(e){$("recordError").textContent=e.message;}
  }
  async function deleteRecord(id){
    if(!confirm("Hapus data ini? Tindakan ini akan menghapus baris pada Google Sheets."))return;
    try{await api("/api/data",{method:"POST",headers:headers(),body:JSON.stringify({action:"delete",module:state.module,id})});toast("Data berhasil dihapus.");await loadModule(state.module);loadDashboardCounts();}
    catch(e){toast(e.message);}
  }
  function exportCsv(){
    const m=modules[state.module], cols=m.fields; const rows=[cols.map(c=>c.label),...state.records.map(r=>cols.map(c=>r[c.key]??""))];
    const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\r\n");
    const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=state.module+"-bes.csv";a.click();URL.revokeObjectURL(url);
  }
  async function login(username,password){
    const res=await fetch(apiBase+"/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,password})});
    const data=await res.json().catch(()=>({error:"Respons server tidak valid."}));
    if(!res.ok)throw new Error(data.error||"Login gagal.");
    state.token=data.token;sessionStorage.setItem(tokenKey,state.token);$("loginModal").hidden=true;setConnection(true);await loadDashboardCounts();if($("moduleView").hidden===false)await loadModule(state.module);
  }
  function showLogin(){if(!apiReady){toast("Alamat Worker belum dikonfigurasi.");return;}$("loginModal").hidden=false;}
  function bindEvents(){
    document.addEventListener("click",e=>{
      const nav=e.target.closest("[data-module]");if(nav){const key=nav.dataset.module;if(modules[key])showView(key);}
      const dash=e.target.closest("[data-view='dashboard']");if(dash)showView("dashboard");
      const edit=e.target.closest("[data-edit]");if(edit){const m=modules[state.module];const row=state.records.find(r=>String(r[m.id])===edit.dataset.edit);if(row)openRecord(row);}
      const del=e.target.closest("[data-delete]");if(del)deleteRecord(del.dataset.delete);
    });
    $("loginButton").addEventListener("click",showLogin);
    $("addButton").addEventListener("click",()=>{if(!state.token){showLogin();return;}openRecord(null);});
    $("refreshButton").addEventListener("click",()=>loadModule(state.module));
    $("exportButton").addEventListener("click",exportCsv);
    $("searchInput").addEventListener("input",renderTable);
    $("recordForm").addEventListener("submit",submitRecord);
    $("closeRecordButton").addEventListener("click",closeRecord);$("cancelRecordButton").addEventListener("click",closeRecord);
    $("closeLoginButton").addEventListener("click",()=>$("loginModal").hidden=true);
    $("loginForm").addEventListener("submit",async e=>{e.preventDefault();$("loginError").textContent="";const data=new FormData(e.currentTarget);try{await login(data.get("username"),data.get("password"));}catch(err){$("loginError").textContent=err.message;}});
    $("setupDatabaseButton").addEventListener("click",async()=>{try{const result=await api("/api/setup",{method:"POST",headers:headers(),body:"{}"});toast("Database siap. "+result.tabs+" tab tersedia.");await loadDashboardCounts();if(!$("moduleView").hidden)await loadModule(state.module);}catch(e){toast("Gagal menyiapkan database: "+e.message);}});
    $("logoutButton").addEventListener("click",()=>{state.token="";sessionStorage.removeItem(tokenKey);setConnection(false);toast("Anda telah keluar.");showView("dashboard");});
    $("mobileMenu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
  }
  async function init(){
    $("todayLabel").textContent=new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date());
    bindEvents();renderDashboard();setConnection(false);
    if(apiReady&&state.token){
      try{await api("/api/me");setConnection(true);await loadDashboardCounts();}
      catch(e){state.token="";sessionStorage.removeItem(tokenKey);setConnection(false);}
    }
    if(!apiReady){$("setupBanner").hidden=false;}
  }
  document.addEventListener("DOMContentLoaded",init);
})();