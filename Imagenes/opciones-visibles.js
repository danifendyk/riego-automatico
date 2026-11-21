window.riegoOpciones = (() => {
  const displays = new Map();

  function connect(select) {
    const label = select.labels[0];
    const control = document.createElement("div");
    control.className = "choice-set";
    if (label) {
      control.classList.add(...label.classList);
      control.id = label.id;
      control.hidden = label.hidden;
    }
    const caption = document.createElement("span");
    caption.id = select.id + "-label";
    caption.className = "choice-caption";
    caption.textContent = label?.firstChild.textContent.trim() || select.getAttribute("aria-label");
    const choices = document.createElement("div");
    choices.className = "choice-buttons";
    choices.setAttribute("role", "group");
    choices.setAttribute("aria-labelledby", caption.id);
    if (select.hasAttribute("aria-describedby")) choices.setAttribute("aria-describedby", select.getAttribute("aria-describedby"));

    if (label?.contains(select)) label.replaceWith(control);
    else {
      select.before(control);
      label?.remove();
    }
    select.hidden = true;
    control.append(caption, choices, select);

    function refreshState() {
      if (choices.children.length !== select.options.length) return render();
      for (const button of choices.children) {
        const option = select.options[Number(button.dataset.option)];
        button.disabled = select.disabled || option.disabled || (option.parentElement.tagName === "OPTGROUP" && option.parentElement.disabled);
        const pressed = String(option.selected);
        if (button.getAttribute("aria-pressed") !== pressed) button.setAttribute("aria-pressed", pressed);
      }
      choices.inert = select.inert;
    }

    function render() {
      choices.replaceChildren(...Array.from(select.options, (option, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.option = index;
        button.dataset.value = option.value;
        button.textContent = select.id === "wiring-wire" && option.value ? option.value : option.label;
        if (button.textContent !== option.label) button.setAttribute("aria-label", option.label);
        return button;
      }));
      refreshState();
    }

    choices.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button || button.disabled || select.selectedIndex === Number(button.dataset.option)) return;
      select.selectedIndex = Number(button.dataset.option);
      refreshState();
      select.dispatchEvent(new Event("input", { bubbles: true }));
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    select.addEventListener("input", refreshState);
    select.addEventListener("change", refreshState);
    new MutationObserver(records => {
      if (records.some(record => record.type === "childList" || record.attributeName === "label")) render();
      else refreshState();
    }).observe(select, { subtree: true, childList: true, attributes: true, attributeFilter: ["disabled", "inert", "label", "selected"] });
    displays.set(select, { render, refreshState, choices });
    render();
  }

  function set(select, value) {
    if (select.value !== String(value)) select.value = value;
    const display = displays.get(select);
    display?.refreshState();
  }

  function focus(select) {
    const display = displays.get(select);
    const choice = display?.choices.querySelector('[aria-pressed="true"]:not(:disabled)');
    (choice ?? display?.choices.querySelector("button:not(:disabled)") ?? select).focus({ preventScroll: true });
  }

  document.querySelectorAll("select").forEach(connect);
  return { set, focus };
})();
