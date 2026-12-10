// Advent 2026. Each score is its own phrase: scale degrees, with 0 for a rest.
export const ADVENT_SCREEN = -24;
export const windows = [
 [1,"Una stella di troppo","Un collega sbuca da una stella dorata troppo grande per il piccolo abete.",74,166,'1358087653501','1451'],
 [2,"Mille franchi in volo","Il collega con il cappellino beige spunta dalla busta gigante e cerca di raggiungere la banconota da 1000 franchi nel becco del pettirosso.",67,196,'1155153654321','1541'],
 [3,"Il salvataggio del guanto","Due colleghi cercano di liberare Babbo Natale dal camino e gli sfilano il guanto.",72,126,'135706543201','1641'],
 [4,"Il panettone capocuoco","Il collega in grembiule rosso presenta un panettone gigante che indossa il suo cappello da cuoco.",69,190,'5313520614641','1461'],
 [7,"Pattini al contrario","Sul lago ghiacciato un collega guarda il pinguino che porta i pattini sulle ali.",74,185,'3458532054321','2451'],
 [8,"Il naso in prestito","Un coniglio tira la carota mentre il collega sistema il naso del pupazzo di neve.",70,155,'135683056531','1645'],
 [9,"Il braccio infiocchettato","Il collega guarda sorridendo il suo braccio avvolto nella rete dorata degli abeti, con un fiocco rosso e una pallina di Natale.",72,180,'5853531465421','1514'],
 [10,"Babbo Natale e le lasagne leggerissime","Il collega vestito da Babbo Natale, con il pancione e senza barba, regge una teglia gigante di lasagne con quattro grossi pezzi di burro.",65,138,'135606853201','1461'],
 [11,"L’elfo dal dentista","L’elfo con gli occhiali e l’orecchino guarda terrorizzato il dente tra le pinze del dentista. Dal suo portafoglio spuntano banconote da mille franchi svizzeri.",69,168,'853565034321','1561'],
 [14,"Consegna fuori binario","Un collega guida un trenino carico di regali con le ginocchia sotto il mento.",67,175,'1133558065421','1451'],
 [15,"Servizio slitta di prima classe","Due colleghi spingono e tirano la slitta della renna che sorseggia il tè, mentre il terzo consulta la mappa al contrario.",74,192,'5358653124541','1541'],
 [16,"Fuga dalla glassa","Il collega si ritrova con baffi di glassa accanto al pasticcere di pan di zenzero.",72,184,'132435608531','1465'],
 [17,"La neve dalla parte sbagliata","Il collega scuote la sfera di vetro e si ritrova la neve in testa.",71,142,'853206435201','1641'],
 [18,"Il cavaliere distratto","Nella bottega dei giocattoli un collega offre una carota alla coda del cavallino a dondolo.",65,174,'153563153421','1514'],
 [21,"Il fiocco è sul collega","Tre colleghi raddrizzano l’abete in piazza e uno finisce impacchettato nel nastro rosso.",70,153,'123568075431','1451'],
 [22,"Un bagno di cioccolata","La collega guarda l’omino di pan di zenzero a mollo nella sua cioccolata.",67,148,'315305686531','1641'],
 [23,"Il regalo si è incartato","Il collega si è impacchettato con carta e fiocco mentre il regalo è ancora sul tavolo.",72,172,'113583056781','1541'],
 [24,"Il fiocco di Natale","Gli undici colleghi in maglione natalizio avvolgono un enorme regalo davanti all’albero. Il nastro rosso finisce anche intorno alle loro braccia.",74,181,'8531356817541','1451']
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
 if(parts.year!=='2026'||parts.month!=='12'||+parts.hour<8||+parts.hour>=18)return null;
 return windows.find(entry=>entry.day===+parts.day)||null;
}
