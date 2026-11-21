(() => {
  const byId = id => document.getElementById(id);
  const plot = byId("process-trend-plot");
  const context = plot.getContext("2d");
  const moment = byId("process-trend-moment");
  const latestButton = byId("process-trend-latest");
  const save = byId("process-trend-save");
  const saveCsv = byId("process-trend-csv");
  const readings = [];
  const colors = {
    humidity:"#267154", water:"#246eaa", band:"#d8e9d6", minimum:"#a06430", pump:"#448d76",
    grid:"#dce8e9", labels:"#355661", cursor:"#334c55"
  };
  const format = new Intl.NumberFormat("es-AR", {maximumFractionDigits:1});
  let selection = null;
  let minimum = 20;

  function axes(width,height) {
    const start = readings[0]?.time ?? 0;
    const extent = Math.max(start+5,readings.at(-1)?.time ?? 0);
    const tickStep = [1,2,5,10,15,20,30].find(step=>step >= (extent-start)/(width<470 ? 3 : 6));
    const end = Math.ceil(extent/tickStep)*tickStep;
    const left = 38;
    const right = width-15;
    const top = 17;
    const bottom = height-59;
    return {start,end,left,right,top,bottom,tickStep,
      x:time=>left+(time-start)/(end-start)*(right-left),
      y:value=>bottom-value/100*(bottom-top)};
  }

  function trace(ctx, points, color, width=1) {
    ctx.beginPath();
    points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function drawIntervals(x,value,draw) {
    if (readings.length<2) return;
    let start = readings[0].time;
    let active = value(readings[0]);
    for (let index=1; index<readings.length; index++) {
      const sample = readings[index];
      const next = value(sample);
      if (next===active && index<readings.length-1) continue;
      if (active!==null) draw(x(start),x(sample.time)-x(start),active);
      start = sample.time;
      active = next;
    }
  }

  function paint(ctx,width,height) {
    const {start,end,left,right,top,bottom,tickStep,x,y} = axes(width,height);
    const first = readings[0];
    const current = readings.at(-1);
    const chosen = selection ?? current;
    ctx.fillStyle = "#f7fbfa";
    ctx.fillRect(0,0,width,height);
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.textBaseline = "middle";
    for (let t=Math.ceil(start/tickStep)*tickStep;t<=end;t+=tickStep) {
      trace(ctx,[[x(t),top],[x(t),bottom+29]],colors.grid);
      ctx.fillStyle = colors.labels;
      ctx.textAlign = "center";
      ctx.fillText(format.format(t),x(t),height-14);
    }
    ctx.textAlign = "right";
    for (const value of [0,25,50,75,100]) {
      trace(ctx,[[left,y(value)],[right,y(value)]],colors.grid);
      ctx.fillStyle = colors.labels;
      ctx.fillText(String(value),left-6,y(value));
    }
    ctx.fillText("%",left-6,7);
    ctx.fillText("M1",left-6,bottom+21);
    ctx.fillText("s",left-6,height-14);
    ctx.textAlign = "left";
    ctx.fillStyle = "#e3ebeb";
    ctx.fillRect(left,bottom+14,right-left,14);

    ctx.fillStyle = colors.band;
    drawIntervals(x,sample=>sample.analogOK?sample.setpoint:null,(from,span,setpoint)=>{
      ctx.fillRect(from,y(setpoint),span,y(setpoint-10)-y(setpoint));
    });
    ctx.fillStyle = colors.pump;
    drawIntervals(x,sample=>sample.pumping?true:null,(from,span)=>{
      ctx.fillRect(from,bottom+14,span,14);
    });
    ctx.setLineDash([5,4]);
    trace(ctx,[[left,y(minimum)],[right,y(minimum)]],colors.minimum);
    ctx.setLineDash([]);

    if (!first) {
      ctx.font = "13px Segoe UI, sans-serif";
      ctx.fillStyle = colors.labels;
      ctx.fillText("Iniciá la evolución para registrar el ciclo.",left+10,top+35,right-left-18);
      return;
    }
    trace(ctx,readings.map(sample=>[x(sample.time),y(sample.reservoir)]),colors.water,2);
    ctx.beginPath();
    let connected = false;
    for (const sample of readings) {
      if (sample.b2Valid) {
        if (connected) ctx.lineTo(x(sample.time),y(sample.humidity));
        else ctx.moveTo(x(sample.time),y(sample.humidity));
      }
      connected = sample.b2Valid;
    }
    ctx.strokeStyle = colors.humidity;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.setLineDash([3,4]);
    trace(ctx,[[x(chosen.time),top],[x(chosen.time),bottom+28]],colors.cursor);
    ctx.setLineDash([]);
    const markers = [[y(chosen.reservoir),colors.water]];
    if (chosen.b2Valid) markers.push([y(chosen.humidity),colors.humidity]);
    markers.push([bottom+21,chosen.pumping?colors.pump:"#738c90"]);
    for (const [position,color] of markers) {
      ctx.beginPath();
      ctx.arc(x(chosen.time),position,3,0,Math.PI*2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  function redraw() {
    const width = plot.clientWidth;
    const height = plot.clientHeight;
    if (!width || !height) return;
    const scale = window.devicePixelRatio || 1;
    if (plot.width!==Math.round(width*scale) || plot.height!==Math.round(height*scale)) {
      plot.width = Math.round(width*scale);
      plot.height = Math.round(height*scale);
    }
    context.setTransform(scale,0,0,scale,0,0);
    paint(context,width,height);
  }

  function describe(sample) {
    const humidity = sample.b2Valid ? "Humedad "+format.format(sample.humidity)+" %" : "B2 inválido";
    const band = sample.analogOK ? "Umbrales "+(sample.setpoint-10)+" / "+sample.setpoint+" %" : "Banda inhabilitada";
    return humidity+" · Depósito "+format.format(sample.reservoir)+" % · "+band+
      " · M1 "+(sample.pumping?"en marcha":"detenida");
  }

  function inspect() {
    const last = readings.length-1;
    moment.max = last;
    moment.value = selection ? readings.indexOf(selection) : last;
    moment.disabled = last<1;
    latestButton.disabled = selection===null;
    const sample = selection ?? readings[last];
    const time = format.format(sample.time)+" s";
    moment.setAttribute("aria-valuetext",time);
    byId("process-trend-time").textContent = time;
    byId("process-trend-reading").textContent = describe(sample);
    redraw();
  }

  document.addEventListener("riego:campo",({detail})=>{
    minimum = detail.minimum;
    if (!detail.running) return;
    const previous = readings.at(-1);
    if (previous && previous.time===detail.time) {
      const changed = ["reservoir","humidity","b2Valid","analogOK","setpoint","pumping"]
        .some(key=>previous[key]!==detail[key]);
      if (!changed) return;
      if (readings.at(-2)?.time===detail.time) readings.pop();
    }
    readings.push(detail);
    while (readings[0].time<detail.time-60) readings.shift();
    if (selection && !readings.includes(selection)) selection = readings[0];
    byId("process-trend-inspection").hidden = false;
    save.disabled = false;
    if (saveCsv) saveCsv.disabled = false;
    inspect();
  });
  moment.addEventListener("input",()=>{
    selection = readings[Number(moment.value)];
    inspect();
  });
  latestButton.addEventListener("click",()=>{
    selection = null;
    inspect();
  });
  plot.addEventListener("click",event=>{
    if (!readings.length) return;
    const {start,end,left,right} = axes(plot.clientWidth,plot.clientHeight);
    const offset = event.clientX-plot.getBoundingClientRect().left;
    if (offset<left || offset>right) return;
    const time = start+(offset-left)/(right-left)*(end-start);
    selection = readings.reduce((closest,sample)=>
      Math.abs(sample.time-time)<=Math.abs(closest.time-time) ? sample : closest);
    inspect();
  });
  save.addEventListener("click",()=>{
    const image = document.createElement("canvas");
    image.width = 1400;
    image.height = 490;
    const ctx = image.getContext("2d");
    ctx.fillStyle = "#f7fbfa";
    ctx.fillRect(0,0,image.width,image.height);
    ctx.fillStyle = "#244653";
    ctx.font = "bold 26px Segoe UI, sans-serif";
    ctx.fillText("Riego automático · Evolución de Campo",24,36);
    ctx.font = "16px Segoe UI, sans-serif";
    const legend = [[colors.humidity,"Humedad"],[colors.water,"Depósito"],[colors.band,"Histéresis"],
      [colors.minimum,"Mínimo B1"],[colors.pump,"M1 en marcha"]];
    for (const [index,[color,label]] of legend.entries()) {
      ctx.fillStyle = color;
      ctx.fillRect(24+177*index,55,20,10);
      ctx.fillStyle = "#355661";
      ctx.fillText(label,52+177*index,65);
    }
    ctx.save();
    ctx.translate(0,82);
    paint(ctx,image.width,360);
    ctx.restore();
    const sample = selection ?? readings.at(-1);
    ctx.fillStyle = "#244653";
    ctx.font = "17px Segoe UI, sans-serif";
    ctx.fillText("Simulación · "+format.format(sample.time)+" s · "+describe(sample),24,466);
    const link = document.createElement("a");
    link.download = "Riego-evolucion-campo.png";
    link.href = image.toDataURL("image/png");
    link.click();
  });
  saveCsv?.addEventListener("click", () => {
    if (!readings.length) return;
    const header = "Tiempo_s;Humedad_pct;Deposito_pct;Consigna_pct;UmbralArranque_pct;Bomba_M1;Modo\r\n";
    const rows = readings.map(r => 
      [
        r.time.toFixed(2).replace('.', ','),
        r.humidity.toFixed(1).replace('.', ','),
        r.reservoir.toFixed(1).replace('.', ','),
        r.setpoint.toFixed(1).replace('.', ','),
        (r.setpoint - 10).toFixed(1).replace('.', ','),
        r.pumping ? "1" : "0",
        r.mode
      ].join(";")
    ).join("\r\n");
    const blob = new Blob(["\uFEFF" + header + rows], {type: "text/csv;charset=utf-8;"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = `Riego-telemetria-${Math.round(readings.at(-1)?.time ?? 0)}s.csv`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  });
  document.addEventListener("riego:ver-campo",redraw);
  document.addEventListener("riego:reiniciar-campo",()=>{
    readings.length = 0;
    selection = null;
    byId("process-trend-inspection").hidden = true;
    save.disabled = true;
    if (saveCsv) saveCsv.disabled = true;
    redraw();
  });
  new ResizeObserver(redraw).observe(plot);
})();
