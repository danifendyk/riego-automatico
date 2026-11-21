const { spawn } = require("node:child_process");
const { mkdirSync, mkdtempSync, readFileSync, existsSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join, resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const base = resolve(__dirname,"..");
const evidence = process.argv.includes("--evidencia") ? join(__dirname,"Evidencia del simulador") : null;
const profile = mkdtempSync(join(tmpdir(),"riego-panel-browser-"));
const url = pathToFileURL(join(base,"01 - Diseno funcional.html")).href;
const exe = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = spawn(exe,["--headless=new","--disable-background-networking","--no-first-run","--remote-debugging-port=0","--user-data-dir="+profile,url], {windowsHide:true,stdio:"ignore"});
const pause = ms => new Promise(ok=>setTimeout(ok,ms));
async function main(){
 const marker = join(profile,"DevToolsActivePort");
 for(let i=0;i<70&&!existsSync(marker);i++) await pause(100);
 const port = readFileSync(marker,"utf8").split("\n")[0];
 const targets = await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
 const target = targets.find(x=>x.url===url);
 if(!target) throw Error("No hay página en el navegador");
 const ws = new WebSocket(target.webSocketDebuggerUrl);
 const pending = new Map();
 let n=0;
 await new Promise((ok,no)=>{ws.onopen=ok; ws.onerror=no;});
 ws.onmessage = event=>{
   const message=JSON.parse(event.data);
   if(message.method==="Runtime.exceptionThrown") console.error(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
   const resolve=pending.get(message.id);
   if(resolve){pending.delete(message.id);resolve(message);}
 };
 const call=(method,params={})=>new Promise(ok=>{n++;pending.set(n,ok);ws.send(JSON.stringify({id:n,method,params}));});
 const evalJS=async expression=>{
  const reply=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
  if(reply.error||reply.result.exceptionDetails) throw Error(reply.result?.exceptionDetails?.exception?.description||JSON.stringify(reply.error||reply.result));
  return reply.result.result.value;
 };
 await call("Runtime.enable");
 await call("Page.enable");
 try {
  for(let i=0;i<30;i++){
   if(await evalJS('document.readyState==="complete"&&!!document.getElementById("trace-power")?.textContent.includes("KM1")')) break;
   await pause(100);
  }
  await call("Emulation.setDeviceMetricsOverride",{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  async function saveEvidence(file, selector) {
    if (!evidence) return;
    if (selector) {
      await evalJS(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:"center",behavior:"instant"})`);
    }
    await evalJS("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
    const capture = await call("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
    writeFileSync(join(evidence,file),Buffer.from(capture.result.data,"base64"));
  }
  if (evidence) mkdirSync(evidence,{recursive:true});
  await evalJS("window.scrollTo(0,0)");
  const landing=await call("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
  writeFileSync(join(tmpdir(),"riego-visual-landing.png"),Buffer.from(landing.result.data,"base64"));

  await call("Network.enable");
  await call("Network.emulateNetworkConditions", {offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  const firstLoad = await evalJS("performance.timeOrigin");
  await call("Page.reload",{ignoreCache:true});
  for(let i=0;i<50;i++){
    if(await evalJS(`performance.timeOrigin !== ${firstLoad} && document.readyState === "complete" && document.querySelector("#diagnostico-tablero")?.hidden === false`)) break;
    await pause(100);
  }
  await call("Emulation.setDeviceMetricsOverride",{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  const processMapPath = join(base,"Phoenix Contact","Estacion AXC 1050","Mapa de proceso Axioline.csv");
  const processMap = readFileSync(processMapPath,"utf8").trim().split(/\r?\n/).slice(1)
    .map(line => { const values = line.split(";"); return [values[1],values[8]]; });
  const checkProject = async expectedAddresses => {
    const byId = id => document.getElementById(id);
    const check = (condition, message) => { if (!condition) throw Error(message); };
    const choices = id => byId(id).parentElement.querySelector(".choice-buttons");
    const selected = id => choices(id).querySelector('[aria-pressed="true"]')?.dataset.value;
    const links = [...byId("indice-proyecto").querySelectorAll("nav a")];
    check(location.protocol === "file:" && !navigator.onLine,"La página debe iniciar desde archivo local sin Internet");
    window.scrollTo(0,0);
    const signals = [...document.querySelectorAll("#resumen .summary-signals > div")];
    const actualAddresses = signals.map(row => [...row.querySelectorAll("code")].map(code => code.textContent));
    check(JSON.stringify(actualAddresses) === JSON.stringify(expectedAddresses),"El resumen difiere del mapa de E/S del AXC");
    check(byId("resumen").textContent.includes("AO1 y AO2") && byId("resumen").textContent.includes("en reserva"),"Faltan las salidas analógicas de reserva");
    const lastSignal = Math.max(...signals.map(row => row.getBoundingClientRect().bottom));
    check(lastSignal <= innerHeight,"El resumen de E/S debe verse a 1280 × 720 · " + lastSignal);
    check(!document.querySelector("details, summary, select:not([hidden])"),"Quedaron controles desplegables");
    check(!document.querySelector('a[href*="Guion_"], [data-defense-chapter], #defense-bar'),"Hay material de estudio personal en la página");
    check(["#resumen","#practicas","#simulador","#planos","#capturas","#archivos"].every(anchor =>
      links.some(link => link.hash === anchor && link.getClientRects().length)),"Faltan accesos visibles en el índice");
    for (const select of document.querySelectorAll("select")) {
      check(choices(select.id)?.children.length === select.options.length,"Opciones incompletas de " + select.id);
    }
    check(document.querySelector(".sim-faults").getClientRects().length &&
      byId("diagnostico-tablero").getClientRects().length &&
      document.querySelector(".ladder-formulas").getClientRects().length,"Hay contenido técnico plegado");
    check([...byId("io-grid").tBodies[0].rows].every(row => row.cells.length === 8) &&
      [...byId("io-grid").tHead.rows[0].cells].every(cell => cell.getClientRects().length),"Faltan columnas visibles de E/S");
    choices("mode").querySelector('[data-value="auto"]').click();
    check(byId("mode").value === "auto" && selected("fbd-mode") === "auto","Los mandos de S1 y FBD no se sincronizaron");
    choices("fbd-mode").querySelector('[data-value="off"]').click();
    check(selected("mode") === "off","No regresó el selector a 0 desde FBD");
    byId("guide-power").click();
    check(byId("panel-sheet-picker").value === "P-01" && !byId("panel-plan").hidden,"No abrió potencia");
    byId("guide-control").click();
    check(byId("panel-sheet-picker").value === "C-01","No abrió mando");
    choices("panel-sheet-picker").querySelector('[data-value="I-01"]').click();
    await new Promise(resolve => setTimeout(resolve,0));
    check(choices("plan-signal").getClientRects().length && choices("plan-signal").children.length === 3,"Faltan los canales de I-01");
    byId("guide-demo-hysteresis").click();
    const next = byId("practice-player-next");
    const started = performance.now();
    while(next.getAttribute("aria-disabled") === "true" && performance.now()-started < 8000) {
      await new Promise(resolve => setTimeout(resolve,50));
    }
    check(next.getAttribute("aria-disabled") === "false" && !byId("panel-process").hidden,"La práctica no inició en Campo");
    check(!byId("practice-presenter").hidden,"Falta la explicación de la práctica");
    const state = byId("practice-player-state").textContent;
    const thumbnails = [...document.querySelectorAll("[data-project-capture]")];
    check(thumbnails.length === 5 && thumbnails.every(link => link.querySelector("img").getClientRects().length),"Faltan miniaturas a la vista");
    const capture = byId("project-capture-image");
    for (const thumbnail of thumbnails) {
      thumbnail.click();
      await capture.decode();
      check(byId("project-capture-dialog").open && capture.naturalWidth > 1000,"Falló una captura local");
      byId("project-capture-dialog").close();
    }
    check(byId("practice-player-state").textContent === state,"La galería alteró la maniobra");
    byId("practice-presenter-view").click();
    check(selected("wiring-wire") === "AI1-04" && byId("wiring-rows").getClientRects().length,"Falta el conductor o la tabla de bornes");
  };
  await evalJS("(" + checkProject.toString() + ")(" + JSON.stringify(processMap) + ")");

  for (const [width,height] of [[1280,720],[375,812]]) {
    await call("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width<700});
    await evalJS('document.querySelector("#practice-presenter-view").click();');
    const fits = await evalJS(`(() => {
      const root = document.documentElement;
      const drawing = document.querySelector("#wiring-viewport").getBoundingClientRect();
      const player = document.querySelector("#practice-player").getBoundingClientRect();
      return root.clientWidth === root.scrollWidth && drawing.top >= 0 && drawing.bottom <= player.top;
    })()`);
    if(!fits) throw Error("Los controles de práctica tapan el gabinete a " + width + " × " + height);
  }
  await evalJS('document.getElementById("practice-player-stop").click()');
  console.log("Resumen de 11 E/S cotejado con PC Worx y visible al abrir a 1280 × 720. Planos, cableado y capturas comprobados sin Internet.");
  await call("Network.emulateNetworkConditions",{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await call("Emulation.setDeviceMetricsOverride",{width:1440,height:1000,deviceScaleFactor:1,mobile:false});

  const checkPractices=async()=>{
    const by=id=>document.getElementById(id);
    const text=id=>by(id).textContent;
    const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
    const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
    const hold=async()=>{
      const since=performance.now();
      while(by("practice-player-next").getAttribute("aria-disabled")!=="false"&&performance.now()-since<12000)await sleep(50);
      assert(by("practice-player-next").getAttribute("aria-disabled")==="false","Paso no alcanzado: "+text("practice-player-state"));
    };
    const expected={presentation:["guide-humidity-wire","guide-output-wire","guide-ladder","guide-fbd"],water:["fbd-level-back","guide-level-wire","fbd-level-back","guide-power"],emergency:["guide-control","guide-control","guide-fbd","guide-edm-wire","guide-control","guide-output-wire"],manual:["guide-control","guide-manual-wire","guide-control"]};
    let checks=0;
    for(const [name,targets]of Object.entries(expected)){
      document.querySelector('[data-guide-practice="'+name+'"]').click();
      for(const [index,targetId] of targets.entries()){
        await hold();
        assert(!by("practice-presenter").hidden,"Explicación visible");
        assert(text("practice-presenter-note").length>60,"Falta explicación del paso");
        assert(by("practice-presenter-view").dataset.target===targetId,"Destino de explicación incorrecto");
        const before=text("practice-player-title")+text("practice-player-state")+text("practice-signal-do1")+text("practice-signal-km1");
        by("practice-presenter-view").click();
        assert(!by("practice-presenter").hidden,"La nota debe seguir visible al mostrar la vista");
        const target=by(targetId);
        if(target.hasAttribute("data-wiring-open")){
          assert(!by("panel-wiring").hidden,"No abrió cableado");
          assert(by("wiring-circuit").value===target.dataset.wiringCircuit,"Circuito incorrecto");
          assert(by("wiring-wire").value===(target.dataset.wiringWire??""),"Conductor incorrecto");
        }else if(target.dataset.openPlan){
          assert(by("panel-sheet-picker").value===target.dataset.openPlan,"Plano incorrecto");
        }else{
          assert(location.hash===target.hash,"Enlace interno incorrecto "+targetId);
        }
        assert(before===text("practice-player-title")+text("practice-player-state")+text("practice-signal-do1")+text("practice-signal-km1"),"Navegar alteró el estado de la práctica");
        if(name==="manual"){
          assert(text("practice-signal-do1")==="0","DO1 en manual");
          assert(text("practice-signal-km1")===(index===1?"1":"0"),"Estado del contactor manual");
          assert(text("io-di5").startsWith(index===1?"1":"0"),"Confirmación DI5 manual");
        }
        if(name==="emergency"&&index===3){
          assert(text("practice-signal-di4")==="0"&&text("practice-signal-km1")==="0","El primer pulso solo habilita KSR1");
          assert(text("wiring-selection").includes("KM1 · 22 → 2. KSR1 · S34"),"Bornes del lazo EDM");
        }
        if(name==="water"&&index===2){
          await sleep(1800);
          assert(text("practice-signal-ton")==="0","El TON avanzó durante la explicación");
          assert(text("diagnostic-ton").includes("En pausa"),"Diagnóstico no indica la pausa del TON");
          assert(text("diagnostic-causes").includes("TON pausado"),"Causa de espera incoherente durante observación");
        }
        checks++;
        by("practice-player-next").click();
      }
      assert(by("practice-player").hidden,"No terminó "+name);
    }
    by("practice-scenario").value="manual";
    by("practice-observe").value="manual";
    by("practice-loop").click();
    for(let index=0;index<6;index++){await hold();by("practice-player-next").click();}
    await hold();
    assert(text("practice-player-title").includes("Vuelta 3"),"Bucle manual no repite");
    assert(by("practice-presenter").hidden,"La nota guiada aparece en el bucle");
    by("practice-player-stop").click();
    document.querySelector('[data-guide-practice="presentation"]').click();
    await hold();
    by("practice-presenter-view").click();
    return checks+" pasos con explicación y navegación sincronizada, TON pausado y tres vueltas de mando manual comprobados";
  };
  console.log(await evalJS("("+checkPractices.toString()+")()"));
  for(const width of [320,375,600,820,1024,1440]){
    await call("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:width<=700});
    const layout=await evalJS(`(()=>{const p=document.getElementById("practice-player").getBoundingClientRect();const r=document.documentElement;return {width:r.clientWidth,scroll:r.scrollWidth,right:p.right,top:p.top,height:p.height};})()`);
    if(layout.width!==layout.scroll||layout.right>layout.width||layout.top<0||layout.height>470)throw Error("Desborde con notas visibles "+width+" "+JSON.stringify(layout));
    await evalJS('document.getElementById("practice-presenter-view").click()');
    const visible=await evalJS(`(()=>{const c=document.getElementById("wiring-viewport").getBoundingClientRect();const p=document.getElementById("practice-player").getBoundingClientRect();return c.top>=0&&c.bottom<=p.top;})()`);
    if(!visible)throw Error("La barra tapa el gabinete a "+width);
    if(width===1440||width===375){
      const image=await call("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
      writeFileSync(join(tmpdir(),"riego-revision-"+width+".png"),Buffer.from(image.result.data,"base64"));
    }
  }
  await evalJS('document.getElementById("practice-player-stop").click()');
  if (evidence) {
    await call("Emulation.setDeviceMetricsOverride",{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
    const demonstrationStep = async (scenario, index, signal, expected) => {
      const byId = id => document.getElementById(id);
      byId("practice-player-stop").click();
      document.querySelector('[data-guide-practice="'+scenario+'"]').click();
      const next = byId("practice-player-next");
      for (let step=0; step<=index; step++) {
        const isReady = () => next.getAttribute("aria-disabled")==="false" &&
          byId("practice-player-title").textContent.includes("Paso "+(step+1)+" de ");
        const until = performance.now()+12000;
        while (!isReady() && performance.now()<until) {
          await new Promise(resolve=>setTimeout(resolve,50));
        }
        if (!isReady()) throw Error("Demostración sin confirmar: "+scenario+" · "+byId("practice-player-state").textContent);
        if (step<index) next.click();
      }
      if (!byId(signal).textContent.includes(expected)) {
        throw Error("Estado inesperado en "+signal+": "+byId(signal).textContent);
      }
    };
    const step = (...args) => evalJS("("+demonstrationStep.toString()+")("+args.map(value=>JSON.stringify(value)).join(",")+")");
    await step("presentation",1,"practice-signal-do1","1");
    await evalJS('document.getElementById("guide-output-wire").click()');
    await saveEvidence("01 - Arranque a 45 y cableado de KA1.png");
    await step("presentation",2,"practice-signal-do1","1");
    await saveEvidence("02 - Retencion RS a 50.png","#fbd-marcha");
    await step("water",1,"low-water-lamp","Encendido");
    await saveEvidence("03 - Corte por falta de agua.png","#panel-visual");
    await evalJS('document.getElementById("practice-player-stop").click()');
  }
  const checkEdm=async()=>{
    const by=id=>document.getElementById(id);
    const {set,press}=window.riegoMandos;
    const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
    const bit=id=>Number(by(id).textContent[0]);
    press("emergency");
    press("emergency");
    set("mode","off");
    set("edm-open",true);
    press("reset");
    assert(by("reset").disabled&&bit("io-di4")===0,"EDM abierto debe bloquear el primer rearme");
    press("guide-control");
    assert(by("plan-live-caption").textContent.includes("EDM abierto"),"C-01 indica el bloqueo");
    set("edm-open",false);
    set("mode","auto");
    assert(by("reset").disabled,"S4 requiere modo 0");
    set("mode","off");
    press("reset");
    assert(by("diagnostic-s0").textContent==="KSR1 habilitado"&&bit("io-di4")===0,"Primer pulso habilita solo KSR1");
    press("reset");
    assert(bit("io-di4")===1&&bit("io-do1")===0,"Segundo pulso rearma KP1 sin poner la bomba en marcha");
    set("protection",false);
    assert(by("diagnostic-s0").textContent==="KSR1 habilitado"&&bit("io-di4")===0,"RT1 corta KP1 y conserva KSR1");
    set("protection",true);
    press("reset");
    assert(bit("io-di4")===1,"Un pulso rearma KP1 tras el térmico");
    const cases = {emergency:7,hysteresis:4,water:4,analog:3,manual:3,feedback:4};
    const results = [];
    for (const [scenario,expected] of Object.entries(cases)) {
      const choice = by("test-scenario").parentElement.querySelector(`[data-value="${scenario}"]`);
      choice.click();
      press("test-run");
      const until=performance.now()+10000;
      while(by("test-run").disabled&&performance.now()<until)await new Promise(ok=>setTimeout(ok,40));
      assert(!by("test-run").disabled&&by("test-results").querySelectorAll('[data-result="pass"]').length===expected,
        "Ensayo automático incompleto: "+scenario);
      const name = by("test-scenario").selectedOptions[0].textContent.trim();
      for (const row of by("test-results").children) {
        results.push([name,...Array.from(row.children,cell=>cell.textContent.trim())]);
      }
    }
    const moment = by("chrono-moment");
    assert(Number(moment.max)>0 && moment.value===moment.max,"El cronograma debe seguir el último cambio");
    moment.value = "0";
    moment.dispatchEvent(new Event("input",{bubbles:true}));
    assert(by("chrono-event").textContent.includes("0,00 s"),"No se pudo consultar el inicio del cronograma");
    press("chrono-latest");
    assert(moment.value===moment.max && !by("chrono-event").textContent.startsWith("0,00 s"),"No saltó al último cambio");
    return results;
  };
  const results = await evalJS("("+checkEdm.toString()+")()");
  if (evidence) {
    const rows = [["Ensayo","Maniobra","Estados observados","Resultado"],...results];
    const csv = rows.map(row=>row.map(cell=>'"'+cell.replaceAll('"','""')+'"').join(";")).join("\r\n");
    writeFileSync(join(evidence,"Resultados observados del simulador.csv"),"\ufeff"+csv+"\r\n");
  }
  console.log("Bloqueo EDM, pulsos S4 separados, disparo térmico y "+results.length+" verificaciones en seis ensayos automáticos.");
  console.log("Explicaciones y gabinete visibles en seis anchos de pantalla");
 } finally { ws.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>browser.kill());
