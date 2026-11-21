(() => {
  const byId = id => document.getElementById(id);
  const {press, set, prepareInputs, rearm} = window.riegoMandos;
  const controls = document.querySelectorAll(".sim-controls, .fbd-adjustments, .process-controls, .practice-controls, #fbd-demo, [data-guide-practice]");
  const run = byId("test-run");
  const picker = byId("test-scenario");
  const list = byId("test-results");
  const status = byId("test-status");
  const exportBtn = byId("test-export-report");
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  let model;

  document.addEventListener("riego:update", event => { model = event.detail; });

  function waitForLevel() {
    if (model.levelOK) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const finish = error => {
        document.removeEventListener("riego:update", check);
        clearTimeout(timeout);
        if (error) reject(error);
        else resolve();
      };
      const check = event => {
        if (event.detail.levelOK) finish();
      };
      const timeout = setTimeout(() => {
        finish(new Error("El simulador no confirmó el nivel dentro del tiempo de observación."));
      }, 4500);
      document.addEventListener("riego:update", check);
    });
  }

  async function prepare(humidity) {
    prepareInputs(humidity);
    await waitForLevel();
    rearm();
  }

  const setHumidity = value => () => set("humidity", value);
  const auto = () => set("mode", "auto");
  const step = (action, change, expected) => ({action, change, expected});
  const scenarios = {
    hysteresis: {humidity:50, steps:[
      step("Entrar en Auto con 50 % y bomba detenida", auto, {automatic:false, contactor:false}),
      step("Bajar la humedad a 45 %", setHumidity(45), {automatic:true, contactor:true}),
      step("Volver a 50 % en la banda de histéresis", setHumidity(50), {automatic:true, contactor:true}),
      step("Subir la humedad a 55 %", setHumidity(55), {automatic:false, contactor:false})
    ]},
    water: {humidity:43, steps:[
      step("Entrar en Auto con 43 % y nivel confirmado", auto, {levelOK:true, automatic:true}),
      step("Abrir el contacto de nivel B1", () => set("level", false), {automatic:false, contactor:false, alarm:true}),
      step("Restituir B1 y leer el estado inmediato", () => set("level", true), {levelOK:false, automatic:false}),
      step("Esperar la confirmación de 1,5 s", waitForLevel, {levelOK:true, automatic:true, contactor:true})
    ]},
    emergency: {humidity:43, steps:[
      step("Entrar en Auto con demanda de riego", auto, {automatic:true, contactor:true}),
      step("Accionar S0", () => press("emergency"), {emergencyOK:false, armed:false, automatic:false, contactor:false, alarm:true}),
      step("Liberar S0", () => press("emergency"), {emergencyOK:false, armed:false, contactor:false}),
      step("Con S1 en 0, intentar habilitar KSR1 con EDM abierto", () => {
        set("mode","off");
        set("edm-open",true);
        press("reset");
      }, {edmClosed:false, emergencyOK:false, armed:false, contactor:false}),
      step("Restablecer EDM y dar el primer pulso de S4", () => {
        set("edm-open",false);
        press("reset");
      }, {edmClosed:true, emergencyOK:true, armed:false, contactor:false}),
      step("Dar el segundo pulso de S4 para rearmar KP1", () => press("reset"),
        {emergencyOK:true, armed:true, automatic:false, contactor:false}),
      step("Seleccionar Auto nuevamente", auto, {armed:true, automatic:true, contactor:true})
    ]},
    analog: {humidity:43, steps:[
      step("Entrar en Auto con B2 y P1 válidos", auto, {analogOK:true, automatic:true}),
      step("Simular fallo en el canal de consigna P1", () => set("consigna-ok", false), {humidityOK:true, analogOK:false, automatic:false, alarm:true}),
      step("Restablecer P1 con demanda de riego", () => set("consigna-ok", true), {analogOK:true, automatic:true, alarm:false})
    ]},
    manual: {humidity:60, steps:[
      step("Seleccionar Manual", () => set("mode", "manual"), {automatic:false, contactor:false}),
      step("Pulsar Marcha S2", () => press("start"), {manual:true, automatic:false, contactor:true}),
      step("Pulsar Parada S3", () => press("stop"), {manual:false, automatic:false, contactor:false})
    ]},
    feedback: {humidity:43, steps:[
      step("Entrar en Auto y comprobar la confirmación", auto, {automatic:true, contactor:true, feedback:true, pilot:true}),
      step("Forzar el auxiliar abierto con KM1 bajo mando", () => set("km1-feedback","open"), {automatic:true, contactor:true, feedback:false, pilot:false, alarm:false}),
      step("Forzar el auxiliar cerrado después de parar", () => { set("humidity",55); set("km1-feedback","closed"); }, {automatic:false, contactor:false, feedback:true, pilot:true, alarm:false}),
      step("Restituir la señal del auxiliar", () => set("km1-feedback","follow"), {contactor:false, feedback:false, pilot:false})
    ]}
  };

  const names = {
    automatic:"DO1", contactor:"KM1", levelOK:"TON.Q", alarm:"H3", armed:"KP1",
    analogOK:"AnalogicasOK", humidityOK:"B2 válido", manual:"KMN1", feedback:"DI5", pilot:"H1",
    emergencyOK:"KSR1", edmClosed:"EDM cerrado"
  };

  function record(action, expected) {
    const entries = Object.entries(expected);
    const observed = {...model,pilot:model.outputs[1]};
    const passed = entries.every(([key,value]) => observed[key] === value);
    const line = document.createElement("li");
    const label = document.createElement("strong");
    const measurements = document.createElement("span");
    const result = document.createElement("span");
    label.textContent = action;
    measurements.textContent = entries.map(([key,value]) => {
      const shown = names[key] + " " + Number(observed[key]);
      return observed[key] === value ? shown : shown + " (esperado " + Number(value) + ")";
    }).join(" · ");
    result.textContent = passed ? "Cumple" : "Revisar";
    result.className = "test-result";
    line.dataset.result = passed ? "pass" : "fail";
    line.append(label, measurements, result);
    list.append(line);
    list.hidden = false;
    return passed;
  }

  run.addEventListener("click", async () => {
    if (!model || run.disabled) return;
    const scenario = scenarios[picker.value];
    const scenarioName = picker.selectedOptions[0].text;
    run.disabled = true;
    picker.disabled = true;
    document.dispatchEvent(new Event("riego:ensayo-preparar"));
    controls.forEach(panel => { panel.inert = true; });
    list.replaceChildren();
    list.hidden = true;
    status.textContent = "Preparando selector, protecciones y nivel.";
    let passed = 0;
    try {
      await prepare(scenario.humidity);
      document.dispatchEvent(new CustomEvent("riego:ensayo-inicio", {detail:scenarioName}));
      for (const [index, current] of scenario.steps.entries()) {
        status.textContent = "Paso " + (index+1) + " de " + scenario.steps.length + " · " + current.action;
        await current.change();
        if (record(current.action, current.expected)) passed++;
        if (index+1 < scenario.steps.length) await pause(620);
      }
      status.textContent = scenarioName + " · " + passed + " de " + scenario.steps.length + " pasos cumplieron el resultado esperado.";
    } catch (error) {
      status.textContent = error.message;
    } finally {
      document.dispatchEvent(new Event("riego:ensayo-fin"));
      controls.forEach(panel => { panel.inert = false; });
      picker.disabled = false;
      run.disabled = false;
      if (exportBtn && list.children.length > 0) exportBtn.style.display = "inline-block";
    }
  });

  exportBtn?.addEventListener("click", () => {
    const reportWindow = window.open("", "_blank", "width=850,height=900");
    if (!reportWindow) return;
    const scenarioName = picker.selectedOptions[0].text;
    const date = new Date().toLocaleString("es-AR");
    const items = Array.from(list.children).map(li => {
      const strong = li.querySelector("strong")?.textContent ?? "";
      const span = li.querySelector("span:not(.test-result)")?.textContent ?? "";
      const res = li.querySelector(".test-result")?.textContent ?? "";
      const isPass = li.dataset.result === "pass";
      return `<tr>
        <td style="padding:8px; border-bottom:1px solid #ddd;"><strong>${strong}</strong></td>
        <td style="padding:8px; border-bottom:1px solid #ddd; font-family:Consolas,monospace; font-size:12px;">${span}</td>
        <td style="padding:8px; border-bottom:1px solid #ddd; font-weight:bold; color:${isPass ? '#1c6f42' : '#b22'};">${res}</td>
      </tr>`;
    }).join("");

    reportWindow.document.write(`
      <!doctype html>
      <html lang="es-AR">
      <head>
        <meta charset="utf-8">
        <title>Registro de simulación · ${scenarioName}</title>
        <style>
          body { font-family: Segoe UI, system-ui, sans-serif; padding: 30px; color: #1a2b35; max-width: 800px; margin: 0 auto; }
          h1 { color: #183e31; font-size: 22px; border-bottom: 2px solid #183e31; padding-bottom: 8px; margin-bottom: 12px; }
          table { width: 100%; border-collapse: collapse; margin-top: 18px; }
          th { text-align: left; background: #ecf3eb; padding: 10px 8px; border-bottom: 2px solid #cedad2; font-size: 13px; }
          .meta { font-size: 13px; line-height: 1.6; margin-bottom: 20px; background: #f4f6f5; padding: 12px 16px; border-radius: 4px; }
          .meta p { margin: 4px 0; }
          @media print { button { display: none !important; } }
        </style>
      </head>
      <body>
        <h1>Registro de ensayo del simulador · Riego automático</h1>
        <div class="meta">
          <p><strong>Escenario</strong> · ${scenarioName}</p>
          <p><strong>Fecha y hora</strong> · ${date}</p>
          <p><strong>Alcance</strong> · Estados observados en el HTML. Los ensayos FAT/SAT requieren mediciones en el tablero físico.</p>
        </div>
        <table>
          <thead>
            <tr><th>Paso de Maniobra</th><th>Variables y Estados Observados</th><th>Dictamen</th></tr>
          </thead>
          <tbody>
            ${items}
          </tbody>
        </table>
        <div style="margin-top:30px; text-align:right;">
          <button onclick="window.print()" style="padding:8px 18px; background:#183e31; color:white; border:none; border-radius:4px; font-weight:600; cursor:pointer;">Imprimir registro</button>
        </div>
      </body>
      </html>
    `);
    reportWindow.document.close();
  });

  byId("ensayo-guiado").hidden = false;
})();
