(() => {
  const byId = id => document.getElementById(id);
  const supply = ["X24.1", "+24 V protegido"];
  const zero = ["X24.2", "0 V de PS1"];
  const phaseJunction = ["Derivación L1", "después de QS1"];
  const earth = ["Barra PE", "protección"];
  const contact = (device,role) => [device,"entrada · "+role,"salida · "+role];
  const coil = device => [device,"entrada de bobina","retorno de bobina"];
  const phaseRoute = (index,phase,motor) => [phase,[
    ["Red",phase], ["QS1","entrada "+phase,"salida "+phase],
    ...(index===1 ? [phaseJunction] : []),
    ["QF1","entrada "+phase,"salida "+phase],
    ["KM1","entrada "+phase,"salida "+phase],
    ["RT1","entrada "+phase,"salida "+phase],
    ["X1."+index,phase], ["M1",motor]
  ]];
  const permissionSplit = ["Nodo después de RT1", "derivación"];
  const permissionJoin = ["Nodo hacia KP1", "unión"];
  const startSplit = ["Nodo después de S3", "derivación"];
  const startJoin = ["Nodo hacia KMN1", "unión"];
  const motorSplit = ["Nodo después de KN1", "derivación"];
  const motorJoin = ["Nodo hacia KM1", "unión"];

  function digitalInput(index,code,device,from,to,terminal) {
    const channel = "di"+index;
    return {
      id:channel, title:channel.toUpperCase()+" · "+code, sheet:"I-02", channel,
      state:model=>[model.inputs[index-1] ? "Entrada en 1" : "Entrada en 0", model.inputs[index-1]],
      routes:[["Contacto de campo",[supply, [device,from,to], ["X3."+index,channel.toUpperCase()], ["A2",terminal]]]]
    };
  }

  function digitalOutput(index,code,device,load) {
    const channel = "do"+index;
    return {
      id:channel, title:channel.toUpperCase()+" · "+code, sheet:"O-01", channel,
      state:model=>[model.outputs[index-1] ? "Salida en 1" : "Salida en 0", model.outputs[index-1]],
      routes:[["Señal a la carga y retorno",[["A3","0"+(index-1)], ["X4."+index,channel.toUpperCase()], load ?? [device,"entrada +","retorno −"], zero]]]
    };
  }

  const groups = [
    {title:"Potencia", circuits:[
      {id:"m1",title:"Derivación trifásica a M1",sheet:"P-01",state:m=>[m.contactor ? "KM1 cerrado · M1 en marcha" : "KM1 abierto · M1 detenida",m.contactor],routes:[
        phaseRoute(1,"L1","U1"), phaseRoute(2,"L2","V1"), phaseRoute(3,"L3","W1"),
        ["Protección del motor",[["Red","PE"], earth, ["X1.4","PE"], ["M1","PE"]]]
      ]},
      {id:"ps1",title:"Alimentación de la fuente PS1",sheet:"P-01",routes:[
        ["Fase hacia PS1",[phaseJunction, ["QF2","entrada L","salida L"], ["PS1","L"]]],
        ["Neutro hacia PS1",[["Red","N"], ["QS1","entrada N","salida N"], ["QF2","entrada N","salida N"], ["PS1","N"]]],
        ["Protección de la fuente",[earth, ["PS1","PE"]]]
      ]}
    ]},
    {title:"Distribución de 24 V y PLC", circuits:[
      {id:"x24",title:"Salida de PS1 y distribución X24",sheet:"P-01",routes:[
        ["Positivo protegido",[["PS1","+24 V"], ["FU24","entrada","salida"], supply]],
        ["Retorno común",[["PS1","0 V"], zero]]
      ]},
      {id:"a0",title:"Alimentación de CPU y bus",sheet:"T-01",note:"A0 intercambia datos con A1, A2 y A3 por la base del bus Axioline F.",routes:[
        ["Alimentación de la CPU",[supply,["A0","+24 V"]]], ["Retorno de la CPU",[zero,["A0","0 V"]]]
      ]},
      {id:"a1-feed",title:"Alimentación del módulo A1",sheet:"I-01",routes:[
        ["Positivo",[supply,["A1","a1 · +24 V"]]], ["Retorno",[zero,["A1","b1 · 0 V"]]]
      ]},
      {id:"a2-feed",title:"Alimentación y común digital A2",sheet:"I-02",routes:[
        ["Positivo",[supply,["A2","UM+ · 24 V"]]], ["Común de entradas",[zero,["A2","UM− · 0 V"]]]
      ]},
      {id:"a3-feed",title:"Alimentación de las salidas A3",sheet:"O-01",routes:[
        ["Positivo",[supply,["A3","UO+ · 24 V protegido"]]], ["Común de salidas",[zero,["A3","UO− · 0 V"]]]
      ]}
    ]},
    {title:"Mando cableado", circuits:[
      {id:"kp1",title:"Permiso, rearme y retención de KP1",sheet:"C-01",state:m=>[m.armed ? "KP1 habilitado" : "KP1 sin rearme",m.armed],
        note:"S4.2 rearma KP1 con KSR1 habilitado, RT1 cerrado y el segundo contacto de S1 en 0.",routes:[
          ["Permisos en serie",[supply,["KSR1","13","14"],["RT1","95","96"],permissionSplit]],
          ["Rama de rearme con S1 en 0",[permissionSplit,["S1.0b","73","74"],["S4.2","23","24"],permissionJoin]],
          ["Rama de retención",[permissionSplit,contact("KP1","retención"),permissionJoin]],
          ["Bobina y retorno",[permissionJoin,coil("KP1"),zero]]
        ]},
      {id:"edm",title:"Rearme vigilado KSR1 y contacto espejo KM1",sheet:"C-01",
        state:m=>[m.edmClosed ? "Contacto espejo 21–22 cerrado" : "Contacto espejo 21–22 abierto",m.edmClosed],
        note:"El pulso de S4.1 llega a S34 con S1 en 0 y el contacto espejo de KM1 cerrado.",routes:[
          ["Inicio vigilado",[["KSR1","A1"],["S1.0","13","14"],["S4.1","13","14"],["KM1","21","22"],["KSR1","S34"]]]
        ]},
      {id:"s0",title:"Dos canales de parada de emergencia S0",sheet:"C-01",
        state:m=>[m.emergency ? "S0 accionado · canales abiertos" : "S0 liberado · canales cerrados",!m.emergency],
        note:"S0 abre las entradas S12 y S22. Para volver a habilitar la salida, KSR1 usa el circuito de inicio vigilado.",routes:[
          ["Canal 1",[supply,["S0.1","11","12"],["KSR1","S12"]]],
          ["Canal 2",[supply,["S0.2","21","22"],["KSR1","S22"]]],
          ["Alimentación",[supply,["KSR1","A1"]]],["Retorno",[zero,["KSR1","A2"]]]
        ]},
      {id:"kn1",title:"Nivel B1 y relé KN1",sheet:"C-01",state:m=>[m.water ? "B1 cerrado · KN1 activo" : "B1 abierto · KN1 inactivo",m.water],routes:[
        ["Nivel, bobina y retorno",[supply,contact("B1","nivel suficiente"),coil("KN1"),zero]]
      ]},
      {id:"kmn1",title:"Marcha manual y retención KMN1",sheet:"C-01",state:m=>[m.manual ? "KMN1 retenido" : "KMN1 sin marcha",m.manual],routes:[
        ["Permisos y paro",[supply,contact("KP1","permiso manual"),contact("KN1","nivel manual"),["S1.M","23","24"],contact("S3","paro NC"),startSplit]],
        ["Rama de arranque",[startSplit,contact("S2","marcha"),startJoin]],
        ["Rama de retención",[startSplit,contact("KMN1","retención"),startJoin]],
        ["Bobina y retorno",[startJoin,coil("KMN1"),zero]]
      ]},
      {id:"km1",title:"Bobina de KM1 en Manual y Automático",sheet:"C-01",state:m=>[m.contactor ? "Bobina de KM1 activa" : "Bobina de KM1 inactiva",m.contactor],routes:[
        ["Permisos comunes",[supply,contact("KP1","permiso de KM1"),contact("KN1","nivel de KM1"),motorSplit]],
        ["Rama manual",[motorSplit,["S1.M","33","34"],contact("KMN1","orden manual"),motorJoin]],
        ["Rama automática",[motorSplit,["S1.A","43","44"],contact("KA1","orden automática"),motorJoin]],
        ["Bobina y retorno",[motorJoin,coil("KM1"),zero]]
      ]}
    ]},
    {title:"Entradas analógicas", circuits:[
      {id:"ai1",title:"AI1 · Lazo de humedad B2",sheet:"I-01",channel:"ai1",note:"AO1 y AO2 quedan de reserva, sin conductores asignados.",
        state:m=>[m.humidityOK ? m.milliamp+" · "+m.humidity+" %" : "Fallo de B2 simulado",m.humidityOK],routes:[
          ["Lazo de corriente 4–20 mA",[supply,["X2.1","alimentación"],["B2","+","−"],["X2.2","retorno de B2"],["A1","20 · I1+","30 · I1−"],zero]]
        ]},
      {id:"ai2",title:"AI2 · Consigna P1 y referencia aislada",sheet:"I-01",channel:"ai2",
        note:"El retorno de la referencia de PS2 va a U2−. La lámina lo distingue del 0 V de entrada de PS2.",
        state:m=>[m.consignaOK ? m.volts+" · "+m.setpoint+" %" : "Fallo de P1 simulado",m.consignaOK],routes:[
          ["Alimentación de PS2",[supply,["PS2","entrada +"]]],
          ["Retorno de entrada de PS2",[zero,["PS2","entrada −"]]],
          ["Extremo alto del potenciómetro",[["PS2","salida +10 V"],["X2.3","+10 V REF"],["P1","extremo alto"]]],
          ["Señal del cursor",[["P1","cursor"],["X2.4","señal 0–10 V"],["A1","01 · U2+"]]],
          ["Retorno aislado",[["PS2","salida 0 V REF"],["X2.5","0 V REF"],["Nodo REF","común de referencia"],["A1","11 · U2−"]]],
          ["Extremo bajo del potenciómetro",[["Nodo REF","común de referencia"],["P1","extremo bajo"]]]
        ]}
    ]},
    {title:"Entradas digitales", circuits:[
      digitalInput(1,"Selector en Automático","S1.A","53","54","00"),
      digitalInput(2,"Selector en Manual","S1.M","63","64","01"),
      digitalInput(3,"Nivel suficiente","KN1","33","34","02"),
      digitalInput(4,"Permiso general","KP1","43","44","03"),
      digitalInput(5,"Auxiliar de KM1","KM1","13","14","10")
    ]},
    {title:"Salidas digitales", circuits:[
      digitalOutput(1,"Orden automática a KA1","KA1",coil("KA1")),
      digitalOutput(2,"Piloto de marcha H1","H1"),
      digitalOutput(3,"Piloto de parada H2","H2"),
      digitalOutput(4,"Piloto de alarma H3","H3")
    ]}
  ];

  const view = byId("panel-wiring");
  const family = byId("wiring-family");
  const circuit = byId("wiring-circuit");
  const wirePicker = byId("wiring-wire");
  const rows = byId("wiring-rows");
  const selection = byId("wiring-selection");
  const status = byId("wiring-state");
  const openPlan = byId("wiring-plan");
  const openTab = document.querySelector('[data-view="cableado"]');
  const allCircuits = groups.flatMap((group,index)=>group.circuits.map(item=>({...item,group:index})));
  const directCircuits = {A0:"a0",A1:"ai1",A2:"di1",A3:"do1",KA1:"do1",KM1:"km1",KSR1:"edm",S4:"edm",S0:"s0",X24:"x24",P1:"ai2"};
  let model;
  let current;
  let wires = [];

  function node(tag,text,className) {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function endpoint(point,origin = false) {
    const [device,input,output=input] = point;
    return {device,terminal:origin ? output : input};
  }

  function wireLabel({device,terminal}) {
    return device+" · "+terminal;
  }

  function selectWire(id) {
    window.riegoOpciones.set(wirePicker,id);
    const selected = wires.find(wire=>wire.id===id);
    selection.textContent = selected
      ? selected.id+" · 1. "+wireLabel(selected.from)+" → 2. "+wireLabel(selected.to)
      : wires.length+" tramos visibles · "+current.title;
    for (const row of rows.children) row.dataset.selected = String(row.dataset.wire===id);
    document.dispatchEvent(new CustomEvent("riego:cableado-tablero",{detail:{wires,group:current.group,selected:id}}));
  }

  function renderStatus() {
    status.hidden = !model || !current?.state;
    if (status.hidden) return;
    const [label,active] = current.state(model);
    if (status.textContent!==label) status.textContent = label;
    status.dataset.active = String(active);
  }

  function renderCircuit() {
    current = allCircuits.find(item=>item.id===circuit.value);
    byId("wiring-title").textContent = current.title;
    const note = byId("wiring-note");
    note.textContent = current.note ?? "";
    note.hidden = !current.note;
    openPlan.textContent = "Ver plano "+current.sheet;
    const segments = current.routes.flatMap(([route,points])=>points.slice(1).map((point,index)=>({
      route, from:endpoint(points[index],true), to:endpoint(point)
    })));
    wires = segments.map((segment,index)=>({id:current.id.toUpperCase()+"-"+String(index+1).padStart(2,"0"),...segment}));
    wirePicker.replaceChildren(new Option("Todos los tramos",""),...wires.map(wire=>
      new Option(wire.id+" · "+wire.from.device+" → "+wire.to.device,wire.id)
    ));
    rows.replaceChildren(...wires.map(({id,from,to})=>{
      const row = node("tr","");
      row.dataset.wire = id;
      const head = node("th",id);
      head.scope = "row";
      row.append(head,node("td",wireLabel(from)),node("td",wireLabel(to)));
      return row;
    }));
    selectWire("");
    renderStatus();
  }

  function selectFamily(id) {
    const group = groups[Number(family.value)];
    circuit.replaceChildren(...group.circuits.map(item=>new Option(item.title,item.id)));
    if (id) window.riegoOpciones.set(circuit,id);
    renderCircuit();
  }

  const player = byId("practice-player");
  function updatePracticeInset() {
    const bottom = player.hidden ? window.innerHeight : player.getBoundingClientRect().top;
    document.documentElement.style.setProperty("--practice-player-inset", window.innerHeight - bottom + "px");
    return bottom;
  }
  new ResizeObserver(updatePracticeInset).observe(player);

  function showWiring(item,wire) {
    if (item) {
      window.riegoOpciones.set(family,item.group);
      selectFamily(item.id);
      if (wires.some(segment=>segment.id===wire)) selectWire(wire);
    }
    openTab.click();
    window.riegoOpciones.focus(wirePicker.value ? wirePicker : family);
    byId("panel-visual").scrollIntoView({block:"start"});
    if (player.hidden) return;
    const bottom = updatePracticeInset();
    const cabinet = byId("wiring-viewport").getBoundingClientRect();
    const top = Math.max(12,(bottom - cabinet.height)/2);
    window.scrollBy({top:cabinet.top-top,behavior:"instant"});
  }

  family.replaceChildren(...groups.map((group,index)=>new Option(group.title,String(index))));
  selectFamily();
  family.addEventListener("change",()=>selectFamily());
  circuit.addEventListener("change",renderCircuit);
  wirePicker.addEventListener("change",()=>selectWire(wirePicker.value));
  document.addEventListener("riego:conductor-tablero",({detail})=>selectWire(detail));
  const zoom = byId("wiring-zoom");
  const viewport = byId("wiring-viewport");
  zoom.addEventListener("click",()=>{
    const expanded = viewport.classList.toggle("is-zoomed");
    zoom.setAttribute("aria-pressed",String(expanded));
    zoom.textContent = expanded ? "Ajustar gabinete" : "Ampliar gabinete";
    if (!expanded) viewport.scrollTo(0,0);
  });
  openPlan.addEventListener("click",()=>document.dispatchEvent(new CustomEvent("riego:plano-cableado",{detail:current})));
  document.addEventListener("riego:update",({detail})=>{
    model = detail;
    if (!view.hidden) renderStatus();
  });
  openTab.addEventListener("click",renderStatus);
  document.querySelectorAll("[data-wiring-open]").forEach(button=>button.addEventListener("click",()=>{
    const {wiringCircuit,wiringWire} = button.dataset;
    showWiring(allCircuits.find(item=>item.id===wiringCircuit),wiringWire);
  }));
  byId("plan-wiring").addEventListener("click",()=>{
    const sheet = byId("panel-sheet-picker").value;
    const channel = byId("plan-signal").value;
    const candidates = allCircuits.filter(entry=>entry.sheet===sheet);
    const item = candidates.find(entry=>entry.channel===channel) ?? candidates.find(entry=>entry.channel) ?? candidates[0];
    showWiring(item);
  });
  const partButton = byId("panel-part-wiring");
  partButton.hidden = false;
  partButton.addEventListener("click",()=>{
    const part = byId("panel-part-id").textContent;
    const id = directCircuits[part];
    const matchesPart = item=>item.routes.some(([,points])=>points.some(([label])=>label===part || label.startsWith(part+".") || label==="Barra "+part));
    const item = id ? allCircuits.find(entry=>entry.id===id) : allCircuits.find(matchesPart);
    showWiring(item);
  });
})();
