import { basicSetup } from "codemirror";
import { EditorView, keymap } from "@codemirror/view";
import { EditorState, Compartment } from "@codemirror/state";
import { indentWithTab } from "@codemirror/commands";
import {
  StreamLanguage,
  HighlightStyle,
  syntaxHighlighting,
} from "@codemirror/language";
import { tags } from "@lezer/highlight";
import mermaid from "mermaid";
import { examples } from "./examples.js";
import {
  exportDiagram,
  downloadBlob,
  safeFilename,
  serializeDiagram,
} from "./export.js";
import thirdPartyNotices from "../THIRD-PARTY-NOTICES.txt?raw";
import { setupManual } from "./manual.js";
import { setupDocuments } from "./documents.js";
import { setupLayout } from "./layout.js";
import { setupAppearance } from "./appearance.js";
import { setupProfile } from "../shared/profile-client.js";
import { themeOptions } from "../shared/theme-options.js";
import brandIcon from "../shared/mermaid-code2graph.png?inline";
import "./style.css";
import "../shared/page-themes.css";
import "../shared/profile.css";
import "../shared/toast.css";

const $ = (id) => document.getElementById(id);
$("brand-mark").src = brandIcon;
const favicon = document.createElement("link");
favicon.rel = "icon";
favicon.href = brandIcon;
document.head.append(favicon);
const accountThemes = document.querySelector('meta[name="mermaid-account-themes"]')
  ?.content.split(" ");
let themeWrites = Promise.resolve();

function saveThemePreference(key, value) {
  themeWrites = themeWrites.then(async () => {
    const response = await fetch("/api/auth/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [key]: value }),
      keepalive: true,
    });
    if (!response.ok) throw new Error();
  }).catch(() => notify("Could not save the theme preference."));
}

setupAppearance(accountThemes ? {
  initialTheme: accountThemes[0],
  onChange: (value) => saveThemePreference("pageTheme", value),
} : undefined);
setupProfile();
const storageKey = "mermaid-studio-offline-v1";
let draft;
try {
  draft = JSON.parse(localStorage.getItem(storageKey));
} catch {
  /* File URL storage may be unavailable. */
}
const initialCode =
  typeof draft?.code === "string" ? draft.code : examples.flowchart;
const initialPreviewTheme = accountThemes ? accountThemes[1] : draft?.theme;
if (typeof draft?.title === "string")
  $("diagram-title").value = draft.title.slice(0, 80);
if (themeOptions.previewTheme.includes(initialPreviewTheme))
  $("theme-select").value = initialPreviewTheme;
let revision = 0;
let renderedRevision = -1;
let renderTimer;
let serial = 0;
let queue = Promise.resolve();
let currentSvg = null;
let currentBackground = "#ffffff";
let zoom = 1;
let fitScale = 1;
let toastTimer;
let savingTimer;
let exporting = false;
let documents;
let fileOperationBusy = false;
const editorEditability = new Compartment();

