export function setupLayout() {
  const workspace = document.querySelector(".workspace-body");
  const sidebar = document.getElementById("file-browser");
  const toggle = document.getElementById("file-panel-toggle");
  const railToggle = document.getElementById("file-rail-toggle");
  const collapseButton = document.getElementById("file-collapse");
  const split = document.querySelector(".split-workspace");
  const divider = document.getElementById("split-divider");
  const compact = window.matchMedia("(max-width: 720px)");
  const key = "mermaid-studio-layout-v1";
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {}
  let collapsed =
    typeof saved?.collapsed === "boolean" ? saved.collapsed : compact.matches;
  let fraction = Number.isFinite(saved?.fraction)
    ? Math.max(0.2, Math.min(0.8, saved.fraction))
    : 0.4;
  let pointer;
  let measuredWidth = -1;

  function remember() {
    try {
      localStorage.setItem(key, JSON.stringify({ collapsed, fraction }));
    } catch {}
  }

  function applyWidth() {
    divider.hidden = compact.matches;
    if (compact.matches) return;
    const available = split.clientWidth - divider.offsetWidth;
    if (available <= 0) return;
    const minimum = Math.min(180, available * 0.3);
    const width = Math.max(
      minimum,
      Math.min(available - minimum, available * fraction),
    );
    split.style.setProperty("--editor-width", `${width}px`);
    divider.setAttribute(
      "aria-valuenow",
      String(Math.round((width / available) * 100)),
    );
  }

  function applySidebar() {
    sidebar.hidden = collapsed;
    workspace.classList.toggle("files-collapsed", collapsed);
    for (const button of [toggle, railToggle]) {
      button.setAttribute("aria-expanded", String(!collapsed));
      button.title = collapsed ? "Show file folders" : "Hide file folders";
    }
    applyWidth();
  }

  function finishDrag() {
    if (pointer === undefined) return;
    pointer = undefined;
    document.body.classList.remove("resizing-panes");
    remember();
  }

  function toggleSidebar() {
    collapsed = !collapsed;
    applySidebar();
    remember();
  }
  toggle.addEventListener("click", toggleSidebar);
  railToggle.addEventListener("click", toggleSidebar);
  collapseButton.addEventListener("click", () => {
    collapsed = true;
    applySidebar();
    remember();
    railToggle.focus();
  });
  divider.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || compact.matches) return;
    pointer = event.pointerId;
    divider.setPointerCapture(pointer);
    document.body.classList.add("resizing-panes");
    event.preventDefault();
  });
  divider.addEventListener("pointermove", (event) => {
    if (event.pointerId !== pointer) return;
    const bounds = split.getBoundingClientRect();
    const available = bounds.width - divider.offsetWidth;
    fraction = Math.max(
      0.2,
      Math.min(0.8, (event.clientX - bounds.x) / available),
    );
    applyWidth();
  });
  divider.addEventListener("pointerup", finishDrag);
  divider.addEventListener("pointercancel", finishDrag);
  divider.addEventListener("lostpointercapture", finishDrag);
  divider.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    fraction =
      event.key === "Home"
        ? 0.2
        : event.key === "End"
          ? 0.8
          : Math.max(
              0.2,
              Math.min(
                0.8,
                fraction + (event.key === "ArrowLeft" ? -0.05 : 0.05),
              ),
            );
    applyWidth();
    remember();
  });
  new ResizeObserver(() => {
    if (split.clientWidth === measuredWidth) return;
    measuredWidth = split.clientWidth;
    applyWidth();
  }).observe(split);
  compact.addEventListener("change", applyWidth);
  applySidebar();
}
