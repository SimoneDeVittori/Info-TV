// Original articulated paper-theatre props. Figures share a 240 × 210 stage.
const gold='#f3bd57',light='#ffedbb',red='#b53540',pine='#236359',ink='#243749',snow='#fff4de';
const path=(d,fill,extra='')=>`<path d="${d}" fill="${fill}" ${extra}/>`;
const line=(d,color,width=4)=>path(d,'none',`stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`);
const oval=(x,y,rx,ry,fill)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const box=(x,y,w,h,fill,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const group=(cls,art)=>`<g class="${cls}">${art}</g>`;
const move=(x,y,size,art)=>`<g transform="translate(${x} ${y}) scale(${size})">${art}</g>`;
function star(x,y,r,color=gold){
 const pts=Array.from({length:10},(_,i)=>[x+Math.sin(i*Math.PI/5)*r*(i%2?.44:1),y-Math.cos(i*Math.PI/5)*r*(i%2?.44:1)]);
 return path('M'+pts.map(p=>p.join(' ')).join('L')+'Z',color);
}
function gift(x,y,w,h,color,ribbon){
 return box(x,y,w,h,color,3)+box(x+w*.42,y,w*.16,h,ribbon)+box(x-2,y-4,w+4,9,color,2)+
 line(`M${x+w*.5} ${y}q-24 -4 -15 -13q10 -3 15 13q19 -24 20 -12q2 8 -20 12`,ribbon,3);
}
function wheel(x){return oval(x,159,19,19,ink)+oval(x,159,13,13,gold)+
 `<g transform="translate(${x} 159)">`+group('wheel-spin',line('M-12 0h24M0 -12v24',red,3)+oval(0,0,4,4,ink))+'</g>'}
function eye(x,y){return oval(x,y,3,4,ink)+oval(x+1,y-1,1,1,'white')}
function tree(){
 return box(112,160,16,30,'#945844')+path('M120 18 77 84h19l-37 47h21l-39 47q72 17 158 0l-38-47h21l-38-47h19Z',pine)+
 line('M86 88q28 13 55 4M73 131q43 16 90 2M61 171q56 15 120-1','#75aa8d',3);
}
function runner(){return line('M34 165q-14 24 22 24h135q23 0 29-20',gold,7)+line('M80 163l-9 22m81-22 9 22',light,5)}
function sleigh(santa){
 const contents=santa?oval(126,122,25,33,red)+oval(125,88,17,19,'#ecc1a1')+path('M108 92q14 32 35-3q-1 43-25 27Z',snow)+path('M105 82q10-41 36-11l12 6-16 3Z',red)+line('M106 82l31-4',snow,7)+oval(151,77,5,5,snow):
 gift(65,112,38,35,pine,gold)+gift(107,99,40,43,'#df954d',red)+gift(145,119,28,28,red,light);
 return runner()+contents+path('M38 124q10 24 44 23h77q26 0 36-29q16-17 21 1q-15 0-18 20q-9 35-42 36H81q-28 0-43-51Z',red)+line('M45 138q10 14 40 15h73q24 0 37-24',gold,4)+star(125,161,8,light);
}
function steam(x,y){return group('steam',line(`M${x} ${y}q-11-11 1-22t-1-19`,snow,4))}
function bell(){return oval(0,36,7,9,'#cc7937')+path('M-35 30q15-10 15-36q0-22 20-22t20 22q0 26 15 36Z',gold)+line('M-28 26q29 7 56 0',light,4)+line('M-10-14q-5 9-5 19',light,3)}
const art={
 star:()=>group('twinkle',star(123,102,66,gold)+star(123,102,43,light)+star(123,102,20,'#fffbde'))+star(51,146,8,light)+star(180,68,10,light),
 train:()=>steam(169,72)+box(37,117,41,27,red,3)+gift(40,98,34,24,pine,gold)+box(83,76,39,70,red,4)+box(78,72,49,8,gold,4)+box(92,86,20,23,'#b5d6ca',3)+box(119,110,64,35,pine,9)+box(158,85,17,29,ink)+box(154,80,25,8,gold,2)+path('M179 130l28 22h-30Z',red)+box(32,144,157,8,gold,3)+wheel(53)+wheel(102)+wheel(163),
 candle:()=>oval(120,177,59,10,gold)+box(101,77,38,96,'#eedfba',6)+path('M101 80q4-9 10-4t9 0t11 1t7 2v15q-4 12-7 1v-7q-4-5-7 3q-6 8-9-4q-6-6-8 3t-6 0Z',snow)+line('M120 80V64',ink,3)+group('flame',path('M120 72q-26-12 1-51q-2 19 8 30q11 19-9 21Z','#ffa640')+oval(120,61,5,10,'#fff5b2'))+star(71,121,7,gold),
 fox:()=>group('tail-wave',path('M97 128q-45-59-84-37q2 51 71 64Z','#c65b36')+path('M13 91q8 0 26 8l-8 5 12 10-22-2Z',snow))+oval(118,139,46,26,'#cb653b')+group('feet-a',path('M92 147l-9 33h11l18-29ZM141 146l9 33h10l-4-38Z','#814637'))+path('M131 119l7-51 23 15 26-16 1 34 20 14-33 24Z','#dd7645')+path('M156 114q13 2 33-6l17 7-32 22Z',snow)+eye(176,104)+oval(205,114,5,4,ink),
 penguin:()=>group('feet-a',line('M91 166l-8 9m48-9 13 8',gold,6)+line('M65 181q8 5 32 0m30 0q8 5 32 0','#8aabb1',4))+oval(116,119,40,55,ink)+oval(122,131,27,35,snow)+oval(118,78,32,32,ink)+oval(127,80,23,18,snow)+eye(136,75)+path('M144 82l23 6-23 6Z',gold)+box(89,98,57,10,red,4)+path('M99 101l-35 12 5 11 42-17Z',red)+group('tail-wave',path('M90 109q-24 8-30 36q21 1 37-21Z','#345066'))+path('M87 65q10-42 52-20l3 14Z',red)+line('M87 63l54-7',snow,6)+oval(119,36,7,7,snow),
 letter:()=>group('float',box(53,65,137,91,'#f4dfae',4)+line('M55 67l67 55 65-55M55 153l49-42m83 42-47-42','#aa764c',3)+oval(121,119,13,13,red)+star(121,119,7,gold)+box(159,74,19,16,pine,2)+star(169,82,6,light)),
 bells:()=>line('M120 43q-47-34-52-7q-1 24 52 12q39-46 51-20q10 20-51 20',red,12)+line('M120 46l-23 42m23-42 25 41',pine,6)+`<g transform="translate(91 111)">${group('ring-a',bell())}</g><g transform="translate(149 114)">${group('ring-b',bell())}</g>`,
 lantern:()=>group('pendulum',line('M105 70q-1-38 16-38q17 0 16 38',ink,6)+path('M75 83l46-22 46 22-14 11H88Z',pine)+path('M89 93h63l-9 71h-46Z','#f8cb70')+group('flame',oval(120,139,10,22,'#fff4a5'))+line('M91 95l8 68h43l8-68M118 95v66',pine,5)+box(91,162,58,10,pine,4)),
 bauble:()=>group('pendulum',line('M121 0v64',gold,2)+oval(120,124,54,55,red)+path('M71 107q44 35 99 2l3 16q-44 37-106-2Z',gold)+star(119,128,11,light)+box(106,66,29,13,gold,3)+line('M110 66q-2-20 10-20t10 20',gold,3)+line('M83 110q3-14 15-21','#ffeaca',5)),
 snowman:()=>group('assemble-base',oval(119,151,44,35,'#d9e9e5'))+group('assemble-mid',oval(120,114,33,32,snow)+line('M92 119l-30-25m9 8-1-14m82 30 27-21m-11 6 3-15','#83503a',4)+oval(121,120,3,3,ink)+oval(121,135,3,3,ink))+group('assemble-head',oval(121,74,26,24,snow)+eye(128,71)+eye(112,71)+path('M122 77l28 4-28 3Z','#d8753b')+box(94,47,54,6,ink,3)+box(104,22,33,27,ink,3)+box(104,38,33,6,red)+box(98,94,45,9,red,3)+path('M110 101l-4 21 11 3 6-25Z',red)),
 sleigh:()=>sleigh(false),
 cookie:()=>group('dance',path('M102 93q-8-9-8-22a27 27 0 1 1 51 10l-7 13 26-9q22-4 19 12q-2 9-30 20l-8 3 16 35q8 18-6 22q-9 3-18-8l-17-19-16 20q-11 14-20 5q-7-6-2-17l15-36-28-13q-17-8-10-19q5-9 19-4Z','#b97543')+eye(111,71)+eye(131,71)+line('M110 83q10 10 22 0',snow,3)+line('M77 92l-3 7 5 3m87-10 4 6-4 4m-72 57 8 4m38-4 8-3',snow,4)+oval(120,104,4,4,red)+oval(120,120,4,4,pine)),
 globe:()=>oval(120,106,58,59,'#b5dcdf')+oval(119,106,53,54,'#7fa9b9')+move(65,58,.46,tree())+path('M70 132q26-11 43-5q30 11 58-1q-15 38-50 37q-32 0-51-31Z',snow)+group('globe-flakes',Array.from({length:14},(_,i)=>oval(84+(i*19)%72,77+(i*11)%49,1.8,1.8,snow)).join(''))+line('M76 102q2-18 16-30',snow,4)+path('M85 157h70l14 24H71Z','#925139')+box(69,178,102,7,gold,3),
 horse:()=>group('rock',line('M48 160q68 43 144-2',red,9)+line('M92 141l-6 29m63-29 6 28',gold,7)+path('M76 109q16-4 39-2q17-6 26-31l16-25 5 12 10-10 1 18 20 15q6 10-8 13l-19-4-7 33-14 17-51-3-16-13Z','#c98a50')+path('M137 87q13-43 29-41l-5 13-9 9 3 9-9 6 1 9Z','#714936')+path('M78 108q-27-17-30 20q12-10 19-5l-8 14q23-1 26-20Z','#804a34')+path('M96 105h33l-6 18-24-3Z',red)+eye(172,78)+line('M163 93q-10 18-31 10',gold,3)),
 tree:()=>tree()+group('lights',[[102,79],[129,65],[143,100],[108,112],[86,130],[124,143],[155,134],[74,165],[150,167],[115,171]].map(([x,y],i)=>oval(x,y,6,6,[gold,'#ee7869','#fff1b0'][i%3])).join('')+star(120,25,15,gold)),
 cocoa:()=>oval(119,172,72,10,'#eed7ad')+line('M155 100q46-17 38 14q-4 22-38 24',red,11)+path('M63 89q53-9 101 0l-8 56q-4 24-42 25q-39-1-43-25Z',red)+oval(114,90,51,10,'#f3d5ab')+oval(114,90,44,6,'#633f34')+box(118,80,16,9,snow,3)+star(114,131,19,light)+steam(96,73)+steam(127,68),
 gift:()=>gift(65,111,110,67,pine,gold)+group('gift-star',star(121,103,25,light))+group('lid',box(59,94,122,24,red,4)+box(111,94,17,24,gold)+line('M120 94q-58-6-39-24q14-9 39 24q27-39 40-24q10 16-40 24',gold,6)),
 santa:()=>sleigh(true)+group('twinkle',star(32,148,7,light)+star(17,161,4,gold)+star(10,136,5,gold))
};
export function puppet(actor){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 210" aria-hidden="true">${art[actor]()}</svg>`}