const mermaidLanguage = StreamLanguage.define({
  token(stream) {
    if (stream.match(/%%.*/)) return "comment";
    if (stream.match(/"[^"\n]*"/)) return "string";
    if (stream.match(/(?:-->|---|==>|-\.->|-->>|->>|--|:|\|)/))
      return "operator";
    if (
      stream.match(
        /\b(?:flowchart|graph|sequenceDiagram|classDiagram|stateDiagram-v2|erDiagram|gantt|pie|mindmap|timeline|subgraph|end|participant|actor|Note|over|classDef|class|style|linkStyle|direction|title|dateFormat|axisFormat|section|TD|TB|LR|RL|BT)\b/,
      )
    )
      return "keyword";
    if (stream.match(/#[\da-fA-F]{3,8}\b/)) return "number";
    if (stream.match(/[\[\]{}()]/)) return "bracket";
    stream.next();
    return null;
  },
});
const editorTheme = EditorView.theme(
  {
    "&": {
      backgroundColor: "var(--page-editor, #20212e)",
      color: "var(--page-editor-text, #c9c4d7)",
    },
    ".cm-content": {
      caretColor: "var(--page-editor-text, #c6a9ff)",
      padding: "3px 0 25px",
    },
    ".cm-gutters": {
      backgroundColor: "var(--page-editor, #20212e)",
      color: "var(--page-editor-muted, #646277)",
      border: "none",
      minWidth: "39px",
    },
    ".cm-activeLineGutter, .cm-activeLine": {
      backgroundColor: "var(--page-editor-raised, #282838)",
    },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection":
      { backgroundColor: "var(--page-selection, #4d3e6a) !important" },
    ".cm-cursor": { borderLeftColor: "var(--page-editor-text, #c6a9ff)" },
    ".cm-foldPlaceholder": {
      backgroundColor: "var(--page-editor-raised, #373149)",
      borderColor: "var(--page-editor-border, #514362)",
      color: "var(--page-editor-text, #c6a9ff)",
    },
    ".cm-panels": {
      backgroundColor: "var(--page-editor-raised, #302c3e)",
      color: "var(--page-editor-text, #cfc7df)",
    },
    ".cm-searchMatch": { backgroundColor: "#66512e" },
  },
  { dark: true },
);
const highlighting = HighlightStyle.define([
  { tag: tags.keyword, color: "#b49be8" },
  { tag: tags.comment, color: "#74758a", fontStyle: "italic" },
  { tag: tags.operator, color: "#b19dd6" },
  { tag: tags.string, color: "#b0c99b" },
  { tag: tags.number, color: "#b0c99b" },
  { tag: tags.bracket, color: "#d5bfdc" },
]);

function createEditorState(code) {
  return EditorState.create({
    doc: code,
    extensions: [
      basicSetup,
      editorEditability.of([
        EditorState.readOnly.of(fileOperationBusy),
        EditorView.editable.of(!fileOperationBusy),
      ]),
      mermaidLanguage,
      editorTheme,
      syntaxHighlighting(highlighting),
      EditorView.contentAttributes.of({
        "aria-label": "Mermaid code",
        spellcheck: "false",
      }),
      keymap.of([
        indentWithTab,
        {
          key: "Mod-Enter",
          run: () => {
            requestRender();
            return true;
          },
        },
      ]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) onCodeChanged();
      }),
    ],
  });
}

const editor = new EditorView({
  state: createEditorState(initialCode),
  parent: $("code-editor"),
});

function notify(message) {
  clearTimeout(toastTimer);
  $("toast").textContent = message;
  $("toast").hidden = false;
  toastTimer = setTimeout(() => {
    $("toast").hidden = true;
  }, 3500);
}

function setStatus(message, state = "ready") {
  $("render-status").textContent = message;
  $("status-dot").className = `status-dot ${state}`;
}

function updateDownload() {
  $("download-button").disabled =
    !currentSvg || renderedRevision !== revision || exporting;
  $("svg-source-button").disabled = $("download-button").disabled;
}

function saveBrowserBackup() {
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        code: editor.state.doc.toString(),
        title: $("diagram-title").value,
        ...(!accountThemes && { theme: $("theme-select").value }),
      }),
    );
    $("save-status").textContent = "Browser backup";
    return true;
  } catch {
    $("save-status").textContent = "Backup unavailable";
    return false;
  }
}

function saveDraft() {
  clearTimeout(savingTimer);
  savingTimer = setTimeout(saveBrowserBackup, 400);
}

function updateStats() {
  const doc = editor.state.doc;
  $("clear-button").disabled = fileOperationBusy || doc.length === 0;
  $("code-stats").textContent =
    `${doc.lines} lines · ${doc.length.toLocaleString()} characters`;
}

function onCodeChanged() {
  revision++;
  $("example-select").value = "custom";
  clearTimeout(renderTimer);
  updateDownload();
  updateStats();
  saveDraft();
  documents?.changed();
  if ($("export-dialog").open) $("export-dialog").close();
  if ($("svg-dialog").open) $("svg-dialog").close();
  setStatus("Changes pending", "pending");
  if ($("auto-render").checked) renderTimer = setTimeout(requestRender, 450);
}

