(() => {
'use strict';
const slides=window.RiegoExposicion, id=s=>document.getElementById(s), find=s=>document.querySelector(s);
const host=document.createElement('div');
host.id='exposicion';
document.body.append(host);
const ui=host.attachShadow({mode:'open'}), $=s=>ui.querySelector(s), $$=s=>Array.from(ui.querySelectorAll(s));
const z=n=>String(n).padStart(2,'0'), last=slides.length-1;
const tools={
 'La página':{resumen:'Resumen técnico',secuencia:'Secuencia',mandos:'Mandos del simulador',campo:'Campo',interior:'Gabinete',puerta:'Puerta',plc:'Estación PLC',diagnostico:'Diagnóstico',cableado:'Montaje y borneras',recorrido:'Recorrido de una señal'},
 'Prácticas guiadas':{'demo-hysteresis':'Practicar histéresis','demo-manual':'Practicar Manual','demo-emergency':'Practicar el rearme','demo-water':'Practicar el corte por agua'},
 'Señales y programa':{senales:'Entradas y salidas',contactos:'Contactos NA y NC',escalado:'Banco analógico',bloques:'Redes FBD','fbd-marcha':'FBD en vivo',ladder:'Ladder en vivo',pc:'PC Worx',karnaugh:'Tablas y mapas','karnaugh-permiso':'Mapa del permiso','karnaugh-marcha':'Mapa de marcha','karnaugh-alarma':'Mapa de alarma','karnaugh-pilotos':'Mapa de pilotos'},
 'Planos con estados':{'P-01':'P-01 Potencia','C-01':'C-01 Mando','I-01':'I-01 Analógicas','I-02':'I-02 Digitales','O-01':'O-01 Salidas','T-01':'T-01 Montaje',planos:'Planos y referencias',humedad:'Cable de B2',salida:'Cable de KA1',manual:'Circuito manual',edm:'Retorno a S34'},
 'Ensayos y registros':{ensayos:'Banco de ensayos',registro:'Registro de pruebas',feedback:'Probar el auxiliar',tendencias:'Gráfica de campo',cronograma:'Cronograma',capturas:'Capturas'},
 'Documentación':{'laminas-a3':'Láminas A3','laminas-autocad':'AutoCAD Electrical','laminas-cade':'Láminas CADe_SIMU','laminas-fbd':'FBD de Phoenix',archivos:'Archivos del proyecto',seguridad:'Seguridad del tablero',expediente:'Expediente completo',pdf:'Diálogo en PDF'}
};
const title=Object.assign({},...Object.values(tools));
const files={registro:'Documentacion A3/Ensayos y evidencias.pdf',seguridad:'Seguridad del tablero.html',expediente:'Documentacion A3/Expediente técnico completo.pdf',pdf:'Guion para exponer.pdf'};
const actions={resumen:'resumen',mandos:'mandos-campo',contactos:'contactos-entradas',escalado:'escalado-analogico',ladder:'ladder-marcha',bloques:'bloques-fbd',pc:'proceso-pc-worx',cronograma:'registro-maniobras',diagnostico:'diagnostico-tablero'};
const tool=(k,primary=false)=>files[k]?'<a class="'+(primary?'cta':'')+'" href="'+files[k]+'" target="_blank" rel="noopener">'+title[k]+' ↗</a>':'<button '+(primary?'class="cta"':'')+' data-tool="'+k+'">'+title[k]+'</button>';
const btn=(cmd,txt,cl='')=>'<button data-cmd="'+cmd+'" class="'+cl+'">'+txt+'</button>';
const photo=(key,text)=>'<img class="product" alt="'+text+'" src="Imagenes/catalogo/'+key+'.webp">';
function pairs(rows){return '<dl>'+rows.map(([t,v])=>'<div><dt>'+t+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'}
function tbl(header,rows,css=''){return '<table class="'+css+'"><thead><tr>'+header.map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(a=>'<tr>'+a.map((v,i)=>i?'<td>'+v+'</td>':'<th scope="row">'+v+'</th>').join('')+'</tr>').join('')+'</tbody></table>'}
function split(one,two,extra=''){return '<div class="split '+extra+'"><div>'+one+'</div><div>'+two+'</div></div>'}
const chips=(key,labels)=>'<div class="options">'+labels.map((l,i)=>btn(key+i,l)).join('')+'</div>';
const gray=['00','01','11','10'], truth=Array.from(find('#karnaugh-marcha .ka-truth tbody').rows,row=>Array.from(row.cells,c=>c.textContent));
const svg=find('#karnaugh-marcha svg').outerHTML;
const observations={
 reset:['Con S0 liberado y S1 en 0, los dos relés esperan el rearme.','Al soltar S4, KSR1 queda habilitado. S4.2 ya volvió a abrir.','S4.2 activa KP1 con RT1 cerrado. En posición 0, el motor sigue parado.'],
 water:['Con un 43 % de humedad hay demanda y el nivel ya está confirmado.','KN1 cae y se corta el mando. DI3 y DO1 pasan a 0.','DI3 vuelve a 1. El temporizador todavía está contando.','El nivel se mantuvo 1,5 s. Como el suelo sigue seco, vuelve la orden automática.'],
 check:['KM1 recibe la orden y el auxiliar confirma el cierre.','Hay orden, pero el auxiliar queda abierto. El verde se apaga.','La orden desapareció. El auxiliar sigue cerrado y el verde queda encendido.','Sin orden ni confirmación, el verde se apaga.'],
};
const runTable=(head,rows)=>tbl(head,rows.map(([name,...data],i)=>[btn('row'+i,name),...data]),'walk')+'<p class="observation" aria-live="polite"></p>';
const deckArt=()=>({
 field:()=>split('<canvas id="campo" width="1040" height="410" aria-label="Vista actual del depósito, bomba y suelo"></canvas><p class="caption" id="fieldStatus"></p>',pairs([['B1 · Nivel','Detecta si hay agua suficiente.'],['B2 · Humedad','Mide la humedad del suelo.'],['M1 · Bomba','Lleva agua del depósito al suelo.']]),'large'),
 scale:()=>'<div class="scales"><label>B2 · Humedad medida<span id="current"></span><input aria-label="Corriente de B2 en miliamperios" id="ma" type="range" min="4" max="20" step=".4" value="12"><small>Escala de 4 a 20 mA para el 0 al 100 %.<br>Humedad = (mA − 4) × 100 / 16</small></label><label>P1 · Consigna de parada<span id="voltage"></span><input aria-label="Tensión de P1 en voltios" id="volt" type="range" min="0" max="10" step=".25" value="5"><small>Escala de 0 a 10 V para el 35 al 75 %.<br>Consigna = 35 + 4 × V</small></label></div><div class="call"><span id="threshold"></span>'+btn('mid','Punto medio')+'</div>',
 hyst:()=>split(tbl(['Paso','Humedad','Orden DO1'],['Espera','Arranque','Retención','Parada'].map((l,k)=>[btn('hist'+k,(k+1)+'. '+l),[50,45,50,55][k]+' %',[0,1,1,0][k]]),'hyst')+'<p class="caption">DO1 es la orden automática. 1 pide marcha y 0 la quita.</p>','<div id="state" aria-live="polite"></div>','even'),
 power:()=>split('<div class="devices">'+[['QF1','QF1','Protección'],['KM1','KM1','Contactor'],['RT1','RT1','Relé térmico']].map(([f,k,n])=>'<figure>'+photo(f,n)+'<figcaption><b>'+k+'</b>'+n+'</figcaption></figure>').join('')+'</div>',pairs([['Potencia trifásica de 380 V','QS1 aísla la alimentación. QF1 protege la rama del motor y RT1 detecta sobrecargas.'],['Mando de 24 V CC','QF2 protege la alimentación de la fuente PS1. FU24 protege su salida.']]),'medium'),
 manual:()=>split('<figure>'+photo('S1','Selector de levas S1')+'<figcaption><b>S1</b>Selector de modo</figcaption></figure>',pairs([['Manual','S2 activa KMN1. Un contacto propio lo mantiene hasta que S3, un bloqueo o el cambio de modo interrumpe la marcha.'],['Posición 0','Las dos ramas quedan abiertas. El operador puede rearmar el mando.'],['Automático','El PLC acciona KA1 según la humedad y los permisos.']]),'narrow'),
 reset:()=>split('<figure>'+photo('KSR1','Relé de seguridad KSR1')+'<figcaption><b>KSR1</b>Relé de seguridad</figcaption></figure>',runTable(['Después de liberar S0','KSR1','KP1','KM1'],[['S1 en 0','0','0','0'],['Primer pulso completo','1','0','0'],['Segundo pulso','1','1','0']])+'<p class="caption">S4.1 llega a S34 por el espejo normalmente cerrado (NC) de KM1. S4.2 actúa sobre KP1.</p>','narrow'),
 inputs:()=>split(tbl(['Entrada','Contacto NA','Lectura en 1'],[['DI1','S1.A 53–54','Automático'],['DI2','S1.M 63–64','Manual'],['DI3','KN1 33–34','Hay agua'],['DI4','KP1 43–44','Permiso'],['DI5','KM1 13–14','Cierre auxiliar']]),pairs([['2 analógicas','AI1 recibe B2 y AI2 recibe P1.'],['5 digitales','Para habilitar Automático, DI1 debe valer 1 y DI2 debe valer 0.'],['4 salidas','DO1 gobierna KA1. DO2, DO3 y DO4 controlan H1, H2 y H3.']]),'medium'),
 gates:()=>split('<div id="bits">'+['DI1 · Automático','DI2 · Manual','DI3 · Nivel estable durante 1,5 s','DI4 · Permiso de KP1','B2 y P1 válidos'].map((l,k)=>'<button data-cmd="bit'+k+'">'+l+'<b></b></button>').join('')+'</div>', '<div class="logic"><h3 id="perm"></h3><p id="bitmath"></p><p><b>AND (·)</b> exige que todo se cumpla.</p><p><b>NOT (¬)</b> invierte DI2. Queremos Manual en 0.</p><p><b>OR (+)</b> permite parar por falta de permiso o por llegar a la consigna.</p>'+btn('bits','Restablecer ejemplo')+'</div>','even'),
 truth:()=>split(tbl(['AB / CD',...gray],truth.map((r,i)=>[r[0],...r.slice(1).map((v,j)=>'<button data-cmd="cell'+parseInt(gray[i]+gray[j],2)+'" class="q'+v+'"><small>'+parseInt(gray[i]+gray[j],2)+'</small>'+v+'</button>')]),'truth'),'<div class="legend"><b>A</b> Permiso automático<br><b>B</b> Pedido de fin<br><b>C</b> Pedido de inicio<br><b>D</b> Marcha anterior</div><div id="detail" aria-live="polite"></div>','even'),
 map:()=>split(svg,'<div class="caption">A = permiso, B = fin, C = inicio, D = marcha anterior</div>'+chips('pair',['Minitérminos','Inicio','Retención','Resultado'])+'<div class="math" id="math"></div><p id="explain"></p>','map'),
 rs:()=>'<div class="network"><img src="Documentacion A3/Vistas/FBD-06.webp" alt="FBD-06. PermisoAuto y PideInicio alimentan SET. NOT PermisoAuto o PideFin alimentan RESET1."></div><div class="rsrow"><span>Activar la marcha<b>SET = A · C</b></span><span>Borrar la orden<b>RESET1 = ¬A + B</b></span><span>Orden del próximo ciclo<b>Q⁺ = A · ¬B · (C + D)</b></span></div>',
 lamps:()=>'<div class="devices lights">'+[['H1','Marcha','DO2 = DI5','El auxiliar confirma el cierre de KM1.'],['H2','Parada','DO3 = ¬DI5 · ¬Alarma','No hay confirmación de marcha ni alarma.'],['H3','Alarma','DO4 = Alarma','Falta agua o permiso, hay conflicto de modo o falla una señal analógica en Auto.']].map(([k,l,f,t])=>'<figure>'+photo(k,l)+'<figcaption><b>'+k+' · '+l+'</b><strong>'+f+'</strong>'+t+'</figcaption></figure>').join('')+'</div>',
 cab:()=>split('<img class="art" src="Imagenes/Tablero-interior.webp" alt="Interior del tablero con rieles, borneras y componentes">',pairs([['Medición','B2 llega a A1 por la bornera X2.2.'],['Orden automática','La salida DO1 pasa por X4.1 hasta el relé KA1.'],['Confirmación','KM1 devuelve su estado a DI5 en el módulo A2.']]),'medium'),
 plc:()=>split('<img class="art" src="Imagenes/Tablero-PLC.webp" alt="Estación Phoenix Contact, A0, A1, A2 y A3">',pairs([['Main en bloques FBD','Compara la humedad con los límites y conserva la orden.'],['Riego_V2 en texto estructurado','Detecta discrepancias de 2 s, limita la orden a 45 min y guarda las alarmas.'],['Siemens S7-1200','Fuentes SCL y guía de integración en TIA Portal.']]),'even'),
 cad:()=>split('<img class="art" id="cade" alt="Captura de la práctica en CADe_SIMU">','<h3 id="cadtitle"></h3><p id="cadtext"></p>'+chips('cade',['Manual','Automático']),'large'),
 water:()=>runTable(['Depósito','DI3','TON.Q','DO1','Bomba'],[['Agua suficiente','1','1','1','En marcha'],['B1 abierto','0','0','0','Detenida'],['Vuelve el agua','1','0','0','En espera'],['Nivel estable durante 1,5 s','1','1','1','En marcha']])+'<p class="caption">DI3 indica el nivel actual. TON.Q confirma que hubo agua suficiente durante 1,5 s seguidos.</p>',
 check:()=>split('<figure>'+photo('A2-photo','Módulo de entradas digitales A2')+'<figcaption><b>A2</b>Entradas digitales</figcaption></figure>',runTable(['Auxiliar de KM1','DO1','DI5','H1'],[['Cierre normal','1','1','1'],['Abierto bajo mando','1','0','0'],['Cerrado tras la parada','0','1','1'],['Parada normal','0','0','0']])+'<p class="caption">V2 controla esta diferencia. Para saber si circula agua hay que medir el caudal.</p>','narrow'),
 end:()=>'<div class="finish"><p>Si estaba detenida<strong>Sigue detenida</strong>D = 0, entonces DO1 = 0</p><p>Si venía regando<strong>Sigue regando</strong>D = 1, entonces DO1 = 1</p></div><div class="closing"><span>La memoria conserva la orden.</span><b>Q⁺ = 1 · ¬0 · (0 + D) = D</b></div>'
});
let index=0,live=false,view='',orator=null,bits=[],model=null;
let restore=[],lastHist=-1,pendingSample=null;
const player=()=>!id('practice-player').hidden;
function stopDemo(){if(player())id('practice-player-stop').click()}
function hidePage(yes){
 if(yes&&!restore.length){
  restore=[...document.body.children].filter(el=>el!==host&&!el.inert&&!['SCRIPT','STYLE','LINK'].includes(el.tagName));
  restore.forEach(el=>el.inert=true);
 }
 if(!yes){restore.forEach(el=>el.inert=false);restore=[]}
 document.documentElement.classList.toggle('expoActiva',yes);
}
let phase=-1;
const examples={
  hyst:['Empezar al 50 %','Bajar al 45 %','Volver al 50 %','Llegar al 55 %'],
  reset:['Ver el estado inicial','Mostrar primer pulso','Mostrar segundo pulso'],
  gates:['Restablecer','Activar Manual','Quitar nivel estable'],
  truth:['Ver la celda 8','Ver la celda 9','Ver la celda 10','Ver la celda 11'],
  map:['Ver los minitérminos','Agrupar el inicio','Agrupar la retención','Simplificar'],
  cad:['Ver Manual','Ver Automático'],
  water:['Ver la marcha','Quitar el agua','Reponer agua','Validar el nivel'],
  check:['Cierre normal','Falla al cerrar','Falla al abrir','Parada normal']
};
const typeNow=()=>slides[index][3];
function cueText(){
 const sets=examples[typeNow()];
 return sets?sets[(phase+1)%sets.length]:'';
}
function mark(n){
 phase=n;
 const guide=$('#guide');
 if(guide){
   guide.innerHTML='<kbd>Espacio</kbd><span>'+cueText()+'</span>';
   guide.setAttribute('aria-label',cueText()+'. También podés usar la barra espaciadora.');
 }
 if(orator&&!orator.closed){
   try{const b=orator.document.getElementById('oratorCue');if(b)b.textContent=cueText()}catch{}
 }
}
function row(n){
 const data=observations[typeNow()];
 $$('.walk tbody tr').forEach((el,k)=>{el.classList.toggle('picked',k===n);el.querySelector('button').setAttribute('aria-pressed',String(n===k))});
 $('.observation').textContent=data[n];mark(n);
}
function advance(){
 const t=typeNow();
 if(live||!examples[t]||pendingSample!==null)return;
 const n=(phase+1)%examples[t].length;
 if(observations[t])row(n);
 if(t==='hyst')hist(n);
 if(t==='truth')cell([8,9,10,11][n]);
 if(t==='map')group(n);
 if(t==='gates'){gate();if(n>0)gate(n)}
 if(t==='cad')cad(n);
}
function buttonBar(){
 return btn('index','Índice')+btn('tools','Herramientas')+btn('note','Guion')+btn('full',document.fullscreenElement?'Salir de pantalla':'Pantalla completa','full');
}
ui.innerHTML='<link rel="stylesheet" href="Exposicion/sala.css"><div id="screen" hidden></div><div id="dock" hidden></div><dialog aria-labelledby="panelTitle"></dialog>';
const screen=$('#screen'),dock=$('#dock'),dialog=$('dialog');
function showSlide(n){
 if(n<0||n>last)return;
 if(dialog.open)dialog.close();
 index=n;live=false;view='';lastHist=-1;pendingSample=null;phase=-1;
 hidePage(true);
 document.documentElement.classList.remove('expoVivo');
 const [part,name,intro,type,links]=slides[index];
 dock.hidden=true;screen.hidden=false;screen.className=type==='cover'?'cover':type==='end'?'end':'';
 const body=index===0?'<div class="hero"><div><strong>Automatización industrial</strong><h1>'+name+'</h1><p>'+intro+'</p>'+btn('next','Comenzar','cta')+'</div><img src="Imagenes/Tablero-puerta.webp" alt="Puerta del tablero de riego con mandos y pilotos"></div>':'<div class="inner"><h1>'+name+'</h1><p class="intro">'+intro+'</p><div class="exhibit '+type+'">'+deckArt()[type]()+'</div></div>';
 screen.innerHTML='<header><span>'+part+'</span>'+(examples[type]?'<button id="guide" data-cmd="advance"></button>':'')+'<nav>'+buttonBar()+'</nav></header><main tabindex="-1">'+body+'</main><footer><section>'+links.split(' ').map((k,i)=>tool(k,i===0&&index>0)).join('')+'</section><div class="nav">'+(index?btn('prev','Anterior')+'<span>'+z(index+1)+' / '+slides.length+'</span>'+btn(index===last?'first':'next',index===last?'Inicio':'Siguiente','primary'):'<span>Usá las flechas ← y → para avanzar o volver</span>')+'</div></footer><progress max="'+slides.length+'" value="'+(index+1)+'"></progress>';
 $('main').focus({preventScroll:true});
 if(type==='field'){
  if(id('panel-process').hidden)find('[data-view="campo"]').click();
  document.dispatchEvent(new Event('riego:ver-campo'));field();
 }
 if(type==='scale'){ $('#ma').oninput=$('#volt').oninput=scale;scale() }
 if(type==='hyst'){mark(-1);histStatus()}
 if(observations[type])row(0);
 if(type==='gates')gate();
 if(type==='truth')cell(8);
 if(type==='map')group(-1);
 if(type==='cad')cad(0);
 updateSpeaker();
}
const pct=n=>Number(n.toFixed(2)).toLocaleString('es-AR');
function scale(){
 const i=+$('#ma').value,v=+$('#volt').value,h=(i-4)*6.25,s=35+4*v;
 $('#current').textContent=pct(i)+' mA = '+pct(h)+' %';$('#ma').setAttribute('aria-valuetext',pct(i)+' mA, '+pct(h)+' % de humedad');
 $('#voltage').textContent=pct(v)+' V = '+pct(s)+' %';$('#volt').setAttribute('aria-valuetext',pct(v)+' V, '+pct(s)+' % de consigna');
 $('#threshold').textContent='Arranque al '+pct(s-10)+' % y parada al '+pct(s)+' %';
}
function field(){
 const art=$('#campo');if(!art||live)return;
 art.getContext('2d').drawImage(id('process-canvas'),0,0);
 $('#fieldStatus').textContent='Simulador en vivo. '+id('process-status').textContent+'.';
}
function histStatus(){
 if(!$('#state'))return;
 if(pendingSample!==null){
  $('#state').innerHTML='<h3>Confirmando el nivel</h3><p>El temporizador espera 1,5 s continuos con agua antes de mostrar el estado '+(pendingSample+1)+'.</p>';
  return;
 }
 const busy=id('test-run').disabled||player();
 $('#state').innerHTML=busy?'<h3>Hay una práctica en curso</h3><p>Volvé a la página para terminarla antes de reproducir otro caso.</p>'+tool('mandos'):lastHist<0?'<h3>Dos lecturas del 50 %</h3><p>Compará la primera fila con la tercera. La diferencia está en el estado anterior.</p>'+btn('hist0','Empezar al 50 %','cta'):'<h3>'+model.humidity+' % de humedad</h3><div class="big">DO1 = '+Number(model.automatic)+'</div><p>'+(model.levelOK?['La bomba espera.','Arranca al alcanzar el umbral inferior.','Conserva la orden anterior.','Llega a la consigna y se detiene.'][lastHist]:'El TON está confirmando el nivel de agua.')+'</p>'+btn('hist'+((lastHist+1)%4),lastHist===3?'Repetir':'Siguiente estado','cta');
}
function hist(n){
 if(id('test-run').disabled||player()){histStatus();return}
 if(id('panel-process').dataset.running==='true')id('process-run').click();
 const {prepareInputs,rearm,set}=window.riegoMandos;
 if(pendingSample!==null){pendingSample=n;histStatus();return}
 if(n===0||lastHist+1!==n||!model||model.mode!=='auto'||!model.armed||!model.levelOK){
  prepareInputs(50,80);rearm();set('mode','auto');
  if(!model.levelOK){pendingSample=n;histStatus();return}
  for(let j=1;j<n;j++)set('humidity',[50,45,50,55][j]);
 }
 set('humidity',[50,45,50,55][n]);
 lastHist=n;mark(n);$$('.hyst tbody tr').forEach((el,k)=>el.classList.toggle('picked',k===n));
 histStatus();
}
document.addEventListener('riego:update',e=>{model=e.detail;
 if(!live&&pendingSample!==null&&model.levelOK){
   queueMicrotask(()=>{if(pendingSample!==null&&!live){const n=pendingSample;pendingSample=null;hist(n)}});
 }
 if(!live&&$('#campo'))field();if(!live&&lastHist>=0&&$('#state'))histStatus()});
function gate(k){
 if(k===undefined)bits=[1,0,1,1,1];else bits[k]^=1;
 $$('#bits button').forEach((el,i)=>{el.querySelector('b').textContent=bits[i];el.setAttribute('aria-pressed',String(!!bits[i]));el.classList.toggle('bad',bits[i]===(i===1?1:0))});
 $('#bitmath').textContent=bits.map((v,i)=>i===1?'¬'+v:v).join(' · ');
 mark(k===1&&bits[1]?1:k===2&&!bits[2]?2:0);
 $('#perm').textContent='Permiso automático = '+Number(bits.every((v,i)=>i===1?!v:v));
}
function cell(k){
 mark([8,9,10,11].indexOf(k));
 const [a,b,c,d]=k.toString(2).padStart(4,'0').split('').map(Number),q=Number(a&&!b&&(c||d));
 $$('.truth button').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.cmd==='cell'+k)));
 $('#detail').innerHTML='<b>Celda '+k+' &nbsp; AB = '+a+b+' &nbsp; CD = '+c+d+'</b><p>Q⁺ = '+q+'. '+(!a?'Falta permiso.':b?'Hay pedido de fin.':c?'Hay pedido de inicio.':d?'La memoria mantiene la marcha.':'No hay inicio ni marcha anterior.')+'</p>';
}
function choose(prefix,k){$$('[data-cmd^="'+prefix+'"]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.cmd===prefix+k)))}
function group(k){
 mark(k);
 choose('pair',k);
 const colors=['#00765A','#B5470A'];
 colors.forEach((c,i)=>{const rect=$('svg rect[stroke="'+c+'"]');rect.style.opacity=k===3||k===i+1?'1':'0'});
 if(k===-1){
  $('#math').innerHTML='AB = 10<br>CD = 01, 11 o 10';
  $('#explain').textContent='En la última fila hay permiso y nadie pide parar. Para regar alcanza con que C o D valga 1.';
  mark(0);return;
 }
 $('#math').innerHTML=['<span class="canonical">Q⁺ = Σm(9, 10, 11)<br>A · ¬B · ¬C · D + A · ¬B · C · ¬D<br>+ A · ¬B · C · D</span>','<b>A · ¬B · C</b>','<b class="rust">A · ¬B · D</b>','<b>A · ¬B · C</b> + <b class="rust">A · ¬B · D</b><br>Q⁺ = A · ¬B · (C + D)'][k];
 $('#explain').textContent=['Cada celda con un 1 aporta un término. Negamos las variables que valen 0.','En 10 y 11 solo cambia D. Si se pide arrancar, la marcha anterior deja de importar.','En 9 y 11 solo cambia C. La bomba puede seguir regando sin un nuevo pedido de inicio.','Las dos ramas comparten A · ¬B. Hay permiso y no se pide parar. Entonces basta el inicio o la marcha anterior.'][k];
}
function cad(k){
 mark(k);
 choose('cade',k);$('#cade').src='Verificacion/Evidencia del simulador/'+['04 - CADe manual con KM1 retenido.jpg','05 - CADe automatico con B1 abierto.jpg'][k];
 $('#cadtitle').textContent=k?'Corte por nivel':'Retención manual';
 $('#cadtext').textContent=k?'Al abrir B1 se interrumpe la marcha del esquema automático.':'Al soltar Marcha, el contacto auxiliar conserva la orden en el esquema de práctica.';
}
function launch(k){
 if(dialog.open)dialog.close();
 pendingSample=null;hidePage(false);live=true;screen.hidden=true;dock.hidden=false;
 document.documentElement.classList.add('expoVivo');
 dock.innerHTML=btn('return','Volver al paso '+z(index+1),'cta')+'<span>'+title[k]+'</span>'+btn('tools','Herramientas')+btn('note','Guion')+btn('next',index===last?'Inicio':'Siguiente','next');
 $('#dock button').focus({preventScroll:true});
 let where=actions[k]||k;
 if(k.startsWith('demo-')){
  stopDemo();
  if(!id('guide-'+k).disabled){id('guide-'+k).click();where='panel-visual'}else where='ensayo-guiado';
 }else if(['campo','plc','interior','puerta','tendencias'].includes(k)){
  find('[data-view="'+(k==='tendencias'?'campo':k)+'"]').click();where=k==='tendencias'?'process-trend-title':'panel-visual';
 }else if(/^[CPITO]-0[12]$/.test(k)){
  const picker=id('panel-sheet-picker');picker.value=k;picker.dispatchEvent(new Event('change',{bubbles:true}));where='panel-visual';
 }else if(['edm','humedad','salida','manual'].includes(k)){
  id('guide-'+({humedad:'humidity',salida:'output'}[k]||k)+'-wire').click();where='panel-visual';
 }else if(k==='feedback'){
  stopDemo();const s=id('test-scenario');window.riegoOpciones.set(s,'feedback');s.dispatchEvent(new Event('change',{bubbles:true}));id('test-run').click();where='ensayo-guiado';
 }else if(k==='diagnostico')id('diagnostic-open').click();
 view=where;
 function position(){
  if(!live||where!==view)return;
  const el=id(where);
  if(el)window.scrollTo({top:Math.max(0,window.scrollY+el.getBoundingClientRect().top-72),behavior:'instant'});
 }
 requestAnimationFrame(()=>requestAnimationFrame(position));
 setTimeout(position,240);
 updateSpeaker();
}
function noteMarkup(){
 const [part,name,,,links,a,b,c,ref,bridge]=slides[index];
 return '<p class="tag">Paso '+z(index+1)+' de '+slides.length+' · '+part+'</p><h2>'+name+'</h2><h3>Voz 1</h3><p>'+a+'</p><h3>Voz 2</h3><p>'+b+'</p><h3>Qué mostrar</h3><p>'+c+'</p><h3>'+(index===last?'Cierre':'Enlace con la próxima lámina')+'</h3><p class="bridge">'+bridge+'</p><p class="caption">Referencia del proyecto. '+ref+'</p>';
}
function updateSpeaker(){
 if(!orator||orator.closed)return;
 try{
  const d=orator.document;d.querySelector('main').innerHTML=noteMarkup();d.querySelector('header').innerHTML=btn('prev','Anterior')+(live?btn('return','Volver al paso '+z(index+1)):cueText()?'<button id="oratorCue" data-cmd="advance">'+cueText()+'</button>':'')+btn('next',index===last?'Inicio':'Siguiente');
  orator.scrollTo(0,0);
 }catch{orator=null}
}
function speaker(){
 orator=orator&&!orator.closed?orator:window.open('','_blank','popup=yes,width=720,height=840,resizable=yes,scrollbars=yes');
 if(!orator){$('#blocked').hidden=false;return}
 const d=orator.document;
 d.documentElement.lang='es';d.title='Guion del orador';
 d.head.innerHTML='<title>Guion del orador</title><style>body{font:18px/1.38 "Segoe UI",sans-serif;max-width:42em;margin:auto;padding:0 5% 3em;color:#143b38}header{position:sticky;top:0;background:white;padding:12px 0}button{font:600 .9em "Segoe UI",Arial;border-radius:5px;background:#00574d;color:white;padding:8px 14px;border:0;margin:0 6px 3px 0;cursor:pointer}h3{color:#00725d;font-size:.95em;margin:14px 0 3px}p{margin:0 0 14px}h2{margin-top:0;line-height:1.1}.bridge{font-weight:600;color:#86431d}#oratorCue{background:#d3f3e4;color:#025347}.tag,.caption{font-size:.8em;color:#456965}</style>';
 d.body.innerHTML='<header></header><main></main>';d.onclick=e=>{if(e.target.dataset.cmd)command(e.target.dataset.cmd)};
 d.onkeydown=e=>{if(e.key===' '&&!live&&cueText()&&e.target.tagName!=='BUTTON'){e.preventDefault();advance()}if(e.key==='ArrowRight')command('next');if(e.key==='ArrowLeft')command('prev')};
 dialog.close();updateSpeaker();orator.focus();
}
function panel(k){
 const heading={tools:'Herramientas del proyecto',note:'Guion del orador',index:'Índice de la exposición'}[k];
 let body='';
 if(k==='tools')body='<div class="tools">'+Object.entries(tools).map(([g,ts])=>'<section><h3>'+g+'</h3>'+Object.keys(ts).map(t=>tool(t)).join('')+'</section>').join('')+'</div>';
 if(k==='index')body='<div class="list">'+[...new Set(slides.map(x=>x[0]))].map(p=>'<section><h3>'+p+'</h3>'+slides.map(([cat,n],i)=>cat===p?btn('go'+i,z(i+1)+'　'+n,index===i?'now':''):'').join('')+'</section>').join('')+'</div>';
 if(k==='note')body='<div class="notes"><div class="options">'+btn('speaker','Abrir ventana del orador','cta')+tool('pdf')+'</div><p id="blocked" hidden>El navegador bloqueó la ventana. Permití ventanas emergentes o usá el PDF.</p>'+noteMarkup()+'</div>';
 dialog.className='panel-'+k;dialog.innerHTML='<header><b id="panelTitle">'+heading+'</b>'+btn('close','Cerrar')+'</header><div class="scroll">'+body+'</div>';dialog.showModal();dialog.scrollTop=0;
}
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
function command(k){
 if(['index','note','tools'].includes(k)){if(dialog.open)dialog.close();panel(k);return}
 if(k==='close'){dialog.close();return}
 if(k==='full'){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});return}
 if(k==='speaker'){speaker();return}
 if(k==='advance'){advance();return}
 if(k.startsWith('row')){row(+k.slice(3));return}
 if(k==='return'&&live){
   if(player())stopDemo();
   if(dialog.open)dialog.close();view='';live=false;
   dock.hidden=true;screen.hidden=false;hidePage(true);
   document.documentElement.classList.remove('expoVivo');
   $('main').focus({preventScroll:true});
   if(typeNow()==='field'){if(id('panel-process').hidden)find('[data-view="campo"]').click();document.dispatchEvent(new Event('riego:ver-campo'));field()}
   if(typeNow()==='hyst'){lastHist=-1;mark(-1);$$('.hyst .picked').forEach(el=>el.classList.remove('picked'));histStatus()}
   updateSpeaker();return;
 }
 if(k==='first'||k==='return'||k==='prev'||k==='next'||k.startsWith('go')){
  if(live&&player())stopDemo();
  showSlide(k==='first'?0:k==='return'?index:k==='prev'?Math.max(0,index-1):k==='next'?(index+1)%slides.length:Number(k.slice(2)));return;
 }
 if(k==='mid'){$('#ma').value=12;$('#volt').value=5;scale()}
 if(k==='bits')gate();
 else if(k.startsWith('bit'))gate(+k.slice(3));
 if(k.startsWith('hist'))hist(+k.slice(4));
 if(k.startsWith('cell'))cell(+k.slice(4));
 if(k.startsWith('pair'))group(+k.slice(4));
 if(k.startsWith('cade'))cad(+k.slice(4));
}
ui.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el)return;
 if(el.dataset.tool)launch(el.dataset.tool);
 if(el.dataset.cmd){command(el.dataset.cmd);if(!live&&!dialog.open&&examples[typeNow()]&&e.detail>0)$('main').focus({preventScroll:true})}
});
document.addEventListener('riego:ensayo-fin',()=>setTimeout(()=>{if(!live&&$('#state')){lastHist=-1;histStatus()}},10));
document.addEventListener('fullscreenchange',()=>{if($('.full'))$('.full').textContent=document.fullscreenElement?'Salir de pantalla':'Pantalla completa'});
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||dialog.open||document.querySelector('dialog[open]')||e.defaultPrevented)return;
 if(live){if(e.key==='Escape'&&!e.defaultPrevented)command('return');return}
 const target=e.composedPath()[0];if(target?.matches?.('input,textarea,select,[contenteditable]'))return;
 if(e.key===' '&&examples[typeNow()]&&!target?.matches?.('button,a')){e.preventDefault();if(!e.repeat)advance();return}
 const key={ArrowRight:'next',PageDown:'next',ArrowLeft:'prev',PageUp:'prev',Home:'first',End:'go'+last,i:'index',g:'note',h:'tools',f:'full'}[e.key];
 if(key){e.preventDefault();e.stopPropagation();if(!(key==='next'&&index===last))command(key)}
},true);
window.addEventListener('pagehide',()=>{if(orator&&!orator.closed)orator.close()});
showSlide(0);
})();
