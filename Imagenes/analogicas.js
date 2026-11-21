(() => {
  const byId = id => document.getElementById(id);
  const platform = byId("analog-platform");
  const scenario = byId("analog-case");
  const copy = byId("analog-copy");
  const fields = [byId("analog-raw-b2"), byId("analog-raw-p1")];
  const formats = {
    phoenix: {
      limit: 30000,
      b2Diagnostic: -32766,
      diagnostics: {
        "8001": "Exceso de rango en IB IL",
        "8002": "Circuito abierto en IB IL",
        "8004": "Medición inválida en IB IL",
        "8010": "Parametrización inválida en IB IL",
        "8020": "Fallo de alimentación en IB IL",
        "8040": "Fallo del módulo en IB IL",
        "8080": "Por debajo del rango en IB IL"
      }
    },
    siemens: {
      limit: 27648,
      b2Diagnostic: 32767,
      diagnostics: {"7FFF": "Código de diagnóstico compartido por varios fallos"}
    }
  };
  const integer = new Intl.NumberFormat("es-AR");
  const decimal = new Intl.NumberFormat("es-AR", {minimumFractionDigits:2, maximumFractionDigits:2});
  const formatWord = value => (value & 0xffff).toString(16).toUpperCase().padStart(4, "0");
  const percent = value => decimal.format(value) + " %";
  let fieldReadings;

  function codesFor({limit}) {
    return fieldReadings.map(({normalized})=>Math.round(normalized * limit));
  }

  function describeWord(field, format, check) {
    const value = field.valueAsNumber;
    const isInteger = field.validity.valid && Number.isInteger(value);
    field.setAttribute("aria-invalid", String(!isInteger));
    if (!isInteger) {
      check.textContent = "Ingresá un entero de −32 768 a 32 767.";
      check.dataset.state = "outside";
      return {value, isInteger, nominal:false};
    }
    const hex = formatWord(value);
    const nominal = value >= 0 && value <= format.limit;
    const label = nominal ? "Dentro del rango nominal" :
      (format.diagnostics[hex] ?? (value < 0 ? "Por debajo del nominal" : "Por encima del nominal"));
    check.textContent = "16#" + hex + " · " + label;
    check.dataset.state = nominal ? "nominal" : "outside";
    return {value, isInteger, nominal};
  }

  function evaluate() {
    const format = formats[platform.value];
    const [b2, p1] = fields.map((field,index)=>describeWord(field,format,byId(index===0 ? "analog-check-b2" : "analog-check-p1")));
    const evaluated = b2.isInteger && p1.isInteger;
    const analogOK = evaluated && b2.nominal && p1.nominal;
    // Conservar las operaciones REAL de las fuentes IEC al comparar en los umbrales.
    const scale = (raw, span)=>Math.fround(Math.fround(raw * span) / format.limit);
    const humidity = analogOK ? scale(b2.value,100) : 0;
    const target = analogOK ? Math.fround(35 + scale(p1.value,40)) : 0;
    const threshold = analogOK ? Math.fround(target - 10) : 0;
    byId("analog-humidity").textContent = evaluated ? percent(humidity) : "—";
    byId("analog-target").textContent = evaluated ? percent(target) : "—";
    byId("analog-threshold").textContent = evaluated ? percent(threshold) : "—";
    byId("analog-start").textContent = evaluated ? Number(analogOK && humidity<=threshold) : "—";
    byId("analog-stop").textContent = evaluated ? Number(analogOK && humidity>=target) : "—";
    const verdict = byId("analog-verdict");
    verdict.textContent = !evaluated ? "Completá los dos valores INT para evaluar el escalado."
      : analogOK ? "AnalogicasOK = 1 · La marcha depende de los permisos y de RS."
      : "AnalogicasOK = 0 · El programa pone el escalado en cero e inhibe Automático.";
    byId("analog-result").dataset.state = !evaluated ? "empty" : analogOK ? "nominal" : "outside";
  }

  function loadPreset() {
    const {limit,b2Diagnostic} = formats[platform.value];
    const presets = {
      mid: [limit / 2, limit / 2],
      "b2-fault": [b2Diagnostic, limit / 2],
      "p1-zero": [limit / 5, 0],
      "p1-over": [limit / 2, limit + 1]
    };
    const values = presets[scenario.value];
    if (values) fields.forEach((field,index)=>{ field.value = Math.round(values[index]); });
    evaluate();
  }

  fields.forEach(field=>field.addEventListener("input",()=>{
    window.riegoOpciones.set(scenario,"custom");
    evaluate();
  }));
  platform.addEventListener("change",loadPreset);
  scenario.addEventListener("change",loadPreset);
  copy.addEventListener("click",()=>{
    if (!fieldReadings?.every(reading=>reading.valid)) return;
    window.riegoOpciones.set(scenario,"custom");
    const values = codesFor(formats[platform.value]);
    fields.forEach((field,index)=>{ field.value = values[index]; });
    evaluate();
  });

  document.addEventListener("riego:update",({detail})=>{
    fieldReadings = [
      {channel:"b2", signal:detail.milliamp, valid:detail.humidityOK, normalized:detail.humidity / 100},
      {channel:"p1", signal:detail.volts, valid:detail.consignaOK, normalized:(detail.setpoint - 35) / 40}
    ];
    copy.disabled = fieldReadings.some(reading=>!reading.valid);
    fieldReadings.forEach(({channel,signal,valid})=>{
      byId("analog-live-field-" + channel).textContent = valid ? signal : "Fallo simulado";
    });
    for (const [name,format] of Object.entries(formats)) {
      const values = codesFor(format);
      fieldReadings.forEach(({channel,valid},index)=>{
        const cell = byId("analog-live-" + name + "-" + channel);
        cell.firstElementChild.textContent = valid ? integer.format(values[index]) : "—";
        cell.lastElementChild.textContent = valid ? "16#" + formatWord(values[index]) : "";
      });
    }
  });
  loadPreset();
  byId("analog-bench").hidden = false;
})();
