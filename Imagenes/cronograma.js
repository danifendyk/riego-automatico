(() => {
  const byId = id => document.getElementById(id);
  const plot = byId("chrono-plot");
  const context = plot.getContext("2d");
  const moment = byId("chrono-moment");
  const record = byId("chrono-record");
  const shortcut = byId("chrono-shortcut");
  const signals = [
    {code:"KP1", label:"Permiso", color:"#87c4ad", value:model=>model.armed},
    {code:"DI3", label:"Nivel de agua", color:"#84c8ff", value:model=>model.water},
    {code:"TON.Q", label:"Nivel validado", color:"#f4c185", value:model=>model.levelOK},
    {code:"DO1", label:"Orden automática", color:"#87e2b0", value:model=>model.automatic},
    {code:"KM1", label:"Bobina", color:"#d7b3f5", value:model=>model.contactor},
    {code:"DI5", label:"Contacto auxiliar", color:"#bbcfff", value:model=>model.feedback}
  ];
  const levelInput = signals.findIndex(signal=>signal.code==="DI3");
  const levelValidated = signals.findIndex(signal=>signal.code==="TON.Q");
  const timeFormatter = new Intl.NumberFormat("es-AR", {minimumFractionDigits:2, maximumFractionDigits:2});
  const tickFormatter = new Intl.NumberFormat("es-AR", {maximumFractionDigits:2});
  const time = ms => timeFormatter.format(ms / 1000) + " s";
  let latest;
  let capture;
  let interval;
  let followLatest = true;

  function selectedEvent() {
    return capture.events[Number(moment.value)];
  }

  function duration() {
    return capture.end ?? performance.now() - capture.start;
  }

  function axis(width) {
    const end = duration();
    const target = Math.max(1000, end) / (width < 540 ? 3 : 6);
    const magnitude = 10 ** Math.floor(Math.log10(target));
    const unit = [1, 2, 2.5, 5, 10].find(number=>number * magnitude >= target) * magnitude;
    const ticks = Math.ceil(Math.max(1000, end) / unit);
    return {left:width < 560 ? 89 : 157, right:width - 17, end, ticks, span:unit * ticks};
  }

  function paint(ctx, width, height) {
    const background = "#132731";
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    const {left, right, end, ticks, span} = axis(width);
    const x = ms => left + (right - left) * ms / span;
    const step = (height - 48) / signals.length;
    const top = 18;
    const bottom = top + step * signals.length;
    ctx.font = "11px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let index = 0; index <= ticks; index++) {
      const offset = index * span / ticks;
      const position = x(offset);
      ctx.moveTo(position, top);
      ctx.lineTo(position, bottom);
      ctx.fillStyle = "#bacbd1";
      ctx.fillText(tickFormatter.format(offset / 1000), position, bottom + 16);
    }
    ctx.strokeStyle = "#344e5a";
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillText("Tiempo [s]", 12, bottom + 16);

    signals.forEach(({code, label, color}, channel) => {
      const start = top + step * channel;
      const high = start + step * .24;
      const low = start + step * .73;
      const y = state => state ? high : low;
      ctx.fillStyle = color;
      ctx.font = "bold 13px Consolas, monospace";
      ctx.fillText(code, 12, high + 4);
      ctx.font = "10px Segoe UI, sans-serif";
      ctx.fillStyle = "#b9cbd3";
      ctx.fillText(label, 12, low + 4, left - 32);
      ctx.fillText("1", left - 12, high + 4);
      ctx.fillText("0", left - 12, low + 4);
      ctx.strokeStyle = "#29424d";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, high);
      ctx.lineTo(right, high);
      ctx.moveTo(left, low);
      ctx.lineTo(right, low);
      ctx.stroke();

      ctx.beginPath();
      let previous = capture.events[0].values[channel];
      ctx.moveTo(left, y(previous));
      for (const event of capture.events.slice(1)) {
        const next = event.values[channel];
        if (next === previous) continue;
        ctx.lineTo(x(event.at), y(previous));
        ctx.lineTo(x(event.at), y(next));
        previous = next;
      }
      ctx.lineTo(x(end), y(previous));
      ctx.lineWidth = 2;
      ctx.strokeStyle = color;
      ctx.stroke();
    });

    const cursor = x(selectedEvent().at);
    ctx.strokeStyle = "#ffd68f";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cursor, top);
    ctx.lineTo(cursor, bottom);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function redraw() {
    if (!capture || !plot.clientWidth) return;
    const width = plot.clientWidth;
    const height = plot.clientHeight;
    const scale = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(width * scale);
    const pixelHeight = Math.round(height * scale);
    if (plot.width !== pixelWidth || plot.height !== pixelHeight) {
      plot.width = pixelWidth;
      plot.height = pixelHeight;
    }
    context.setTransform(scale, 0, 0, scale, 0, 0);
    paint(context, width, height);
  }

  function describe(event) {
    return event.changed.length
      ? event.changed.map(index=>signals[index].code + " a " + Number(event.values[index])).join(" · ")
      : "Estado inicial";
  }

  function inspect() {
    const event = selectedEvent();
    byId("chrono-event").textContent = time(event.at) + " · " + describe(event);
    moment.setAttribute("aria-valuetext", byId("chrono-event").textContent);
    byId("chrono-bits").replaceChildren(...signals.map(({code}, index)=>{
      const item = document.createElement("li");
      item.textContent = code + " · " + Number(event.values[index]);
      item.dataset.active = String(event.values[index]);
      return item;
    }));
    redraw();
  }

  function start(label, owner) {
    clearInterval(interval);
    capture = {label, owner, start:performance.now(), events:[{at:0, values:latest, changed:[]}]};
    followLatest = true;
    moment.max = 0;
    moment.value = 0;
    byId("chrono-results").hidden = false;
    byId("chrono-level-delay").hidden = true;
    byId("chrono-status").textContent = "Grabando · " + label;
    shortcut.textContent = "Ver registro en curso";
    record.disabled = owner === "guided";
    record.textContent = owner === "guided" ? "Ensayo en curso" : "Detener registro";
    inspect();
    interval = setInterval(redraw, 125);
  }

  function stop() {
    capture.end = duration();
    clearInterval(interval);
    const count = capture.events.length - 1;
    byId("chrono-status").textContent = capture.label + " · " + time(capture.end) + " · " + count +
      (count === 1 ? " cambio registrado" : " cambios registrados");
    record.disabled = false;
    record.textContent = "Iniciar nuevo registro";
    shortcut.textContent = "Ver cronograma";
    redraw();
  }

  document.addEventListener("riego:update", ({detail})=>{
    latest = signals.map(signal=>signal.value(detail));
    if (!capture || capture.end !== undefined) return;
    const previous = capture.events.at(-1).values;
    const changed = [];
    latest.forEach((value,index)=>{
      if (value !== previous[index]) changed.push(index);
    });
    if (!changed.length) return;
    const at = detail.now - capture.start;
    const event = {at, changed, values:latest};
    capture.events.push(event);
    moment.max = capture.events.length - 1;

    if (previous[levelInput] !== latest[levelInput]) {
      capture.levelRise = latest[levelInput] ? at : undefined;
    }
    if (latest[levelValidated] && !previous[levelValidated] && capture.levelRise !== undefined) {
      capture.levelDelay = at - capture.levelRise;
      const delay = byId("chrono-level-delay");
      delay.hidden = false;
      delay.textContent = "Última recuperación registrada · " + time(capture.levelDelay) + " desde DI3 hasta TON.Q";
    }
    if (followLatest) {
      moment.value = moment.max;
      inspect();
    } else redraw();
  });

  document.addEventListener("riego:ensayo-inicio", ({detail})=>{
    if (!capture || capture.end !== undefined) start(detail, "guided");
  });
  document.addEventListener("riego:ensayo-fin", ()=>{
    if (capture?.owner === "guided" && capture.end === undefined) stop();
  });
  record.addEventListener("click", ()=>{
    if (!latest) return;
    if (capture && capture.end === undefined) stop();
    else start("Maniobras desde los mandos", "manual");
  });
  moment.addEventListener("input", ()=>{
    followLatest = moment.value === moment.max;
    inspect();
  });
  byId("chrono-latest").addEventListener("click",()=>{
    followLatest = true;
    moment.value = moment.max;
    inspect();
  });
  plot.addEventListener("click", event=>{
    const {left, right, span} = axis(plot.clientWidth);
    const offset = event.clientX - plot.getBoundingClientRect().left;
    if (offset < left || offset > right) return;
    const at = (offset - left) * span / (right - left);
    const nearest = capture.events.reduce((best,item,index)=>
      Math.abs(item.at - at) < Math.abs(capture.events[best].at - at) ? index : best, 0);
    moment.value = String(nearest);
    followLatest = moment.value === moment.max;
    inspect();
  });
  byId("chrono-save").addEventListener("click", ()=>{
    const image = document.createElement("canvas");
    image.width = 1500;
    image.height = 530;
    const ctx = image.getContext("2d");
    ctx.fillStyle = "#132731";
    ctx.fillRect(0, 0, image.width, image.height);
    ctx.save();
    ctx.translate(0, 82);
    paint(ctx, image.width, 360);
    ctx.restore();
    ctx.fillStyle = "#f0f8f8";
    ctx.font = "bold 29px Segoe UI, sans-serif";
    ctx.fillText("Riego automático · Cronograma de señales", 18, 35);
    ctx.font = "20px Segoe UI, sans-serif";
    ctx.fillText(capture.label + " · Simulación HTML", 18, 66);
    const event = selectedEvent();
    const bits = signals.map(({code}, index)=>code + " " + Number(event.values[index])).join("     ");
    ctx.fillStyle = "#ffd68f";
    ctx.fillText(time(event.at) + " · " + bits, 18, 469);
    if (capture.levelDelay !== undefined) {
      ctx.fillStyle = "#c4dfe0";
      ctx.fillText(byId("chrono-level-delay").textContent, 18, 500);
    }
    const link = document.createElement("a");
    link.download = "Riego-cronograma.png";
    link.href = image.toDataURL("image/png");
    link.click();
  });

  new ResizeObserver(redraw).observe(plot);
  byId("registro-maniobras").hidden = false;
  shortcut.hidden = false;
})();
