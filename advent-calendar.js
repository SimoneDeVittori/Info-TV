// Advent 2026. Each score is its own phrase: scale degrees, with 0 for a rest.
export const ADVENT_SCREEN = -24;
export const windows = [
 [1,"Una stella di troppo","Un elfo è rimasto incastrato nella grande stella dell’albero. Spuntano solo faccia, mani e scarponi.",74,166,'1358087653501','1451'],
 [2,"Consegna fuori binario","Un elfo guida un trenino troppo piccolo, con le ginocchia sotto il mento e i regali sul vagone.",67,196,'1155153654321','1541'],
 [3,"Chi ha spento la candela?","Un soffio troppo forte ha coperto di zucchero a velo la faccia di una renna.",72,126,'135706543201','1641'],
 [4,"La coda con il fiocco","Una volpe cerca il suo regalo e scopre che l’elfo ha infiocchettato la sua coda.",69,190,'5313520614641','1461'],
 [7,"Pattini al contrario","Un pinguino seduto sul ghiaccio guarda stupito i pattini indossati sulle ali.",74,185,'3458532054321','2451'],
 [8,"Posta per il postino","Un elfo postino sbuca da una busta gigante già pronta per la spedizione.",70,155,'135683056531','1645'],
 [9,"Sotto la campana","Un elfo porta una campana in testa e cerca di capire da dove arrivi il suono.",72,180,'5853531465421','1514'],
 [10,"Una renna tutta illuminata","Una renna avvolta nelle lucine guarda l’elfo che ha finalmente trovato la spina.",65,138,'135606853201','1461'],
 [11,"La pallina indiscreta","Una renna vede il proprio naso gigantesco riflesso in una pallina rossa.",69,168,'853565034321','1561'],
 [14,"Il naso in prestito","Un coniglio mangia la punta della carota mentre il pupazzo di neve cerca di guardarsi il naso.",67,175,'1133558065421','1451'],
 [15,"La slitta in retromarcia","Una renna si è seduta sulla slitta e guarda Babbo Natale che la tira a fatica.",74,192,'5358653124541','1541'],
 [16,"Fuga dalla glassa","Un omino di pan di zenzero ha decorato il pasticcere con baffi di glassa.",72,184,'132435608531','1465'],
 [17,"La neve dalla parte sbagliata","Dentro la sfera è sereno. Fuori, un elfo siede sotto un mucchio di neve.",71,142,'853206435201','1641'],
 [18,"Il cavaliere distratto","Un elfo seduto al contrario sul cavallino tiene le redini dalla parte della coda.",65,174,'153563153421','1514'],
 [21,"L’albero con gli stivali","Da sotto l’abete addobbato spuntano gli scarponi dell’elfo e due occhi imbarazzati.",70,153,'123568075431','1451'],
 [22,"Un bagno di cioccolata","Un omino di pan di zenzero si rilassa nella cioccolata usando un marshmallow come salvagente.",67,148,'315305686531','1641'],
 [23,"Il regalo si è incartato","L’elfo ha impacchettato se stesso, lasciando il regalo ancora sul tavolo.",72,172,'113583056781','1541'],
 [24,"Parcheggio sul camino","La renna osserva gli stivali di Babbo Natale che spuntano da un camino troppo stretto.",74,181,'8531356817541','1451']
].map(([day,title,alt,tonic,tempo,melody,bass])=>({day,title,alt,tonic,tempo,melody,bass}));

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
