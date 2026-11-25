export function setupProfile() {
  const toggle = document.getElementById("profile-button");
  const pane = document.getElementById("profile-pane");
  if (!toggle || !pane) return;

  function setExpanded(expanded) {
    pane.hidden = !expanded;
    toggle.setAttribute("aria-expanded", String(expanded));
  }

  function closeOutside(event) {
    if (!pane.hidden && !toggle.contains(event.target) && !pane.contains(event.target))
      setExpanded(false);
  }

  toggle.addEventListener("click", () => setExpanded(pane.hidden));
  document.addEventListener("click", closeOutside);
  document.addEventListener("focusin", closeOutside);
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || pane.hidden) return;
    event.preventDefault();
    setExpanded(false);
    toggle.focus();
  });
}
