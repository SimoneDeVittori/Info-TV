import {ADVENT_SCREEN,scheduledAdvent} from './advent-calendar.js?v=20261130-avvento-cartoline';
// Update these two values when a new plan is uploaded. The title follows its filename.
export const PLAN_FILE = {name:'Piano Dicembre.pdf',url:'./Piano-Dicembre.pdf',uploadedAt:'2026-12-15T15:14:01+01:00',promoteEarly:true};
export const NEXT_PLAN_FILE = {name:'Piano Gennaio 2027.pdf',url:'./Piano-Gennaio.pdf',uploadedAt:'2026-12-15T15:14:01+01:00'};
const months=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
function metadata(file,fallbackYear){
 const month=months.findIndex(value=>file.name.toLowerCase().includes(value));
 const year=Number(file.name.match(/\b20\d{2}\b/)?.[0]||fallbackYear);
 return {month:month+1,year,name:months[month],title:months[month].toUpperCase()+' '+year,updated:file.uploadedAt.slice(8,10)+'.'+file.uploadedAt.slice(5,7)};
}
export const PLAN_METADATA=metadata(PLAN_FILE,PLAN_FILE.uploadedAt.slice(0,4));
export const NEXT_PLAN_METADATA=metadata(NEXT_PLAN_FILE,PLAN_METADATA.year+(PLAN_METADATA.month===12?1:0));
// Release the next month on the first Monday on or after the 15th.
export function nextPlanRelease(year,month){
 const release=new Date(Date.UTC(year,month-1,15));
 const daysUntilMonday=(8-release.getUTCDay())%7;
 release.setUTCDate(15+daysUntilMonday);
 const date=release.toISOString().slice(0,10);
 return {date,label:date.slice(8,10)+'.'+date.slice(5,7)};
}
const initialRelease=nextPlanRelease(PLAN_METADATA.year,PLAN_METADATA.month);
export const NEXT_PLAN_AVAILABLE_DATE=initialRelease.date;
export const NEXT_PLAN_AVAILABLE_LABEL=initialRelease.label;
export function isNextPlanPreview(){
 return typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('anteprima')===NEXT_PLAN_METADATA.name;
}
export function isCurrentPlanPreview(){
 if(typeof window==='undefined')return false;
 const preview=new URLSearchParams(window.location.search).get('anteprima');
 return preview==='piano'||Boolean(preview&&preview===getPlanState().current?.meta.name);
}
export function planTableLayout(month){
 const january=month===1;
 const left=january?190:263,top=january?16:6,height=january?904:922;
 return {left,top,height,width:1663-left};
}
export function getPlanState(now=new Date()){
 const day=now.toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'});
 const year=Number(day.slice(0,4)),month=Number(day.slice(5,7));
 const followingMonth=month===12?1:month+1,followingYear=year+(month===12?1:0);
 const entries=[
 {file:PLAN_FILE,meta:PLAN_METADATA,renderer:renderWorkPlanPdf,crop:{x:17,y:0,width:1122,height:738,dayStart:164,dayStep:31.44,bottom:737}},
 {file:NEXT_PLAN_FILE,meta:NEXT_PLAN_METADATA,renderer:renderNextPlanPdf,crop:{x:17,y:0,width:1141,height:687,dayStart:182,dayStep:31.44,bottom:685}}];
 const visible=entries.filter(p=>!p.file.retired);
 const current=visible.find(p=>p.meta.year===year&&p.meta.month===month)||visible.find(p=>p.file.promoteEarly&&(p.meta.year*12+p.meta.month>year*12+month));
 const displayYear=current?.meta.year||year,displayMonth=current?.meta.month||month;
 const nextMonth=displayMonth===12?1:displayMonth+1,nextYear=displayYear+(displayMonth===12?1:0);
 const upcoming=visible.find(p=>p.meta.year===nextYear&&p.meta.month===nextMonth);
 const release=nextPlanRelease(displayYear,displayMonth);
 const unlocked=day>=release.date;
 return {current,upcoming,currentMonthName:months[displayMonth-1],upcomingMonthName:months[nextMonth-1],period:day.slice(0,7),availableDate:release.date,availableLabel:release.label,unlocked,nextAvailable:Boolean(upcoming)&&(unlocked||isNextPlanPreview())};
}
export function isNextPlanAvailable(now=new Date()){
 return getPlanState(now).nextAvailable;
}
// Keep the full-screen wallpaper slot, image sizing and van animation in app.js.
// For a replacement image, update its existing asset and set retireOnPlan to null
// (or to the next plan that should retire it). No layout needs to be rebuilt.
export const VAN_WALLPAPER = {enabled:true,retireOnPlan:{year:2026,month:11}};
export function isVanWallpaperVisible(now=new Date()){
 if(!VAN_WALLPAPER.enabled)return false;
 const target=VAN_WALLPAPER.retireOnPlan;
 if(!target)return true;
 // A plan is released in the previous month, on Monday on/after the 15th.
 const previousMonth=target.month===1?12:target.month-1;
 const previousYear=target.year-(target.month===1?1:0);
 const release=nextPlanRelease(previousYear,previousMonth);
 const day=now.toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'});
 return day<release.date;
}
// One-off TV display, in Swiss winter time. End is exclusive.
const planOnlyStart = Date.parse('2026-12-14T00:00:00+01:00');
const planOnlyEnd = Date.parse('2026-12-14T17:00:00+01:00');
export function isPlanOnly(now=new Date()){
 return now >= planOnlyStart && now < planOnlyEnd;
}
export function planRotation(now=new Date()){
 if(isPlanOnly(now))return [1];
 const time=now.toLocaleTimeString('en-GB',{timeZone:'Europe/Zurich',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 return [0,1,...(scheduledAdvent(now)?[ADVENT_SCREEN]:[]),...(isNextPlanAvailable(now)?[4]:[]),...(isVanWallpaperVisible(now)?[2]:[]),...(time>='08:00'&&time<'11:30'?[3]:[])];
}
// The publishing workflow rasterizes PDFs once; TVs only decode a standard PNG.
// Keep the canvas/ref API so the existing layout and day overlay remain unchanged.
function createPlanRenderer(file,crop){
 let imagePromise;
 const rendered=new WeakSet();
 function loadImage(){
  if(!imagePromise)imagePromise=new Promise((resolve,reject)=>{
   const image=new Image();
   image.onload=()=>resolve(image);
   image.onerror=()=>{imagePromise=null;reject(new Error('Plan image unavailable'));};
   image.src=file.url.replace(/\.pdf$/i,'-tv.png')+'?updated='+encodeURIComponent(file.uploadedAt);
  });
  return imagePromise;
 }
 return function renderPlanImage(canvas){
  if(!canvas||rendered.has(canvas))return;
  rendered.add(canvas);
  const surface=canvas.parentElement;
  // React callback refs must return no value, rather than an async Promise.
  loadImage().then(image=>{
   canvas.width=image.naturalWidth;
   canvas.height=image.naturalHeight;
   const context=canvas.getContext('2d');
   if(!context)throw new Error('Canvas unavailable');
   context.drawImage(image,0,0);
   surface.dataset.status='ready';
  }).catch(error=>{
   rendered.delete(canvas);
   surface.dataset.status='error';
   console.error('Work-plan image loading failed',error);
  });
 };
}
export const renderWorkPlanPdf=createPlanRenderer(PLAN_FILE,{x:17,y:0,width:1122,height:738});
export const renderNextPlanPdf=createPlanRenderer(NEXT_PLAN_FILE,{x:17,y:0,width:1141,height:687});
// Medical studio pages are appended dynamically by the dashboard.