function mermaidConfig() {
  const theme = $("theme-select").value;
  return {
    startOnLoad: false,
    securityLevel: "strict",
    suppressErrorRendering: true,
    maxTextSize: 50_000,
    maxEdges: 1000,
    htmlLabels: false,
    // User directives must not relax security or reintroduce foreignObject labels.
    secure: [
      "secure",
      "securityLevel",
      "startOnLoad",
      "maxTextSize",
      "maxEdges",
      "suppressErrorRendering",
      "htmlLabels",
    ],
    theme: theme === "studio" ? "base" : theme,
    fontFamily: "Arial, Helvetica, sans-serif",
    fontSize: 15,
    flowchart: {
      htmlLabels: false,
      useMaxWidth: false,
      padding: 22,
      nodeSpacing: 38,
      rankSpacing: 42,
      curve: "basis",
    },
    themeVariables:
      theme === "studio"
        ? {
            primaryColor: "#f5effc",
            primaryTextColor: "#624d7c",
            primaryBorderColor: "#b6a1ce",
            lineColor: "#b4a5c5",
            secondaryColor: "#f5f2fa",
            tertiaryColor: "#f8f5fc",
            background: "#ffffff",
            mainBkg: "#f5effc",
            nodeBorder: "#b6a1ce",
            clusterBkg: "#faf7fd",
            clusterBorder: "#d5c9e6",
            edgeLabelBackground: "#ffffff",
            actorBkg: "#f5effc",
            actorBorder: "#b6a1ce",
            actorTextColor: "#624d7c",
            signalColor: "#8e78aa",
            signalTextColor: "#624d7c",
            noteBkgColor: "#fff8ec",
            noteBorderColor: "#d6b579",
            noteTextColor: "#806332",
          }
        : undefined,
  };
}

