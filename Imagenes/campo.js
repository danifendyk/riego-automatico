(() => {
  const byId = id => document.getElementById(id);
  const panel = byId("panel-process");
  const canvas = byId("process-canvas");
  const ctx = canvas.getContext("2d");
  const run = byId("process-run");
  const slider = byId("process-level");
  const humidity = byId("humidity");
  const level = byId("level");
  const minimum = 20;
  const tankUsePerSecond = 5.8;
  const wettingPerSecond = 3.4;
  const dryingPerSecond = 1.25;
  const number = new Intl.NumberFormat("es-AR", {maximumFractionDigits:1});
  const formatPercent = value=>number.format(value)+" %";
  const seconds = new Intl.NumberFormat("es-AR",{minimumFractionDigits:1,maximumFractionDigits:1});
  const levelProgress = byId("water-path-progress");
  const levelElapsed = byId("water-path-elapsed");

  let model;
  let levelTiming;
  let levelFrame = 0;
  let reservoir = Number(slider.value);
  let soil = Number(humidity.value);
  let timer = null;
  let lastTick = 0;
  let processTime = 0;
  let writingSensors = false;

  function line(points, color, width) {
    ctx.beginPath();
    for (const [index,[x,y]] of points.entries()) {
      if (index === 0) ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function box(x,y,w,h,r,fill,stroke) {
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function text(label,x,y,color,size,weight=500) {
    ctx.font = weight+" "+size+"px Segoe UI, sans-serif";
    ctx.fillStyle = color;
    ctx.fillText(label,x,y);
  }

  function paint() {
    if (panel.hidden || !model) return;
    const {width,height} = canvas;
    const pumping = model.contactor;
    const lowWater = !model.water;
    const wet = Math.round(soil);
    const background = ctx.createLinearGradient(0,0,width,height);
    background.addColorStop(0,"#f3f8f6");
    background.addColorStop(1,"#e4efec");
    ctx.fillStyle = background;
    ctx.fillRect(0,0,width,height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let y=25;y<height-30;y+=25) {
      line([[26,y],[width-26,y]],"#849c9d1f",1);
    }
    text("Depósito",54,56,"#244653",28,680);
    text("Bomba M1",376,56,"#244653",28,680);
    text("Sector de riego",725,56,"#244653",28,680);

    const pipe = [[234,268],[394,268],[518,268],[643,268],[643,123],[969,123]];
    line(pipe,"#3b6470",16);
    line(pipe,pumping?"#62cce6":"#99afb3",9);
    if (pumping && timer !== null) {
      ctx.setLineDash([12,22]);
      ctx.lineDashOffset = -processTime*42;
      line(pipe,"#e1faff",4);
      ctx.setLineDash([]);
    }

    box(55,87,194,218,12,"#dcebed","#507783");
    box(65,97,174,196,5,"#f3faf9");
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(65,97,174,196,5);
    ctx.clip();
    const surface = 293 - reservoir*1.96;
    const water = ctx.createLinearGradient(0,surface,0,293);
    water.addColorStop(0,"#93dce7");
    water.addColorStop(1,"#479fb7");
    ctx.fillStyle = water;
    ctx.fillRect(65,surface,174,293-surface);
    if (reservoir > 0) line([[65,surface],[239,surface]],"#4499b1",2);
    ctx.restore();
    const floatHeight = 293 - minimum*1.96;
    ctx.setLineDash([7,5]);
    line([[73,floatHeight],[241,floatHeight]],"#9b682a",2);
    ctx.setLineDash([]);
    box(179,floatHeight-14,41,29,4,"#fbf1da","#c18e53");
    text("B1",190,floatHeight+6,"#744920",14,700);
    text(formatPercent(reservoir),85,166,"#173f4c",34,700);
    text("Mínimo "+minimum+" %",66,333,"#49636d",17,600);
    box(180,312,158,30,6,lowWater ? "#fff1d0" : "#e2ebeb",lowWater ? "#b88429" : "#9eb4bc");
    if (lowWater) box(189,319,16,16,8,"#ffd985");
    box(192,322,10,10,5,lowWater ? "#d78600" : "#8099a1");
    text("Falta de agua",215,333,lowWater ? "#654509" : "#455d67",17,700);

    box(397,226,119,73,9,"#44616a","#294752");
    for(let rib=0;rib<5;rib++) box(435+rib*10,235,4,55,1,"#779598");
    box(411,213,44,21,4,"#556f75","#34525c");
    box(373,234,60,66,21,"#527683","#2e515b");
    box(389,250,27,32,9,pumping?"#ade3d2":"#95a8ae");
    box(393,299,126,10,3,"#526e74");
    box(483,213,11,11,6,pumping?"#398972":"#86999a");
    text(pumping?"En marcha":"Detenida",377,333,pumping?"#216b56":"#49636d",18,700);

    const soilColor = "rgb("+(187 - wet*.57)+","+(143 - wet*.42)+","+(106 - wet*.23)+")";
    box(716,203,273,104,7,soilColor,"#745b47");
    box(716,202,273,14,4,"#928263");
    const drops = [763,852,941];
    for (const x of drops) {
      box(x-7,121,14,17,3,"#3b6470");
      if (pumping) {
        const phase = timer === null ? 12 : (processTime*56 + x/9)%26;
        line([[x,151+phase],[x,159+phase]],"#468bb5",5);
      }
      line([[x,206],[x+11,228],[x-6,244]],"#dac2a1",2);
      line([[x,204],[x,184],[x-13,170]],"#426e53",3);
      line([[x,192],[x+17,178]],"#426e53",3);
      line([[x-27,270],[x+26,270]],"#d4b38b76",2);
    }
    const soilLabel = formatPercent(wet) + (model.humidityOK ? " · B2 válido" : " · B2 inválido");
    text(soilLabel,721,333,"#3e5244",18,700);
    box(39,362,962,30,5,"#d5e5e3");
    const mode = {off:"S1 en 0",manual:"Manual",auto:"Automático"}[model.mode];
    text(mode+"  ·  "+(timer===null?"Evolución pausada":"Evolución en curso"),53,382,"#31545b",17,650);
  }

  function drawLevelProgress(now) {
    levelFrame = 0;
    if (panel.hidden) return;
    const {elapsed,preset,paused} = levelTiming;
    const running = model.water && !model.levelOK && !paused;
    const spent = running ? Math.min(preset,elapsed+Math.max(0,now-levelTiming.now)) : elapsed;
    const visible = model.levelOK ? preset : Math.floor(Math.min(spent,preset-1)/100)*100;
    const reading = seconds.format(visible/1000)+" / "+seconds.format(preset/1000)+" s";
    if (levelProgress.max!==preset) levelProgress.max = preset;
    if (levelProgress.value!==visible) levelProgress.value = visible;
    if (levelElapsed.textContent!==reading) {
      levelElapsed.textContent = reading;
      levelProgress.setAttribute("aria-valuetext",reading);
    }
    if (running && spent<preset) levelFrame = requestAnimationFrame(drawLevelProgress);
  }

  function showLevelState(id,label,state) {
    const output = byId(id);
    if (output.textContent!==label) output.textContent = label;
    output.dataset.state = state;
  }

  function renderLevelPath() {
    if (panel.hidden || !model) return;
    const {water,levelOK,contactor,mode,inputs} = model;
    showLevelState("water-path-b1",water ? "Cerrado" : "Abierto · Nivel bajo",water ? "on" : "warn");
    showLevelState("water-path-di3",inputs[2] ? "1 · Nivel suficiente" : "0 · Falta de agua",inputs[2] ? "on" : "warn");
    const timingState = !water ? "Q = 0 · Sin nivel" : levelOK ? "Q = 1 · Confirmado"
      : levelTiming.paused ? "Q = 0 · En pausa" : "Q = 0 · Validando";
    showLevelState("water-path-ton",timingState,levelOK ? "on" : water ? "warn" : "off");
    showLevelState("water-path-pump",contactor ? "En marcha" : "Detenida",contactor ? "on" : "off");
    const note = mode==="manual" ? "En Manual, KN1 habilita el mando de la bomba."
      : "En Automático, TON valida el nivel antes de habilitar el riego.";
    const modeNote = byId("water-path-mode");
    if (modeNote.textContent!==note) modeNote.textContent = note;
    if (levelFrame) cancelAnimationFrame(levelFrame);
    drawLevelProgress(performance.now());
  }

  function update() {
    slider.value = Math.round(reservoir);
    const volume = formatPercent(reservoir);
    byId("process-level-value").textContent = volume;
    byId("process-water").textContent = volume+" · B1 "+(model.water?"cerrado":"abierto");
    byId("process-pump").textContent = model.contactor ? "En marcha" : "Detenida";
    byId("process-soil").textContent = formatPercent(model.humidity)+(model.humidityOK?"":" · B2 inválido");
    const tip = !model.water ? "B1 abierto. Reponé agua para recuperar el permiso por nivel."
      : !model.emergencyOK ? "Con S0 liberado y S1 en 0, habilitá KSR1 con S4."
      : !model.armed ? "Rearmá KP1 con S4 en posición 0."
      : model.mode==="auto" && !model.levelOK ? "B1 cerrado. TON requiere 1,5 s de nivel suficiente para habilitar el riego."
      : timer===null ? "Iniciá la evolución para ver cómo cambian el depósito y el suelo."
      : model.contactor ? "M1 riega el suelo y consume agua del depósito."
      : model.mode==="manual" ? "Pulsá Marcha S2 para regar en Manual."
      : "El suelo pierde humedad mientras la bomba está detenida.";
    const output = byId("process-tip");
    if (output.textContent!==tip) output.textContent = tip;
    paint();
    document.dispatchEvent(new CustomEvent("riego:campo", {detail:{
      time:processTime, running:timer!==null, reservoir, minimum, humidity:model.humidity,
      b2Valid:model.humidityOK, analogOK:model.analogOK, setpoint:model.setpoint, pumping:model.contactor,
      mode:model.mode, automatic:model.automatic, water:model.water, levelOK:model.levelOK,
      emergency:model.emergency, safetyRelay:model.emergencyOK, armed:model.armed, autoPermit:model.autoPermit
    }}));
  }

  function updateSensors() {
    const nextHumidity = Math.round(soil);
    const nextLevel = reservoir > minimum;
    const changed = level.checked !== nextLevel ? level : Number(humidity.value) !== nextHumidity ? humidity : null;
    if (!changed) {
      update();
      return;
    }
    humidity.value = nextHumidity;
    level.checked = nextLevel;
    writingSensors = true;
    try {
      changed.dispatchEvent(new Event("input", {bubbles:true}));
    } finally {
      writingSensors = false;
    }
  }

  function advance() {
    const now = performance.now();
    const elapsed = Math.min((now-lastTick)/1000, .5);
    lastTick = now;
    if (document.hidden) return;
    processTime += elapsed;
    const availableTime = Math.max(0,(reservoir-minimum)/tankUsePerSecond);
    const irrigation = model.contactor ? Math.min(elapsed,availableTime) : 0;
    if (irrigation > 0) {
      reservoir = irrigation===availableTime ? minimum : reservoir-irrigation*tankUsePerSecond;
    }
    soil = Math.max(0,Math.min(100,soil+irrigation*wettingPerSecond-(elapsed-irrigation)*dryingPerSecond));
    updateSensors();
  }

  function setRunning(running) {
    if (running) {
      lastTick = performance.now();
      timer = setInterval(advance,125);
    } else {
      clearInterval(timer);
      timer = null;
    }
    run.textContent = running ? "Pausar evolución" : "Iniciar evolución";
    byId("process-status").textContent = running ? "Evolución en curso" : "Evolución pausada";
    panel.dataset.running = String(running);
    if (model) update();
  }

  run.addEventListener("click",()=>setRunning(timer===null));
  slider.addEventListener("input",()=>{
    reservoir = Number(slider.value);
    updateSensors();
  });
  byId("process-refill").addEventListener("click",()=>{
    reservoir = 100;
    updateSensors();
  });
  byId("fbd-level-back").addEventListener("click",()=>document.querySelector('[data-view="campo"]').click());
  document.addEventListener("visibilitychange",()=>{lastTick=performance.now();});
  document.addEventListener("riego:reiniciar-campo",()=>{processTime=0;});
  document.addEventListener("riego:ensayo-preparar",()=>setRunning(false));
  document.addEventListener("riego:ver-campo",()=>{
    paint();
    renderLevelPath();
  });
  document.addEventListener("riego:reloj-nivel",({detail})=>{
    levelTiming = detail;
    renderLevelPath();
  });
  document.addEventListener("riego:update",({detail})=>{
    model = detail;
    levelTiming = detail.levelTiming;
    if (!writingSensors) {
      if (Math.round(soil)!==model.humidity) soil = model.humidity;
      if ((reservoir>minimum)!==model.water) reservoir = model.water ? 80 : 0;
    }
    update();
    renderLevelPath();
  });
})();
