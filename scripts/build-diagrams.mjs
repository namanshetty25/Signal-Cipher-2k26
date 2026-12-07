import { writeFileSync } from 'node:fs';
const out = new URL('../server/diagrams/', import.meta.url);
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;');
const text = (x,y,s,cls='') => `<text x="${x}" y="${y}" class="${cls}">${esc(s)}</text>`;
const path = d => `<path d="${d}"/>`;
const wire = (x1,y1,x2,y2) => path(`M${x1} ${y1}H${x2}V${y2}`);
const dot = (x,y) => `<circle cx="${x}" cy="${y}" r="4" class="node"/>`;
const circle = (x,y,r=30) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const ground = (x,y) => path(`M${x} ${y}v12m-20 0h40m-33 8h26m-19 8h12`);
function resistor(x1,y1,x2,y2) {
 const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI;
 const a=(len-72)/2;
 return `<g transform="translate(${x1} ${y1}) rotate(${angle})">${path(`M0 0H${a}l6 -10 12 20 12 -20 12 20 12 -20 12 20 6 -10H${len}`)}</g>`;
}
const capacitor=(x,y)=>path(`M${x} ${y-50}v40m-25 0h50m-50 20h50m-25 0v40`);
function svg(name,title,body,h=420) {
 writeFileSync(new URL(name+'.svg',out),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 ${h}" role="img" aria-labelledby="title"><title id="title">${esc(title)}</title><defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" style="fill:#24384a;stroke:none"/></marker></defs><style>svg{background:#f6f5f0}path,circle,rect{fill:none;stroke:#24384a;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}text{font:20px Arial,sans-serif;fill:#172b3d;stroke:none}.small{font-size:17px}.label{font-size:21px;font-weight:bold}.mono{font:21px monospace}.muted{fill:#5a6c78}.node{fill:#24384a;stroke:none}.accent{fill:#916712}.center{text-anchor:middle}</style><rect x="1" y="1" width="898" height="${h-2}" rx="12" fill="#f6f5f0" style="fill:#f6f5f0;stroke:#d6dcd9;stroke-width:1"/>${body}</svg>\n`);
}
// Bridge: upper and lower arm labels follow the same divider topology as the question.
svg('03-a','Balanced Wheatstone bridge',
 wire(450,55,450,80)+text(465,58,'+Vs','label')+
 resistor(450,80,280,205)+resistor(280,205,450,330)+
 resistor(450,80,620,205)+resistor(620,205,450,330)+
 wire(280,205,420,205)+circle(450,205)+wire(480,205,620,205)+text(450,213,'G','center')+
 [dot(450,80),dot(280,205),dot(620,205),dot(450,330)].join('')+
 ground(450,330)+text(250,126,'2 kΩ','label')+text(210,300,'1 kΩ','label')+
 text(575,126,'77086 Ω','label')+text(630,300,'Rx = ?','label')+
 text(240,213,'L')+text(640,213,'R')+text(450,390,'Balanced: galvanometer reads zero','center'));
svg('03-b','Five-band resistor with calibration offset',
 wire(110,165,250,165)+wire(650,165,790,165)+
 '<rect x="250" y="120" width="400" height="90" rx="28" style="fill:#e4cc9d"/>'+
 [[295,'#ed7a18'],[350,'#ffffff'],[405,'#ed7a18'],[460,'#c22d2d'],[585,'#784421']].map(([x,c])=>`<rect x="${x}" y="121" width="24" height="88" style="fill:${c};stroke:none"/>`).join('')+
 [ ['Orange',307],['White',362],['Orange',417],['Red',472],['Brown',597] ].map(([label,x],i)=>wire(x,216,x,i%2?288:250)+text(x,i%2?315:277,label,'small center')).join('')+
 text(450,65,'READ FROM LEFT TO RIGHT','center label')+
 text(450,365,'Bench measurement = nominal resistance + 2 Ω','center')+
 text(450,395,'The final brown band is the standard tolerance band.','center small'));
svg('03-c','Series RLC circuit',
 wire(150,130,240,130)+resistor(240,130,400,130)+wire(400,130,440,130)+
 path('M440 130a18 18 0 0 1 36 0a18 18 0 0 1 36 0a18 18 0 0 1 36 0a18 18 0 0 1 36 0H730V170')+
 capacitor(730,220)+wire(730,270,730,325)+wire(730,325,150,325)+wire(150,325,150,250)+
 circle(150,220)+wire(150,190,150,130)+path('M132 220q9 -22 18 0t18 0')+
 text(280,90,'22 Ω','label')+text(485,90,'1 mH','label')+
 text(470,225,'16.3991754 nF','label')+text(35,225,'AC source','small')+
 text(450,380,'Ideal series resonance · frequency in Hz','center'));
svg('03-d','Unloaded RC low-pass filter',
 circle(160,150,5)+resistor(165,150,450,150)+wire(450,150,740,150)+circle(745,150,5)+
 wire(525,150,525,190)+capacitor(525,240)+ground(525,290)+dot(525,150)+
 text(125,115,'Vin','label')+text(300,110,'1000 Ω','label')+text(700,115,'Vout','label')+
 text(575,245,'5.89157263 nF','label')+text(700,185,'unloaded','small')+
 text(450,380,'Find the −3 dB corner frequency','center'));
svg('03-e','Precision DC current circuit',
 wire(230,175,230,115)+wire(230,115,650,115)+resistor(650,115,650,315)+
 wire(650,315,230,315)+wire(230,315,230,235)+circle(230,205)+
 text(230,198,'+','center')+text(230,226,'−','center')+
 text(85,200,'7.9074 V','label')+text(85,230,'ideal DC','small')+text(705,220,'30 Ω','label')+
 '<path d="M590 165V260" marker-end="url(#arrow)"/>'+text(555,215,'I','label')+
 text(450,380,'Find the current through the resistor','center'));
// A SIPO register with explicit serial input: the reference feedback network would change this puzzle.
let bits='10100110';
svg('05-a','Eight-bit right-shift register with four serial inputs',
 text(450,46,'INITIAL REGISTER STATE','center label')+
 [...bits].map((bit,i)=>`<rect x="${170+75*i}" y="150" width="75" height="70"/>`+text(207.5+75*i,194,bit,'mono center')+text(207.5+75*i,137,'Q'+(7-i),'small center')).join('')+
 '<path d="M65 185H160" marker-end="url(#arrow)"/>'+text(70,155,'Serial in','small')+
 '<path d="M780 185H855" marker-end="url(#arrow)"/>'+text(815,240,'Discard','small center')+
 '<path d="M205 265H735" marker-end="url(#arrow)"/>'+text(450,300,'Shift right on each rising edge','center')+
 text(450,88,'Serial inputs in order: 0 → 1 → 1 → 0','center mono')+
 path('M95 350h25v-25h25v25h25v-25h25v25h25v-25h25v25h25v-25h25v25h25')+
 text(505,350,'Read Q after the fourth rising edge.','center small'));
svg('05-b','Bitwise AND followed by a held parallel register load',
 text(70,103,'A (8-bit bus)','label')+text(70,239,'11110111','mono')+
 wire(70,125,300,125)+wire(70,210,300,210)+
 path('M300 90H355A80 80 0 0 1 355 250H300Z')+text(350,180,'&','center label')+
 '<path d="M435 170H565" marker-end="url(#arrow)"/>'+text(490,145,'8 bits','small center')+
 '<rect x="570" y="100" width="240" height="140" rx="5"/>'+text(690,155,'8-bit register','center label')+
 text(690,190,'Parallel load','center')+
 '<path d="M690 240V285" marker-end="url(#arrow)"/>'+text(690,315,'B','center label')+
 text(450,355,'Hold A for two clock edges; load the AND result on the next edge.','center small')+
 text(450,385,'Serial shifting is disabled during hold and parallel load.','center small'));
svg('05-c','Modulo-256 counter loaded from A and clocked nine times',
 text(110,135,'Load A','label')+'<path d="M110 160H300" marker-end="url(#arrow)"/>'+
 '<rect x="305" y="105" width="290" height="145" rx="5"/>'+text(450,155,'MOD-256','center label')+text(450,188,'UP COUNTER','center')+
 text(450,224,'00000000 … 11111111','center small')+
 '<path d="M600 175H780" marker-end="url(#arrow)"/>'+text(790,182,'C','label')+
 path('M180 290'+('h10v-25h10v25').repeat(9)+'h20')+wire(380,290,390,250)+
 text(450,330,'9 rising clock edges after loading','center')+
 text(450,375,'Increment by 1 per edge · wrap from 255 to 0','center small'));
console.log('Created eight circuit and logic SVG images.');
