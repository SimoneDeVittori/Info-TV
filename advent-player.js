import {windows,previewURL} from './advent-calendar.js?v=20261130-avvento-cartoline';
import {enableAdventSound,playScore} from './advent-audio.js';

const dateLabel=day=>new Intl.DateTimeFormat('it-CH',{weekday:'long',day:'numeric',month:'long',timeZone:'Europe/Zurich'}).format(new Date(Date.UTC(2026,11,day,12)));
const postcard=entry=>'./avvento-cartolina-'+number(entry.day)+'.jpg';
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
  this.innerHTML=`<div class="adv-stage" role="region" aria-label="${dateLabel(entry.day)}. ${entry.title}">
   <img class="adv-postcard" src="${postcard(entry)}" alt="${entry.alt}" decoding="async">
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
  const picture=this.querySelector('.adv-postcard');
  const stage=this.querySelector('.adv-stage');
  const open=()=>{
   if(!picture.isConnected||stage.classList.contains('is-ready'))return;
   stage.classList.add('is-ready');
   this.musicTimer=setTimeout(()=>{revealed=true;perform()},2300);
  };
  const failed=()=>{
   const retry=document.createElement('button');
   retry.type='button';retry.textContent='Ricarica la cartolina';
   listen(retry,'click',()=>this.start());
   stage.querySelector('.adv-actions').append(retry);
  };
  if(picture.complete){if(picture.naturalWidth)open();else failed();}
  else{listen(picture,'load',open);listen(picture,'error',failed);}
  listen(document,'visibilitychange',()=>{if(document.hidden){this.stopMusic?.();this.stopMusic=null}});
  listen(window,'pagehide',()=>{this.stopMusic?.();this.stopMusic=null});
 }
}
if(!customElements.get('advent-window'))customElements.define('advent-window',AdventWindow);

export function showAdventPreview(root,selection){
 document.documentElement.classList.add('advent-preview');
 if(selection==='gallery'){
  document.title='Finestrelle dell’Avvento · Info-TV';
  root.innerHTML=`<div class="adv-gallery"><header><p>Dicembre 2026</p><h1>Le finestrelle dell’Avvento</h1></header><div class="adv-grid">${windows.map((entry,index)=>
   `<a href="${previewURL(entry.day)}" style="--thumb-x:${(index%3)*50}%;--thumb-y:${Math.floor(index/3)*20}%"><span>${dateLabel(entry.day)}</span><strong>${entry.title}</strong></a>`
  ).join('')}</div></div>`;
 }else{
  document.title=selection.title+' · Avvento';
  const scene=document.createElement('advent-window');
  scene.setAttribute('day',selection.day);scene.setAttribute('preview','');
  root.replaceChildren(scene);
 }
}
