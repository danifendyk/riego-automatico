(() => {
  const dialog = document.getElementById("project-capture-dialog");
  const title = document.getElementById("project-capture-title");
  const image = document.getElementById("project-capture-image");

  document.querySelectorAll("[data-project-capture]").forEach(link => {
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      title.textContent = link.textContent.trim();
      image.alt = title.textContent;
      image.src = link.href;
      dialog.showModal();
    });
  });
})();
