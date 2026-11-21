window.riegoMandos = (() => {
  const byId = id => document.getElementById(id);
  const press = id => byId(id).click();

  function set(id,value) {
    const input = byId(id);
    const property = typeof value==="boolean" ? "checked" : "value";
    const next = property==="checked" ? value : String(value);
    if (input[property]===next) return;
    input[property] = next;
    input.dispatchEvent(new Event("input",{bubbles:true}));
  }

  function prepareInputs(humidity,reservoir) {
    set("mode","off");
    if (byId("emergency").getAttribute("aria-pressed")==="true") press("emergency");
    set("protection",true);
    set("consigna-ok",true);
    set("analog",true);
    set("mode-conflict",false);
    set("edm-open",false);
    set("km1-feedback","follow");
    set("setpoint",55);
    set("humidity",humidity);
    if (reservoir===undefined) {
      set("level",true);
    } else {
      const level = byId("process-level");
      level.value = reservoir;
      level.dispatchEvent(new Event("input",{bubbles:true}));
    }
  }

  function rearm() {
    press("reset");
    press("reset");
  }

  return {press,set,prepareInputs,rearm};
})();