function requestRender() {
  clearTimeout(renderTimer);
  const version = revision;
  const code = editor.state.doc.toString();
  const config = mermaidConfig();
  setStatus("Rendering…", "pending");
  // Mermaid has shared configuration; serialize renders and discard obsolete results.
  queue = queue
    .catch(() => {})
    .then(async () => {
      if (version !== revision) return;
      if (!code.trim()) {
        currentSvg = null;
        renderedRevision = -1;
        $("diagram").replaceChildren();
        $("empty-state").hidden = false;
        $("error-panel").hidden = true;
        $("diagram-size").textContent = "";
        setStatus("Waiting for code", "pending");
        updateDownload();
        return;
      }
      try {
        if (code.length > 50_000)
          throw new Error(
            "This diagram is too large. Keep your source under 50,000 characters.",
          );
        mermaid.initialize(config);
        const { svg } = await mermaid.render(
          `mermaid-diagram-${++serial}`,
          code,
        );
        if (version !== revision) return;
        $("diagram").innerHTML = svg;
        currentSvg = $("diagram").querySelector("svg");
        if (currentSvg && !currentSvg.viewBox.baseVal.width) {
          // The info renderer supplies width/height without a viewBox.
          const bounds = currentSvg.getBBox();
          if (bounds.width > 0 && bounds.height > 0) {
            currentSvg.setAttribute(
              "viewBox",
              `${bounds.x - 8} ${bounds.y - 8} ${bounds.width + 16} ${bounds.height + 16}`,
            );
          }
        }
        if (
          !currentSvg?.viewBox.baseVal.width ||
          !currentSvg.viewBox.baseVal.height
        )
          throw new Error(
            "The diagram did not produce a visible preview. Check its contents.",
          );
        // Absolute marker references from Mermaid must work inside a file URL too.
        currentSvg
          .querySelectorAll("[marker-end],[marker-start]")
          .forEach((element) => {
            for (const attr of ["marker-end", "marker-start"]) {
              const value = element.getAttribute(attr);
              if (value)
                element.setAttribute(
                  attr,
                  value.replace(/url\([^#]*#([^)]*)\)/g, "url(#$1)"),
                );
            }
          });
        renderedRevision = version;
        $("error-panel").hidden = true;
        $("empty-state").hidden = true;
        const effectiveConfig = mermaid.mermaidAPI.getConfig();
        currentBackground =
          effectiveConfig.themeVariables?.background || "#ffffff";
        $("preview-canvas").style.backgroundColor = currentBackground;
        $("preview-canvas").classList.toggle(
          "dark-canvas",
          effectiveConfig.theme === "dark",
        );
        const bounds = currentSvg.viewBox.baseVal;
        $("diagram-size").textContent =
          `${Math.ceil(bounds.width)} × ${Math.ceil(bounds.height)} px`;
        fitDiagram();
        setStatus("Up to date");
      } catch (error) {
        if (version !== revision) return;
        renderedRevision = -1;
        $("error-panel").hidden = false;
        $("error-message").textContent = String(error.message || error)
          .replace(/mermaid-diagram-\d+/g, "diagram")
          .slice(0, 1800);
        setStatus("Check your syntax", "error");
      }
      updateDownload();
    });
}

function applyZoom() {
  if (!currentSvg) return;
  const box = currentSvg.viewBox.baseVal;
  const factor = fitScale * zoom;
  currentSvg.style.width = `${box.width * factor}px`;
  currentSvg.style.height = `${box.height * factor}px`;
  $("zoom-value").textContent = `${Math.round(zoom * 100)}%`;
}

function fitDiagram() {
  if (!currentSvg) return;
  const box = currentSvg.viewBox.baseVal;
  const stage = $("diagram-stage");
  fitScale = Math.min(
    (stage.clientWidth - 20) / box.width,
    (stage.clientHeight - 20) / box.height,
    1.25,
  );
  fitScale = Math.max(0.01, fitScale);
  zoom = 1;
  applyZoom();
  stage.scrollTop = 0;
  stage.scrollLeft = 0;
}

function replaceCode(code) {
  editor.dispatch({
    changes: { from: 0, to: editor.state.doc.length, insert: code },
  });
}

$("example-select").value =
  Object.entries(examples).find(([, code]) => code === initialCode)?.[0] ||
  "custom";
$("example-select").addEventListener("change", (event) => {
  const sample = event.target.value;
  if (!examples[sample]) return;
  replaceCode(examples[sample]);
  event.target.value = sample;
  requestRender();
});
$("reset-button").addEventListener("click", () => {
  if (
    editor.state.doc.toString() !== examples.flowchart &&
    !window.confirm(
      "Replace the current code with the flowchart example? You can undo this change.",
    )
  )
    return;
  replaceCode(examples.flowchart);
  $("example-select").value = "flowchart";
  requestRender();
});
$("auto-render").addEventListener("change", () => {
  clearTimeout(renderTimer);
  if ($("auto-render").checked && renderedRevision !== revision)
    requestRender();
});
$("render-button").addEventListener("click", requestRender);
$("diagram-title").addEventListener("input", () => {
  saveDraft();
  documents?.changed();
});
$("theme-select").addEventListener("change", () => {
  if (accountThemes) saveThemePreference("previewTheme", $("theme-select").value);
  revision++;
  updateDownload();
  saveDraft();
  requestRender();
});
$("zoom-in").addEventListener("click", () => {
  zoom = Math.min(4, zoom + 0.25);
  applyZoom();
});
$("zoom-out").addEventListener("click", () => {
  zoom = Math.max(0.25, zoom - 0.25);
  applyZoom();
});
$("fit-button").addEventListener("click", fitDiagram);
new ResizeObserver(fitDiagram).observe($("diagram-stage"));
$("grid-button").addEventListener("click", (event) => {
  const active = $("preview-canvas").classList.toggle("dotted");
  event.currentTarget.classList.toggle("active", active);
  event.currentTarget.setAttribute("aria-pressed", active);
});
$("fullscreen-button").addEventListener("click", () => {
  const expanded = document
    .querySelector(".preview-panel")
    .classList.toggle("expanded");
  $("fullscreen-button").setAttribute(
    "aria-label",
    expanded ? "Collapse preview" : "Expand preview",
  );
  requestAnimationFrame(fitDiagram);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape")
    document.querySelector(".preview-panel").classList.remove("expanded");
});

$("clear-button").addEventListener("click", () => {
  if (!editor.state.doc.length) return;
  replaceCode("");
  editor.focus();
  requestRender();
  notify("Editor cleared. Press Ctrl / ⌘ + Z to undo.");
});
$("copy-button").addEventListener("click", async () => {
  try {
    if (!navigator.clipboard?.writeText)
      throw new Error("Clipboard unavailable");
    await navigator.clipboard.writeText(editor.state.doc.toString());
    notify("Mermaid code copied.");
  } catch {
    editor.focus();
    editor.dispatch({
      selection: { anchor: 0, head: editor.state.doc.length },
    });
    notify("Code selected. Press Ctrl / ⌘ + C to copy.");
  }
});
$("import-button").addEventListener("click", () => $("file-input").click());
$("file-input").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  if (file.size > 200_000) {
    notify("Choose a Mermaid source file smaller than 200 KB.");
    return;
  }
  try {
    const code = await file.text();
    if (code.length > 50_000) {
      notify("Keep your source under 50,000 characters.");
      return;
    }
    if (
      editor.state.doc.toString().trim() &&
      !window.confirm(
        "Replace the current code with this file? You can undo this change.",
      )
    )
      return;
    replaceCode(code);
    $("diagram-title").value = file.name
      .replace(/\.(mmd|mermaid|txt)$/i, "")
      .slice(0, 80);
    saveDraft();
    requestRender();
  } catch {
    notify("This file could not be read. Try opening it again.");
  }
});

for (const dialog of document.querySelectorAll("dialog")) {
  for (const button of dialog.querySelectorAll(".close-dialog")) {
    button.addEventListener("click", () => {
      if (!exporting && dialog.dataset.busy !== "true") dialog.close();
    });
  }
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog && !exporting && dialog.dataset.busy !== "true")
      dialog.close();
  });
  dialog.addEventListener("cancel", (event) => {
    if (exporting || dialog.dataset.busy === "true") event.preventDefault();
  });
}
const licenseDetails = document.createElement("details");
licenseDetails.className = "license-notes";
const licenseSummary = document.createElement("summary");
licenseSummary.textContent = "Open-source licenses";
const licenseText = document.createElement("pre");
licenseText.textContent = thirdPartyNotices;
licenseDetails.append(licenseSummary, licenseText);
$("help-dialog").append(licenseDetails);
$("help-button").addEventListener("click", () => $("help-dialog").showModal());
$("save-source-button").addEventListener("click", () =>
  downloadBlob(
    new Blob([editor.state.doc.toString()], {
      type: "text/plain;charset=utf-8",
    }),
    `${safeFilename($("diagram-title").value)}.mmd`,
  ),
);

