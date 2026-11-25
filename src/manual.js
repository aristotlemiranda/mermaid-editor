import { marked } from "marked";
import manualSource from "../docs/mermaid-diagram-guide.md?raw";
import { downloadBlob } from "./export.js";

export function setupManual() {
  const dialog = document.getElementById("manual-dialog");
  const content = document.getElementById("manual-content");
  const navigation = document.getElementById("manual-contents");
  const search = document.getElementById("manual-search");
  const status = document.getElementById("manual-status");
  const sections = [];
  const parsed = document.createElement("div");
  // Only the bundled, authored manual is parsed; editor input never enters this path.
  parsed.innerHTML = marked.parse(manualSource, { async: false });
  let section = document.createElement("div");
  section.className = "manual-introduction";
  content.append(section);

  for (const node of [...parsed.childNodes]) {
    if (node.nodeName === "H2") {
      section = document.createElement("section");
      section.className = "manual-section";
      const slug = node.textContent
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      node.id = `manual-${slug}`;
      const link = document.createElement("a");
      link.href = `#${node.id}`;
      link.textContent = node.textContent;
      link.addEventListener("click", (event) => {
        event.preventDefault();
        node.scrollIntoView({ block: "start" });
      });
      navigation.append(link);
      content.append(section);
      sections.push({ section, link, title: node.textContent.toLowerCase() });
    }
    section.append(node);
  }

  // References remain readable text; guide navigation never opens an online page.
  for (const link of content.querySelectorAll("a[href]")) {
    const href = link.getAttribute("href");
    if (!href.startsWith("#"))
      link.replaceWith(
        document.createTextNode(`${link.textContent} (${href})`),
      );
  }

  for (const code of content.querySelectorAll("pre > code.language-mermaid")) {
    const pre = code.parentElement;
    pre.classList.add("manual-code-block");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "manual-copy";
    button.textContent = "Copy example";
    button.addEventListener("click", async () => {
      try {
        if (!navigator.clipboard?.writeText)
          throw new Error("Clipboard unavailable");
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = "Copied";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent = "Selected · Ctrl/⌘ C";
      }
      setTimeout(() => {
        button.textContent = "Copy example";
      }, 2500);
    });
    pre.append(button);
  }

  const filter = () => {
    const query = search.value.trim().toLowerCase();
    const titleMatches =
      query && sections.some((entry) => entry.title.includes(query));
    let visible = 0;
    for (const entry of sections) {
      const matches =
        !query ||
        (titleMatches
          ? entry.title.includes(query)
          : entry.section.textContent.toLowerCase().includes(query));
      entry.section.hidden = !matches;
      entry.link.hidden = !matches;
      if (matches) visible++;
    }
    content.querySelector(".manual-introduction").hidden = Boolean(query);
    document.getElementById("manual-no-results").hidden = visible !== 0;
    status.textContent = query
      ? `${visible} matching section${visible === 1 ? "" : "s"}`
      : `${sections.length} sections · Mermaid 12.3.0 · fully offline`;
    content.scrollTop = 0;
  };
  search.addEventListener("input", filter);
  filter();

  document.getElementById("manual-download").addEventListener("click", () => {
    downloadBlob(
      new Blob([manualSource], { type: "text/markdown;charset=utf-8" }),
      "mermaid-diagram-guide.md",
    );
  });
  document
    .getElementById("manual-button")
    .addEventListener("click", () => dialog.showModal());
}
