const APP_SOURCE="./app.js?v=20261228-capodanno-bianco";

function enableIdleCursor(){
 const page=document.documentElement;
 let timer,lastX,lastY;
 function hideWhenIdle(){
  clearTimeout(timer);
  timer=setTimeout(()=>{
   page.classList.add("dashboard-cursor-idle");
  },3500);
 }
 function showCursor(){
  page.classList.remove("dashboard-cursor-idle");
  hideWhenIdle();
 }
 document.addEventListener(window.PointerEvent?"pointermove":"mousemove",event=>{
  if(event.clientX===lastX&&event.clientY===lastY)return;
  lastX=event.clientX;
  lastY=event.clientY;
  showCursor();
 },{passive:true,capture:true});
 document.addEventListener("keydown",event=>{if(event.key==="Tab")showCursor()});
 hideWhenIdle();
}

async function openDashboard(){
 try{
  await import(APP_SOURCE);
  enableIdleCursor();
 }catch{
  document.getElementById("root").innerHTML='<div class="auth-screen"><div class="auth-card"><h1>Caricamento non riuscito</h1><p>Ricarica la pagina per riprovare.</p><button class="auth-submit" type="button" id="auth-reload">Ricarica</button></div></div>';
  document.getElementById("auth-reload").addEventListener("click",()=>window.location.reload());
 }
}

void openDashboard();
