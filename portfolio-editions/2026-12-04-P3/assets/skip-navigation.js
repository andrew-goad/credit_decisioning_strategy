/* Preserve the active selection when bypassing navigation, including saved fragment links. */
(() => {
  const link = document.querySelector(".project-skip");
  const main = document.querySelector("main");
  if (!link || !main) return;
  function updateDestination() {
    let destination = "#" + main.id;
    if (location.hash.startsWith("#view?")) {
      const selection = new URLSearchParams(location.hash.slice(6));
      selection.set("anchor", main.id);
      destination = "#view?" + selection;
    }
    link.setAttribute("href", destination);
  }
  updateDestination();
  link.addEventListener("focus", updateDestination);
  link.addEventListener("pointerenter", updateDestination);
  link.addEventListener("contextmenu", updateDestination);
  addEventListener("hashchange", updateDestination);
  link.addEventListener("click", event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    main.focus({preventScroll: true});
    main.scrollIntoView({block: "start", behavior: "instant"});
  });
})();
