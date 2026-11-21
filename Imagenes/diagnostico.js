(() => {
  const byId = id => document.getElementById(id);
  const panel = byId("diagnostico-tablero");
  const open = byId("diagnostic-open");
  const causes = byId("diagnostic-causes");
  const modeLabel = byId("diagnostic-mode");
  const verdict = byId("diagnostic-verdict");
  const modes = {off:"S1 en 0",manual:"S1 en Manual",auto:"S1 en Automático"};
  let causeKey;
  let latestModel;
  let levelClockPaused = false;

  function showState(id,label,state) {
    const value = byId("diagnostic-"+id);
    if (value.textContent!==label) value.textContent = label;
    if (value.dataset.state!==state) value.dataset.state = state;
  }

  function showCauses(model,conflict) {
    const pending = [];
    if (model.emergency) pending.push("S0 accionado");
    if (!model.protection) pending.push("RT1 abierto");
    if (!model.emergency && !model.emergencyOK) pending.push(model.edmFault ? "Contacto espejo EDM abierto" : "Falta habilitar KSR1");
    if (!model.armed && model.emergencyOK && model.protection) pending.push("Falta rearmar KP1");
    if (!model.water) pending.push("Nivel bajo en B1");
    if (model.mode==="auto") {
      if (conflict) pending.push("DI1 y DI2 simultáneas");
      if (model.water && !model.levelOK) pending.push(levelClockPaused ? "TON pausado para observación" : "TON confirmando nivel");
      if (!model.humidityOK) pending.push("Fallo de B2");
      if (!model.consignaOK) pending.push("Fallo de P1");
    }
    const key = pending.join("|");
    if (key===causeKey) return;
    causeKey = key;
    causes.replaceChildren(...pending.map(label=>{
      const item = document.createElement("li");
      item.textContent = label;
      return item;
    }));
    causes.hidden = pending.length===0;
  }

  function describeMarch(model) {
    if (model.mode==="off") return "Parada seleccionada.";
    if (model.mode==="manual") {
      if (model.contactor) return "Marcha por el ramal manual.";
      return model.armed && model.water ? "Mando habilitado. Espera Marcha S2." : "Marcha manual inhibida.";
    }
    if (!model.autoPermit) return "Marcha automática inhibida.";
    if (model.requestStop) return "Consigna alcanzada. PideFin activa RESET1.";
    if (model.requestStart) return "Humedad en el umbral de arranque o por debajo. PideInicio activa SET.";
    return model.automatic ? "Dentro de la banda. RS conserva la marcha." : "Dentro de la banda. RS conserva la parada.";
  }

  function showLevel(model) {
    showState("ton",model.levelOK ? "1 · Nivel confirmado" : model.water
      ? (levelClockPaused ? "0 · En pausa para observar" : "0 · Confirmando 1,5 s") : "0 · Falta nivel",
      model.levelOK ? "ok" : model.water ? "wait" : "warning");
  }

  document.addEventListener("riego:reloj-nivel",({detail})=>{
    levelClockPaused = detail.paused;
    if (!latestModel) return;
    showLevel(latestModel);
    showCauses(latestModel,latestModel.inputs[0] && latestModel.inputs[1]);
  });

  document.addEventListener("riego:update",({detail:model})=>{
    latestModel = model;
    const [autoInput,manualInput] = model.inputs;
    const conflict = autoInput && manualInput;
    const mismatch = model.contactor!==model.feedback;
    const healthy = model.emergencyOK && model.protection;
    modeLabel.textContent = modes[model.mode];
    verdict.textContent = describeMarch(model);
    showCauses(model,conflict);

    showState("s0",model.emergency ? "S0 accionado · KSR1 abierto" : model.emergencyOK ? "KSR1 habilitado"
      : model.edmFault ? "EDM bloquea KSR1" : "S0 liberado · KSR1 sin rearme",model.emergencyOK ? "ok" : "warning");
    showState("rt1",model.protection ? "Contacto cerrado" : "Contacto abierto",model.protection ? "ok" : "warning");
    showState("kp1",model.armed ? "Permiso habilitado" : healthy ? "Pendiente de rearme" : "Permiso interrumpido",
      model.armed ? "ok" : "warning");
    showState("b1",model.water ? "B1 cerrado · KN1 activo" : "B1 abierto · KN1 caído",
      model.water ? "ok" : "warning");

    const selectorBits = Number(autoInput)+" / "+Number(manualInput);
    showState("selector",selectorBits+" · "+(conflict ? "Conflicto" : modes[model.mode]),conflict ? "warning" : "idle");
    showLevel(model);
    showState("b2",model.humidityOK ? model.milliamp+" · "+model.humidity+" %" : "Señal inválida",
      model.humidityOK ? "ok" : "warning");
    showState("p1",model.consignaOK ? model.volts+" · "+model.setpoint+" %" : "Señal inválida",
      model.consignaOK ? "ok" : "warning");
    showState("rs","Q1 = "+Number(model.automatic)+" · "+(model.autoPermit ? "Con permiso" : "Sin permiso"),
      model.automatic ? "ok" : "idle");

    showState("ka1",model.automatic ? "1 · KA1 activo" : "0 · KA1 inactivo",model.automatic ? "ok" : "idle");
    showState("kmn1",model.manual ? "Activo" : "Inactivo",model.manual ? "ok" : "idle");
    showState("km1",model.contactor ? "Con mando · M1 en marcha" : "Sin mando · M1 detenida",
      model.contactor ? "ok" : "idle");
    const feedback = model.feedback
      ? (mismatch ? "1 · Cierre sin mando" : "1 · Cerrado")
      : (mismatch ? "0 · Falta confirmación" : "0 · Abierto");
    showState("di5",feedback,mismatch ? "warning" : model.feedback ? "ok" : "idle");
    showState("h3",model.alarm ? "1 · Encendido" : "0 · Apagado",model.alarm ? "warning" : "idle");
  });

  open.addEventListener("click",()=>{
    byId("diagnostico-titulo").focus({preventScroll:true});
    panel.scrollIntoView({block:"start"});
  });

  byId("diagnostic-save").addEventListener("click",()=>{
    const image = document.createElement("canvas");
    image.width = 1440;
    image.height = 556;
    const ctx = image.getContext("2d");
    ctx.fillStyle = "#162b35";
    ctx.fillRect(0,0,image.width,image.height);
    ctx.font = "bold 31px Segoe UI, sans-serif";
    ctx.fillStyle = "#e8f6f4";
    ctx.fillText("Riego automático · Diagnóstico del tablero",40,55);
    ctx.font = "20px Segoe UI, sans-serif";
    ctx.fillText(modeLabel.textContent+" · "+verdict.textContent,40,91,image.width-80);
    ctx.fillStyle = "#f6d798";
    const pending = Array.from(causes.children,item=>item.textContent);
    if (pending.length) ctx.fillText(pending.join("  ·  "),40,121,image.width-80);
    const colors = {warning:"#f6d798",ok:"#a7e7ca",wait:"#b3d9f5",idle:"#e0eef0"};
    for (const [index,card] of Array.from(panel.querySelectorAll(".diagnostic-card")).entries()) {
      const left = 40+index*462;
      ctx.fillStyle = "#203b46";
      ctx.beginPath();
      ctx.roundRect(left,149,434,357,10);
      ctx.fill();
      ctx.fillStyle = "#e8f6f4";
      ctx.font = "bold 22px Segoe UI, sans-serif";
      ctx.fillText(card.querySelector("h3").textContent,left+19,184);
      for (const [row,term] of Array.from(card.querySelectorAll("dt")).entries()) {
        const value = term.nextElementSibling;
        const top = 221+row*53;
        ctx.fillStyle = "#b5cbd2";
        ctx.font = "17px Segoe UI, sans-serif";
        ctx.fillText(term.textContent,left+19,top,396);
        ctx.fillStyle = colors[value.dataset.state];
        ctx.font = "600 19px Segoe UI, sans-serif";
        ctx.fillText(value.textContent,left+19,top+21,396);
      }
    }
    ctx.fillStyle = "#b5cbd2";
    ctx.font = "15px Segoe UI, sans-serif";
    ctx.fillText("Estados de la simulación HTML",40,535);
    const download = document.createElement("a");
    download.download = "Riego-diagnostico-tablero.png";
    download.href = image.toDataURL("image/png");
    download.click();
  });
  open.hidden = false;
  panel.hidden = false;
})();
