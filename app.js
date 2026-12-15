const API = "/api";
const token = () => localStorage.getItem("stm_token") || "";
const authHeaders = () => ({ "Content-Type": "application/json", ...(token() ? { Authorization: `Bearer ${token()}` } : {}) });
const demoRoads = [
  {name:"Ring Road", area:"North corridor", status:"Low", speed:"42 km/h", lat:17.445, lng:78.385},
  {name:"Central Avenue", area:"City centre", status:"Moderate", speed:"24 km/h", lat:17.435, lng:78.475},
  {name:"Market Junction", area:"Market district", status:"Heavy", speed:"11 km/h", lat:17.405, lng:78.49},
  {name:"Airport Road", area:"Airport corridor", status:"Low", speed:"51 km/h", lat:17.24, lng:78.43}
];
let map;

function toast(message){const el=document.getElementById("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),3000)}
function message(id,text,error=false){const el=document.getElementById(id);el.textContent=text;el.classList.toggle("error",error)}
async function api(url, options={}) {
  const response=await fetch(API+url,{...options,headers:{...authHeaders(),...(options.headers||{})}});
  const data=await response.json().catch(()=>({message:"Unexpected server response."}));
  if(!response.ok) throw new Error(data.message||"Request failed");
  return data;
}
document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("mainNav").classList.toggle("open"));
document.querySelectorAll("#mainNav a").forEach(a=>a.addEventListener("click",()=>document.getElementById("mainNav").classList.remove("open")));

function renderRoads(filter=""){
 const list=document.getElementById("roadItems");
 const roads=demoRoads.filter(r=>(r.name+" "+r.area).toLowerCase().includes(filter.toLowerCase()));
 list.innerHTML=roads.map(r=>`<div class="road-item"><div><b>${r.name}</b><small>${r.area} · ${r.speed}</small></div><span class="status-badge ${r.status==="Low"?"low":r.status==="Heavy"?"high":"medium"}">${r.status}</span></div>`).join("") || "<p>No matching roads found.</p>";
}
document.getElementById("roadSearch").addEventListener("input",e=>renderRoads(e.target.value));
renderRoads();

function initMap(){
 if(!window.L)return;
 map=L.map("trafficMap").setView([17.425,78.46],11);
 L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
 demoRoads.forEach(r=>{
   const color=r.status==="Low"?"#18a875":r.status==="Heavy"?"#e64b55":"#e7a52b";
   L.circleMarker([r.lat,r.lng],{radius:9,color:"#fff",weight:2,fillColor:color,fillOpacity:1}).addTo(map).bindPopup(`<b>${r.name}</b><br>Traffic: ${r.status}<br>${r.speed}<br><small>Illustrative demo point</small>`);
 });
}
initMap();

async function loadDashboard(){
 try{
  const d=await api("/dashboard");
  document.getElementById("vehicles").textContent=Number(d.totalVehicles).toLocaleString();
  document.getElementById("activeSignals").textContent=String(d.activeSignals).padStart(2,"0");
  document.getElementById("accidents").textContent=String(d.reportedAccidents).padStart(2,"0");
 }catch(e){console.warn(e.message)}
}
async function loadSignals(){
 const grid=document.getElementById("signalsGrid");
 try{
  const signals=await api("/signals");
  if(!signals.length){grid.innerHTML="<p>No signal records yet. Run database/schema.sql.</p>";return}
  grid.innerHTML=signals.map(s=>{
   const st=s.status.toLowerCase();
   return `<article class="signal-card"><div class="traffic-light"><i class="${st==="red"?"active-red":""}"></i><i class="${st==="yellow"?"active-yellow":""}"></i><i class="${st==="green"?"active-green":""}"></i></div><div><b>${escapeHtml(s.signal_name)}</b><small>${escapeHtml(s.location)} · ${s.seconds_remaining}s remaining</small></div><span class="status-badge ${st==="green"?"low":st==="yellow"?"medium":"high"}">${s.status}</span></article>`;
  }).join("");
 }catch(e){grid.innerHTML="<p>Unable to load signals. Check backend and database setup.</p>"}
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

document.getElementById("reportForm").addEventListener("submit",async e=>{
 e.preventDefault();const f=new FormData(e.target);
 const body=Object.fromEntries(f.entries());delete body.image;
 try{const d=await api("/reports",{method:"POST",body:JSON.stringify(body)});message("reportMessage",`${d.message} Reference #${d.id}`);e.target.reset();loadDashboard()}
 catch(err){message("reportMessage",err.message,true)}
});
document.getElementById("contactForm").addEventListener("submit",async e=>{
 e.preventDefault();const body=Object.fromEntries(new FormData(e.target).entries());
 try{const d=await api("/contact",{method:"POST",body:JSON.stringify(body)});message("contactMessage",d.message);e.target.reset()}
 catch(err){message("contactMessage",err.message,true)}
});

const modal=document.getElementById("loginModal");
document.getElementById("loginOpen").addEventListener("click",()=>modal.classList.add("open"));
document.getElementById("loginClose").addEventListener("click",()=>modal.classList.remove("open"));
modal.addEventListener("click",e=>{if(e.target===modal)modal.classList.remove("open")});
document.getElementById("signalAdminLink").addEventListener("click",e=>{e.preventDefault();modal.classList.add("open")});
document.getElementById("loginForm").addEventListener("submit",async e=>{
 e.preventDefault();const body=Object.fromEntries(new FormData(e.target).entries());
 try{
  const d=await api("/auth/login",{method:"POST",body:JSON.stringify(body)});
  if(d.user.role!=="admin")throw new Error("This account is not an admin account.");
  localStorage.setItem("stm_token",d.token);message("loginMessage",`Welcome, ${d.user.name}. Admin session active.`);
  toast("Admin login successful");setTimeout(()=>{modal.classList.remove("open");loadAdminTools()},700);
 }catch(err){message("loginMessage",err.message,true)}
});

async function loadAdminTools(){
 try{
  const [signals,reports]=await Promise.all([api("/signals"),api("/reports")]);
  const grid=document.getElementById("signalsGrid");
  grid.querySelectorAll(".signal-card").forEach((card,i)=>{
   const s=signals[i];if(!s)return;
   const select=document.createElement("select");select.innerHTML=["RED","YELLOW","GREEN"].map(v=>`<option ${s.status===v?"selected":""}>${v}</option>`).join("");
   select.style.cssText="padding:6px;border:1px solid #dce4ed;border-radius:6px;font-size:10px";
   const save=document.createElement("button");save.textContent="Update";save.className="btn btn-primary";save.style.cssText="padding:7px 9px;font-size:9px;margin-left:5px";
   const controls=document.createElement("div");controls.append(select,save);card.append(controls);
   save.addEventListener("click",async()=>{try{await api(`/signals/${s.id}`,{method:"PATCH",body:JSON.stringify({status:select.value,seconds_remaining:30})});toast("Signal updated");loadSignals()}catch(e){toast(e.message)}});
  });
  const reportPanel=document.getElementById("adminReports");
  if(reportPanel)reportPanel.remove();
  const panel=document.createElement("article");panel.id="adminReports";panel.className="panel";panel.style.marginTop="18px";
  panel.innerHTML=`<div class="panel-heading"><div><h3>Submitted issue reports</h3><p>Admin-only report review</p></div><span class="status-badge low">${reports.length} reports</span></div>`+
   (reports.length?reports.map(r=>`<div class="condition-row"><div><b>#${r.id} · ${escapeHtml(r.issue_type)} — ${escapeHtml(r.location)}</b><small>${escapeHtml(r.user_name)} · ${new Date(r.created_at).toLocaleString()}<br>${escapeHtml(r.description)}</small></div><select data-report="${r.id}" class="report-status"><option ${r.status==="Open"?"selected":""}>Open</option><option ${r.status==="In Progress"?"selected":""}>In Progress</option><option ${r.status==="Resolved"?"selected":""}>Resolved</option></select></div>`).join(""):"<p class='form-subtitle'>No reports have been submitted yet.</p>");
  document.getElementById("dashboard").append(panel);
  panel.querySelectorAll(".report-status").forEach(sel=>sel.addEventListener("change",async()=>{try{await api(`/reports/${sel.dataset.report}`,{method:"PATCH",body:JSON.stringify({status:sel.value})});toast("Report status updated")}catch(e){toast(e.message)}}));
  toast("Admin tools enabled");
 }catch(e){toast(e.message)}
}
loadDashboard();loadSignals();
