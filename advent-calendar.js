// Advent 2026. Each score is its own phrase: scale degrees, with 0 for a rest.
export const ADVENT_SCREEN = -24;
export const windows = [
 [1,'La prima stella','forest','star',74,166,'1358087653501','1451'],
 [2,'Il trenino dei regali','village','train',67,196,'1155153654321','1541'],
 [3,'La luce della candela','workshop','candle',72,126,'135706543201','1641'],
 [4,'La volpe tra gli abeti','forest','fox',69,190,'5313520614641','1461'],
 [7,'Il pinguino pattinatore','lake','penguin',74,185,'3458532054321','2451'],
 [8,'La lettera in volo','village','letter',70,155,'135683056531','1645'],
 [9,'Il duetto delle campane','village','bells',72,180,'5853531465421','1514'],
 [10,'La lanterna nel bosco','forest','lantern',65,138,'135606853201','1461'],
 [11,'La pallina di rubino','workshop','bauble',69,168,'853565034321','1561'],
 [14,'Il pupazzo prende forma','village','snowman',67,175,'1133558065421','1451'],
 [15,'La slitta dei pacchi','lake','sleigh',74,192,'5358653124541','1541'],
 [16,'Il biscotto ballerino','workshop','cookie',72,184,'132435608531','1465'],
 [17,'Neve nella sfera','workshop','globe',71,142,'853206435201','1641'],
 [18,'Il cavallino a dondolo','workshop','horse',65,174,'153563153421','1514'],
 [21,'Mille luci sull’abete','forest','tree',70,153,'123568075431','1451'],
 [22,'La cioccolata fumante','workshop','cocoa',67,148,'315305686531','1641'],
 [23,'Il regalo a sorpresa','village','gift',72,172,'113583056781','1541'],
 [24,'Il volo della Vigilia','forest','santa',74,181,'8531356817541','1451']
].map(([day,title,backdrop,actor,tonic,tempo,melody,bass])=>({day,title,backdrop,actor,tonic,tempo,melody,bass}));

export const previewURL = day => '?anteprima=avvento'+(day?'-'+String(day).padStart(2,'0'):'');
export function adventPreview(search){
 const value=new URLSearchParams(search).get('anteprima');
 if(value==='avvento')return 'gallery';
 return windows.find(entry=>value==='avvento-'+String(entry.day).padStart(2,'0'))||null;
}
const zurichClock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Zurich',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'});
export function scheduledAdvent(now=new Date()){
 const parts=Object.fromEntries(zurichClock.formatToParts(now).map(part=>[part.type,part.value]));
 if(parts.year!=='2026'||parts.month!=='12'||+parts.hour<8||+parts.hour>=11)return null;
 return windows.find(entry=>entry.day===+parts.day)||null;
}