function updateExportOptions() {
  const format = new FormData($("export-form")).get("format");
  $("filename-extension").textContent = `.${format}`;
  $("confirm-export").innerHTML =
    `<svg class="icon"><use href="#i-download"/></svg>Download ${format.toUpperCase()}`;
  $("transparent-background").disabled = !["png", "svg"].includes(format);
  $("export-scale").disabled = format === "svg";
  $("export-quality-options").hidden = format === "svg";
  $("export-hint").textContent =
    format === "svg"
      ? "Scalable vector output with embedded diagram styles. No raster resolution limit."
      : format === "pdf"
        ? "Fits the complete diagram on one A4 page. Large diagrams are scaled down."
        : "Includes the full diagram. Very large images are limited to 16 megapixels.";
}
$("download-button").addEventListener("click", () => {
  if (!currentSvg || revision !== renderedRevision) return;
  $("export-filename").value = safeFilename(
    $("diagram-title").value.toLowerCase().replace(/\s+/g, "-"),
  );
  $("export-error").hidden = true;
  updateExportOptions();
  $("export-dialog").showModal();
});

$("svg-source-button").addEventListener("click", () => {
  if (!currentSvg || renderedRevision !== revision) return;
  try {
    $("svg-code").value = serializeDiagram(currentSvg, {
      transparent: false,
      background: currentBackground,
    }).source;
    $("svg-copy-status").textContent = "";
    $("svg-dialog").showModal();
  } catch (error) {
    notify(error.message);
  }
});
$("svg-copy-button").addEventListener("click", async () => {
  try {
    if (!navigator.clipboard?.writeText)
      throw new Error("Clipboard unavailable");
    await navigator.clipboard.writeText($("svg-code").value);
    $("svg-copy-status").textContent = "SVG code copied.";
  } catch {
    $("svg-code").focus();
    $("svg-code").select();
    $("svg-copy-status").textContent =
      "SVG code selected. Press Ctrl / ⌘ + C to copy.";
  }
});
$("svg-download-button").addEventListener("click", () => {
  downloadBlob(
    new Blob([$("svg-code").value], { type: "image/svg+xml;charset=utf-8" }),
    `${safeFilename($("diagram-title").value)}.svg`,
  );
});
$("export-form").addEventListener("change", (event) => {
  if (event.target.name === "format") updateExportOptions();
});
$("export-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (exporting || !currentSvg || revision !== renderedRevision) return;
  const format = new FormData(event.target).get("format");
  const svg = currentSvg.cloneNode(true);
  exporting = true;
  updateDownload();
  $("confirm-export").disabled = true;
  $("confirm-export").textContent = "Preparing your file…";
  $("export-error").hidden = true;
  try {
    await exportDiagram(svg, {
      format,
      scale: Number($("export-scale").value),
      transparent: $("transparent-background").checked,
      filename: $("export-filename").value,
      title: $("diagram-title").value,
      background: currentBackground,
    });
    $("export-dialog").close();
    notify(`${format.toUpperCase()} downloaded. Ready to share.`);
  } catch (error) {
    $("export-error").textContent =
      error.message ||
      "The export could not be created. Try a smaller diagram or standard quality.";
    $("export-error").hidden = false;
  } finally {
    exporting = false;
    $("confirm-export").disabled = false;
    updateExportOptions();
    updateDownload();
  }
});

