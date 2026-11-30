import {windows,previewURL} from './advent-calendar.js';
import {enableAdventSound,playScore} from './advent-audio.js';
import {puppet} from './advent-puppets.js';

const dateLabel=day=>new Intl.DateTimeFormat('it-CH',{weekday:'long',day:'numeric',month:'long',timeZone:'Europe/Zurich'}).format(new Date(Date.UTC(2026,11,day,12)));
const backdrop=entry=>'./advent-'+entry.backdrop+'.jpg';
const number=day=>String(day).padStart(2,'0');
function shutter(side,entry){
 const twig='<path d="M0 90Q32 45 55 0M13 69Q-3 56 1 42Q17 50 16 64M25 48Q12 34 17 24Q31 33 29 43M36 31Q28 14 32 8Q43 18 40 25M20 58Q42 51 46 41Q32 40 24 51M37 31Q54 29 62 16Q47 19 39 25" />';
 const branch='<svg class="adv-sprig" viewBox="0 0 70 100" aria-hidden="true" fill="currentColor">'+twig+'</svg>';
 return `<div class="adv-door ${side}"><div class="adv-panel">${branch}${branch}<div class="adv-seal"><small>Avvento</small><b>${number(entry.day)}</b><small>Dicembre</small></div></div></div>`;
}
class AdventWindow extends HTMLElement{
 connectedCallback(){
  this.entry=windows.find(e=>e.day===Number(this.getAttribute('day')));
  if(!this.entry)return;
  this.preview=this.hasAttribute('preview');
  this.start();
 }
 disconnectedCallback(){this.cleanup()}
 cleanup(){
  clearTimeout(this.musicTimer);this.stopMusic?.();this.stopMusic=null;
  this.events?.abort();
 }
 start(){
  this.cleanup();
  this.events=new AbortController();
  const listen=(node,event,handler)=>node.addEventListener(event,handler,{signal:this.events.signal});
  const entry=this.entry;
  this.innerHTML=`<div class="adv-stage" data-actor="${entry.actor}" data-place="${entry.backdrop}" role="region" aria-label="${dateLabel(entry.day)}. ${entry.title}">
   <div class="adv-plate" style="background-image:url('${backdrop(entry)}')"></div>
   <div class="adv-dust" aria-hidden="true">${Array.from({length:14},(_,i)=>`<i style="left:${(i*43+4)%100}%;top:${(i*19+7)%94}%;--lag:-${i*.57}s"></i>`).join('')}</div>
   <div class="adv-actor">${puppet(entry.actor)}</div>
   <div class="adv-caption"><span>${dateLabel(entry.day)} · 2026</span><h1>${entry.title}</h1></div>
   ${shutter('left',entry)}${shutter('right',entry)}
   <div class="adv-actions">${this.preview?`<a href="${previewURL()}">Tutte le finestrelle</a><button type="button" data-replay>Rivedi</button>`:''}<button type="button" data-audio hidden>Attiva audio</button></div></div>`;
  const sound=this.querySelector('[data-audio]');
  const replay=this.querySelector('[data-replay]');
  if(replay)listen(replay,'click',()=>this.start());
  let revealed=false;
  const perform=()=>{
   if(!this.isConnected||document.hidden)return;
   this.stopMusic?.();this.stopMusic=playScore(entry);
   sound.hidden=!!this.stopMusic;
  };
  listen(sound,'click',async()=>{
   if(await enableAdventSound()&&this.isConnected&&revealed)perform();
  });
  // Browsers that permit TV autoplay can unlock without a click.
  void enableAdventSound();
  this.musicTimer=setTimeout(()=>{revealed=true;perform()},2300);
  listen(document,'visibilitychange',()=>{if(document.hidden){this.stopMusic?.();this.stopMusic=null}});
  listen(window,'pagehide',()=>{this.stopMusic?.();this.stopMusic=null});
 }
}
if(!customElements.get('advent-window'))customElements.define('advent-window',AdventWindow);

export function showAdventPreview(root,selection){
 document.documentElement.classList.add('advent-preview');
 if(selection==='gallery'){
  document.title='Finestrelle dell’Avvento · Info-TV';
  root.innerHTML=`<div class="adv-gallery"><header><p>Dicembre 2026</p><h1>Le finestrelle dell’Avvento</h1></header><div class="adv-grid">${windows.map(entry=>
   `<a href="${previewURL(entry.day)}" style="background-image:linear-gradient(0deg,#122329ed,transparent 85%),url('${backdrop(entry)}')"><span>${dateLabel(entry.day)}</span><strong>${entry.title}</strong></a>`
  ).join('')}</div></div>`;
 }else{
  document.title=selection.title+' · Avvento';
  const scene=document.createElement('advent-window');
  scene.setAttribute('day',selection.day);scene.setAttribute('preview','');
  root.replaceChildren(scene);
 }
}
