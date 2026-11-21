(() => {
  const byId = id => document.getElementById(id);
  const {press,set,prepareInputs,rearm} = window.riegoMandos;
  const picker = byId("practice-scenario");
  const run = byId("practice-run");
  const loop = byId("practice-loop");
  const fbdDemo = byId("fbd-demo");
  const guideButtons = document.querySelectorAll("[data-guide-practice]");
  const observeTime = byId("practice-observe");
  const player = byId("practice-player");
  const playerObserve = byId("practice-player-observe");
  const playerClock = byId("practice-player-clock");
  const playerPause = byId("practice-player-pause");
  const playerNext = byId("practice-player-next");
  const presenter = byId("practice-presenter");
  const presenterNote = byId("practice-presenter-note");
  const presenterView = byId("practice-presenter-view");
  const signals = {
    water:byId("practice-signal-di3"), levelOK:byId("practice-signal-ton"), armed:byId("practice-signal-di4"),
    automatic:byId("practice-signal-do1"), pumping:byId("practice-signal-km1")
  };
  const humiditySignal = byId("practice-signal-b2");
  playerObserve.replaceChildren(...Array.from(observeTime.options,option=>option.cloneNode(true)));
  const field = byId("panel-process");
  const loopControls = document.querySelectorAll(".sim-controls input, .sim-controls select, .command-buttons, .process-controls, .fbd-adjustments");
  const status = byId("practice-status");
  const list = byId("practice-steps");
  const commandLink = byId("practice-commands");
  const shortcut = byId("practice-shortcut");
  const introduction = status.textContent;
  const percent = new Intl.NumberFormat("es-AR",{maximumFractionDigits:1});
  const automaticRun = sample=>sample.mode==="auto" && sample.automatic && sample.pumping;
  const scenarios = {
    manual: {mode:"manual",humidity:50,reservoir:85,evolves:false,steps:[
      {
        title:"Espera en Manual",
        instruction:"Con S1 en Manual y los permisos habilitados, observá la espera de Marcha S2.",
        cue:{text:"S1 está en Manual. KP1 y KN1 habilitan el mando. La bomba espera el pulso de S2. DO1 permanece en 0 porque la orden automática del PLC está deshabilitada.",target:"guide-control",label:"Mostrar la rama manual en C-01"},
        check:sample=>sample.mode==="manual" && sample.armed && sample.water && !sample.automatic && !sample.pumping,
        evidence:()=>"S1 en M · DO1 en 0 · M1 detenida"
      },
      {
        title:"Marcha por S2",
        instruction:"Pulsá Marcha S2 y seguí la retención de KMN1 hasta KM1.",
        cue:{text:"El pulso de S2 energiza KMN1, que se mantiene por su contacto de retención. Su orden habilita KM1. DI5 confirma el auxiliar y H1 se enciende. DO1 sigue en 0 durante esta marcha manual.",target:"guide-manual-wire",label:"Mostrar el mando manual cableado"},
        commands:true,
        demo:()=>press("start"),
        check:sample=>sample.mode==="manual" && sample.pumping && !sample.automatic,
        evidence:()=>"KMN1 y KM1 activos · DO1 en 0"
      },
      {
        title:"Parada por S3",
        instruction:"Pulsá Parar S3 para abrir la retención manual.",
        cue:{text:"S3 interrumpe la retención de KMN1 y cae la bobina de KM1. M1 queda detenida y DI5 vuelve a 0. Para volver a regar en Manual se necesita otro pulso de S2.",target:"guide-control",label:"Mostrar la parada en C-01"},
        commands:true,
        demo:()=>press("stop"),
        check:sample=>sample.mode==="manual" && sample.armed && sample.water && !sample.pumping && !sample.automatic,
        evidence:()=>"KMN1 y KM1 inactivos · M1 detenida"
      }
    ]},
    presentation: {humidity:50,reservoir:85,evolves:false,steps:[
      {
        title:"Espera a 50 %",
        instruction:"Mostrá que la bomba queda parada dentro de la banda cuando todavía no arrancó.",
        cue:{text:"B2 entrega 12,00 mA. La señal llega a AI1 por X2.2 y el PLC la interpreta como 50 %. Con consigna de 55 %, todavía estamos por encima del umbral de arranque de 45 %.",target:"guide-humidity-wire",label:"Mostrar B2 en el tablero"},
        check:sample=>sample.autoPermit && sample.humidity===50 && !sample.pumping,
        evidence:()=>"50 % · DO1 en 0 · M1 detenida"
      },
      {
        title:"Arranque a 45 %",
        instruction:"Bajá B2 a 45 % y seguí DO1 hasta KA1 y KM1.",
        cue:{text:"Al llegar a 45 %, el PLC activa DO1. La salida pasa por X4.1 y energiza KA1. Su contacto habilita KM1 en el circuito de mando y la bomba arranca.",target:"guide-output-wire",label:"Mostrar X4.1 → KA1"},
        commands:true,
        demo:()=>set("humidity",45),
        check:sample=>sample.humidity===45 && automaticRun(sample),
        evidence:()=>"45 % · DO1 en 1 · M1 en marcha"
      },
      {
        title:"Retención a 50 %",
        instruction:"Volvé a 50 % y observá la memoria de marcha en FBD y Ladder.",
        cue:{text:"B2 vuelve a marcar 50 %. La petición de inicio ya vale 0. La rama de retención de Ladder muestra por qué la orden sigue activa hasta alcanzar la consigna.",target:"guide-ladder",label:"Mostrar retención en Ladder"},
        commands:true,
        demo:()=>set("humidity",50),
        check:sample=>sample.humidity===50 && automaticRun(sample),
        evidence:()=>"50 % · DO1 en 1 · M1 sigue en marcha"
      },
      {
        title:"Parada a 55 %",
        instruction:"Subí B2 a 55 % para alcanzar la consigna y ver la caída de la orden.",
        cue:{text:"A 55 % se activa PideFin. RESET1 borra la memoria del bloque RS. DO1 pasa a 0 y KM1 abre el circuito de potencia.",target:"guide-fbd",label:"Mostrar RESET1 en FBD"},
        commands:true,
        demo:()=>set("humidity",55),
        check:sample=>sample.autoPermit && sample.humidity===55 && !sample.pumping,
        evidence:()=>"55 % · DO1 en 0 · M1 detenida"
      }
    ]},
    humidity: {humidity:48,reservoir:85,steps:[
      {
        title:"Arranque por humedad",
        instruction:"Dejá que el suelo se seque hasta el umbral de arranque.",
        check:sample=>automaticRun(sample) && sample.humidity<=sample.setpoint-10,
        evidence:sample=>sample.humidity+" % · DO1 y M1 activos"
      },
      {
        title:"Parada por consigna",
        instruction:"Observá cómo aumenta la humedad durante el riego.",
        check:(sample,previous)=>previous?.pumping && sample.autoPermit &&
          !sample.pumping && sample.humidity>=sample.setpoint,
        evidence:sample=>sample.humidity+" % · M1 detenida"
      }
    ]},
    water: {humidity:37,reservoir:27,steps:[
      {
        title:"Marcha con poca agua",
        instruction:"Esperá la orden automática con B1 cerrado.",
        cue:{text:"B1 sigue cerrado mientras el nivel supera el mínimo. DI3 y TON.Q están en 1. Con demanda de humedad, DO1 habilita el mando y KM1 alimenta la bomba.",target:"fbd-level-back",label:"Mostrar permiso por nivel"},
        check:automaticRun,
        evidence:()=>"DO1 y M1 activos"
      },
      {
        title:"Corte por nivel mínimo",
        instruction:"Dejá que el depósito descienda hasta el nivel mínimo.",
        cue:{text:"Al llegar al 20 %, B1 abre y cae KN1. El mando interrumpe la marcha, DI3 pasa a 0 y se enciende el piloto ámbar del simulador.",target:"guide-level-wire",label:"Mostrar B1 → KN1"},
        check:(sample,previous)=>previous?.pumping && sample.mode==="auto" && sample.armed &&
          !sample.water && !sample.pumping && sample.reservoir<=sample.minimum,
        evidence:sample=>percent.format(sample.reservoir)+" % · B1 abierto · M1 detenida"
      },
      {
        title:"Reposición y espera",
        instruction:"Pulsá Reponer agua para restituir B1.",
        cue:{text:"Al reponer agua, B1 vuelve a cerrar y DI3 vale 1. La práctica mantiene TON.Q en 0 para mostrar la espera. Al avanzar, TON continúa la validación de 1,5 s.",target:"fbd-level-back",label:"Mostrar DI3 y TON"},
        demo:()=>press("process-refill"),
        check:sample=>sample.mode==="auto" && sample.water && !sample.levelOK && !sample.pumping,
        evidence:()=>"B1 cerrado · TON.Q = 0"
      },
      {
        title:"Rearranque tras la validación",
        instruction:"Esperá la confirmación del nivel mientras haya demanda.",
        cue:{text:"Con el nivel confirmado, TON.Q pasa a 1. Como el suelo todavía pide riego y los demás permisos están habilitados, DO1 vuelve a activar la bomba.",target:"guide-power",label:"Mostrar potencia P-01"},
        check:sample=>sample.levelOK && automaticRun(sample),
        evidence:()=>"TON.Q = 1 · DO1 y M1 activos"
      }
    ]},
    emergency: {humidity:33,reservoir:84,steps:[
      {
        title:"Marcha automática inicial",
        instruction:"Esperá a que arranque la bomba.",
        cue:{text:"Con KP1 habilitado, agua suficiente y demanda de humedad, la orden de KA1 llega a la bobina de KM1 por la rama automática de C-01.",target:"guide-control",label:"Mostrar mando C-01"},
        check:automaticRun,
        evidence:()=>"M1 en marcha"
      },
      {
        title:"Parada por emergencia",
        instruction:"Accioná S0 con M1 en marcha. Si llegó a la consigna, bajá B2 para que vuelva a arrancar.",
        cue:{text:"Al accionar S0, caen KSR1 y KP1. KM1 pierde el mando. En C-01 se ven los dos canales de S0 y el contacto de salida de KSR1.",target:"guide-control",label:"Mostrar corte de mando"},
        commands:true,
        demo:()=>press("emergency"),
        check:(sample,previous)=>previous?.pumping && sample.emergency && !sample.armed && !sample.pumping,
        evidence:()=>"S0 accionado · KP1 abierto · M1 detenida"
      },
      {
        title:"Liberación de S0",
        instruction:"Liberá S0 y observá que el mando sigue sin rearme.",
        cue:{text:"S0 ya está liberado. KP1 sigue abierto y DI4 permanece en 0 hasta que se cumpla la maniobra de rearme.",target:"guide-fbd",label:"Mostrar DI4 en FBD"},
        commands:true,
        demo:()=>press("emergency"),
        check:sample=>!sample.emergency && !sample.armed && !sample.pumping,
        evidence:()=>"S0 liberado · KSR1 y KP1 abiertos"
      },
      {
        title:"Primer pulso de S4",
        instruction:"Poné S1 en 0 y pulsá S4 para habilitar KSR1.",
        cue:{text:"Con el contacto espejo de KM1 cerrado, el pulso llega a S34. KSR1 queda habilitado al soltar S4. Todavía falta rearmar KP1, así que DI4 sigue en 0.",target:"guide-edm-wire",label:"Mostrar KM1 22 → KSR1 S34"},
        commands:true,
        demo:()=>{ set("mode","off"); press("reset"); },
        check:sample=>sample.mode==="off" && sample.safetyRelay && !sample.armed && !sample.pumping,
        evidence:()=>"KSR1 habilitado · KP1 abierto · DI4 en 0"
      },
      {
        title:"Rearme con S1 en 0",
        instruction:"Con S1 en 0, pulsá S4 otra vez para rearmar KP1.",
        cue:{text:"Con KSR1 ya habilitado, el segundo pulso actúa por S4.2 y rearma KP1. DI4 vuelve a 1. La bomba sigue detenida porque S1 está en 0.",target:"guide-control",label:"Mostrar rearme en C-01"},
        commands:true,
        demo:()=>{ set("mode","off"); press("reset"); },
        check:sample=>sample.mode==="off" && sample.armed && !sample.pumping,
        evidence:()=>"KP1 habilitado · M1 detenida"
      },
      {
        title:"Vuelta a Automático",
        instruction:"Volvé a Automático y observá el arranque con demanda.",
        cue:{text:"Al seleccionar Automático, el PLC vuelve a evaluar los permisos y la demanda. Como el suelo sigue seco, DO1 energiza KA1 y KM1 vuelve a alimentar M1.",target:"guide-output-wire",label:"Mostrar salida a KA1"},
        commands:true,
        demo:()=>set("mode","auto"),
        check:automaticRun,
        evidence:()=>"DO1 y M1 activos"
      }
    ]}
  };
  let session = null;
  let latest;
  let observationTimer;

  function pauseField() {
    if (field.dataset.running==="true") press("process-run");
  }

  function pauseClock(paused) {
    document.dispatchEvent(new CustomEvent("riego:pausa-observacion",{detail:paused}));
  }

  function updateSignals(sample) {
    const humidity = sample.b2Valid ? sample.humidity+" %" : "Inválida";
    if (humiditySignal.textContent!==humidity) humiditySignal.textContent = humidity;
    for (const [signal,indicator] of Object.entries(signals)) {
      const bit = sample[signal] ? "1" : "0";
      if (indicator.textContent===bit) continue;
      indicator.textContent = bit;
      indicator.dataset.active = String(sample[signal]);
    }
  }

  function observationDuration() {
    return observeTime.value==="manual" ? null : Number(observeTime.value);
  }

  function showPlayback() {
    const {name,turn,hold,steps,index,paused,once} = session;
    const step = steps[hold ? index-1 : index];
    const position = once ? "Paso "+(hold ? index : index+1)+" de "+steps.length : "Vuelta "+turn;
    byId("practice-player-title").textContent = name+" · "+position;
    const manualHold = hold?.remaining===null;
    const phase = paused ? "En pausa" : manualHold ? "Observación sin límite" : hold ? "Observación" : "En ejecución";
    byId("practice-player-state").textContent = step.title+" · "+phase;
    playerClock.hidden = paused || !hold || manualHold;
    playerPause.disabled = manualHold && !paused;
    playerPause.textContent = paused ? "Reanudar" : "Pausar";
    playerNext.setAttribute("aria-disabled",String(!hold));
    playerNext.textContent = index===steps.length ? (once ? "Finalizar" : "Siguiente vuelta") : "Siguiente paso";
    presenter.hidden = !once || !step.cue;
    if (once && step.cue) {
      presenterNote.textContent = hold ? step.cue.text : "La demostración está preparando este estado. Cuando lo alcance, quedará disponible la explicación del paso.";
      presenterView.textContent = step.cue.label;
      presenterView.dataset.target = step.cue.target;
      presenterView.disabled = !hold;
    }
  }

  function resumeStep() {
    const current = session;
    if (current.scenario.evolves!==false && field.dataset.running!=="true") press("process-run");
    if (session!==current || current.hold || current.paused) return;
    pauseClock(false);
    if (session!==current || current.hold || current.paused) return;
    if (current.actionIndex!==current.index) {
      current.actionIndex = current.index;
      current.steps[current.index].demo?.();
    }
    if (session===current && current.scenario.evolves===false) checkStep(latest);
  }

  function advanceObservation() {
    clearTimeout(observationTimer);
    session.hold = null;
    session.paused = false;
    if (session.index===session.steps.length) {
      if (session.once) {
        finish("Demostración completa");
        return;
      }
      session.turn++;
      startCycle(false);
    } else {
      highlightStep();
      resumeStep();
    }
  }

  function tickObservation() {
    const remaining = session.hold.deadline-performance.now();
    if (remaining<=0) {
      advanceObservation();
      return;
    }
    playerClock.textContent = Math.ceil(remaining/1000)+" s";
    observationTimer = setTimeout(tickObservation,Math.ceil(remaining%1000 || 1000));
  }

  function scheduleObservation() {
    clearTimeout(observationTimer);
    const {hold,paused} = session;
    hold.deadline = null;
    showPlayback();
    if (!paused && hold.remaining!==null) {
      hold.deadline = performance.now()+hold.remaining;
      tickObservation();
    }
  }

  function holdStep(step) {
    session.hold = {remaining:observationDuration(),deadline:null};
    status.textContent = step.title+" · Estado en observación";
    pauseClock(true);
    pauseField();
    scheduleObservation();
  }

  function finish(label) {
    const current = session;
    const {index,steps} = current;
    session = null;
    clearTimeout(observationTimer);
    picker.disabled = false;
    run.disabled = false;
    fbdDemo.disabled = false;
    guideButtons.forEach(button=>{ button.disabled = false; });
    run.textContent = "Iniciar práctica";
    loop.disabled = false;
    loop.setAttribute("aria-pressed","false");
    player.hidden = true;
    commandLink.hidden = true;
    shortcut.hidden = true;
    for (const item of list.children) {
      if (item.dataset.state==="active") {
        item.dataset.state = "pending";
        item.removeAttribute("aria-current");
      }
    }
    status.textContent = label + " · " + index + " de " + steps.length + " comprobaciones";
    pauseField();
    if (current.loop) {
      pauseClock(false);
      loopControls.forEach(control=>{ control.inert = false; });
    }
  }

  function highlightStep() {
    const {index,steps} = session;
    list.children[index].dataset.state = "active";
    list.children[index].setAttribute("aria-current","step");
    commandLink.hidden = session.loop || !steps[index].commands;
    status.textContent = "Paso " + (index+1) + " de " + steps.length + " · " + steps[index].title;
    if (session.loop) showPlayback();
  }

  function startCycle(resetGraph) {
    const current = session;
    current.ready = false;
    current.index = 0;
    current.actionIndex = -1;
    pauseField();
    const {humidity,reservoir,steps} = current.scenario;
    prepareInputs(humidity,reservoir);
    rearm();
    if (resetGraph) document.dispatchEvent(new Event("riego:reiniciar-campo"));
    set("mode",current.scenario.mode ?? "auto");
    list.replaceChildren(...steps.map(({title,instruction})=>{
      const item = document.createElement("li");
      const heading = document.createElement("strong");
      const detail = document.createElement("span");
      heading.textContent = title;
      detail.textContent = instruction;
      item.dataset.state = "pending";
      item.append(heading,detail);
      return item;
    }));
    list.hidden = false;
    current.ready = true;
    highlightStep();
    if (current.loop) resumeStep();
    else if (current.scenario.evolves!==false) press("process-run");
    else checkStep(latest);
  }

  function start(withPlayback,once = false) {
    const scenario = scenarios[picker.value];
    const name = picker.selectedOptions[0].textContent;
    session = {scenario,steps:scenario.steps,name,loop:withPlayback,once,turn:1,paused:false,hold:null};
    picker.disabled = true;
    run.disabled = withPlayback;
    fbdDemo.disabled = true;
    guideButtons.forEach(button=>{ button.disabled = true; });
    run.textContent = "Salir de la práctica";
    loop.disabled = !withPlayback || once;
    loop.setAttribute("aria-pressed",String(withPlayback && !once));
    window.riegoOpciones.set(playerObserve,observeTime.value);
    player.hidden = !withPlayback;
    byId("practice-player-stop").textContent = once ? "Salir" : "Detener bucle";
    if (withPlayback) loopControls.forEach(control=>{ control.inert = true; });
    shortcut.hidden = false;
    startCycle(true);
  }

  run.addEventListener("click",()=>{
    if (session) finish("Práctica cerrada");
    else if (latest) start(false);
  });
  loop.addEventListener("click",()=>{
    if (session?.loop) finish("Bucle detenido");
    else if (latest && !session) start(true);
  });
  function startDemo(scenario,fromGuide = false) {
    if (!latest || session || byId("test-run").disabled) return;
    window.riegoOpciones.set(picker,scenario);
    if (fromGuide) {
      window.riegoOpciones.set(observeTime,"manual");
      document.querySelector('[data-view="campo"]').click();
    }
    start(true,fromGuide);
    if (fromGuide) {
      byId("process-title").focus({preventScroll:true});
      byId("panel-visual").scrollIntoView({block:"start"});
    }
  }
  fbdDemo.addEventListener("click",()=>startDemo("humidity"));
  guideButtons.forEach(button=>button.addEventListener("click",()=>startDemo(button.dataset.guidePractice,true)));
  byId("practice-player-stop").addEventListener("click",()=>{
    if (session?.loop) finish(session.once ? "Demostración cerrada" : "Bucle detenido");
  });
  playerNext.addEventListener("click",()=>{
    if (session?.hold) advanceObservation();
  });
  presenterView.addEventListener("click",()=>{
    if (!session?.hold || presenterView.disabled) return;
    const target = byId(presenterView.dataset.target);
    if (target) {
      target.click();
    }
  });
  playerObserve.addEventListener("change",()=>{
    window.riegoOpciones.set(observeTime,playerObserve.value);
    observeTime.dispatchEvent(new Event("change"));
  });
  observeTime.addEventListener("change",()=>{
    window.riegoOpciones.set(playerObserve,observeTime.value);
    if (!session?.hold) return;
    session.hold.remaining = observationDuration();
    scheduleObservation();
  });
  playerPause.addEventListener("click",()=>{
    if (!session?.loop) return;
    session.paused = !session.paused;
    if (session.paused) {
      if (session.hold?.deadline!=null) {
        clearTimeout(observationTimer);
        session.hold.remaining = Math.max(0,session.hold.deadline-performance.now());
      }
      pauseClock(true);
      pauseField();
      showPlayback();
    } else if (session.hold) {
      scheduleObservation();
    } else {
      showPlayback();
      resumeStep();
    }
  });
  picker.addEventListener("change",()=>{
    if (session) return;
    status.textContent = introduction;
    list.hidden = true;
  });
  document.addEventListener("riego:ensayo-preparar",()=>{
    if (session) finish("Práctica cerrada al iniciar el ensayo automático");
  });
  function checkStep(detail,previous) {
    if (!session?.ready || session.hold || session.paused) return;
    const {index,steps} = session;
    const step = steps[index];
    if (!step.check(detail,previous)) return;
    const item = list.children[index];
    item.dataset.state = "done";
    item.removeAttribute("aria-current");
    item.lastElementChild.textContent = step.evidence(detail);
    session.index++;
    if (session.loop) holdStep(step);
    else if (session.index===steps.length) finish("Práctica completa");
    else highlightStep();
  }
  document.addEventListener("riego:campo",({detail})=>{
    const previous = latest;
    latest = detail;
    if (session?.loop) updateSignals(detail);
    checkStep(detail,previous);
  });
  shortcut.addEventListener("click",()=>{
    document.querySelector('[data-view="campo"]').click();
  });
})();
