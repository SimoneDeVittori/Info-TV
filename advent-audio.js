// Small, locally synthesized music-box arrangements. One audio bus per performance.
let context;
export async function enableAdventSound(){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio)return false;
 try{
  context ||= new Audio();
  if(context.state!=='running')await context.resume();
  return context.state==='running';
 }catch{return false;}
}
for(const name of ['pointerdown','keydown','touchend']){
 document.addEventListener(name,()=>{void enableAdventSound()},{once:true,capture:true,passive:true});
}
export function playScore(entry){
 if(!context||context.state!=='running')return null;
 const bus=context.createGain(),sources=[];
 bus.gain.value=.36;bus.connect(context.destination);
 const scale=[0,2,4,5,7,9,11,12];
 const hz=midi=>440*2**((midi-69)/12);
 const start=context.currentTime+.035,beat=60/entry.tempo;
 function bell(time,midi,volume,tail,bright){
  for(const [ratio,level,decay] of [[1,1,1],[2,.30,.64],[bright?3.01:3,.12,.36]]){
   const o=context.createOscillator(),g=context.createGain();
   o.frequency.value=hz(midi)*ratio;o.connect(g);g.connect(bus);
   g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(volume*level,time+.014);
   g.gain.exponentialRampToValueAtTime(.0001,time+tail*decay);
   o.start(time);o.stop(time+tail*decay+.04);
   o.onended=()=>{o.disconnect();g.disconnect()};sources.push(o);
  }
 }
 [...entry.melody].forEach((note,i)=>{
  if(note!=='0')bell(start+i*beat,entry.tonic+scale[+note-1],.25,1.25,true);
 });
 [...entry.bass].forEach((note,i)=>{
  const time=start+i*3*beat;const root=entry.tonic-24+scale[+note-1];
  bell(time,root,.18,1.65,false);bell(time+beat,root+7,.09,1.2,false);
 });
 return ()=>{bus.disconnect();for(const o of sources){try{o.stop()}catch{}}};
}
