window.createRiegoWiringView = (canvas,parts,terminalCounts) => {
  const ctx = canvas.getContext("2d");
  ctx.scale(2,2);
  const interior = new Map(parts.map(part=>[part.id,part]));
  const door = new Map(["H1","H2","H3","S1","P1","S2","S3","S4","S0"].map((id,index)=>[id,89+index*49]));
  const field = new Map([["Red",134],["M1",300],["B1",469],["B2",636]]);
  const positions = {
    A1:["20","30","01","11","a1","b1"], A2:["00","01","02","03","10","UM+","UM−"],
    A3:["00","01","02","03","UO+","UO−"], A0:["+24","0"], PS1:["L","N","PE","+24","0"],
    PS2:["entrada +","entrada −","salida +10","salida 0"], S1:["13","14","23","24","33","34","43","44","53","54","63","64","73","74"],
    S0:["11","12","21","22"], S4:["13","14","23","24"], KSR1:["A1","A2","S12","S22","S34","13","14"]
  };
  const junctions = new Map([
    ["Derivación L1",[198,176]], ["Nodo después de RT1",[548,177]], ["Nodo hacia KP1",[163,313]],
    ["Nodo después de S3",[330,312]], ["Nodo hacia KMN1",[375,313]], ["Nodo después de KN1",[269,312]],
    ["Nodo hacia KM1",[387,177]], ["Nodo REF",[363,450]]
  ]);
  const colors = ["#884a31","#a94250","#825137","#177e77","#236ba5","#6b4d99"];
  let paths = [];

  function box(x,y,w,h,r,fill,edge) {
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (edge) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = edge;
      ctx.stroke();
    }
  }

  function text(label,x,y,color,size = 11,weight = 650,align = "left") {
    ctx.font = weight+" "+size+"px Segoe UI, sans-serif";
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(label,x,y);
  }

  function stroke(points,color,width,dash = [],radius = 0) {
    ctx.beginPath();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const [index,[x,y]] of points.entries()) {
      if (index===0) ctx.moveTo(x,y);
      else if (radius && index<points.length-1) {
        const [px,py] = points[index-1];
        const [nx,ny] = points[index+1];
        ctx.arcTo(x,y,nx,ny,Math.min(radius,Math.hypot(x-px,y-py)/2,Math.hypot(nx-x,ny-y)/2));
      } else ctx.lineTo(x,y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawDoor() {
    const metal = ctx.createLinearGradient(774,0,1015,0);
    metal.addColorStop(0,"#8fa3ab");
    metal.addColorStop(.12,"#edf2f2");
    metal.addColorStop(1,"#aebfc4");
    box(774,25,235,526,11,metal,"#667983");
    box(785,37,212,504,6,"#dce6e8","#8ca1aa");
    box(797,68,26,447,5,"#a4b5bc","#80969f");
    for (let y=78;y<507;y+=9) stroke([[802,y],[817,y]],"#80949d",1);
    text("PUERTA · CARA INTERIOR",835,55,"#2c4853",12,750);
    box(739,267,66,21,6,"#3e5762","#607984");
    for (let x=747;x<799;x+=7) stroke([[x,270],[x,285]],"#8397a1",1.4);
    for (const [id,y] of door) {
      const shell = ctx.createLinearGradient(0,y-11,0,y+13);
      shell.addColorStop(0,"#51626a");
      shell.addColorStop(1,"#253941");
      box(867,y-14,47,31,6,"#a8b9bc","#758c97");
      box(871,y-11,39,25,4,shell,"#202f37");
      for (const screwY of [y-4,y+7]) {
        box(874,screwY-3,6,6,3,"#dce5e5","#667981");
        stroke([[875,screwY+1],[879,screwY-1]],"#546773",1);
      }
      text(id,924,y+1,"#23404b",12,750);
    }
  }

  function drawField() {
    box(23,562,734,65,8,"#dbe7ea","#7e98a2");
    text("ALIMENTACIÓN Y CAMPO",37,575,"#2d4854",10,750);
    const labels = {Red:"Red · L1 L2 L3 N PE",M1:"M1 · Motor",B1:"B1 · Nivel",B2:"B2 · Humedad"};
    for (const [id,x] of field) {
      box(x-61,586,122,29,4,"#eff5f5","#9db0b7");
      text(labels[id],x,605,"#2a4650",11,700,"center");
    }
  }

  function port(point,peer) {
    const {device,terminal} = point;
    const id = device.split(".")[0];
    if (door.has(id)) {
      const slot = positions[id]?.indexOf(terminal) ?? -1;
      const lower = /^(?:retorno|extremo bajo|14|24|34|44|54|64|salida)/.test(terminal);
      const offset = slot<0 ? (lower ? 6 : -4) : slot-5.5;
      return {x:875,y:door.get(id)+offset,domain:"door"};
    }
    if (field.has(id)) {
      const lane = ["L1","L2","L3","N","PE","U1","V1","W1","+","−"].indexOf(terminal);
      const offset = lane>=0 ? (lane%5-2)*7 : terminal.startsWith("entrada") ? -9 : 9;
      return {x:field.get(id)+offset,y:587,domain:"field"};
    }
    if (junctions.has(device)) {
      const [x,y] = junctions.get(device);
      return {x,y,lane:y,domain:"inside"};
    }
    const part = interior.get(device==="Barra PE" ? "PE" : id);
    if (!part) return null;
    const {x,y,w,h,type,area} = part;
    if (type==="term" || type==="earth") {
      const index = id==="Barra PE" ? ({Red:1,"X1.4":2,PS1:3}[peer.device] ?? 1) : Number(device.split(".")[1]);
      const outside = field.has(peer.device);
      return {x:x+w*(index-.5)/terminalCounts[part.id],y:y+(outside ? 26 : 1),lane:outside ? 551 : 450,domain:"inside"};
    }
    const phase = terminal.match(/(?:[LN])([123])?$/);
    if (area==="potencia" && (terminal.startsWith("entrada ") || terminal.startsWith("salida ")) && phase) {
      const bottom = terminal.startsWith("salida");
      const slot = terminal.endsWith("N") ? 4 : Number(phase[1] ?? 1);
      return {x:x+w*(slot+1)/6,y:bottom ? y+h-2 : y+2,lane:bottom ? 176 : 62,domain:"inside"};
    }
    if (id==="KM1" || id==="RT1") {
      if (id==="KM1" && ["13","14","21","22"].includes(terminal)) {
        const slot = ["13","14","21","22"].indexOf(terminal);
        return {x:x+w-2,y:y+h*(.48+slot*.13),lane:176,side:x+w+3,domain:"inside"};
      }
      const lower = /^(?:14|96|retorno)/.test(terminal);
      return {x:x+w-2,y:y+(lower ? h*.81 : h*.59),lane:176,side:x+w+3,domain:"inside"};
    }
    const slots = positions[id];
    const slot = slots?.findIndex(name=>terminal===name || terminal.startsWith(name+" ")) ?? -1;
    const lower = /^(?:retorno|salida|14|34|44)/.test(terminal);
    const fraction = slot<0 ? (lower ? .68 : .31) : (slot+1)/(slots.length+1);
    return {x:x+w*fraction,y:y+h-2,lane:area==="plc" ? 448 : area==="mando" ? 312 : 176,domain:"inside"};
  }

  function lead(point,offset) {
    const {x,y,lane,side,domain} = point;
    if (domain==="door") return [[x,y],[812+offset,y]];
    if (domain==="field") return [[x,y],[x,552+offset]];
    return side===undefined ? [[x,y],[x,lane+offset]] : [[x,y],[side,y],[side,lane+offset]];
  }

  function routeCable(a,b,index,direct) {
    const offset = (index%7-3)*1.5;
    if (direct) return [[a.x,a.y],[a.x,b.y],[b.x,b.y]];
    const start = lead(a,offset);
    const end = lead(b,offset);
    const [sx,sy] = start.at(-1);
    const [ex,ey] = end.at(-1);
    const bridge = [];
    if (a.domain!==b.domain && (a.domain==="door" || b.domain==="door")) {
      const doorX = 812+offset;
      const cabinetX = 705+offset;
      const hingeY = 277+offset;
      if (a.domain==="door") bridge.push([doorX,hingeY],[cabinetX,hingeY],[cabinetX,ey]);
      else bridge.push([cabinetX,sy],[cabinetX,hingeY],[doorX,hingeY]);
    } else if (Math.abs(sy-ey)<=3) {
      bridge.push([ex,sy]);
    } else if (a.domain!=="door") {
      const side = (sx+ex)/2<386 ? 63+offset : 705+offset;
      bridge.push([side,sy],[side,ey]);
    }
    return [...start,...bridge,...end.reverse()];
  }

  function colorFor(wire,family) {
    const labels = [wire.from.terminal,wire.to.terminal,wire.route].join(" ");
    if (/\bPE\b|Protección del motor|Protección de la fuente/.test(labels)) return "#4e8130";
    if (/\b(?:0 V|retorno −|retorno de bobina)\b/.test(labels)) return "#2a6393";
    if (/\bL2\b/.test(labels)) return "#404f60";
    if (/\bL3\b/.test(labels)) return "#835150";
    return colors[family];
  }

  function drawWire(path,selected,muted) {
    const {points,color,id} = path;
    ctx.globalAlpha = muted ? .23 : 1;
    if (selected) stroke(points,"#fff8dc",9,[],4);
    stroke(points,"#263941",selected ? 5.9 : 3.7,[],4);
    stroke(points,color,selected ? 4.1 : 2.25,[],4);
    if (color==="#4e8130") stroke(points,"#e9d452",selected ? 1.7 : 1,[4,5],4);
    ctx.globalAlpha = 1;
    if (!selected) return;
    const longest = points.slice(1).map(([x,y],i)=>({x:(x+points[i][0])/2,y:(y+points[i][1])/2,length:Math.hypot(x-points[i][0],y-points[i][1])}))
      .reduce((best,segment)=>segment.length>best.length ? segment : best);
    box(longest.x-36,longest.y-19,72,14,4,"#263941");
    text(id,longest.x,longest.y-12,"#f6f9f9",9,750,"center");
    for (const [index,[x,y]] of [points[0],points.at(-1)].entries()) {
      box(x-7.5,y-7.5,15,15,7.5,"#fff4c9","#5b441c");
      text(String(index+1),x,y,"#452e13",10,750,"center");
    }
  }

  function draw(base,layout) {
    ctx.clearRect(0,0,1024,640);
    ctx.fillStyle = "#233946";
    ctx.fillRect(0,0,1024,640);
    ctx.drawImage(base,0,0,780,566);
    drawDoor();
    drawField();
    if (!layout) return;
    paths = layout.wires.map((wire,index)=>{
      const a = port(wire.from,wire.to);
      const b = port(wire.to,wire.from);
      if (!a || !b) return null;
      const direct = wire.from.device==="KM1" && wire.to.device==="RT1" && /^L[123]$/.test(wire.route);
      const points = routeCable(a,b,index,direct).filter(([x,y],i,route)=>i===0 || x!==route[i-1][0] || y!==route[i-1][1]);
      return {id:wire.id,points,color:colorFor(wire,layout.group)};
    }).filter(Boolean);
    const selected = paths.find(path=>path.id===layout.selected);
    for (const path of paths) if (path!==selected) drawWire(path,false,Boolean(selected));
    if (selected) drawWire(selected,true,false);
  }

  function pick(event) {
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX-bounds.left)*1024/bounds.width;
    const y = (event.clientY-bounds.top)*640/bounds.height;
    let distance = Math.max(5,6*1024/bounds.width);
    let selected = "";
    for (const path of paths) {
      for (let i=1;i<path.points.length;i++) {
        const [ax,ay] = path.points[i-1];
        const [bx,by] = path.points[i];
        const dx = bx-ax;
        const dy = by-ay;
        const length = dx*dx+dy*dy;
        if (!length) continue;
        const proportion = Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/length));
        const gap = Math.hypot(x-ax-proportion*dx,y-ay-proportion*dy);
        if (gap>=distance) continue;
        distance = gap;
        selected = path.id;
      }
    }
    return selected;
  }

  return {draw,pick};
};
