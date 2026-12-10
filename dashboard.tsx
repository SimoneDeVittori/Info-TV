import {observeWeather,selectWeather} from './live-weather.js';
import {ADVENT_SCREEN,scheduledAdvent} from './advent-calendar.js?v=20261130-avvento-cartoline';
import './advent-player.js?v=20261130-avvento-cartoline';
import {isPlanOnly,PLAN_FILE,PLAN_METADATA,renderWorkPlanPdf,NEXT_PLAN_FILE,NEXT_PLAN_METADATA,renderNextPlanPdf,isNextPlanAvailable,NEXT_PLAN_AVAILABLE_LABEL,planRotation,planTableLayout,isCurrentPlanPreview,isNextPlanPreview,getPlanState} from './plan-pdf.js?v=20261210-piano';
'use client';
import {useEffect,useLayoutEffect,useState,useRef,createElement as rainElement} from 'react';
import {Cloud,Sun,CloudSun,CloudRain,CloudLightning,Snowflake,Droplets} from 'lucide-react';
// Solar events for Manno, using NOAA/Meeus equations and a standard horizon.
// Reference: https://gml.noaa.gov/grad/solcalc/main.js
let mannoSolarCache;
function mannoEphemerides(now){
 const day=(now||new Date()).toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'});
 if(mannoSolarCache?.date===day)return mannoSolarCache;
 const [year,month,date]=day.split('-').map(Number);
 const midnight=Date.UTC(year,month-1,date),jd=midnight/86400000+2440587.5,rad=Math.PI/180;
 const latitude=46.035*rad,longitude=8.919;
 function eventMinutes(julian,rise){
  const t=(julian-2451545)/36525;
  const meanLongitude=((280.46646+t*(36000.76983+t*.0003032))%360)*rad;
  const anomaly=(357.52911+t*(35999.05029-.0001537*t))*rad;
  const eccentricity=.016708634-t*(.000042037+.0000001267*t);
  const center=Math.sin(anomaly)*(1.914602-t*(.004817+.000014*t))+Math.sin(2*anomaly)*(.019993-.000101*t)+Math.sin(3*anomaly)*.000289;
  const omega=(125.04-1934.136*t)*rad;
  const apparent=meanLongitude+(center-.00569-.00478*Math.sin(omega))*rad;
  const seconds=21.448-t*(46.815+t*(.00059-t*.001813));
  const obliquity=(23+(26+seconds/60)/60+.00256*Math.cos(omega))*rad;
  const declination=Math.asin(Math.sin(obliquity)*Math.sin(apparent));
  const y=Math.tan(obliquity/2)**2;
  const equation=4/rad*(y*Math.sin(2*meanLongitude)-2*eccentricity*Math.sin(anomaly)+4*eccentricity*y*Math.sin(anomaly)*Math.cos(2*meanLongitude)-.5*y*y*Math.sin(4*meanLongitude)-1.25*eccentricity*eccentricity*Math.sin(2*anomaly));
  const hourAngle=Math.acos(Math.cos(90.833*rad)/(Math.cos(latitude)*Math.cos(declination))-Math.tan(latitude)*Math.tan(declination))/rad;
  return 720-4*(longitude+(rise?hourAngle:-hourAngle))-equation;
 }
 const rise=eventMinutes(jd+eventMinutes(jd,true)/1440,true);
 const set=eventMinutes(jd+eventMinutes(jd,false)/1440,false);
 mannoSolarCache={date:day,sunrise:new Date(Math.round((midnight+rise*60000)/60000)*60000),sunset:new Date(Math.round((midnight+set*60000)/60000)*60000),dayMinutes:Math.round(set-rise)};
 return mannoSolarCache;
}
function renderEphemerides(now){
 const solar=mannoEphemerides(now),h=rainElement;
 const icon=rise=>h('svg',{width:18,height:18,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},
  h('path',{d:'M3 19h18M7 19a5 5 0 0 1 10 0M4 11l2 2M20 11l-2 2M12 2v6'}),
  h('path',{d:rise?'M9 5l3-3 3 3':'M9 5l3 3 3-3'}));
 const event=(rise,value)=>h('span',{title:rise?'Sorgere del sole':'Tramonto del sole','aria-label':(rise?'Sorgere del sole alle ':'Tramonto del sole alle ')+fmtTime(value)},icon(rise),h('time',{dateTime:value.toISOString()},fmtTime(value)));
 return h('div',{className:'ephemerides-compact','aria-label':'Sorgere e tramonto del sole oggi a Manno'},event(true,solar.sunrise),event(false,solar.sunset));
}
function isSwissNight(date=new Date()){const hour=Number(date.toLocaleTimeString('en-GB',{timeZone:'Europe/Zurich',hour:'2-digit',hourCycle:'h23'}));return hour>=18||hour<7;}
function renderNightWeather(code,size){
 const h=rainElement,cloudy=code!==1;
 return h('svg',{xmlns:'http://www.w3.org/2000/svg',width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.4,strokeLinecap:'round',strokeLinejoin:'round',className:cloudy?'lucide lucide-cloud lucide-cloud-moon':'lucide lucide-moon','aria-hidden':true},
 cloudy?h('path',{d:'M20.9 13.2A9 9 0 1 1 10.8 3.1a7 7 0 0 0 10.1 10.1Z',transform:'translate(7 -1) scale(.65)'}):h('path',{d:'M20.9 13.2A9 9 0 1 1 10.8 3.1a7 7 0 0 0 10.1 10.1Z'}),
 cloudy?h('path',{d:'M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z'}):null,...[[3,4,1.2,0],[20,3,1.05,-.9],[22,18,1.2,-1.8]].map(([x,y,size,delay],i)=>h('path',{key:'star-'+i,className:'weather-star',d:'M0 -1 .23 -.23 1 0 .23 .23 0 1 -.23 .23 -1 0 -.23 -.23Z',transform:'translate('+x+' '+y+') scale('+size+')',fill:'currentColor',stroke:'none',style:{animationDelay:delay+'s'}})));
}
function HomeVan({active}:{active:boolean}){
 const ref=useRef<HTMLDivElement>(null);
 const [parked,setParked]=useState(false);
 useLayoutEffect(()=>{
  const box=ref.current;if(!box)return;
  const content=box.parentElement;
  const weather=content?.querySelector('.weather'),news=content?.querySelector('.news');
  const measure=()=>{
   const bounds=box.getBoundingClientRect();
   if(!weather||!news||!box.clientWidth||!bounds.width)return;
   const scale=bounds.width/box.clientWidth;
   const vanScale=parseFloat(window.getComputedStyle(box).getPropertyValue('--home-van-scale'))||.62;
   const start=(weather.getBoundingClientRect().left-bounds.left)/scale;
   const finish=Math.max(start,(news.getBoundingClientRect().right-bounds.left)/scale-180*vanScale);
   box.style.setProperty('--home-van-start',start+'px');
   box.style.setProperty('--home-van-end',finish+'px');
  };
  measure();
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;
  observer?.observe(box);if(weather)observer?.observe(weather);if(news)observer?.observe(news);
  window.addEventListener('resize',measure);
  return()=>{observer?.disconnect();window.removeEventListener('resize',measure);};
 },[active]);
 useEffect(()=>{
  setParked(false);
  if(!active)return;
  const timer=setTimeout(()=>setParked(true),19000);
  return()=>clearTimeout(timer);
 },[active]);
 return rainElement('div',{ref,className:'home-delivery-van'+(active?' is-running':'')+(parked?' is-parked':''),'aria-hidden':true},renderTravelVan(active));
}
function isPickupElapsed(day,time,now,startsOn){
 if(!now||typeof time!=='string')return false;
 const match=/^(\d{1,2}):(\d{2})$/.exec(time.trim());
 if(!match)return false;
 const hour=Number(match[1]),minute=Number(match[2]);
 if(hour>23||minute>59)return false;
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Zurich',weekday:'short',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
 const weekday={Mon:0,Tue:1,Wed:2,Thu:3,Fri:4,Sat:5,Sun:6}[parts.weekday];
 const pickupDay={Lu:0,Ma:1,Me:2,Gio:3,Ve:4}[day];
 if(pickupDay===undefined||weekday<pickupDay)return false;
 const daysElapsed=weekday-pickupDay;
 const pickupDate=new Date(Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day)-daysElapsed)).toISOString().slice(0,10);
 if(startsOn&&pickupDate<startsOn)return false;
 return daysElapsed*1440+Number(parts.hour)*60+Number(parts.minute)>=hour*60+minute+60;
}
function renderPickupCheck(day,time,now,startsOn){
 if(!isPickupElapsed(day,time,now,startsOn))return null;
 return rainElement('span',{className:'clinic-pickup-check',role:'img','aria-label':"È trascorsa un'ora dal ritiro fisso",title:"È trascorsa un'ora dal ritiro fisso"},
  rainElement('svg',{viewBox:'0 0 24 24',fill:'none','aria-hidden':true},
   rainElement('circle',{cx:12,cy:12,r:11,fill:'#2e7d42'}),
   rainElement('path',{d:'m6.5 12 3.5 3.5 7.5-7.5',stroke:'white',strokeWidth:2.5,strokeLinecap:'round',strokeLinejoin:'round'})));
}
function PickupVan({active}:{active:boolean}){
 const ref=useRef<HTMLDivElement>(null);
 const [parked,setParked]=useState(false);
 useLayoutEffect(()=>{
  const box=ref.current;if(!box)return;
  const measure=()=>{
   const card=box.closest('.clinic-schedule-card'),date=card?.querySelector('.clinic-start-date');
   const bounds=box.getBoundingClientRect();
   if(!card||!box.clientWidth||!bounds.width)return;
   const scale=bounds.width/box.clientWidth;
   const vanScale=parseFloat(window.getComputedStyle(box).getPropertyValue('--pickup-van-scale'))||.62;
   const finish=box.clientWidth-180*vanScale;
   let start=card.getBoundingClientRect().left+30*scale;
   if(date){const range=document.createRange();range.selectNodeContents(date);start=range.getBoundingClientRect().right+12*scale;}
   const offset=Math.min(finish,(start-bounds.left)/scale);
   box.style.setProperty('--pickup-van-start',offset+'px');
   box.style.setProperty('--pickup-van-end',finish+'px');
  };
  measure();
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;
  observer?.observe(box);const card=box.closest('.clinic-schedule-card');if(card)observer?.observe(card);
  window.addEventListener('resize',measure);
  return()=>{observer?.disconnect();window.removeEventListener('resize',measure);};
 },[active]);
 useEffect(()=>{
  setParked(false);
  if(!active)return;
  const timer=setTimeout(()=>setParked(true),10000);
  return()=>clearTimeout(timer);
 },[active]);
 return rainElement('div',{ref,className:'clinic-pickup-van'+(active?' is-running':'')+(parked?' is-parked':''),'aria-hidden':true},renderTravelVan(active));
}
function forecastRainDropCount(amount){
 if(!Number.isFinite(amount)||amount<=0)return 0;
 return amount<1?1:amount<5?2:amount<15?3:amount<30?4:5;
}
function renderForecastWeatherIcon(code,amount){
 if(![6,9,14,17,20,29,32,33].includes(Number(code)%100))return rainElement(WeatherIcon,{code,size:30});
 const rainCount=forecastRainDropCount(amount),count=rainCount?Math.max(2,rainCount):0;
 return rainElement('svg',{width:30,height:30,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.4,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},
  rainElement('path',{d:'M20 15.5A4.5 4.5 0 0 0 17.5 7H15a6 6 0 0 0-11.7 2.1A3.5 3.5 0 0 0 4 16'}),
  ...Array.from({length:count},(_,index)=>{const x=count===2?9+index*6:4+index*16/(count-1);const long=index%2===0;const length=amount<1?(long?4:2):(long?6:3);return rainElement('path',{key:index,className:'forecast-icon-line',d:'M'+x+' '+(long?15:16)+'v'+length,fill:'none',stroke:'currentColor'});}));
}
function renderForecastRain(amount){
 const count=forecastRainDropCount(amount);
 if(!count)return null;
 return rainElement('span',{className:'forecast-rain-drops','aria-hidden':true},
  ...Array.from({length:count},(_,index)=>rainElement('i',{key:index,style:{left:'calc('+(count===1?50:15+index*70/(count-1))+'% - 3px)',animationDelay:(-index*1.6/count)+'s'}})));
}
function renderTravelVan(active){
 const h=rainElement;
 const wheel=(position)=>h('span',{className:'travel-van-wheel '+position},h('svg',{viewBox:'0 0 24 24',fill:'none'},h('circle',{cx:12,cy:12,r:10,fill:'#46474a',stroke:'#bfc1c3',strokeWidth:2}),...[0,60,120,180,240,300].map(angle=>h('path',{key:angle,d:'M12 4V9',stroke:'#d8dadd',strokeWidth:2,strokeLinecap:'round',transform:'rotate('+angle+' 12 12)'})),h('circle',{cx:12,cy:12,r:3,fill:'#25262a'})));
 return h('div',{className:'travel-van-runner',key:active?'van-driving':'van-parked','aria-hidden':true},h('div',{className:'travel-van-body'},h('span',{className:'travel-van-exhaust'},...[0,1].map(index=>h('i',{key:index,style:{animationDelay:(-index*.28)+'s'}}))),h('img',{src:'./furgone-tv.png',alt:'',width:180,height:120,decoding:'async'}),wheel('rear'),wheel('front')));
}
function renderBrandDate(now){if(!now)return 'Benvenuti';const h=rainElement;return [h('span',{className:'date-weekday',key:'weekday'},now.toLocaleDateString('it-CH',{weekday:'long',timeZone:'Europe/Zurich'})),', ',h('span',{className:'date-rest',key:'rest'},now.toLocaleDateString('it-CH',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Zurich'}))];}
function WeatherIcon({code,size=90,current=false}:{code:number,size?:number,current?:boolean}){const c=Number(code)%100;if(current&&isSwissNight()&&[1,2,3,26].includes(c))return renderNightWeather(c,size);const Icon=c===1?Sun:[2,3,26].includes(c)?CloudSun:[6,9,14,17,20,29,32,33].includes(c)?CloudRain:[12,13,23,24,25,36,37,38,39,40,41,42].includes(c)?CloudLightning:[7,8,10,11,15,16,18,19,21,22,30,31,34].includes(c)?Snowflake:Cloud;return <Icon size={size} strokeWidth={1.4}/>;}
const fmtTime=(value:any)=>new Date(value).toLocaleTimeString('it-CH',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Zurich'});
function isSwissMapTime(date=new Date()){const time=date.toLocaleTimeString("en-GB",{timeZone:"Europe/Zurich",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});return time>="08:00"&&time<"11:30";}
function renderTodayRain(hourly,now){
 const day=(now||new Date()).toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'});
 const slots=(hourly||[]).filter(h=>new Date(h.start).toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'})===day).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));
 const h=rainElement;
 if(!slots.length)return h('div',{className:'today-rain'},h('div',{className:'today-rain-title'},'PIOGGIA PREVISTA PER OGGI'),h('div',{className:'today-rain-window'},'Dati orari non disponibili'));
 const groups=[];slots.filter(s=>s.amount>=0.1).forEach(s=>{const last=groups[groups.length-1];if(last&&last.end===s.start)last.end=s.end;else groups.push({...s});});
 const clock=v=>new Date(v).toLocaleTimeString('it-CH',{timeZone:'Europe/Zurich',hour:'2-digit',minute:'2-digit'});
 const windowText=groups.length?groups.map(g=>clock(g.start)+'–'+clock(g.end)).join(' · '):'Nessuna precipitazione prevista';
 const peak=Math.max(1,...slots.map(s=>Number(s.amount)||0));
 return h('div',{className:'today-rain'},h('div',{className:'today-rain-heading'},h('span',{className:'today-rain-title'},'PIOGGIA PREVISTA PER OGGI'),h('span',null,'mm/ora')),h('div',{className:'today-rain-window'},windowText),
 h('div',{className:'today-rain-chart',role:'img','aria-label':'Precipitazioni orarie di oggi. '+windowText},...slots.map((s,i)=>h('div',{className:'today-rain-slot',key:s.start,title:clock(s.start)+' · '+s.amount+' mm'},h('span',{className:'today-rain-bar',style:{height:s.amount>0?Math.max(3,Number(s.amount)/peak*35)+'px':'2px',background:s.amount>0?'#48afe0':'#edf0f2'}})))),
 h('div',{className:'today-rain-axis'},...['00','02','04','06','08','10','12','14','16','18','20','22','24'].map(t=>h('span',{key:t},t))));
}

function renderPlanSeason(month,year,now=new Date()){
 const day=now.toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'});
 const theme=month===12&&day<String(year)+'-12-11'&&new URLSearchParams(window.location.search).get('decorazioni')!=='natale'?'december':['winter','winter','spring','spring','spring','summer','summer','summer','autumn','halloween','autumn','christmas'][month-1];
 const cottage = theme === 'december';
 const festive = cottage || theme === 'christmas';
 const image = rainElement('img', {className: festive ? 'cottage-image' : 'plan-season-scene',
  src: './season-decoration-'+theme+'.png?v='+(cottage?'20261130-natale-neve':'20261020'), alt: '', 'aria-hidden': true, loading: 'eager', decoding: 'async'});
 if (!festive) return image;
 return rainElement('span', {className:'plan-season-scene festive-plan'+(cottage?' plan-cottage':''), 'aria-hidden':true},
  image, cottage && rainElement('span', {className:'cottage-window-light'}), renderElfScene(cottage));
}
function renderElfScene(cottage:boolean) {
 const h = rainElement;
 // The mittens meet the branches while the boots rest on the ladder.
 const footX = cottage ? 41 : 77;
 const railX = (y:number) => footX - (97-y)*.25;
 // Left edge, right edge, height and bulb count, following each tree's silhouette.
 const rows = cottage
  ? [[5,20,57,9],[4,22,51,10],[5,24,46,9],[5,27,40,10],[6,30,34,11],[8,34,28,9],[10,33,22,7],[16,30,15,6],[19,27,8,4]]
  : [[5,77,68,16],[7,78,61,15],[10,73,54,14],[12,70,47,13],[16,66,41,12],[19,62,35,11],[23,57,28,9],[27,53,21,7],[30,46,15,6]];
 const stops:Record<string,string> = {'--ladder-foot':(footX-10)+'%, 74%'};
 const rungs = [];
 for(let y=45;y<97;y+=6.5){
  rungs.push(h('line',{key:y,x1:railX(y)-3.5,x2:railX(y)+3.5,y1:y,y2:y}));
 }
 const ladder=h('g',{className:'elf-ladder',fill:'none',stroke:'#996e45',strokeWidth:1.1,strokeLinecap:'round'},
  ...[-3.5,3.5].map(dx=>h('line',{key:dx,x1:railX(40)+dx,y1:40,x2:footX+dx,y2:97})),...rungs);
 const attachmentHeights=cottage?[62,44,25]:[64,44,26];
 attachmentHeights.forEach((y,stop)=>{
  stops['--branch-'+stop]=(railX(y+18.5)-10)+'%, '+(y-4.5)+'%';
 });
 const colors=['#ffcf70','#ff917d','#fff0ab','#b3edc9','#ffc47e'];
 const byColor=colors.map(()=>'');
 const strands=rows.map(([left,right,y,count],row)=>{
  const stop=Math.floor(row/3), begins=[4.68,7.2,9.72][stop]+(row%3)*.28;
  const tilt=row%2===0?1.6:-1.2, sag=1.9;
  const wire='M'+right+' '+y+' Q'+(left+right)/2+' '+(y+tilt/2+sag*2)+' '+left+' '+(y+tilt);
  let sockets='';
  for(let i=0;i<count;i++){
   const t=(i+.5)/count;
   const x=right+(left-right)*t, bulbY=y+tilt*t+4*sag*t*(1-t)+.32;
   const dot='M'+x.toFixed(2)+' '+bulbY.toFixed(2)+'h.02';
   sockets+=dot;
   byColor[(i+2*row)%colors.length]+=dot;
  }
  return h('g',{key:row,fill:'none',strokeLinecap:'round'},
   h('path',{d:wire,stroke:'#385345',strokeWidth:.35,pathLength:1,className:'elf-light-wire',style:{animationDelay:begins+'s',animationDuration:'.66s'}}),
   h('path',{d:sockets,stroke:'#756855',strokeWidth:.83,className:'elf-unlit-bulb',style:{animationDelay:(begins+.52)+'s'}}));
 });
 // Batch all bulbs of a color into one path per layer. Only their parent fades in.
 const litBulbs=colors.map((color,i)=>h('g',{key:color,fill:'none',strokeLinecap:'round'},
  h('path',{d:byColor[i],stroke:color,strokeWidth:cottage?4.3:5.2,opacity:.22}),
  h('path',{d:byColor[i],stroke:color,strokeWidth:cottage?2.5:3.3,opacity:.63}),
  h('path',{d:byColor[i],stroke:color,strokeWidth:cottage?1.45:1.95}),
  h('path',{d:byColor[i],stroke:'#fffef2',strokeWidth:cottage ? .76 : 1})));
 function leg(side:string) {
  return h('span',{className:'elf-leg '+side},
   h('span',{className:'elf-knee'},
    h('span',{className:'elf-piece elf-shin'}),
    h('span',{className:'elf-ankle'},h('span',{className:'elf-piece elf-boot'}))),
   h('span',{className:'elf-piece elf-thigh'}));
 }
 return h('span',{className:'elf-scene',style:stops},
  h('svg',{className:'elf-garlands',viewBox:'0 0 100 100',preserveAspectRatio:'none',focusable:'false'},ladder,...strands,h('g',{className:'elf-lights-on'},...litBulbs)),
  h('span',{className:'elf-journey'},h('span',{className:'elf-facing'},
   h('span',{className:'elf-rig'},leg('elf-far'),leg('elf-near'),h('span',{className:'elf-piece elf-coat'})))));
}


function WorkPlanStage({children}:{children:any}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const stage=ref.current;if(!stage)return;
  const measure=()=>{
   if(stage.clientWidth<=0)return;
   const unit=stage.clientWidth/100;
   stage.style.setProperty('--plan-unit',unit+'px');
   const frame=stage.getBoundingClientRect();
   const title=stage.querySelector('.plan-month-title'),notice=stage.querySelector('.plan-release-note'),scene=stage.querySelector('.plan-season-scene');
   if(title&&frame.height>0){
    const scale=frame.width/stage.clientWidth;
    const top=notice&&window.getComputedStyle(notice).display!=='none'?notice.getBoundingClientRect().bottom-frame.top+12*scale:8*scale;
    const bottom=scene?scene.getBoundingClientRect().top-frame.top-12*scale:frame.height-8*scale;
    const available=bottom-top;
    if(available>0){
     title.style.fontSize=(unit*6.5)+'px';title.style.gap=(unit*1.25)+'px';
     const size=title.getBoundingClientRect();
     const ratio=size.height>0?Math.min(1,(available-2*scale)/size.height):1;
     title.style.fontSize=(unit*6.5*ratio)+'px';title.style.gap=(unit*1.25*ratio)+'px';
     title.style.top=((top+bottom)/2/frame.height*100)+'%';
    }
   }
   const month=stage.querySelector('.plan-month-name'),updated=stage.querySelector('.plan-updated-text');
   if(month&&updated&&frame.height>0){const range=document.createRange();range.selectNodeContents(month);const start=(range.getBoundingClientRect().bottom-frame.top)/frame.height*941;updated.setAttribute('transform','translate('+(stage.closest('.january-plan')?160:198)+' '+start+') rotate(-90)');}
  };
  measure();
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;
  observer?.observe(stage);
  for(const selector of ['.plan-month-name','.plan-release-note','.plan-season-scene']){const item=stage.querySelector(selector);if(item)observer?.observe(item);}
  window.addEventListener('resize',measure);
  return()=>{observer?.disconnect();window.removeEventListener('resize',measure);};
 },[]);
 return rainElement('div',{className:'work-plan-stage',ref},children);
}
function renderDayPop(file,crop,current,layout){
 const h=rainElement,sourceX=crop.dayStart-crop.x+(current-1)*crop.dayStep,sourceY=1,sourceHeight=crop.bottom-crop.y-1;
 const left=(layout.left+sourceX/crop.width*layout.width)/1672*100,top=(layout.top+sourceY/crop.height*layout.height)/941*100;
 const width=crop.dayStep/crop.width*layout.width/1672*100,height=sourceHeight/crop.height*layout.height/941*100;
 return h('div',{className:'plan-day-pop','aria-hidden':true,style:{'--plan-day-left':left+'%','--plan-day-top':top+'%','--plan-day-width':width+'%','--plan-day-height':height+'%'}},
  h('div',{className:'plan-day-pop-image',style:{backgroundImage:'url("'+file.url.replace(/\.pdf$/i,'-tv.png')+'?updated='+encodeURIComponent(file.uploadedAt)+'")',backgroundSize:(crop.width/crop.dayStep*100)+'% '+(crop.height/sourceHeight*100)+'%',backgroundPosition:(sourceX/(crop.width-crop.dayStep)*100)+'% '+(sourceY/(crop.height-sourceHeight)*100)+'%'}}));
}
function renderPlanReleaseNote(state){
 if(state.nextAvailable||(state.upcoming&&isPhoneDisplay()))return null;
 const h=rainElement;
 const date=new Date(state.availableDate+'T12:00:00Z').toLocaleDateString('it-CH',{weekday:'long',day:'numeric',month:'long',timeZone:'Europe/Zurich'});
 return h('aside',{className:'plan-release-note',role:'note'},
  h('svg',{className:'plan-release-info',width:22,height:22,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round','aria-hidden':true},
   h('circle',{cx:12,cy:12,r:9}),h('path',{d:'M12 11v6'}),h('circle',{cx:12,cy:7.5,r:1,fill:'currentColor',stroke:'none'})),
  h('div',{className:'plan-release-copy'},h('strong',null,'Piano di '+state.upcomingMonthName),h('span',null,'Uscita: '+date)));
}
function renderWorkPlan(now,nextMonth=false,plain=false){
 const state=getPlanState(now||new Date());
 const entry=nextMonth?state.upcoming:state.current;
 if(!entry)return rainElement('p',{className:'empty'},'Piano di '+(nextMonth?state.upcomingMonthName:state.currentMonthName)+' non ancora disponibile');
 const {file,meta,renderer,crop}=entry;
 const layout=planTableLayout(meta.month);
 const age=(planUpdateAge(file.uploadedAt,now||new Date())||'').replace(/^Aggiornato /,'').toUpperCase();
 const colors=[['#28647e','#4e8ca1'],['#665278','#93768f'],['#3f755b','#6b9255'],['#34785d','#6a9d70'],['#437644','#719340'],['#9c791a','#c19a26'],['#bb5a31','#dd7c32'],['#aa5432','#c58042'],['#a26e23','#bf963d'],['#ef761b','#c94522'],['#386c73','#849653'],['#285c4d','#547464']][meta.month-1];
 const day=(now||new Date()).toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'});
 const period=String(meta.year)+'-'+String(meta.month).padStart(2,'0');
 const current=day.slice(0,7)===period?Number(day.slice(-2)):0;
 const h=rainElement;
 return h('div',{className:plain?'work-plan':meta.month===12?'work-plan december-plan':meta.month===1?'work-plan january-plan':'work-plan',role:'img','aria-label':'Piano dei turni '+meta.title+(nextMonth||plain?'':'. Aggiornato al '+meta.updated)+(current&&!plain?'. Giorno '+current+' evidenziato':'')},
 h(WorkPlanStage,null,
 plain||nextMonth?null:renderPlanReleaseNote(state),
 h('div',{className:'plan-pdf-surface',style:{left:layout.left/1672*100+'%',width:layout.width/1672*100+'%',top:layout.top/941*100+'%',height:layout.height/941*100+'%'},'data-status':'loading'},
 h('canvas',{key:file.url,ref:renderer,'aria-label':'Tabella del piano '+meta.title}),
 h('span',{className:'plan-pdf-loading'},'Caricamento del piano…'),
 h('a',{className:'plan-pdf-error',href:file.url,target:'_blank',rel:'noreferrer'},'Apri il piano PDF')),
 plain?null:renderPlanSeason(meta.month,meta.year,now||new Date()),
 h('div',{className:'plan-month-title',style:{'--month-start':colors[0],'--month-end':colors[1],'--plan-month-font':(meta.name.length>8?'6.7':'7.5')+'cqw'},'aria-hidden':true},h('span',{className:'plan-month-name'},meta.name.toUpperCase()),plain?null:h('span',{className:'plan-month-year'},String(meta.year))),
 plain?null:h('svg',{className:'work-plan-overlay',viewBox:'0 0 1672 941','aria-hidden':true,preserveAspectRatio:'none'},
 nextMonth?null:h('text',{className:'plan-updated-text',transform:'translate(198 750) rotate(-90)',textAnchor:'start',fontSize:28,fontWeight:700,fontFamily:'Arial, sans-serif',fill:'#454545'},'AGGIORNATO '+age),
 current?h('rect',{className:'plan-today-highlight',x:layout.left+(crop.dayStart-crop.x+(current-1)*crop.dayStep)/crop.width*layout.width,y:layout.top+layout.height/crop.height,width:crop.dayStep/crop.width*layout.width,height:(crop.bottom-crop.y-1)/crop.height*layout.height,fill:'#f09600',fillOpacity:0.22,stroke:'#e86b00',strokeOpacity:0.7,strokeWidth:1.5,pointerEvents:'none'}):null),current&&!plain?renderDayPop(file,crop,current,layout):null));
}

function isPhoneDisplay(){return window.matchMedia("(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 600px)").matches;}
function renderPhoneHomeIcon(){
 const h=rainElement;
 return h('svg',{className:'phone-home-icon',width:36,height:36,viewBox:'0 0 64 64','aria-hidden':true,focusable:'false',style:{display:'block',margin:'0 auto'}},
 h('path',{d:'M8 29 32 9 56 29V54a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3Z',fill:'none',stroke:'#fff',strokeWidth:3,strokeLinecap:'round',strokeLinejoin:'round'}),
 h('svg',{x:20,y:25,width:24,height:24,viewBox:'0 0 120 121',overflow:'hidden'},h('path',{className:'home-unilabs-symbol',d:"M42,1 52,1 52,2 55,4 55,32 56,32 57,35 61,36 61,35 63,35 64,32 65,32 65,5 66,5 66,3 67,3 68,1 78,1 78,16 79,16 79,15 80,15 80,14 81,14 81,13 82,13 82,12 83,12 88,6 91,6 91,7 95,10 95,12 96,12 96,18 95,18 95,19 94,19 94,20 93,20 93,21 92,21 92,22 91,22 91,23 90,23 90,24 89,24 89,25 88,25 88,26 87,26 87,27 86,27 86,28 85,28 85,29 84,29 84,30 83,30 83,31 77,36 77,38 76,38 77,43 78,43 78,44 83,44 83,43 85,43 85,42 86,42 86,41 87,41 87,40 88,40 88,39 89,39 89,38 90,38 90,37 91,37 91,36 92,36 92,35 93,35 93,34 94,34 94,33 95,33 95,32 96,32 96,31 97,31 102,25 109,25 109,26 111,26 111,27 115,30 115,32 114,32 114,33 113,33 113,34 112,34 112,35 111,35 111,36 105,41 105,43 120,43 120,51 119,51 119,53 118,53 117,55 115,55 115,56 87,56 87,57 85,58 85,63 86,63 87,65 114,65 114,66 117,66 117,67 119,68 119,70 120,70 120,78 104,78 104,79 105,79 105,80 106,80 106,81 107,81 107,82 108,82 108,83 109,83 109,84 115,89 115,91 114,91 110,96 105,97 105,96 102,96 102,95 101,95 101,94 100,94 100,93 99,93 99,92 98,92 98,91 97,91 97,90 96,90 96,89 95,89 95,88 94,88 94,87 93,87 93,86 92,86 92,85 91,85 91,84 90,84 85,78 83,78 83,77 78,77 77,80 76,80 77,85 78,85 78,86 79,86 79,87 80,87 80,88 81,88 81,89 82,89 82,90 83,90 83,91 84,91 84,92 85,92 85,93 86,93 86,94 87,94 87,95 88,95 88,96 89,96 89,97 90,97 90,98 96,103 96,109 95,109 95,111 94,111 91,115 88,115 88,114 87,114 87,113 86,113 86,112 85,112 85,111 84,111 84,110 78,105 78,120 77,120 68,120 68,119 66,118 66,116 65,116 65,89 64,89 63,86 59,85 59,86 57,86 56,89 55,89 55,117 54,117 52,120 42,120 42,105 41,105 41,106 40,106 40,107 39,107 39,108 38,108 38,109 37,109 32,115 29,115 29,114 25,111 25,109 24,109 24,104 25,104 25,102 26,102 26,101 27,101 27,100 28,100 28,99 29,99 29,98 30,98 30,97 31,97 31,96 32,96 32,95 33,95 33,94 34,94 34,93 35,93 35,92 36,92 36,91 37,91 37,90 43,85 43,83 44,83 44,79 43,79 42,77 37,77 37,78 35,78 35,79 34,79 34,80 33,80 33,81 32,81 32,82 31,82 31,83 30,83 30,84 29,84 29,85 28,85 28,86 27,86 27,87 26,87 26,88 25,88 25,89 24,89 24,90 23,90 18,96 15,96 15,97 14,97 14,96 9,95 9,94 5,91 5,89 6,89 6,88 7,88 7,87 8,87 8,86 9,86 9,85 10,85 10,84 11,84 16,78 0,78 0,70 1,70 1,68 2,68 3,66 6,66 6,65 33,65 33,64 35,63 35,58 34,58 33,56 5,56 5,55 3,55 3,54 1,53 1,51 0,51 0,43 16,43 16,42 15,42 15,41 14,41 14,40 13,40 13,39 12,39 12,38 11,38 11,37 5,32 5,30 6,30 9,26 11,26 11,25 18,25 18,26 19,26 19,27 20,27 20,28 21,28 21,29 22,29 22,30 23,30 23,31 24,31 24,32 25,32 25,33 26,33 26,34 27,34 27,35 28,35 28,36 29,36 29,37 30,37 35,43 37,43 37,44 42,44 42,43 44,42 44,38 43,38 43,36 42,36 42,35 41,35 41,34 40,34 40,33 39,33 39,32 38,32 38,31 37,31 37,30 36,30 36,29 35,29 35,28 34,28 34,27 33,27 33,26 32,26 32,25 31,25 31,24 25,19 25,17 24,17 24,12 26,11 26,9 27,9 29,6 32,6 32,7 33,7 33,8 34,8 34,9 35,9 35,10 36,10 36,11 42,16Z M55,46 54,46 54,47 53,47 53,48 52,48 52,49 46,54 46,67 47,67 47,68 48,68 48,69 49,69 54,75 67,75 67,73 68,73 68,72 69,72 69,71 75,66 75,65 74,65 74,56 75,56 75,55 74,55 74,54 73,54 73,53 72,53 72,52 71,52 66,46Z",fill:'#fff',fillRule:'evenodd',opacity:1})));
}
function planUpdateAge(uploadedAt,now=new Date()){
 const upload=new Date(uploadedAt);
 if(!Number.isFinite(upload.getTime()))return null;
 const swissDay=date=>date.toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'});
 const days=Math.max(0,Math.round((Date.parse(swissDay(now))-Date.parse(swissDay(upload)))/86400000));
 return days===0?'Aggiornato oggi':'Aggiornato '+days+(days===1?' giorno fa':' giorni fa');
}
function renderPhoneNavigation(page,setPage,now){
 const h=rainElement,state=getPlanState(now||new Date()),available=Boolean(state.upcoming);
 const go=target=>{setPage(target);window.scrollTo(0,0);};
 return h('nav',{className:'phone-navigation','aria-label':'Navigazione mobile'},
 page!==0?h('button',{type:'button',className:'phone-home-button','aria-label':'Homepage',onClick:()=>go(0)},renderPhoneHomeIcon()):null,
 h('div',{className:'phone-plan-buttons'},
 h('button',{type:'button','aria-pressed':page===1,onClick:()=>go(1)},
 h('span',null,'Piano di '+state.currentMonthName),
 state.current?h('small',null,planUpdateAge(state.current.file.uploadedAt,now||new Date())):null),
 h('button',{type:'button',disabled:!available,'aria-pressed':page===4,onClick:()=>{if(available)go(4);}},
 h('span',null,'Piano di '+state.upcomingMonthName),
 !available?h('small',null,'PDF non ancora disponibile'):null)));
}

function renderRefreshLogo(){return rainElement('svg',{className:'phone-pull-refresh-icon',width:26,height:26,viewBox:'0 0 120 121','aria-hidden':true,focusable:'false'},rainElement('path',{d:"M42,1 52,1 52,2 55,4 55,32 56,32 57,35 61,36 61,35 63,35 64,32 65,32 65,5 66,5 66,3 67,3 68,1 78,1 78,16 79,16 79,15 80,15 80,14 81,14 81,13 82,13 82,12 83,12 88,6 91,6 91,7 95,10 95,12 96,12 96,18 95,18 95,19 94,19 94,20 93,20 93,21 92,21 92,22 91,22 91,23 90,23 90,24 89,24 89,25 88,25 88,26 87,26 87,27 86,27 86,28 85,28 85,29 84,29 84,30 83,30 83,31 77,36 77,38 76,38 77,43 78,43 78,44 83,44 83,43 85,43 85,42 86,42 86,41 87,41 87,40 88,40 88,39 89,39 89,38 90,38 90,37 91,37 91,36 92,36 92,35 93,35 93,34 94,34 94,33 95,33 95,32 96,32 96,31 97,31 102,25 109,25 109,26 111,26 111,27 115,30 115,32 114,32 114,33 113,33 113,34 112,34 112,35 111,35 111,36 105,41 105,43 120,43 120,51 119,51 119,53 118,53 117,55 115,55 115,56 87,56 87,57 85,58 85,63 86,63 87,65 114,65 114,66 117,66 117,67 119,68 119,70 120,70 120,78 104,78 104,79 105,79 105,80 106,80 106,81 107,81 107,82 108,82 108,83 109,83 109,84 115,89 115,91 114,91 110,96 105,97 105,96 102,96 102,95 101,95 101,94 100,94 100,93 99,93 99,92 98,92 98,91 97,91 97,90 96,90 96,89 95,89 95,88 94,88 94,87 93,87 93,86 92,86 92,85 91,85 91,84 90,84 85,78 83,78 83,77 78,77 77,80 76,80 77,85 78,85 78,86 79,86 79,87 80,87 80,88 81,88 81,89 82,89 82,90 83,90 83,91 84,91 84,92 85,92 85,93 86,93 86,94 87,94 87,95 88,95 88,96 89,96 89,97 90,97 90,98 96,103 96,109 95,109 95,111 94,111 91,115 88,115 88,114 87,114 87,113 86,113 86,112 85,112 85,111 84,111 84,110 78,105 78,120 77,120 68,120 68,119 66,118 66,116 65,116 65,89 64,89 63,86 59,85 59,86 57,86 56,89 55,89 55,117 54,117 52,120 42,120 42,105 41,105 41,106 40,106 40,107 39,107 39,108 38,108 38,109 37,109 32,115 29,115 29,114 25,111 25,109 24,109 24,104 25,104 25,102 26,102 26,101 27,101 27,100 28,100 28,99 29,99 29,98 30,98 30,97 31,97 31,96 32,96 32,95 33,95 33,94 34,94 34,93 35,93 35,92 36,92 36,91 37,91 37,90 43,85 43,83 44,83 44,79 43,79 42,77 37,77 37,78 35,78 35,79 34,79 34,80 33,80 33,81 32,81 32,82 31,82 31,83 30,83 30,84 29,84 29,85 28,85 28,86 27,86 27,87 26,87 26,88 25,88 25,89 24,89 24,90 23,90 18,96 15,96 15,97 14,97 14,96 9,95 9,94 5,91 5,89 6,89 6,88 7,88 7,87 8,87 8,86 9,86 9,85 10,85 10,84 11,84 16,78 0,78 0,70 1,70 1,68 2,68 3,66 6,66 6,65 33,65 33,64 35,63 35,58 34,58 33,56 5,56 5,55 3,55 3,54 1,53 1,51 0,51 0,43 16,43 16,42 15,42 15,41 14,41 14,40 13,40 13,39 12,39 12,38 11,38 11,37 5,32 5,30 6,30 9,26 11,26 11,25 18,25 18,26 19,26 19,27 20,27 20,28 21,28 21,29 22,29 22,30 23,30 23,31 24,31 24,32 25,32 25,33 26,33 26,34 27,34 27,35 28,35 28,36 29,36 29,37 30,37 35,43 37,43 37,44 42,44 42,43 44,42 44,38 43,38 43,36 42,36 42,35 41,35 41,34 40,34 40,33 39,33 39,32 38,32 38,31 37,31 37,30 36,30 36,29 35,29 35,28 34,28 34,27 33,27 33,26 32,26 32,25 31,25 31,24 25,19 25,17 24,17 24,12 26,11 26,9 27,9 29,6 32,6 32,7 33,7 33,8 34,8 34,9 35,9 35,10 36,10 36,11 42,16Z M55,46 54,46 54,47 53,47 53,48 52,48 52,49 46,54 46,67 47,67 47,68 48,68 48,69 49,69 54,75 67,75 67,73 68,73 68,72 69,72 69,71 75,66 75,65 74,65 74,56 75,56 75,55 74,55 74,54 73,54 73,53 72,53 72,52 71,52 66,46Z",fill:'#f7a600',fillRule:'evenodd'}));}

function playPhoneRefreshTone(){
 // A quiet original two-note chime, started directly by the release gesture.
 try{
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  if(!AudioContextClass)return;
  const audio=new AudioContextClass();
  const play=()=>{
   const start=audio.currentTime;
   [[1046.5,0],[1318.5,.045]].forEach(([frequency,delay])=>{
    const oscillator=audio.createOscillator(),volume=audio.createGain();
    oscillator.type='sine';oscillator.frequency.value=frequency;
    volume.gain.setValueAtTime(0,start+delay);
    volume.gain.linearRampToValueAtTime(.045,start+delay+.009);
    volume.gain.exponentialRampToValueAtTime(.0001,start+delay+.16);
    oscillator.connect(volume);volume.connect(audio.destination);
    oscillator.start(start+delay);oscillator.stop(start+delay+.17);
   });
  };
  if(audio.state==='suspended')audio.resume().then(play).catch(()=>{});else play();
 }catch{/* Refresh still works when audio is unavailable. */}
}

function usePhonePullRefresh(phone){
 const [pull,setPull]=useState({distance:0,busy:false});
 useEffect(()=>{
  if(!phone)return;
  let startX=0,startY=0,distance=0,tracking=false,dragging=false,reloading=false,reloadTimer,fromNavigation=false;
  const reset=()=>{tracking=false;dragging=false;distance=0;setPull({distance:0,busy:false});};
  const start=(event)=>{
   if(reloading||event.touches.length!==1)return;
   fromNavigation=!!event.target.closest?.('.phone-navigation');
   if(!fromNavigation&&window.scrollY>4)return;
   // Allow ordinary scrolling inside any independently scrollable content.
   for(let el=event.target;!fromNavigation&&el&&el!==document.body&&el!==document.documentElement;el=el.parentElement){
    if(el.scrollTop>4&&/(auto|scroll)/.test(window.getComputedStyle(el).overflowY)&&el.scrollHeight>el.clientHeight)return;
   }
   startX=event.touches[0].clientX;startY=event.touches[0].clientY;
   distance=0;tracking=true;dragging=false;
  };
  const move=(event)=>{
   if(!tracking||reloading)return;
   if(event.touches.length!==1){reset();return;}
   const dy=event.touches[0].clientY-startY,dx=Math.abs(event.touches[0].clientX-startX);
   if(!dragging&&(dy<0||dx>Math.max(12,dy))){reset();return;}
   if(dy<=0&&!dragging)return;
   if(!fromNavigation&&window.scrollY>4){reset();return;}
   dragging=true;
   if(event.cancelable)event.preventDefault();
   distance=Math.min(80,Math.max(0,dy*.5));
   setPull({distance,busy:false});
  };
  const end=()=>{
   if(!tracking)return;
   if(dragging&&distance>=60){
    tracking=false;reloading=true;setPull({distance:60,busy:true});playPhoneRefreshTone();
    reloadTimer=window.setTimeout(()=>window.location.reload(),240);
   }else reset();
  };
  document.addEventListener('touchstart',start,{passive:true,capture:true});
  document.addEventListener('touchmove',move,{passive:false,capture:true});
  document.addEventListener('touchend',end,true);
  document.addEventListener('touchcancel',reset,true);
  return()=>{
   document.removeEventListener('touchstart',start,true);document.removeEventListener('touchmove',move,true);
   document.removeEventListener('touchend',end,true);document.removeEventListener('touchcancel',reset,true);
   window.clearTimeout(reloadTimer);
  };
 },[phone]);
 return pull;
}

function useLiveTio(){
 const [state,setState]=useState<any>({news:null,error:false,loading:true});
 useEffect(()=>{
  let alive=true,busy=false,controller;
  async function refreshNews(){
   if(busy||document.hidden)return;
   busy=true;controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),20000);
   try{
    const response=await fetch('https://unilabs-traffic-service.keengrove16.chatgpt.site/api/news',{cache:'no-store',credentials:'omit',signal:controller.signal});
    if(!response.ok)throw Error('News service unavailable');
    const payload=await response.json();
    if(payload.news?.provider!=='tio'||!Array.isArray(payload.news?.items)||!payload.news.items.length||!Number.isFinite(Date.parse(payload.news.updatedAt)))throw Error('Invalid news data');
    if(alive)setState({news:payload.news,error:!!payload.newsError,loading:false});
   }catch{
    if(alive)setState(old=>({...old,error:true,loading:false}));
   }finally{clearTimeout(timeout);busy=false;}
  }
  refreshNews();
  const interval=setInterval(refreshNews,180000);
  const visible=()=>{if(!document.hidden)refreshNews();};
  document.addEventListener('visibilitychange',visible);
  window.addEventListener('online',refreshNews);
  return()=>{alive=false;controller?.abort();clearInterval(interval);document.removeEventListener('visibilitychange',visible);window.removeEventListener('online',refreshNews);};
 },[]);
 return state;
}
function useLiveViasuisse(){
 const [state,setState]=useState<any>({traffic:null,error:false,loading:true});
 useEffect(()=>{
  let alive=true,busy=false,controller;
  async function refreshTraffic(){
   if(busy||document.hidden)return;
   busy=true;controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),20000);
   try{
    const response=await fetch('https://unilabs-traffic-service.keengrove16.chatgpt.site/api/traffic',{cache:'no-store',credentials:'omit',signal:controller.signal});
    if(!response.ok)throw Error('Traffic service unavailable');
    const payload=await response.json();
    if(payload.traffic?.source!=='Viasuisse'||!Array.isArray(payload.traffic?.items)||!Number.isFinite(Date.parse(payload.traffic.updatedAt)))throw Error('Invalid traffic data');
    if(alive)setState({traffic:payload.traffic,error:!!payload.trafficError,loading:false});
   }catch{
    if(alive)setState(old=>({...old,error:true,loading:false}));
   }finally{clearTimeout(timeout);busy=false;}
  }
  refreshTraffic();
  const interval=setInterval(refreshTraffic,180000);
  const visible=()=>{if(!document.hidden)refreshTraffic();};
  document.addEventListener('visibilitychange',visible);
  window.addEventListener('online',refreshTraffic);
  return()=>{alive=false;controller?.abort();clearInterval(interval);document.removeEventListener('visibilitychange',visible);window.removeEventListener('online',refreshTraffic);};
 },[]);
 return state;
}


type MedicalStudio={id:string;createdOn:string;name:string;street:string;postalCode:string;locality:string;pickups:Record<string,{morning?:string|null;afternoon?:string|null}>;startsOn?:string;streetViewEmbedUrl?:string;streetViewCapturedOn?:string;coordinates?:{lat:number;lon:number}};
function UnilabsBrand(){return <div className="unilabs-brand"><img className="logo" src="./unilabs-logo.png" alt="Unilabs"/><span><span>Servizio</span>{' '}<span>Esterno</span></span></div>;}
function StudioMap({studio,active}:{studio:MedicalStudio;active:boolean}){
 const [step,setStep]=useState(0);
 const [requested,setRequested]=useState(0);
 const [loaded,setLoaded]=useState([false,false,false,false,false]);
 const query=encodeURIComponent(studio.street+', '+studio.postalCode+' '+studio.locality+', Svizzera');
 const views=[14,16,17,19].map((zoom,index)=>({title:['Panoramica della zona','Quartiere dello studio','Indirizzo dello studio','Vista satellitare ravvicinata dello studio'][index],src:'https://maps.google.com/maps?q='+query+'&z='+zoom+(index===3?'&t=k':'')+'&output=embed'}));
 if(studio.streetViewEmbedUrl?.startsWith('https://www.google.com/maps/embed?'))views.push({title:'Street View della facciata dello studio',src:studio.streetViewEmbedUrl});
 useEffect(()=>{setStep(0);setRequested(0);setLoaded([false,false,false,false,false]);},[query]);
 useEffect(()=>{
  if(requested)return;
  if(active){setRequested(1);return;}
  const timer=setTimeout(()=>{if(!document.hidden)setRequested(1);},6000);
  return()=>clearTimeout(timer);
 },[active,requested]);
 // Load one additional view at a time; never discard loaded frames on rotation.
 useEffect(()=>{
  if(!requested||requested>=views.length)return;
  const timer=setTimeout(()=>setRequested(requested+1),loaded[requested-1]?1200:12000);
  return()=>clearTimeout(timer);
 },[requested,loaded[requested-1],query,views.length]);
 useEffect(()=>{
  setStep(0);
  if(!active||!loaded[0])return;
  const timers=[3000,6000,14000,22000].map((delay,index)=>setTimeout(()=>setStep(index+1),delay));
  return()=>timers.forEach(clearTimeout);
 },[active,loaded[0],query]);
 const shown=step>=4&&loaded[4]?4:step>=3&&loaded[3]?3:step>=2&&loaded[2]?2:step>=1&&loaded[1]?1:0;
 const captured=studio.streetViewCapturedOn&&/^\d{4}-(0[1-9]|1[0-2])$/.test(studio.streetViewCapturedOn)?new Date(studio.streetViewCapturedOn+'-01T12:00:00Z').toLocaleDateString('it-CH',{month:'long',year:'numeric',timeZone:'Europe/Zurich'}):null;
 const h=rainElement;
 return h('div',{className:'studio-map-with-note'},
  h('div',{className:'google-map-sequence'},
   ...views.slice(0,requested).map((view,index)=>h('iframe',{key:view.src,className:'google-map-view '+(shown===index?'is-current':''),style:{visibility:active&&shown===index?'visible':'hidden'},title:'Google Maps — '+view.title+', '+studio.street+', '+studio.locality,src:view.src,onLoad:()=>setLoaded(current=>current.map((value,i)=>i===index?true:value)),'aria-hidden':!active||shown!==index,tabIndex:active&&shown===index?0:-1,referrerPolicy:'no-referrer-when-downgrade',allowFullScreen:true})),
   !loaded[0]?h('div',{className:'studio-map-loading',role:'status'},h('strong',null,studio.street),h('span',null,studio.postalCode+' '+studio.locality),h('small',null,'Caricamento della mappa…')):null),
  shown===4?h('p',{className:'streetview-date-note',role:'note'},
   h('svg',{viewBox:'0 0 24 24',width:24,height:24,fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinejoin:'round','aria-hidden':true},h('path',{d:'M12 3 22 21H2Z'}),h('path',{d:'M12 9v5'}),h('circle',{cx:12,cy:18,r:1,fill:'currentColor',stroke:'none'})),
   h('span',null,(captured?'Foto Street View di '+captured:'Foto Street View: data non disponibile')+' — l’aspetto attuale dello studio potrebbe essere diverso.')):null);
}
function studioStartLabel(startsOn:string|undefined,now:Date){
 if(!startsOn)return null;
 const today=now.toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'});
 if(today===startsOn)return 'Inizia oggi';
 const date=new Date(startsOn+'T12:00:00');
 if(!Number.isFinite(date.getTime()))return null;
 if(today>startsOn)return 'Iniziato il '+date.toLocaleDateString('it-CH',{day:'numeric',month:'long',timeZone:'Europe/Zurich'});
 return 'Inizia '+date.toLocaleDateString('it-CH',{weekday:'long',day:'numeric',month:'long',timeZone:'Europe/Zurich'});
}
function isMedicalStudioPreview(){return new URLSearchParams(window.location.search).get('anteprima')==='studio';}
function isMedicalStudioVisible(studio:MedicalStudio,now:Date){
 const day=now.toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'});
 if(studio.createdOn&&day<studio.createdOn)return false;
 if(!studio.startsOn)return true;
 const expiry=new Date(studio.startsOn+'T00:00:00Z');
 if(!Number.isFinite(expiry.getTime()))return false;
 expiry.setUTCDate(expiry.getUTCDate()+3);
 return day<=expiry.toISOString().slice(0,10);
}
function useMedicalStudios(){
 const [studio,setStudio]=useState<MedicalStudio[]>([]);
 useEffect(()=>{let alive=true;async function refresh(){try{const response=await fetch('./medical-studio.json?t='+Date.now(),{cache:'no-store'});if(!response.ok)throw Error('Studio non disponibile');const value=await response.json();if(alive&&Array.isArray(value.studios))setStudio(value.studios.filter((entry:any)=>entry.id&&entry.name&&entry.street&&entry.locality&&entry.pickups));}catch{}}refresh();const timer=setInterval(refresh,180000);return()=>{alive=false;clearInterval(timer);};},[]);
 return studio;
}

export default function Home(){
 const [liveWeather,setLiveWeather]=useState({});
 useEffect(()=>observeWeather(next=>setLiveWeather(old=>selectWeather(old,next))),[]);
 const studios=useMedicalStudios();
 const liveTraffic=useLiveViasuisse();
 const liveNews=useLiveTio();
 const [phone,setPhone]=useState(()=>isPhoneDisplay());
 const pull=usePhonePullRefresh(phone);
 const [now,setNow]=useState<Date|null>(null);const [rotationPage,setPage]=useState(()=>isMedicalStudioPreview()?5:isCurrentPlanPreview()?1:isNextPlanPreview()?(isNextPlanAvailable()?4:1):0);const [snapshot,setData]=useState<any>({});const [failed,setFailed]=useState(false);const [controls,setControls]=useState(false);
 useEffect(()=>{const resize=()=>{document.documentElement.style.setProperty('--tv-scale',String(Math.min(window.innerWidth/1920,window.innerHeight/1080)));const mobile=isPhoneDisplay();setPhone(mobile);if(mobile&&!isMedicalStudioPreview())setPage(p=>p===2||p===3||p>=5?0:p);};resize();window.addEventListener('resize',resize);setNow(new Date());const clock=setInterval(()=>{setNow(previous=>{const next=new Date();return previous&&Math.floor(previous.getTime()/60000)===Math.floor(next.getTime()/60000)?previous:next;});if(!isSwissMapTime())setPage(p=>p===3?0:p);},1000);let alive=true;async function refresh(){try{const r=await fetch('./data.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error();const d=await r.json();if(alive){setData((old:any)=>({...d,weather:d.weather??old.weather,news:d.news??old.news}));setFailed(false);}}catch{if(alive)setFailed(true);}}refresh();const poll=setInterval(refresh,180000);const visibility=()=>{if(!document.hidden)refresh();};document.addEventListener('visibilitychange',visibility);return()=>{window.removeEventListener('resize',resize);alive=false;clearInterval(clock);clearInterval(poll);document.removeEventListener('visibilitychange',visibility);};},[]);
 const planOnly=!phone&&isPlanOnly(now||new Date());
 const page=planOnly?1:rotationPage;
 const data=selectWeather(snapshot,liveWeather);
 const visibleStudios=studios.filter(studio=>isMedicalStudioVisible(studio,now||new Date()));
 const studioRotationKey=visibleStudios.map(studio=>studio.id).join('|');
 const planState=getPlanState(now||new Date());
 const advent=!phone&&!planOnly&&scheduledAdvent(now||new Date());
 useEffect(()=>{if(page===ADVENT_SCREEN&&!advent)setPage(0);},[advent,page]);
 useEffect(()=>{const main=document.querySelector('#root>main');main?.classList.toggle('adv-showing',page===ADVENT_SCREEN);},[page]);
 useEffect(()=>{if(studios.length&&page>=5&&page-5>=visibleStudios.length)setPage(0);},[studioRotationKey,page]);
 const nextPlanAvailable=planState.nextAvailable||(phone&&Boolean(planState.upcoming));
 useEffect(()=>{if(page===4&&!nextPlanAvailable)setPage(1);},[planState.period,nextPlanAvailable,page]);
 useEffect(()=>{
  if(planOnly){setPage(0);return;}
  if(phone||isCurrentPlanPreview()||isNextPlanPreview()||isMedicalStudioPreview())return;const rotation=setTimeout(()=>setPage(p=>{if(isPhoneDisplay())return p;const pages=[...planRotation(),...visibleStudios.map((studio,index)=>5+index)];return pages[(pages.indexOf(p)+1)%pages.length];}),page===0?25000:page===2?7000:page===3?10000:page>=5?28000:20000);return()=>clearTimeout(rotation);},[page,phone,nextPlanAvailable,studioRotationKey,planOnly]);
 useEffect(()=>{if(!controls)return;const t=setTimeout(()=>setControls(false),3500);return()=>clearTimeout(t);},[controls]);
 if(planOnly)return <main key="plan-only"><section className="plan screen active">{renderWorkPlan(now,false,true)}</section></main>;
 const week=data.week;
 const rainWindow=(day:string)=>{
  if(!week?.hourly)return 'Orari non disponibili';
  const slots=week.hourly.filter((h:any)=>new Date(h.start).toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'})===day&&h.amount>=0.1);
  if(!slots.length)return 'Nessuna prevista';
  const groups:any[]=[];slots.forEach((h:any)=>{const last=groups[groups.length-1];if(last&&last.end===h.start)last.end=h.end;else groups.push({...h});});
  return groups.map(g=>fmtTime(g.start)+'–'+fmtTime(g.end)).join(', ');
 };
 const w=data.weather;
 const todayForecast=w?.forecast.find((day:any)=>day.dayDate===(now||new Date()).toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'}));
 const n=liveNews.news&&(!data.news||Date.parse(liveNews.news.updatedAt)>=Date.parse(data.news.updatedAt))?liveNews.news:data.news;const trafficCandidate=liveTraffic.traffic||data.traffic;const trafficAge=trafficCandidate?Date.now()-Date.parse(trafficCandidate.updatedAt):Infinity;const traffic=trafficAge<=900000?trafficCandidate:null;const staleTraffic=liveTraffic.error||(!liveTraffic.loading&&!traffic)||trafficAge>900000;const staleWeather=w?Date.now()-w.current.time>1800000:failed||data.weatherError;const staleNews=(liveNews.error&&(!n||Date.now()-Date.parse(n.updatedAt)>180000))||(n&&Date.now()-Date.parse(n.updatedAt)>1800000);
 return <main onPointerMove={()=>setControls(true)}>
  {phone&&<div className={'phone-pull-refresh '+(pull.busy?'is-refreshing':'')} style={{opacity:pull.distance>8?1:0,transform:'translate(-50%, '+(Math.min(pull.distance,60)-70)+'px)'}} role="status" aria-live="polite">
   {renderRefreshLogo()}
   <span>{pull.busy?'Aggiornamento…':pull.distance>=60?'Rilascia per aggiornare':'Tira per aggiornare'}</span>
  </div>}
  {renderPhoneNavigation(page,setPage,now)}
  <section className={'dashboard screen '+(page===0?'active':'')} aria-hidden={page!==0}>
   <header><div><div className="date">{renderBrandDate(now)}</div></div>{!phone&&<time className="header-clock">{now?fmtTime(now):'—'}</time>}<UnilabsBrand/></header>
   <div className="content">{!phone&&<HomeVan active={page===0}/>}<article className="weather card"><div className="weather-heading"><div className="section-label">METEO LOCALE</div><h1>Manno</h1></div><div className="weather-now"><span className="temperature">{w?Math.round(w.current.temperature)+'°':'—'}</span><span className="weather-icon">{w&&<WeatherIcon code={w.current.iconV2??w.current.icon} size={120} current/>}</span></div><p className="weather-note">{w?(staleWeather?'Ultimo rilevamento disponibile':'Temperatura attuale'):staleWeather?'Meteo temporaneamente non disponibile':'Caricamento del meteo…'}</p>
    {todayForecast&&<><div className="today"><div><span>Minima</span><strong>{todayForecast.temperatureMin}°</strong></div><div><span>Massima</span><strong>{todayForecast.temperatureMax}°</strong></div><div><span>Pioggia</span><strong>{todayForecast.precipitation} <small>mm</small></strong></div></div></>}
    {renderEphemerides(now)}
    {renderTodayRain(week?.hourly,now)}
    <div className="week-heading">PROSSIMI 5 GIORNI</div><div className="week-columns"><span>Giorno</span><span>Min / max °C</span><span className="rain-column"><Droplets size={19}/> Precipitazioni (mm)<small>Fascia oraria</small></span></div><div className="week-list">{week?week.days.filter((d:any)=>d.dayDate>(now||new Date()).toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'})).slice(0,5).map((d:any)=><div className="week-row" key={d.dayDate}><div className="week-day"><span>{new Date(d.dayDate+'T12:00:00').toLocaleDateString('it-CH',{weekday:'short'})}</span><span className="week-day-number">{Number(d.dayDate.slice(-2))}</span></div>{renderForecastWeatherIcon(d.iconDay,d.precipitation)}<div className="week-temperatures">{d.temperatureMin}° <strong>{d.temperatureMax}°</strong></div><div className={"week-rain "+(d.precipitation===0?"dry":"")}><strong className="forecast-rain-amount">{renderForecastRain(d.precipitation)}{Number.isFinite(d.precipitation)?d.precipitation.toLocaleString("it-CH",{maximumFractionDigits:1})+" mm":"—"}</strong>{d.precipitation>0&&<span className="rain-hours">{rainWindow(d.dayDate)==="Nessuna prevista"?"Orario non disponibile":rainWindow(d.dayDate)}</span>}</div></div>):<p className="empty">{data.weekError?'Previsioni non disponibili':'Caricamento…'}</p>}</div>
    
    
    <div className="source"><a href="https://www.meteosvizzera.admin.ch/previsioni-locali/manno/6928.html" target="_blank" rel="noreferrer">Fonte: MeteoSvizzera</a>{w&&<span>Rilevato alle {fmtTime(new Date(w.current.time))}</span>}{staleWeather&&!w&&<span className="warning">Connessione alla fonte in attesa</span>}</div>
   </article><div className="right-column"><article className="news card"><div className="news-header"><div><div className="section-label">ULTIME NOTIZIE DAL TICINO</div></div><img className="tio-logo" src="./tio-logo.png" alt="Ticinonline"/></div><div className="news-list">{n?n.items.slice(0,3).map((item:any,i:number)=><a className="news-item" key={item.link} href={item.link} target="_blank" rel="noreferrer">{item.image&&<img className="news-photo" src={item.image} alt="" onError={e=>{e.currentTarget.style.visibility='hidden';}}/>}<div className="news-copy"><div className="news-meta"><span className="news-location">{item.category||'Attualità'}</span>{item.date&&!isNaN(Date.parse(item.date))?' · '+fmtTime(item.date):''}</div><h3>{item.title}</h3>{item.description&&<p className="news-description">{item.description}</p>}</div></a>):<div className="empty">{staleNews?'Notizie temporaneamente non disponibili':'Caricamento delle ultime notizie…'}</div>}</div><div className="source"><a href="https://www.tio.ch/ticino" target="_blank" rel="noreferrer">Fonte: tio.ch</a><span>{staleNews?'Aggiornamento in attesa':n?'Aggiornato alle '+fmtTime(n.updatedAt):''}</span></div></article><article className="traffic card"><div className="traffic-header"><div><div className="section-label">VIABILITÀ IN TICINO</div></div></div><div className="traffic-list">{traffic?.items?.length?[...traffic.items].sort((a:any,b:any)=>(Date.parse(b.changedAt)||0)-(Date.parse(a.changedAt)||0)).slice(0,2).map((item:any)=><div className="traffic-item" key={item.id}><p>{item.changedAt&&!isNaN(Date.parse(item.changedAt))&&<time dateTime={item.changedAt} title="Ultimo aggiornamento della segnalazione" style={{fontWeight:700,fontVariantNumeric:"tabular-nums"}}>{fmtTime(item.changedAt)} · </time>}{item.location&&item.text.startsWith(item.location)?<><strong className="traffic-location">{item.location}</strong>{item.text.slice(item.location.length)}</>:item.text}</p></div>):<p className="traffic-empty">{staleTraffic?'Informazioni sul traffico temporaneamente non disponibili':traffic?'Nessuna segnalazione attiva in Ticino':'Caricamento delle informazioni sul traffico…'}</p>}</div><div className="source"><a href="https://viasuisse.ch/it/home-2/" target="_blank" rel="noreferrer">Fonte: Viasuisse</a><span>{staleTraffic?'Aggiornamento in attesa':traffic?'Aggiornato alle '+fmtTime(traffic.updatedAt):''}</span></div></article></div></div>
   <footer><small className="creator-copyright">© SimDev3D</small><span>— Unilabs Ticino · Centro Galleria 3, Via Cantonale 4, 6928 Manno —</span><div className="page-dots"><i className="selected"/><i/><i/><i/><i/></div></footer><div className="progress" key={page===0?'dashboard':'hidden'}/>
  </section>
  <section className={'plan screen '+(page===1?'active':'')} aria-hidden={page!==1}>{renderWorkPlan(now)}<div className="progress" key={page===1?"plan":"plan-hidden"}/></section>
  {page===ADVENT_SCREEN&&advent&&<section className="advent-tv-screen screen active">{rainElement('advent-window',{day:advent.day})}</section>}
  {nextPlanAvailable&&<section className={'plan next-plan screen '+(page===4?'active':'')} aria-hidden={page!==4}>{renderWorkPlan(now,true)}<div className="progress" key={page===4?"next-plan":"next-plan-hidden"}/></section>}
  <section className={'plan van-screen screen '+(page===2?'active':'')} aria-hidden={page!==2}><img src="./furgone-autunno.png" alt="Servizio Esterno Unilabs in autunno"/><div className="progress" style={{animationDuration:"7s"}} key={page===2?"autumn":"autumn-hidden"}/>{renderTravelVan(page===2)}</section>
  <section className={'dashboard swiss-map-screen screen '+(page===3?'active':'')} aria-hidden={page!==3}>
   <header><div><div className="date">{renderBrandDate(now)}</div></div>{!phone&&<time className="header-clock">{now?fmtTime(now):'—'}</time>}<UnilabsBrand/></header>
   <article className="swiss-map-card card"><div className="map-heading"><div><div className="section-label">METEO IN SVIZZERA</div><h2>Le previsioni di oggi</h2></div><div className="map-legend">Temperature minime / massime · °C</div></div>
   <svg className="national-map" viewBox="124 30 1152 688" role="img" aria-label="Previsioni meteo nelle principali città della Svizzera">
    <svg x="160" y="20" width="1080" height="720" viewBox="3 3 2042 1359" overflow="hidden"><image href="./switzerland-relief-new.png" width="2048" height="1365"/></svg>
    {data.swissWeather?.cities?.map((city:any)=>{const day=(now||new Date()).toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'});const forecast=city.forecasts.find((f:any)=>f.date_iso===day);if(!forecast)return null;const positions:Record<string,number[]>={'100300':[360,770],'120100':[100,1030],'195000':[710,970],'300400':[730,530],'400100':[780,210],'600300':[1095,590],'690000':[1335,1185],'700000':[1565,650],'800100':[1185,360],'900000':[1440,310]};const position=positions[String(city.location_id)];if(!position)return null;const x=160+(position[0]-3)*1080/2042;const y=20+(position[1]-3)*720/1359;return <g key={city.location_id} transform={'translate('+x+','+y+')'} className="map-city"><circle r="4" fill="#de4d18"/><rect x="-74" y="-92" width="148" height="84" rx="25" fill="white" stroke="#e6ded8"/><text textAnchor="middle" y="-67" className="map-city-name">{city.location_name}</text><g className="map-weather-icon" transform="translate(-60,-54)"><WeatherIcon code={forecast.weather_symbol_id} size={38}/></g><text y="-29" className="map-city-temp" textAnchor="middle"><tspan x="9" fill="#7a858e" fontWeight="400">{forecast.temp_low}°</tspan><tspan x="49" fill="#27313b">{forecast.temp_high}°</tspan></text></g>;})}
   </svg>
   {!data.swissWeather&&<p className="map-unavailable">Previsioni temporaneamente non disponibili</p>}
   <div className="source"><a href="https://www.meteosvizzera.admin.ch/#tab=forecast-map" target="_blank" rel="noreferrer">Fonte: MeteoSvizzera</a><span>{data.swissWeatherError||failed?'Aggiornamento in attesa':data.swissWeather?'Aggiornato alle '+fmtTime(data.swissWeather.updatedAt):''}</span></div></article>
   <footer><small className="creator-copyright">© SimDev3D</small><span>— Unilabs Ticino · Centro Galleria 3, Via Cantonale 4, 6928 Manno —</span><div className="page-dots"><i/><i/><i/><i className="selected"/><i/></div></footer><div className="progress" style={{animationDuration:'10s'}} key={page===3?'swiss-map':'swiss-map-hidden'}/>
  </section>

  {(!phone||isMedicalStudioPreview())&&visibleStudios.map((studio,studioIndex)=><section key={studio.id} className={'dashboard clinic-screen screen '+(page===5+studioIndex?'active':'')} aria-hidden={page!==5+studioIndex}>
   <header><div><div className="date">{renderBrandDate(now)}</div></div>{!phone&&<time className="header-clock">{now?fmtTime(now):'—'}</time>}<UnilabsBrand/></header>
   <div className="clinic-title-row"><h2>Nuovo Studio Medico</h2></div>
   {studio?<div className="clinic-content"><div className="clinic-details">
    <article className="clinic-address-card card"><div className="section-label">STUDIO MEDICO</div><h1>{studio.name}</h1><address><strong>{studio.street}</strong><span>{studio.postalCode} {studio.locality}</span></address></article>
    <article className="clinic-schedule-card card"><div className="section-label">Orario di Ritiro Fisso</div>{studio.startsOn&&<p className="clinic-start-date">{studioStartLabel(studio.startsOn,now||new Date())}</p>}<div className="clinic-week">{[['Lu','Lunedì'],['Ma','Martedì'],['Me','Mercoledì'],['Gio','Giovedì'],['Ve','Venerdì']].map(([key,label])=><div key={key} className={'clinic-day '+(studio.pickups[key]?.morning||studio.pickups[key]?.afternoon?'has-day-pickup':'no-day-pickup')}>{key==='Ve'&&<PickupVan active={page===5+studioIndex}/>}<span>{label}</span><div className={'clinic-slot '+(studio.pickups[key]?.morning?'has-pickup':'no-pickup')}><small>Mattina</small><strong className="clinic-pickup-time">{studio.pickups[key]?.morning||'—'}{renderPickupCheck(key,studio.pickups[key]?.morning,now,studio.startsOn)}</strong></div><div className={'clinic-slot '+(studio.pickups[key]?.afternoon?'has-pickup':'no-pickup')}><small>Pomeriggio</small><strong className="clinic-pickup-time">{studio.pickups[key]?.afternoon||'—'}{renderPickupCheck(key,studio.pickups[key]?.afternoon,now,studio.startsOn)}</strong></div></div>)}</div></article>
   </div><article className="clinic-map-card card"><div className="clinic-map-heading"><div className="section-label">DOVE TROVARLO</div><span>{studio.postalCode} {studio.locality}</span></div><StudioMap studio={studio} active={page===5+studioIndex}/><div className="source"><span>Google Maps</span><span>{studio.street} · {studio.locality}</span></div></article></div>:<div className="empty">Caricamento dello studio medico…</div>}
   <footer><small className="creator-copyright">© SimDev3D</small><span>— Unilabs Ticino · Centro Galleria 3, Via Cantonale 4, 6928 Manno —</span><div className="page-dots"><i/><i/><i/><i/><i className="selected"/></div></footer><div className="progress" style={{animationDuration:'28s'}} key={page===5+studioIndex?'medical-studio-'+studio.id:'medical-studio-hidden-'+studio.id}/>
  </section>)}
  <button className={'fullscreen '+(controls?'show':'')} onFocus={()=>setControls(true)} onClick={()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.();}}>Schermo intero</button>
 </main>;
}

import {createRoot} from "react-dom/client";
createRoot(document.getElementById("root")!).render(<Home/>);
// Medical studio pickup start date follows Europe/Zurich calendar days.
// Each medical studio owns its creation date, start date and expiry window.
// Direct studio preview also supports phones without changing home rotation.
// Studio expiry is now three days following the first pickup date.
// Pickup schedule uses a single title.
