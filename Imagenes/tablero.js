(() => {
  const panel = document.getElementById("panel-canvas");
  const ctx = panel.getContext("2d");
  const pins = document.getElementById("panel-pins");
  const size = { width: 780, height: 566 };
  const ratio = 2;
  panel.width = size.width * ratio;
  panel.height = size.height * ratio;
  ctx.scale(ratio, ratio);

  const part = (id, x, y, w, h, type, area, label, signal, sheet, note) =>
    ({ id, x, y, w, h, type, area, label, signal, sheet, note });
  const inside = [
    part("QS1", 105, 76, 84, 82, "breaker", "potencia", "Seccionador general", "", "P-01", "Aísla la alimentación del gabinete. Sus cuatro polos corresponden a L1, L2, L3 y N. El conductor PE va a su bornera."),
    part("QF1", 216, 75, 76, 84, "breaker", "potencia", "Portafusibles de la bomba", "", "P-01", "Los tres portafusibles protegen la derivación de M1 contra cortocircuitos. La selección de cartuchos se coordina con KM1 y RT1."),
    part("KM1", 348, 69, 67, 63, "contactor", "potencia", "Contactor de la bomba", "contactor", "P-01", "La bobina recibe el mando cableado. Sus tres polos alimentan M1 a través de RT1 y su contacto auxiliar vuelve al PLC por X3.5."),
    part("RT1", 348, 134, 67, 33, "thermal", "potencia", "Relé térmico", "protection", "P-01", "Se monta debajo de KM1. Vigila la sobrecarga de M1 y su contacto 95–96 participa en la habilitación de KP1."),
    part("QF2", 480, 76, 59, 82, "breaker", "potencia", "Protección de la fuente", "", "P-01", "Protege la fase y el neutro del ramal de PS1. Este ramal alimenta el control con independencia de KM1."),
    part("PS1", 594, 71, 72, 88, "supply", "potencia", "Fuente de 24 V CC", "", "P-01", "Recibe fase, neutro y PE. Alimenta el mando y el PLC por X24.1 (+24 V protegido) y X24.2 (0 V)."),
    part("KP1", 106, 207, 77, 84, "relay", "mando", "Permiso general", "armed", "C-01", "S4 lo habilita con S1 en 0 y las protecciones restablecidas. Sus cuatro contactos intervienen en la retención, los permisos y la entrada al PLC."),
    part("KN1", 214, 211, 70, 80, "relay", "mando", "Relé de nivel", "water", "C-01", "Replica B1 con tres contactos independientes: uno para KMN1, otro para KM1 y el tercero para DI3 por X3.3. En un relé de cuatro contactos queda uno libre."),
    part("KMN1", 315, 211, 69, 80, "relay", "mando", "Retención manual", "manual", "C-01", "Queda retenido por su contacto auxiliar después de pulsar S2. Se desactiva al pulsar S3, cambiar de modo o perder un permiso."),
    part("KA1", 415, 211, 54, 80, "relay", "mando", "Relé de orden automática", "automatic", "C-01", "La salida DO1 excita KA1 por X4.1. Su contacto seco cierra el ramal automático de KM1 cuando S1 está en Automático."),
    part("KSR1", 499, 207, 53, 84, "thermal", "mando", "Habilitación de seguridad", "emergencyOK", "C-01", "En C-01, KSR1 recibe los dos canales de S0 y el rearme vigilado por S34. Su salida 13–14 habilita el circuito de KP1."),
    part("FU24", 580, 211, 48, 80, "breaker", "mando", "Portafusible de 24 V CC", "", "P-01", "Protege el ramal de 24 V CC que llega a X24.1."),
    part("PS2", 650, 205, 46, 86, "supply", "mando", "Referencia de 10 V", "", "I-01", "Recibe 24 V CC por X24.1/X24.2. Su salida aislada ajustada a 10 V alimenta P1 por X2.3/X2.5. El cursor pasa por X2.4 a U2+ y el retorno va a U2−."),
    part("A0", 168, 334, 39, 104, "plc", "plc", "CPU Phoenix Contact AXC 1050", "", "T-01", "Ejecuta el FBD. El frente tiene dos puertos Ethernet RJ45 (X1 y X2), USB de servicio (X4), tierra funcional (X3), ranura SD y alimentación de 24 V CC. Intercambia datos con A1, A2 y A3 por el bus Axioline F de la base."),
    part("A1", 208, 334, 30, 104, "io", "plc", "Módulo analógico AXL F AI2 AO2 1H", "analogOK", "I-01", "Recibe 4–20 mA en I1 (bornes 20 y 30) y 0–10 V en U2 (01 y 11). El módulo también dispone de AO1 y AO2, que quedan libres en este riego."),
    part("A2", 239, 334, 30, 104, "io", "plc", "Entradas digitales AXL F DI16/1 1H", "", "I-02", "Usa 5 de las 16 entradas de 24 V CC. Lee los dos contactos de modo, el nivel, el permiso KP1 y la realimentación de KM1 por X3."),
    part("A3", 270, 334, 30, 104, "io", "plc", "Salidas digitales AXL F DO16/1 1H", "", "O-01", "Usa 4 de las 16 salidas de 24 V CC. Entrega la orden a KA1 y gobierna los pilotos H1, H2 y H3 por X4."),
    part("X1", 84, 489, 99, 27, "term", "potencia", "Bornera de motor", "contactor", "P-01", "X1.1–X1.3 son las fases hacia M1. X1.4 es el PE del motor."),
    part("X24", 193, 489, 77, 27, "term", "mando", "Distribución de 24 V CC", "", "P-01", "X24.1 distribuye +24 V protegido y X24.2 reúne el retorno de 0 V."),
    part("X2", 280, 489, 101, 27, "term", "plc", "Bornera analógica", "analogOK", "I-01", "X2.1–X2.2 corresponden al lazo de B2. X2.3–X2.5 corresponden a alimentación, cursor y retorno de P1."),
    part("X3", 391, 489, 101, 27, "term", "plc", "Bornera de entradas", "", "I-02", "Agrupa selector, nivel, permiso de protección y auxiliar de KM1, en ese orden."),
    part("X4", 502, 489, 101, 27, "term", "plc", "Bornera de salidas", "", "O-01", "X4.1 lleva la orden a KA1. X4.2–X4.4 llevan las señales de los tres pilotos."),
    part("PE", 614, 489, 81, 27, "earth", "potencia", "Barra de protección", "", "P-01", "Punto de conexión del conductor PE hacia la bomba y las masas que requieran unión de protección."),
  ];
  const front = [
    part("H1", 202, 159, 75, 77, "green", "mando", "Piloto de marcha", "feedback", "O-01", "La salida DO2 sigue la señal del auxiliar de KM1 recibida por DI5. Un fallo del auxiliar puede producir una indicación incorrecta."),
    part("H2", 351, 159, 75, 77, "white", "mando", "Piloto de parada", "stopped", "O-01", "La salida DO3 se activa con KM1 desactivado y sin alarma."),
    part("H3", 500, 159, 75, 77, "red", "mando", "Piloto de alarma", "alarm", "O-01", "La salida DO4 se activa por falta de agua, protección sin permiso o señal analógica inválida en Automático."),
    part("S1", 225, 280, 84, 89, "selector", "mando", "Selector de levas M – 0 – A", "mode", "C-01", "C-01 e I-02 usan siete contactos: tres en Manual, dos en 0 y dos en Automático. La imagen corresponde a la familia CA10. Se requiere el programa de levas de la matriz."),
    part("P1", 470, 280, 84, 89, "knob", "plc", "Ajuste de consigna", "setpoint", "I-01", "El cursor entrega 0–10 V. El PLC lo transforma en una consigna de parada entre 35 % y 75 %."),
    part("S2", 203, 397, 70, 84, "green", "mando", "Pulsador de marcha", "manual", "C-01", "En Manual inicia KMN1 si el nivel y las protecciones habilitan la marcha."),
    part("S3", 303, 397, 70, 84, "red", "mando", "Pulsador de parada", "", "C-01", "En Manual abre el circuito de retención de KMN1."),
    part("S4", 404, 397, 70, 84, "blue", "mando", "Pulsador de rearme", "armed", "C-01", "Con el selector en 0 restituye el permiso de mando después de restablecer la protección."),
    part("S0", 505, 397, 70, 84, "emergency", "mando", "Parada de emergencia", "emergency", "C-01", "La simulación abre el permiso de protección y exige un rearme separado. El esquema del circuito de seguridad se define para el montaje real."),
  ];

  const catalog = {
    A0: ["AXC 1050 · 2700988", "https://www.phoenixcontact.com/en-us/products/controller-axc-1050-2700988"],
    A1: ["AXL F AI2 AO2 1H · 2702072", "https://www.phoenixcontact.com/en-us/products/io-component-axl-f-ai2-ao2-1h-2702072"],
    A2: ["AXL F DI16/1 1H · 2688310", "https://www.phoenixcontact.com/en-pc/products/i-o-module-axl-f-di16-1-1h-2688310"],
    A3: ["AXL F DO16/1 1H · 2688349", "https://www.phoenixcontact.com/en-de/products/digital-module-axl-f-do16-1-1h-2688349"],
    QS1: ["Schneider Acti9 iSW 4P · A9S65440", "https://www.se.com/de/de/product/A9S65440/lasttrennschalter-isw-4p-40a-415v-ac/"],
    QF1: ["Schneider Acti9 STI 3P · A9N15656", "https://www.se.com/fr/fr/product/A9N15656/acti9-sti-sectionneur-fusible-à-tiroir-3p-25a-pour-fusible-10-3x38mm/"],
    KM1: ["Schneider TeSys Deca · LC1D09BD", "https://www.se.com/uk/en/product/LC1D09BD/tesys-d-contactor-3p3-no-ac3-440-v-9-a-24-v-dc-coil/"],
    RT1: ["Schneider TeSys LRD · LRD07", "https://www.se.com/fr/fr/product/LRD07/tesys-lrd-relais-de-protection-thermique-16-25a-classe-10a/"],
    QF2: ["Schneider Acti9 iC60N 2P · A9F74206", "https://www.se.com/br/pt/product/A9F74206/disjuntor-acti9-ic60n-2p-6a-curva-c-20ka-em-220-240vca-609472/"],
    PS1: ["Phoenix Contact UNO POWER · 2902992", "https://www.phoenixcontact.com/en-ca/products/power-supply-uno-ps1ac24dc-60w-2902992"],
    KP1: ["Phoenix Contact RIFLINE, 4 contactos · 2903308", "https://www.phoenixcontact.com/en-ca/products/relay-module-rif-2-rpt-ldp-24dc4x21-2903308", "relay4"],
    KN1: ["Phoenix Contact RIFLINE, 4 contactos · 2903308", "https://www.phoenixcontact.com/en-ca/products/relay-module-rif-2-rpt-ldp-24dc4x21-2903308", "relay4"],
    KMN1: ["Phoenix Contact RIFLINE, 2 contactos · 2903334", "https://www.phoenixcontact.com/en-us/products/relay-module-rif-1-rpt-ldp-24dc2x21-2903334", "relay"],
    KA1: ["Phoenix Contact PLC-INTERFACE · 2966171", "https://www.phoenixcontact.com/en-no/products/relay-module-plc-rsc-24dc-21-2966171", "slim"],
    KSR1: ["Phoenix Contact PSR-MC40 · 2700569", "https://www.phoenixcontact.com/en-pc/products/safety-relays-psr-mc40-3no-1do-24dc-sc-2700569"],
    FU24: ["Phoenix Contact PT 4-HESI · 3211861", "https://www.phoenixcontact.com/en-in/products/fuse-terminal-block-pt-4-hesi-5x20-3211861"],
    PS2: ["Phoenix Contact MINI POWER ajustable · 2320018", "https://www.phoenixcontact.com/en-us/products/dcdc-converters-mini-ps-12-24dc-5-15dc2-2320018"],
    bornera: ["Phoenix Contact CLIPLINE PT 2,5 · 3209510", "https://www.phoenixcontact.com/en-us/products/feed-through-terminal-block-pt-25-3209510", "term"],
    PE: ["Phoenix Contact PT 2,5-PE · 3209536", "https://www.phoenixcontact.com/es-es/productos/borne-de-conexion-a-tierra-pt-25-pe-3209536", "pe"],
    S1: ["Kraus & Naimer CA10 · familia de referencia", "https://www.krausnaimer.com/us_en/products/control-and-load-switches/10-25-ampere-screw-terminal"],
    P1: ["Schneider Harmony XB5 · XB5AD912R10K", "https://www.se.com/us/en/product/XB5AD912R10K/complete-potentiometer-harmony-xb5-plastic-22mm-10k/"],
    S0: ["Schneider Harmony XB5 · XB5AS8442", "https://eshop.se.com/in/xb5as8442.html"],
    H1: ["Schneider Harmony XB5 · XB5AVB3", "https://www.se.com/us/en/product/XB5AVB3/pilot-light-harmony-xb5-grey-plastic-green-22mm-universal-led-plain-lens-24v-ac-dc/"],
    H2: ["Schneider Harmony XB5 · XB5AVB1", "https://www.se.com/us/en/product/XB5AVB1/pilot-light-harmony-xb5-grey-plastic-white-22mm-universal-led-plain-lens-24v-ac-dc/"],
    H3: ["Schneider Harmony XB5 · XB5AVB4", "https://www.se.com/us/en/product/XB5AVB4/pilot-light-harmony-xb5-grey-plastic-red-22mm-universal-led-plain-lens-24v-ac-dc/"],
    S2: ["Schneider Harmony XB5 · XB5AA31", "https://iportal.se.com/Contents/docs/SQD-XB5AA31_DATA%20SHEET.PDF"],
    S3: ["Schneider Harmony XB5 · XB5AA42", "https://www.se.com/us/en/product/XB5AA42/push-button-harmony-xb5-plastic-flush-red-22mm-spring-return-unmarked-1nc/"],
    S4: ["Schneider Harmony XB5 · XB5AA61", "https://iportal.se.com/Contents/docs/SQD-XB5AA61_DATA%20SHEET.PDF"]
  };
  const photos = Object.fromEntries(Object.entries(window.riegoFotos ?? {}).map(([id, src]) => {
    const img = new Image();
    img.addEventListener("load", () => draw());
    img.src = src;
    return [id,img];
  }));
  let localCaptureAssets;
  let localCaptureRequest;

  async function prepareCaptureAssets(status) {
    if (location.protocol!=="file:") return true;
    if (localCaptureAssets) return true;
    if (localCaptureRequest) return localCaptureRequest;
    status.textContent = "Para habilitar las capturas sin servidor, elegí la carpeta Imagenes del proyecto.";
    localCaptureRequest = new Promise(resolve=>{
      const picker = document.createElement("input");
      picker.type = "file";
      picker.webkitdirectory = true;
      picker.hidden = true;
      picker.addEventListener("cancel",()=>{
        picker.remove();
        resolve(false);
      },{once:true});
      picker.addEventListener("change",async()=>{
        const files = new Map(Array.from(picker.files,file=>[file.webkitRelativePath,file]));
        picker.remove();
        const wanted = [...Object.values(window.riegoFotos),...Object.values(window.riegoPlanos)];
        if (wanted.some(path=>!files.has(path))) {
          status.textContent = "Elegí la carpeta Imagenes completa, con las subcarpetas catalogo y planos.";
          resolve(false);
          return;
        }
        const urls = new Map(wanted.map(path=>[path,URL.createObjectURL(files.get(path))]));
        const decoded = await Promise.allSettled(Object.entries(window.riegoFotos).map(async([id,path])=>{
          const img = new Image();
          img.src = urls.get(path);
          await img.decode();
          return [id,img];
        }));
        if (decoded.some(entry=>entry.status==="rejected")) {
          urls.forEach(url=>URL.revokeObjectURL(url));
          status.textContent = "No se pudieron leer las imágenes. Revisá que los WebP estén completos.";
          resolve(false);
          return;
        }
        for (const {value:[id,img]} of decoded) photos[id] = img;
        localCaptureAssets = urls;
        // Changing width clears the pixels and resets the canvas origin-clean flag.
        panel.width = size.width*ratio;
        ctx.scale(ratio,ratio);
        const wiringContext = wiringCanvas.getContext("2d");
        wiringCanvas.width = 2048;
        wiringContext.scale(2,2);
        draw();
        status.textContent = "Capturas habilitadas para esta sesión.";
        resolve(true);
      },{once:true});
      document.body.append(picker);
      picker.click();
    });
    try {
      return await localCaptureRequest;
    } finally {
      localCaptureRequest = undefined;
    }
  }

  const routes = [
    { area: "potencia", color: "#73433a", state: "contactor", tags: ["QS1","QF1","KM1","RT1","X1"], lanes: 3,
      path: [[146,153],[146,164],[254,164],[254,154],[254,75],[254,66],[380,66],[380,75],[380,161],[380,173],[61,173],[61,477],[119,477],[119,489]] },
    { area: "potencia", color: "#79503e", tags: ["QF2","PS1"], path: [[502,154],[502,165],[577,165],[577,88],[601,88]] },
    { area: "potencia", color: "#2d6783", tags: ["QF2","PS1"], path: [[519,154],[519,170],[582,170],[582,94],[602,94]] },
    { area: "potencia", color: "#6d8c29", tags: ["PE","X1"], path: [[654,501],[716,501],[716,532],[130,532],[130,516]] },
    { area: "mando", color: "#aa4541", tags: ["PS1","FU24","X24"], path: [[630,154],[630,189],[604,189],[604,212],[604,301],[707,301],[707,463],[229,463],[229,489]] },
    { area: "mando", color: "#a76132", state: "manual", tags: ["KMN1","KM1"], path: [[350,211],[350,189],[428,189],[428,111],[414,111]] },
    { area: "mando", color: "#be7830", state: "automatic", tags: ["KA1","KM1"], path: [[443,211],[443,111],[414,111]] },
    { area: "plc", color: "#236f92", state: "analogOK", tags: ["X2","A1","P1"], lanes: 2, path: [[315,489],[315,468],[220,468],[220,433]] },
    { area: "plc", color: "#6858a6", tags: ["X3","A2"], lanes: 3, path: [[421,489],[421,477],[255,477],[255,433]] },
    { area: "plc", color: "#9f5e26", tags: ["X4","A3"], lanes: 3, path: [[540,489],[540,485],[284,485],[284,433]] },
  ];

  const plans = {
    "P-01": "Potencia · alimentación y protección",
    "C-01": "Mando · enclavamientos y protecciones",
    "I-01": "Entradas analógicas · B2 y P1",
    "I-02": "Entradas digitales · mando y realimentación",
    "O-01": "Salidas digitales · relé y pilotos",
    "T-01": "Tablero · disposición y borneras"
  };
  const signalPaths = {
    ai1: ["A1", "I-01", "escalado", ["Campo · B2, 4–20 mA", "X2.2 · Retorno de B2", "A1 · 20/30 (I1+/I1−)", "AI_HumedadRaw → Humedad → LE / GE"]],
    ai2: ["A1", "I-01", "escalado", ["Campo · Cursor de P1, 0–10 V", "X2.4 · Cursor · X2.5 retorno", "A1 · 01/11 (U2+/U2−)", "AI_ConsignaRaw → Consigna → SUB"]],
    di1: ["A2", "I-02", "biestable", ["S1.A · Contacto 53–54", "X3.1 · Selección Auto", "A2 · 00", "DI_ModoAuto → PermisoAuto"]],
    di2: ["A2", "I-02", "biestable", ["S1.M · Contacto 63–64", "X3.2 · Selección Manual", "A2 · 01", "DI_ModoManual → Negación de permiso automático"]],
    di3: ["A2", "I-02", "comparacion", ["B1 → KN1 · Contacto 33–34", "X3.3 · Nivel suficiente", "A2 · 02", "DI_NivelOK → TON y alarma"]],
    di4: ["A2", "I-02", "biestable", ["KP1 · Contacto 43–44", "X3.4 · Permiso general", "A2 · 03", "DI_ProteccionesOK → PermisoAuto y alarma"]],
    di5: ["A2", "I-02", "salidas", ["KM1 · Auxiliar 13–14", "X3.5 · Realimentación", "A2 · 10", "DI_KM1Activo → H1 y H2"]],
    do1: ["A3", "O-01", "biestable", ["RS.Q1 → DO_MarchaAuto", "A3 · 00", "X4.1 · Orden de riego", "KA1 → mando de KM1 → bomba M1"]],
    do2: ["A3", "O-01", "salidas", ["DI_KM1Activo → DO_PilotoMarcha", "A3 · 01", "X4.2 · Marcha", "H1 · Piloto verde"]],
    do3: ["A3", "O-01", "salidas", ["Sin marcha ni alarma → DO_PilotoParada", "A3 · 02", "X4.3 · Parada", "H2 · Piloto blanco"]],
    do4: ["A3", "O-01", "salidas", ["Alarma → DO_Alarma", "A3 · 03", "X4.4 · Alarma", "H3 · Piloto rojo"]]
  };
  const ioPlans = {
    "I-01": {caption:"B2 mide la humedad y P1 fija la consigna de parada. AO1 y AO2 quedan de reserva.", channels:{ai1:"B2",ai2:"P1"}},
    "I-02": {caption:"Estados de los contactos que recibe el módulo de entradas A2.", channels:{di1:"S1.A",di2:"S1.M",di3:"KN1",di4:"KP1",di5:"KM1"}},
    "O-01": {caption:"DO1 ordena la marcha por KA1. DO2, DO3 y DO4 gobiernan los pilotos.", channels:{do1:"KA1",do2:"H1",do3:"H2",do4:"H3"}}
  };
  const processData = {
    // Nombre, tipo, byte.bit dentro del módulo y bornes del plano.
    ai1: ["IN1_I", "INT", "0.0", "20 / 30 (I1+ / I1−)"],
    ai2: ["IN2_U", "INT", "2.0", "01 / 11 (U2+ / U2−)"],
    di1: ["IN00", "BOOL", "0.0", "00"],
    di2: ["IN01", "BOOL", "0.1", "01"],
    di3: ["IN02", "BOOL", "0.2", "02"],
    di4: ["IN03", "BOOL", "0.3", "03"],
    di5: ["IN04", "BOOL", "0.4", "10"],
    do1: ["OUT0", "BOOL", "0.0", "00"],
    do2: ["OUT1", "BOOL", "0.1", "01"],
    do3: ["OUT2", "BOOL", "0.2", "02"],
    do4: ["OUT3", "BOOL", "0.3", "03"]
  };
  const terminalGroups = {"I-01":"X2","I-02":"X3","O-01":"X4"};
  const analogPins = {ai1:[1,2],ai2:[3,4,5]};
  // Coordenadas de los conductores y bornes en las láminas de 2000 × 1414.
  const digitalRows = {di1:437,di2:558,di3:680,di4:801,di5:923,do1:457,do2:588,do3:719,do4:850};
  const analogHighlights = {
    ai1: {
      runs:[[[198,267],[689,267],[689,437],[626,437]],[[626,520],[1388,520]],[[291,622],[1388,622]]],
      terminals:[[480,267],[912,520]]
    },
    ai2: {
      runs:[[[669,850],[718,850],[718,772],[995,772],[995,820]],[[1033,889],[1388,889]],[[669,1039],[1388,1039]],[[995,962],[995,1039]]],
      terminals:[[815,772],[1189,889],[815,1039]]
    }
  };
  const mandoRuns = {
    permit: [[155,370],[903,370],[903,457],[1359,457],[1359,370],[1777,370]],
    level: [[155,593],[1777,593]],
    manualLatch: [[155,724],[1063,724],[1063,817],[1316,817],[1316,724],[1777,724]],
    manual: [[155,962],[1777,962]],
    auto: [[155,962],[718,962],[718,1064],[1340,1064],[1340,962],[1777,962]]
  };
  const powerPoles = [423,486,549];
  const plcDetail = inside.filter(p => ["A0","A1","A2","A3"].includes(p.id)).map((p,i) =>
    ({...p, x: 33+i*181, y: 86, w: 171, h: 443}));
  const deviceReference = p => catalog[p.type === "term" ? "bornera" : p.id];
  const photograph = p => photos[deviceReference(p)?.[2] ?? p.id];
  let view = "interior";
  let filter = "todas";
  let selected = "";
  let model = {};
  const byId = id => document.getElementById(id);
  const terminalCounts = {X1:4,X24:2,X2:5,X3:5,X4:4,PE:4};
  const wiringCanvas = byId("wiring-canvas");
  const wiringView = window.createRiegoWiringView(wiringCanvas,inside,terminalCounts);
  let wiringLayout;

  function terminalsFor(channel) {
    const group = terminalGroups[signalPaths[channel][1]];
    const numbers = analogPins[channel] ?? [Number(channel.slice(2))];
    return {group, numbers, label:numbers.map(number=>group+"."+number).join(" · ")};
  }

  function round(x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function gradient(y, height, colors) {
    const fill = ctx.createLinearGradient(0, y, 0, y + height);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    return fill;
  }

  function line(path, color, width = 1, dash = []) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.setLineDash(dash);
    ctx.beginPath();
    path.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function text(text, x, y, color, size = 11, bold = false, align = "left") {
    ctx.fillStyle = color;
    ctx.font = (bold ? "700 " : "500 ") + size + "px Segoe UI, sans-serif";
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y);
  }

  function screw(x, y, size = 7) {
    round(x - size / 2, y - size / 2, size, size, size / 2, gradient(y - size / 2, size, ["#edf1f3","#67757a"]), "#7a8688");
    line([[x - size / 4,y + size / 4],[x + size / 4,y - size / 4]],"#536268");
  }

  function led(x, y, enabled, hue = "#35bd82", radius = 3) {
    if (enabled) {
      ctx.save();
      ctx.shadowColor = hue;
      ctx.shadowBlur = 9;
    }
    round(x - radius,y - radius,radius * 2,radius * 2,radius,enabled ? hue : "#263932");
    if (enabled) ctx.restore();
  }

  function cabinetBase() {
    ctx.clearRect(0, 0, size.width, size.height);
    round(23,12,734,544,15,gradient(12,544,["#c2ccd3","#e1e7e8","#8497a2"]),"#718893");
    round(29,19,722,530,12,null,"#e6eeef");
    round(34,24,712,520,10,gradient(24,520,["#324954","#536b75","#2d424e"]),"#526e79");
    round(43,32,694,504,7,gradient(32,504,["#f0f4f4","#b9c9cd"]),"#182e38");
    for (const x of [53,727]) for (const y of [43,525]) screw(x,y,8);
    for (const y of [85,441]) round(18,y,16,46,4,gradient(y,46,["#86999d","#c2cdd0","#74878b"]),"#53676f");
  }

  function rail(y,left=75,right=711) {
    round(left,y,right-left,21,2,gradient(y,21,["#798c94","#e0e6e5","#9aaeb5","#7c969c"]),"#829298");
    for (let x = left+12; x < right-14; x += 28) round(x,y+8,13,5,2,"#6f848b");
  }

  function duct(y) {
    round(75,y,635,15,2,gradient(y,15,["#a1aeb3","#c8d0d1","#869a9c"]),"#8a9b9e");
    for (let x = 82; x < 704; x += 7) line([[x,y+3],[x,y+11]],"#859396");
  }

  function badge(p,highlightSelection = true) {
    const chosen = highlightSelection && p.id===selected;
    round(p.x+3,p.y-11,Math.max(27,p.id.length*7+8),14,2,chosen?"#165f53":"#f1f6f6",chosen?"#165f53":"#9aaeb5");
    text(p.id,p.x+7,p.y-4,chosen?"#fff":"#203641",9,true);
  }

  function paintPhoto(img,x,y,w,h) {
    if (!img?.naturalWidth) return;
    const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight);
    const dw=img.naturalWidth*scale, dh=img.naturalHeight*scale;
    ctx.save();
    ctx.shadowColor="#192a3750";
    ctx.shadowOffsetX=2;
    ctx.shadowOffsetY=3;
    ctx.shadowBlur=4;
    ctx.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
    ctx.restore();
  }

  function terminalGroup({id,x,y,w,h},highlightSelection) {
    const count=terminalCounts[id];
    const step=w/count;
    const trace=terminalsFor(byId("trace-choice").value);
    for(let i=0;i<count;i++) {
      const nx=x+i*step, cx=nx+step/2;
      const earth=id==="PE" || (id==="X1" && i===3);
      round(nx,y-4,step-1,h+8,2,gradient(y-4,h+8,earth?["#d2c951","#91aa4a","#6c8632"]:["#dde3e4","#aeb8b8","#969fa0"]),"#687874");
      round(cx-4,y-1,8,5,1,"#1d2b30","#dce4e3");
      round(cx-5,y+6,10,4,1,"#e79343","#ab5a17");
      round(cx-6,y+12,12,10,1,"#f5f7f6");
      text(earth?"PE":String(i+1),cx,y+17,"#243735",7.5,true,"center");
      round(cx-4,y+24,8,4,1,"#1d2b30","#dce4e3");
      if (highlightSelection && id===selected && id===trace.group && trace.numbers.includes(i+1)) {
        round(nx,y-4,step-1,h+8,2,null,"#006f60");
        round(cx-6,y+12,12,10,1,"#126e61");
        text(String(i+1),cx,y+17,"#fff",7.5,true,"center");
      }
    }
  }

  function module(p,highlightSelection) {
    const {x,y,w,h,type,id}=p;
    if (type==="term"||type==="earth") terminalGroup(p,highlightSelection);
    else paintPhoto(photograph(p),x,y,w,h);
    if (id!=="RT1") badge(p,highlightSelection);
    else {
      round(x+w+5,y+7,29,14,2,"#ebf1ec","#abbcba");
      text(id,x+w+9,y+14,"#203237",9,true);
    }
    if (p.signal && !["term","earth","io"].includes(type)) {
      const fault=(id==="RT1" || id==="KSR1") && !model[p.signal];
      led(x+w+2,y+24,fault || model[p.signal],fault?"#e65d4d":"#37c984",2.8);
    }
  }

  function drawPLC() {
    ctx.clearRect(0,0,size.width,size.height);
    round(12,12,756,542,11,"#e8edef","#a8b7bc");
    text("ESTACIÓN PHOENIX CONTACT",34,37,"#18323e",19,true);
    text("AXC 1050 + Axioline F · base de bus local sobre riel DIN",34,61,"#47636d",12);
    const headers=["CPU · AXC 1050","2 AI / 2 AO","16 ENTRADAS DIGITALES","16 SALIDAS DIGITALES"];
    const accents=["#526a73","#30845b","#167993","#ad453b"];
    const inputs=["Auto S1","Manual S1","Nivel B1","Permiso KP1","Auxiliar KM1"];
    const outputs=["KA1","H1 Marcha","H2 Parada","H3 Alarma"];
    const channels=[
      [["X1 / X2","Ethernet RJ45"],["X4","USB de servicio"],["X3","Tierra funcional (FE)"],["SD","Tarjeta de memoria"],["24 V CC","Alimentación"]],
      [["AI1 · B2",model.humidityOK ? model.milliamp : "Fallo"],["AI2 · P1",model.consignaOK ? model.volts : "Fallo"],["AO1","Libre"],["AO2","Libre"]],
      inputs.map((label,i)=>["DI"+(i+1)+" · "+label,model.inputs?.[i],true]),
      outputs.map((label,i)=>["DO"+(i+1)+" · "+label,model.outputs?.[i],true])
    ];
    plcDetail.forEach((p,i)=>{
      const x=p.x;
      round(x,p.y,p.w,p.h,6,"#f9fbfa","#bdcbd0");
      round(x+1,p.y+1,p.w-2,33,5,accents[i]);
      text(p.id+" · "+headers[i],x+9,p.y+17,"#ffffff",11,true);
      paintPhoto(photos[p.id],x+14,132,p.w-28,266);
      text(catalog[p.id][0].split(" · ")[1],x+p.w/2,410,"#3d5966",10,true,"center");
      line([[x+10,420],[x+p.w-10,420]],"#d2dde1");
      channels[i].forEach(([label,value,bit],j)=>{
        const y=433+j*15.5;
        text(label,x+11,y,"#234450",10,true);
        if (bit) {
          led(x+p.w-29,y,Boolean(value),"#29b779",3);
          text(value?"1":"0",x+p.w-11,y,"#234450",10,true,"right");
        } else text(value ?? "—",x+p.w-10,y,"#345d64",9,false,"right");
      });
      if (i>1) text(i===2?"DI6 a DI16 disponibles":"DO5 a DO16 disponibles",x+11,515,"#4a666f",10);
    });
    text("Valores y estados de la simulación · vistas frontales del fabricante",34,542,"#4a616b",10);
  }

  function drawInside(showGrouped = true) {
    cabinetBase();
    for (const row of [
      {top:45,bottom:177,label:"POTENCIA",tone:"#9b643e"},
      {top:181,bottom:315,label:"MANDO · 24 V CC",tone:"#3d7189"},
      {top:320,bottom:454,label:"PLC · Axioline F",tone:"#337f6c"},
      {top:458,bottom:531,label:"BORNERAS DE CAMPO",tone:"#566f7a"}
    ]) {
      const y = row.top + (row.top===458 ? 9 : 12);
      round(68,row.top,644,row.bottom-row.top,4,gradient(row.top,row.bottom-row.top,["#d4dfe1","#eef2f3"]),"#aabdc5");
      round(78,y-4,3,8,1,row.tone);
      text(row.label,85,y,"#2a414a",10,true);
    }
    for (const y of [110,243,494]) rail(y);
    rail(381,113,332);
    for (const x of [54,698]) {
      round(x,176,19,301,2,gradient(176,301,["#b0bcbe","#d2dbdd","#acb8b9"]),"#8d9fa3");
      for (let y=182;y<474;y+=8) line([[x+3,y],[x+16,y]],"#8f9ea1");
    }
    for (const y of [169,307,442]) duct(y);
    const currentRoutes = showGrouped ? routes.filter(route => filter === "todas" || route.area === filter || route.tags.includes(selected)) : [];
    currentRoutes.forEach(route => {
      const highlight = route.tags.includes(selected);
      const active = Boolean(model[route.state]);
      const powerIn = route.lanes === 3 && route.area === "potencia";
      for (let i = 0; i < (route.lanes || 1); i++) {
        const offset = (i - 1) * 3.8;
        const path = route.path.map(([x,y]) => [x+offset,y+offset]);
        const color = powerIn ? ["#79503e","#3d4950","#9b544c"][i] : route.color;
        ctx.globalAlpha = highlight ? 1 : active ? .96 : .63;
        if (highlight) line(path,"#fcf4c4",6);
        line(path,color,highlight || active ? 2.9 : 2.1,route.color === "#6d8c29" ? [4,2] : []);
      }
    });
    ctx.globalAlpha = 1;
    inside.forEach(p => {
      ctx.globalAlpha = !showGrouped || filter === "todas" || filter === p.area || selected === p.id ? 1 : .26;
      module(p,showGrouped);
    });
    ctx.globalAlpha = 1;
    if (showGrouped && (filter==="todas"||filter==="plc")) {
      const groups=[["A0  AXC 1050","CPU y Ethernet"],["A1  AI / AO","B2, P1 y 2 AO libres"],["A2  DI 16","5 entradas en uso"],["A3  DO 16","4 salidas en uso"]];
      round(358,326,305,106,4,"#eaf1f1","#a8bfc3");
      line([[510,337],[510,421]],"#c6d6d9");
      line([[369,379],[652,379]],"#c6d6d9");
      for (const [index,[tag,label]] of groups.entries()) {
        const col=index%2, row=Math.floor(index/2), x=374+col*145, y=350+row*43;
        text(tag,x,y,"#274b54",11,true);
        text(label,x,y+15,"#44626b",10);
      }
    }
  }

  function drawFront() {
    cabinetBase();
    round(70,47,640,476,8,gradient(47,476,["#e5e9e9","#a3adb1","#79888d"]),"#536a72");
    round(83,60,614,448,6,gradient(60,448,["#f4f5f1","#d6ddda","#c8d1d1"]),"#849397");
    round(143,94,494,42,3,"#1a292e","#657b80");
    text("RIEGO AUTOMÁTICO",390,107,"#f2f7f3",18,true,"center");
    text("MANDO Y SEÑALIZACIÓN",390,125,"#add0ca",9,true,"center");
    round(638,268,22,77,8,gradient(268,77,["#344750","#131c20","#253941"]),"#68777a");
    round(644,278,10,56,4,gradient(278,56,["#4f6872","#24363c"]),"#0e2125");
    for (const p of front) {
      const {x,y,w,type,id}=p;
      const cx=x+w/2, cy=y+28;
      const enabled=Boolean(model[p.signal]);
      ctx.globalAlpha=filter==="todas"||p.area===filter||selected===p.id ? 1 : .32;
      ctx.save();
      ctx.shadowColor="#1c303b60";
      ctx.shadowBlur=6;
      ctx.shadowOffsetY=4;
      round(cx-26,cy-26,52,52,26,gradient(cy-26,52,["#657175","#202a2e","#182429"]),"#1c3035");
      ctx.restore();
      const colors={green:["#4ae6a5","#11724e"], white:["#f2f6fa","#7d9699"], red:["#fb7976","#821b25"],
        blue:["#80c5f5","#285384"], emergency:["#ea4243","#6d161a"]};
      if (type==="selector"||type==="knob") {
        round(cx-23,cy-23,46,46,23,"#1b2f36","#71898e");
        ctx.save();
        ctx.translate(cx,cy);
        const angle=type==="selector" ? ({manual:-1.05,off:0,auto:1.05}[model.mode] ?? 0)
          : ((model.setpoint ?? 55)-55)*0.064;
        ctx.rotate(angle);
        round(-7,-18,14,36,4,gradient(-18,36,["#7a8b90","#243c45"]),"#a7b8ba");
        line([[0,-13],[0,-7]],"#e1f3ec",2);
        ctx.restore();
      } else {
        const [light,dark]=colors[type];
        const isPilot=id.startsWith("H");
        if (enabled && isPilot) {
          ctx.save();
          ctx.shadowColor=light;
          ctx.shadowBlur=20;
        }
        if (type==="emergency") {
          round(cx-29,cy-29,58,58,29,gradient(cy-29,58,["#f8d952","#c39526"]),"#886c28");
          round(cx-22,cy-22,44,44,22,gradient(cy-22,44,enabled?["#cf353a","#81202b"]:["#f8695e","#b8212c","#721923"]),"#692a29");
          ctx.strokeStyle="#f6d9cb";
          ctx.lineWidth=2;
          ctx.beginPath();
          ctx.arc(cx,cy,13,0.1,4.45);
          ctx.stroke();
          line([[cx-8,cy-13],[cx-4,cy-13],[cx-5,cy-9]],"#f6d9cb",2);
        } else {
          const r=isPilot?20:17;
          round(cx-r,cy-r,2*r,2*r,r,gradient(cy-r,2*r,[enabled&&isPilot?light:isPilot?dark:light,dark]),"#314c54");
          if (isPilot) round(cx-r+4,cy-r+4,2*r-8,4,2,enabled?light:"#d6dfdf43");
        }
        if (enabled && isPilot) ctx.restore();
      }
      const faceLabels={H1:"MARCHA",H2:"PARADA",H3:"ALARMA",S1:"M / 0 / A",P1:"CONSIGNA",S2:"MARCHA",S3:"PARO",S4:"REARME",S0:"EMERGENCIA"};
      round(cx-(id==="S0"?44:35),cy+29,id==="S0"?88:70,17,2,"#293a3d");
      text(id+" · "+faceLabels[id],cx,cy+37,"#edf4ef",8.8,true,"center");
    }
    ctx.globalAlpha=1;
  }

  function draw() {
    if (view==="campo") return;
    if (view==="cableado") {
      drawInside(false);
      wiringView.draw(panel,wiringLayout);
      return;
    }
    if (view==="interior") drawInside();
    if (view==="puerta") drawFront();
    if (view==="plc") drawPLC();
    const chosen=visibleParts().find(p=>p.id===selected);
    if (view!=="plano"&&chosen) {
      const {x,y,w,h}=chosen;
      ctx.save();
      ctx.setLineDash([4,3]);
      round(x-4,y-5,w+8,h+9,5,null,"#00635a");
      ctx.restore();
      if (view==="interior" && chosen.id!=="RT1") badge(chosen);
    }
  }

  function visibleParts() {
    if (view==="puerta") return front;
    if (view==="plc") return plcDetail;
    return inside;
  }

  function detail(p) {
    selected=p.id;
    byId("panel-part-id").textContent=p.id;
    byId("panel-part-name").textContent=p.label;
    byId("panel-part-text").textContent=p.note;
    byId("panel-part-sheet").textContent="Ver plano "+p.sheet;
    byId("panel-part-sheet").dataset.sheet=p.sheet;
    const reference=deviceReference(p);
    const figure=byId("panel-part-photo");
    const image=photos[p.id+"-photo"] ?? photograph(p);
    const zoom=byId("panel-part-zoom");
    zoom.hidden=!image;
    if (image) {
      zoom.setAttribute("aria-label","Ampliar "+p.id+" · "+p.label);
      figure.src=image.src;
    }
    byId("panel-part-reference").hidden=!reference;
    if (reference) {
      const link=byId("panel-part-source");
      link.href=reference[1];
      link.textContent=reference[0];
    }
    pins.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed",String(button.dataset.part===p.id)));
    updateDetail();
    draw();
  }

  function updateDetail() {
    const channel = byId("trace-choice").value;
    const terminals = terminalsFor(channel);
    const terminalState = byId("panel-part-terminals");
    terminalState.hidden = selected !== terminals.group;
    terminalState.textContent = channel.toUpperCase()+" · "+terminals.label;
    const p=[...inside,...front].find(p=>p.id===selected);
    const status=byId("panel-part-state");
    if (!p || !p.signal) {
      status.hidden=true;
      return;
    }
    status.hidden=false;
    const value=model[p.signal];
    const labels={
      protection:value ? "Protección restablecida" : "Protección abierta",
      emergencyOK:value ? "Permiso de emergencia cerrado" : "KSR1 sin habilitar",
      emergency:value ? "Accionada" : "Liberada",
      water:value ? "Agua suficiente" : "Nivel bajo",
      analogOK:value ? "Señal válida" : "Fallo de señal",
      mode:({off:"0", manual:"Manual", auto:"Automático"})[value],
      setpoint:value+" %"
    };
    status.textContent=labels[p.signal] ?? (value ? "Activo" : "Inactivo");
  }

  function updatePins() {
    pins.replaceChildren();
    for (const p of visibleParts()) {
      const button=document.createElement("button");
      button.type="button";
      button.dataset.part=p.id;
      button.title=p.id+" · "+p.label;
      button.setAttribute("aria-label",button.title);
      button.setAttribute("aria-pressed",String(p.id===selected));
      button.style.left=p.x/size.width*100+"%";
      button.style.top=p.y/size.height*100+"%";
      button.style.width=p.w/size.width*100+"%";
      button.style.height=p.h/size.height*100+"%";
      button.addEventListener("click",()=>detail(p));
      pins.append(button);
    }
  }

  function switchView(next) {
    cancelAnimationFrame(edmFrame);
    const changed=view!==next;
    view=next;
    const isPlan=view==="plano";
    const isField=view==="campo";
    const isWiring=view==="cableado";
    const isCabinet=!isPlan&&!isField&&!isWiring;
    document.querySelectorAll("[data-view]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.view===view)));
    byId("panel-drawing").hidden=!isCabinet;
    byId("panel-process").hidden=!isField;
    byId("panel-plan").hidden=!isPlan;
    byId("panel-wiring").hidden=!isWiring;
    byId("panel-filters").hidden=!isCabinet||view==="plc";
    byId("panel-capture").textContent=isPlan ? "Guardar plano" : isWiring ? "Guardar cableado" : "Guardar captura";
    byId("panel-inspector").hidden=!isCabinet;
    byId("panel-caption").hidden=!isCabinet;
    if (isPlan) showPlanSignal();
    if (isField) document.dispatchEvent(new Event("riego:ver-campo"));
    byId("panel-caption").textContent = view==="puerta" ? "Vista frontal del gabinete · pilotos sincronizados"
      : view==="plc" ? "Vistas frontales de los cuatro módulos · entradas y salidas en vivo"
      : "Vista interior con recorridos agrupados · seleccioná un equipo para consultar sus conexiones";
    if (changed&&isCabinet) {
      updatePins();
      const devices=visibleParts();
      const defaultPart={interior:"KM1",puerta:"S1",plc:"A0"}[view];
      detail(devices.find(p=>p.id===selected) ?? devices.find(p=>p.id===defaultPart));
    }
    draw();
  }

  function switchPlan(code) {
    window.riegoOpciones.set(byId("panel-sheet-picker"),code);
    byId("panel-sheet").src="Imagenes/"+code+".webp";
    byId("panel-sheet").alt=plans[code];
    byId("panel-sheet-link").href="Imagenes/"+code+".webp";
    byId("plan-viewport").scrollTo(0,0);
    byId("plan-live-result").textContent="";
    switchView("plano");
  }

  function showPlanSignal() {
    const sheet = byId("panel-sheet-picker").value;
    const options = Array.from(byId("trace-choice").options).filter(option=>signalPaths[option.value][1]===sheet);
    const picker = byId("plan-signal");
    byId("plan-signal-control").hidden = options.length===0;
    picker.replaceChildren(new Option("Sin resaltar",""),...options.map(option=>new Option(option.text,option.value)));
    const key = byId("trace-choice").value;
    window.riegoOpciones.set(picker,signalPaths[key][1]===sheet ? key : "");
    drawPlanHighlight(picker.value);
    drawPlanFlow();
  }

  function planTraceMarks(key) {
    if (analogHighlights[key]) return analogHighlights[key];
    const y = digitalRows[key];
    return key.startsWith("di")
      ? {runs:[[[188,y],[1276,y]]],terminals:[[961,y]]}
      : {runs:[[[713,y],[1787,y]]],terminals:[[976,y]]};
  }

  function drawPlanHighlight(key) {
    const layer = byId("plan-overlay");
    const context = layer.getContext("2d");
    const caption = byId("plan-trace-caption");
    context.clearRect(0,0,layer.width,layer.height);
    paintPlanPresentation(context,byId("panel-sheet-picker").value,key);
    caption.hidden = !key;
    byId("plan-trace").hidden = !key;
    if (!key) return;
    const wiring = terminalsFor(key);
    caption.textContent = key.toUpperCase()+" · "+wiring.label;
    byId("plan-terminal-back").textContent = "Ver "+wiring.group+" en gabinete";
  }

  function centerPlanHighlight() {
    const viewport = byId("plan-viewport");
    const key = byId("plan-signal").value;
    if (!viewport.classList.contains("is-zoomed") || !key) return;
    const [x,y] = planTraceMarks(key).terminals[key==="ai2" ? 1 : 0];
    const layer = byId("plan-overlay");
    viewport.scrollTo(x*layer.clientWidth/layer.width-viewport.clientWidth/2,
      y*layer.clientHeight/layer.height-viewport.clientHeight/2);
  }

  function selectPlanChannel(key, openSheet = false) {
    window.riegoOpciones.set(byId("trace-choice"),key);
    const sheet = signalPaths[key][1];
    if (openSheet && (view!=="plano" || byId("panel-sheet-picker").value!==sheet)) switchPlan(sheet);
    showSignal();
    centerPlanHighlight();
  }

  function mandoState() {
    if (model.contactor) return model.manual
      ? {caption:"KMN1 mantiene la marcha manual y energiza KM1 con KP1 y KN1 cerrados.", branch:"manual"}
      : {caption:"KA1 recibe DO1 y energiza KM1 por la rama Automático, con KP1 y KN1 cerrados.", branch:"auto"};
    if (model.emergency) return {caption:"S0 accionado. KSR1 abre el permiso de mando.", stops:[[330,370]]};
    if (!model.emergencyOK) return {caption:model.edmFault
      ? "EDM abierto. El contacto espejo de KM1 impide habilitar KSR1 por S34."
      : "KSR1 abierto. Con S0 liberado y S1 en 0, el primer pulso de S4 habilita KSR1.", stops:[[330,370]]};
    if (!model.protection) return {caption:"RT1 abre el permiso de mando por disparo térmico.", stops:[[573,370]]};
    if (!model.armed) return {caption:"KP1 sin rearme. Seleccioná 0 y pulsá S4 para habilitar el mando.", stops:[[330,962],[1209,370]]};
    if (!model.water) return {caption:"B1 abierto por nivel bajo. KN1 interrumpe ambas ramas de marcha.", stops:[[500,593],[524,962]]};
    if (model.mode === "off") return {caption:"Selector en 0. Los contactos S1.M y S1.A están abiertos.", stops:[[874,962],[874,1064]]};
    if (model.mode === "manual") return {caption:"KMN1 abierto. La marcha manual espera el pulso de S2.", stops:[[1150,962]]};
    const reason = model.inputs[0] && model.inputs[1] ? "El PLC recibe DI1 y DI2 simultáneas."
      : !model.analogOK ? "Una señal analógica es inválida."
      : !model.levelOK ? "El TON aún está confirmando el nivel."
      : "El control de humedad mantiene la bomba parada.";
    return {caption:"KA1 abierto. "+reason, stops:[[1150,1064]]};
  }

  let edmFrame;
  function drawEdmLoop(ctx, openContactX) {
    // Los extremos de cada tramo coinciden con los bornes del símbolo en la lámina.
    const y = 1176;
    const powered = openContactX === null;
    const animate = powered && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const live = new Path2D();
    const idle = new Path2D();
    for (const [left,right] of [[102,328],[350,561],[583,824],[846,1024]]) {
      const wire = powered || left < openContactX ? live : idle;
      wire.moveTo(left,y);
      wire.lineTo(right,y);
    }

    ctx.save();
    ctx.setLineDash([]);
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#203e48";
    ctx.fillRect(74,1099,1080,31);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px system-ui";
    ctx.fillText("KSR1",98,1114);
    ctx.fillStyle = "#87b4bb";
    ctx.fillRect(164,1105,1.5,17);
    ctx.fillStyle = "#ecf5f5";
    ctx.font = "600 19px system-ui";
    ctx.fillText("Rearme vigilado y EDM",179,1114);
    ctx.textAlign = "right";
    ctx.font = "600 16px Consolas, monospace";
    ctx.fillStyle = "#c4dde0";
    ctx.fillText("PSR-MC40",1135,1114);

    // La placa del pulsador deja libres el símbolo y sus números de borne.
    ctx.textAlign = "center";
    ctx.fillStyle = model.s4Pressed ? "#165b70" : "#e8f3f6";
    ctx.strokeStyle = "#36758a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(535,1133,74,25,6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = model.s4Pressed ? "#ffffff" : "#16495b";
    ctx.font = "bold 20px system-ui";
    ctx.fillText("S4.1",572,1145);

    if (!powered) {
      ctx.strokeStyle = "#a95a0c";
      ctx.lineWidth = 2;
      ctx.setLineDash([5,4]);
      ctx.beginPath();
      ctx.roundRect(openContactX-19,y-16,38,32,5);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#fff1d5";
      ctx.beginPath();
      ctx.roundRect(openContactX+43,1136,79,22,5);
      ctx.fill();
      ctx.fillStyle = "#81400a";
      ctx.font = "bold 15px system-ui";
      ctx.fillText("Abierto",openContactX+82,1147);
    }

    // El indicador de S34 ocupa el lugar del rótulo impreso junto al final del cable.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(1024,1134,122,75);
    ctx.fillStyle = powered ? "#126548" : "#eaf0f2";
    ctx.beginPath();
    ctx.roundRect(1024,1140,113,67,9);
    ctx.fill();
    ctx.fillStyle = powered ? "#d9f6e8" : "#455d67";
    ctx.font = "bold 16px Consolas, monospace";
    ctx.fillText("S34",1080,1157);
    ctx.fillStyle = powered ? "#ffffff" : "#243d47";
    ctx.font = "bold 28px system-ui";
    ctx.fillText(powered ? "24 V" : "0 V",1080,1184);

    ctx.lineCap = "butt";
    ctx.strokeStyle = "#8a9ca4";
    ctx.lineWidth = 3;
    ctx.stroke(idle);
    ctx.strokeStyle = "#b7e6d3";
    ctx.lineWidth = 9;
    ctx.stroke(live);
    // Trazo fino entre bornes cerrados para mantener legible el símbolo impreso.
    ctx.strokeStyle = "#147453";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const x of [339,572,835]) {
      if (!powered && x >= openContactX) break;
      ctx.moveTo(x-11,y);
      ctx.lineTo(x+11,y);
    }
    ctx.stroke();
    ctx.restore();

    function paint(time) {
      ctx.save();
      ctx.lineCap = "butt";
      ctx.setLineDash([]);
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#147453";
      ctx.stroke(live);
      if (powered) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#edfff6";
        ctx.setLineDash([10,58]);
        ctx.lineDashOffset = -(time * 0.10) % 68;
        ctx.stroke(live);
      }
      ctx.restore();
      if (animate) edmFrame = requestAnimationFrame(paint);
    }
    paint(performance.now());
  }

  function drawPlanFlow() {
    cancelAnimationFrame(edmFrame);
    const sheet = byId("panel-sheet-picker").value;
    const isMando = sheet==="C-01";
    const isMounting = sheet==="T-01";
    const ioPlan = ioPlans[sheet];
    const enabled = byId("plan-live-toggle").checked && Boolean(model.inputs);
    const overlay = byId("plan-live-overlay");
    const s4 = byId("plan-s4");
    s4.hidden = !isMando || !enabled;
    byId("plan-edm-help").hidden = s4.hidden;
    byId("plan-live-control").hidden = false;
    byId("plan-live").hidden = !enabled;
    byId("plan-live-actions").hidden = !enabled;
    overlay.hidden = !enabled;
    if (!enabled) return;

    const preview = overlay.getContext("2d");
    preview.clearRect(0,0,overlay.width,overlay.height);
    const peer = byId("plan-live-peer");
    byId("plan-flow-key").hidden = Boolean(ioPlan) || isMounting;
    byId("plan-signal-key").hidden = !ioPlan || !byId("plan-signal").value;
    byId("plan-live-fbd").hidden = !ioPlan;
    peer.hidden = sheet==="I-01";
    peer.textContent = isMando ? "Ver potencia P-01" : "Ver mando C-01";
    peer.dataset.sheet = isMando ? "P-01" : "C-01";
    if (ioPlan) {
      drawPlanIo(sheet,ioPlan,preview);
      return;
    }
    byId("plan-live-channel").hidden = true;
    if (isMounting) {
      drawPlanMounting(preview);
      return;
    }

    const runs = [];
    let stops = [];
    let caption;
    let bits;
    let edmStop = null;
    if (isMando) {
      const state = mandoState();
      caption = state.caption;
      if (model.armed) runs.push(mandoRuns.permit);
      if (model.water) runs.push(mandoRuns.level);
      if (model.manual) runs.push(mandoRuns.manualLatch);
      if (state.branch) runs.push(mandoRuns[state.branch]);
      stops = state.stops ?? [];
      if (model.mode !== "off") edmStop = 339;      // S1.0
      else if (!model.s4Pressed) edmStop = 572;    // S4.1
      else if (!model.edmClosed) edmStop = 835;    // KM1, contacto espejo
      s4.setAttribute("aria-pressed",String(model.s4Pressed));
      bits = [["KSR1",model.emergencyOK],["EDM",model.edmClosed],["S34",edmStop === null],["KP1",model.armed],["KN1",model.water],
        ["KMN1",model.manual],["KA1",model.automatic],["KM1",model.contactor]];
    } else {
      caption = model.contactor ? "KM1 cerrado. El recorrido trifásico pasa por RT1 y X1 hasta M1."
        : "KM1 abierto. El recorrido de marcha hacia M1 queda interrumpido en los tres polos.";
      if (model.contactor) runs.push(...powerPoles.map(y=>[[853,y],[1583,y]]));
      else stops = powerPoles.map(y=>[864,y]);
      if (model.contactor!==model.feedback) caption += " DI5 no coincide con KM1.";
      bits = [["KM1",model.contactor],["M1",model.contactor],["DI5",model.feedback]];
    }
    showPlanBits(caption,bits);

    preview.save();
    paintPlanRoutes(preview,runs,"#157553bd","#a8dcca91");
    preview.strokeStyle = "#aa5b0b";
    preview.fillStyle = "#ffdf9e49";
    preview.lineWidth = 2.5;
    preview.setLineDash([6,4]);
    for (const [x,y] of stops) {
      preview.beginPath();
      preview.roundRect(x-23,y-17,46,34,6);
      preview.fill();
      preview.stroke();
    }
    preview.restore();
    if (isMando) {
      for (const [y,active] of [[370,model.armed],[593,model.water],[724,model.manual],[962,model.contactor]]) {
        paintPlanValue(preview,1690,y-47,68,String(Number(active)),active);
      }
      drawEdmLoop(preview,edmStop);
    } else {
      paintPlanValue(preview,1660,588,172,model.contactor ? "En marcha" : "Parada",model.contactor);
    }
  }

  function showPlanBits(caption,bits) {
    byId("plan-live-caption").textContent = caption;
    const list = byId("plan-live-bits");
    delete list.dataset.sheet;
    list.replaceChildren(...bits.map(([name,active])=>{
      const item = document.createElement("li");
      item.textContent = name+" · "+Number(active);
      item.dataset.active = String(active);
      return item;
    }));
  }

  function paintPlanValue(ctx,x,y,width,text,active,fault=false) {
    ctx.save();
    ctx.fillStyle = fault ? "#fff0d8" : active ? "#d9eee4" : "#edf1f3";
    ctx.strokeStyle = fault ? "#c48c42" : active ? "#6cae92" : "#a4b8bf";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x,y,width,36,7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = fault ? "#80480d" : active ? "#134f3b" : "#354f5a";
    ctx.font = "bold 22px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text,x+width/2,y+18,width-14);
    ctx.restore();
  }

  function drawPlanMounting(ctx) {
    const devices = [
      ["KM1",model.contactor,690,393],["KP1",model.armed,287,655],
      ["KN1",model.water,467,655],["KMN1",model.manual,635,655],
      ["KA1",model.automatic,795,655],["KSR1",model.emergencyOK,937,655]
    ];
    const pilots = [
      ["H1",model.outputs[1],1517],["H2",model.outputs[2],1636],["H3",model.outputs[3],1755]
    ];
    showPlanBits("Estado de los relés y pilotos del tablero.",[...devices,...pilots]);
    for (const [,active,x,y] of devices) paintPlanValue(ctx,x-27,y,54,String(Number(active)),active);
    for (const [,active,x] of pilots) paintPlanValue(ctx,x-27,466,54,String(Number(active)),active);
  }

  function paintPlanRoutes(ctx,runs,ink,halo) {
    const path = new Path2D();
    for (const [[x,y],...points] of runs) {
      path.moveTo(x,y);
      for (const [px,py] of points) path.lineTo(px,py);
    }
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = halo;
    ctx.lineWidth = 11;
    ctx.stroke(path);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.stroke(path);
    ctx.restore();
  }

  function planIoReading(key) {
    if (key==="ai1") return {value:model.humidityOK ? model.milliamp+" / "+model.humidity+" %" : "Fallo simulado", active:model.humidityOK, fault:!model.humidityOK};
    if (key==="ai2") return {value:model.consignaOK ? model.volts+" / "+model.setpoint+" %" : "Fallo simulado", active:model.consignaOK, fault:!model.consignaOK};
    const active = (key.startsWith("di") ? model.inputs : model.outputs)[Number(key.slice(2))-1];
    return {value:String(Number(active)),active,fault:false};
  }

  function drawPlanIo(sheet,{caption,channels},preview) {
    const choice = byId("plan-signal").value;
    const list = byId("plan-live-bits");
    if (list.dataset.sheet!==sheet) {
      list.dataset.sheet = sheet;
      list.replaceChildren(...Object.keys(channels).map(key=>{
        const item = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.channel = key;
        button.addEventListener("click",()=>selectPlanChannel(key));
        item.append(button);
        return item;
      }));
    }
    for (const button of list.querySelectorAll("button")) {
      const key = button.dataset.channel;
      const {value,active,fault} = planIoReading(key);
      const label = key.toUpperCase()+" · "+channels[key]+" · "+value;
      if (button.textContent!==label) button.textContent = label;
      const pressed = String(choice===key);
      if (button.getAttribute("aria-pressed")!==pressed) button.setAttribute("aria-pressed",pressed);
      const item = button.parentElement;
      item.dataset.active = String(active);
      item.dataset.fault = String(fault);
      if (sheet==="I-01") {
        paintPlanValue(preview,1700,key==="ai1" ? 501 : 870,174,value,active,fault);
      } else {
        const isOutput = sheet==="O-01";
        paintPlanValue(preview,isOutput ? 1687 : 1740,digitalRows[key]-(isOutput ? 44 : 18),
          62,value,active);
      }
    }
    const description = byId("plan-live-caption");
    if (description.textContent!==caption) description.textContent = caption;
    const detail = byId("plan-live-channel");
    detail.hidden = !choice;
    if (!choice) return;
    const [name,,,bornes] = processData[choice];
    const module = signalPaths[choice][0];
    const terminal = terminalsFor(choice).label;
    const plc = module+" · "+bornes+" · "+name;
    const route = choice.startsWith("do") ? plc+" → "+terminal : terminal+" → "+plc;
    const channel = choice.toUpperCase()+" · "+route;
    if (detail.textContent!==channel) detail.textContent = channel;
  }

  function paintPlanPresentation(ctx,sheet,key) {
    ctx.save();
    ctx.fillStyle = "#bed9de25";
    ctx.fillRect(30,36,1940,143);
    ctx.fillStyle = "#23515f";
    ctx.fillRect(30,36,7,143);
    ctx.beginPath();
    ctx.roundRect(1714,70,184,70,13);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 36px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(sheet,1806,105);

    if (sheet==="T-01") {
      // Referencias visuales de la disposición funcional y de la puerta.
      for (const [x,y,w,h,color] of [
        [160,299,1091,193,"#276079"], // Potencia
        [160,518,1091,209,"#18735a"], // Mando
        [160,754,1091,203,"#544687"], // PLC
        [160,987,1091,122,"#8a602c"], // Borneras
        [1386,341,511,377,"#276079"]  // Puerta
      ]) {
        ctx.fillStyle = color+"11";
        ctx.fillRect(x,y,w,h);
        ctx.fillStyle = color+"af";
        ctx.fillRect(x,y,6,h);
      }
    }
    if (key) {
      const {runs,terminals} = planTraceMarks(key);
      paintPlanRoutes(ctx,runs,"#1c6490b5","#92c3e396");
      ctx.strokeStyle = "#1c6490";
      ctx.lineWidth = 2.5;
      for (const [x,y] of terminals) {
        ctx.beginPath();
        ctx.arc(x,y,13,0,Math.PI*2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  async function savePlanFlow() {
    const code = byId("panel-sheet-picker").value;
    const overlay = byId("plan-live-overlay");
    const button = byId("plan-live-capture");
    const result = byId("plan-live-result");
    button.disabled = true;
    result.textContent = "";
    try {
      if (!await prepareCaptureAssets(result) || view!=="plano" || byId("panel-sheet-picker").value!==code) return;
      const detail = byId("plan-live-channel");
      const wiring = detail.hidden ? "" : detail.textContent;
      const footerHeight = wiring ? 164 : 124;
      const capture = document.createElement("canvas");
      capture.width = overlay.width;
      capture.height = overlay.height + footerHeight;
      const output = capture.getContext("2d");
      output.drawImage(byId("plan-overlay"),0,0);
      if (!overlay.hidden) output.drawImage(overlay,0,0);
      output.fillStyle = "#192f39";
      output.fillRect(0,overlay.height,capture.width,footerHeight);
      output.fillStyle = "#f2f8f8";
      output.font = "600 26px Segoe UI, sans-serif";
      output.fillText(byId("plan-live-caption").textContent,38,overlay.height+49,capture.width-76);
      output.fillStyle = "#a8ead1";
      output.font = "22px Consolas, monospace";
      const bits = Array.from(byId("plan-live-bits").children,item=>item.textContent).join("     ");
      output.fillText("Simulación HTML     "+bits,38,overlay.height+91,capture.width-76);
      if (wiring) {
        output.fillStyle = "#bed7ef";
        output.fillText(wiring,38,overlay.height+130,capture.width-76);
      }
      const sheet = new Image();
      const path = window.riegoPlanos[code];
      sheet.src = localCaptureAssets?.get(path) ?? path;
      await sheet.decode();
      if (view!=="plano" || byId("panel-sheet-picker").value!==code || byId("plan-live").hidden) return;
      output.globalCompositeOperation = "destination-over";
      output.drawImage(sheet,0,0);
      const link = document.createElement("a");
      link.download = "Riego-"+code+"-simulacion.png";
      link.href = capture.toDataURL("image/png");
      link.click();
      result.textContent = "PNG generado.";
    } catch {
      result.textContent = "No se pudo generar el PNG. Podés guardar la lámina desde la barra del plano.";
    } finally {
      button.disabled = false;
    }
  }

  function traceReading() {
    const key=byId("trace-choice").value;
    const live=byId("io-"+key);
    const target=byId("tracer-value");
    target.textContent=live.textContent;
    target.classList.toggle("invalid",live.classList.contains("invalid"));
  }

  function showSignal() {
    const key=byId("trace-choice").value;
    const [module,sheet,stage,steps]=signalPaths[key];
    const [name,type,position]=processData[key];
    byId("tracer-process").textContent=[module,name,type,position].join(" · ");
    byId("tracer-steps").replaceChildren(...steps.map(label=>{
      const step=document.createElement("li");
      step.textContent=label;
      return step;
    }));
    const moduleButton=byId("tracer-module");
    moduleButton.textContent="Ver módulo "+module;
    moduleButton.dataset.module=module;
    const terminalButton=byId("tracer-terminal");
    terminalButton.textContent="Ver bornera "+terminalsFor(key).group;
    const sheetButton=byId("tracer-sheet");
    sheetButton.textContent="Ver plano "+sheet;
    sheetButton.dataset.openPlan=sheet;
    byId("tracer-fbd").href=stage==="biestable" ? "#fbd-marcha" : "#fbd-"+stage;
    document.querySelectorAll("[data-fbd-stage]").forEach(block=>{
      block.classList.toggle("is-traced",block.dataset.fbdStage===stage);
    });
    traceReading();
    updateDetail();
    if (view==="plano") showPlanSignal();
    else draw();
  }

  function openTerminal() {
    const {group} = terminalsFor(byId("trace-choice").value);
    switchView("interior");
    detail(inside.find(p=>p.id===group));
    byId("panel-visual").scrollIntoView({block:"start"});
  }

  function setupIoView() {
    const grid = byId("io-grid");
    for (const row of grid.tBodies[0].rows) {
      row.cells[2].classList.add("io-function");
      row.cells[3].classList.add("io-function");
      const key = row.querySelector("[data-trace]")?.dataset.trace;
      if (!key) continue;
      const [module,sheet] = signalPaths[key];
      const [name,type,position,terminals] = processData[key];
      const connection = row.insertCell(4);
      connection.className = "io-wiring";
      const field = document.createElement("strong");
      field.textContent = terminalsFor(key).label;
      const pin = document.createElement("small");
      pin.textContent = module + " · " + terminals;
      connection.append(field,pin);

      const data = row.insertCell(5);
      data.className = "io-wiring";
      const channel = document.createElement("code");
      channel.textContent = name;
      const offset = document.createElement("small");
      offset.textContent = type + " · " + position;
      data.append(channel,offset);

      const plan = row.insertCell(6);
      plan.className = "io-wiring";
      const link = document.createElement("button");
      link.type = "button";
      link.textContent = sheet;
      link.setAttribute("aria-label","Ver " + key.toUpperCase() + " en el plano " + sheet);
      link.addEventListener("click",()=>{
        window.riegoOpciones.set(byId("trace-choice"),key);
        showSignal();
        switchPlan(sheet);
        window.riegoOpciones.focus(byId("panel-sheet-picker"));
        byId("panel-visual").scrollIntoView({block:"start"});
      });
      plan.append(link);
    }
  }

  document.querySelectorAll("[data-view]").forEach(button=>button.addEventListener("click",()=>switchView(button.dataset.view)));
  document.querySelectorAll("[data-area]").forEach(button=>button.addEventListener("click",()=>{
    filter=button.dataset.area;
    document.querySelectorAll("[data-area]").forEach(item=>item.setAttribute("aria-pressed",String(item.dataset.area===filter)));
    if (filter!=="todas") {
      const first=visibleParts().find(p=>p.area===filter);
      if (first) detail(first);
    }
    draw();
  }));
  byId("panel-sheet-picker").addEventListener("change",event=>switchPlan(event.target.value));
  byId("plan-zoom").addEventListener("click",event=>{
    const viewport = byId("plan-viewport");
    const zoomed = viewport.classList.toggle("is-zoomed");
    event.currentTarget.setAttribute("aria-pressed",String(zoomed));
    if (zoomed) centerPlanHighlight();
    else viewport.scrollTo(0,0);
  });
  byId("plan-live-toggle").addEventListener("change",drawPlanFlow);
  byId("plan-live-peer").addEventListener("click",event=>{
    switchPlan(event.currentTarget.dataset.sheet);
    window.riegoOpciones.focus(byId("panel-sheet-picker"));
  });
  byId("plan-live-capture").addEventListener("click",savePlanFlow);
  byId("plan-signal").addEventListener("change",event=>{
    const key=event.target.value;
    if (!key) {
      drawPlanHighlight("");
      drawPlanFlow();
      return;
    }
    selectPlanChannel(key);
  });
  byId("trace-choice").addEventListener("change",showSignal);
  byId("tracer-terminal").addEventListener("click",openTerminal);
  byId("plan-terminal-back").addEventListener("click",()=>{
    openTerminal();
    pins.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  });
  byId("tracer-module").addEventListener("click",event=>{
    const target=event.currentTarget.dataset.module;
    switchView("plc");
    detail(plcDetail.find(p=>p.id===target));
    byId("panel-visual").scrollIntoView({block:"start"});
  });
  document.querySelectorAll("[data-trace]").forEach(link=>link.addEventListener("click",()=>{
    window.riegoOpciones.set(byId("trace-choice"),link.dataset.trace);
    showSignal();
  }));
  byId("panel-part-sheet").addEventListener("click",event=>{
    switchPlan(event.currentTarget.dataset.sheet);
    window.riegoOpciones.focus(byId("panel-sheet-picker"));
  });
  byId("panel-part-zoom").addEventListener("click",()=>{
    const p=[...inside,...front].find(item=>item.id===selected);
    const image=byId("component-photo");
    const face=byId("component-face");
    const reference=deviceReference(p);
    const isPLC=Boolean(photos[p.id+"-photo"]);
    byId("component-dialog-title").textContent=p.id+" · "+p.label;
    image.src=byId("panel-part-photo").src;
    image.alt="Imagen de catálogo de "+p.label;
    byId("component-photo-caption").textContent=reference?.[0] ?? "Imagen de catálogo";
    byId("component-face-figure").hidden=!isPLC;
    if(isPLC) {
      face.src=photos[p.id].src;
      face.alt="Frente de "+p.label;
    }
    byId("component-dialog").showModal();
  });
  document.querySelectorAll("[data-open-plan]").forEach(button=>button.addEventListener("click",()=>{
    switchPlan(button.dataset.openPlan);
    byId("panel-visual").scrollIntoView({block:"start"});
  }));
  document.querySelectorAll("[data-plan-channel]").forEach(button=>button.addEventListener("click",()=>{
    selectPlanChannel(button.dataset.planChannel,true);
    byId("panel-visual").scrollIntoView({block:"start"});
  }));
  document.addEventListener("riego:plano-cableado",({detail:{sheet,channel}})=>{
    if (channel) selectPlanChannel(channel,true);
    else switchPlan(sheet);
    byId("panel-visual").scrollIntoView({block:"start"});
  });
  document.addEventListener("riego:cableado-tablero",({detail})=>{
    wiringLayout = detail;
    if (view==="cableado") draw();
  });
  wiringCanvas.addEventListener("click",event=>{
    const wire = wiringView.pick(event);
    if (wire) document.dispatchEvent(new CustomEvent("riego:conductor-tablero",{detail:wire}));
  });
  byId("panel-capture").addEventListener("click",async()=>{
    const result = byId("panel-capture-result");
    const captureView = view;
    result.textContent = "";
    if (view!=="plano" && view!=="campo" && !await prepareCaptureAssets(result)) return;
    if (captureView!==view) return;
    const a=document.createElement("a");
    if (view==="plano") {
      a.download=byId("panel-sheet-picker").value+".webp";
      a.href=byId("panel-sheet-link").href;
    } else if (view==="cableado") {
      a.download="Riego-cableado-tablero.png";
      a.href=wiringCanvas.toDataURL("image/png");
    } else {
      a.download=view==="campo" ? "Riego-ciclo-de-campo.png" : "Riego-tablero-"+view+".png";
      a.href=(view==="campo" ? byId("process-canvas") : panel).toDataURL("image/png");
    }
    a.click();
  });

  updatePins();
  detail(inside.find(p=>p.id==="KM1"));
  setupIoView();
  showSignal();
  document.addEventListener("riego:update",event=>{
    model=event.detail;
    updateDetail();
    draw();
    traceReading();
    if (view==="plano") drawPlanFlow();
  });
})();