updateStats();
setupManual();
setupLayout();
documents = setupDocuments({
  getCode: () => editor.state.doc.toString(),
  setCode: (code, { resetHistory = true } = {}) => {
    if (resetHistory) {
      editor.setState(createEditorState(code));
      onCodeChanged();
    } else if (editor.state.doc.toString() !== code) {
      replaceCode(code);
    }
    requestRender();
  },
  getTitle: () => $("diagram-title").value,
  setTitle: (title) => {
    $("diagram-title").value = title;
    saveDraft();
  },
  setReadOnly: (busy) => {
    fileOperationBusy = busy;
    editor.dispatch({
      effects: editorEditability.reconfigure([
        EditorState.readOnly.of(busy),
        EditorView.editable.of(!busy),
      ]),
    });
    $("diagram-title").readOnly = busy;
    for (const id of ["import-button", "reset-button", "example-select"])
      $(id).disabled = busy;
    updateStats();
  },
  notify,
});
requestRender();

if (location.protocol !== "file:") {
  window.addEventListener("workspace-session-ending", () => {
    if (saveBrowserBackup()) documents.allowUnload();
  });
  const signOut = $("workspace-sign-out");
  const adminLink = $("admin-panel-link");
  const auditLink = $("audit-panel-link");
  for (const link of [adminLink, auditLink]) {
    link.addEventListener("click", async (event) => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      await themeWrites;
      location.assign(link.href);
    });
  }
  fetch("/api/auth/session", { cache: "no-store" })
    .then((response) => response.ok ? response.json() : null)
    .then((session) => {
      if (!session?.username) return;
      const username = $("workspace-username");
      username.textContent = `Hello, ${session.username}!`;
      username.closest(".app-header").classList.add("signed-in");
      signOut.hidden = false;
      const permissions = session.permissions ?? [];
      adminLink.hidden = session.role !== "admin" &&
        !permissions.includes("addUser") && !permissions.includes("deleteUser");
      auditLink.hidden = !adminLink.hidden || !permissions.includes("viewAudit");
      window.addEventListener("pageshow", (event) => {
        if (event.persisted) location.reload();
      });
    })
    .catch(() => {
      // The Vite preview can run without the local service.
    });
  signOut.addEventListener("click", async () => {
    signOut.disabled = true;
    try {
      const flushed = await documents.flush();
      const backedUp = saveBrowserBackup();
      await themeWrites;
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!response.ok) throw new Error();
      if (flushed || backedUp) documents.allowUnload();
      location.replace("/login");
    } catch {
      notify("Could not sign out. Try again.");
    } finally {
      signOut.disabled = false;
    }
  });
}
