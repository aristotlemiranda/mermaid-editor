import { jsPDF } from "jspdf";
import { productName } from "../shared/product.js";

export function safeFilename(value) {
  return (
    value
      .trim()
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
      .replace(/\.(png|jpe?g|pdf|svg|mmd)$/i, "")
      .replace(/[. ]+$/, "")
      .slice(0, 90) || "my-diagram"
  );
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function serializeDiagram(
  svg,
  { transparent = true, background = "#ffffff" } = {},
) {
  const clone = svg.cloneNode(true);
  const viewBox = svg.viewBox.baseVal;
  const padding = 24;
  const width = viewBox.width + padding * 2;
  const height = viewBox.height + padding * 2;
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new Error(
      "This diagram has no exportable dimensions. Try rendering it again.",
    );
  }
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute(
    "viewBox",
    `${viewBox.x - padding} ${viewBox.y - padding} ${width} ${height}`,
  );
  clone.setAttribute("width", width);
  clone.setAttribute("height", height);
  clone.style.maxWidth = "none";
  clone.style.width = `${width}px`;
  clone.style.height = `${height}px`;
  clone.style.backgroundColor = "transparent";
  if (!transparent) {
    const rectangle = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "rect",
    );
    rectangle.setAttribute("x", viewBox.x - padding);
    rectangle.setAttribute("y", viewBox.y - padding);
    rectangle.setAttribute("width", width);
    rectangle.setAttribute("height", height);
    rectangle.style.fill = background;
    rectangle.style.stroke = "none";
    clone.insertBefore(rectangle, clone.firstChild);
  }
  // Serializing the DOM preserves XML escaping in text, unlike the raw render string.
  return {
    source: `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`,
    width,
    height,
  };
}

export async function exportDiagram(
  svg,
  { format, scale, transparent, filename, title, background = "#ffffff" },
) {
  await document.fonts.ready;
  const { source, width, height } = serializeDiagram(svg, {
    transparent: format !== "svg" || transparent,
    background,
  });
  const svgBlob = new Blob([source], {
    type: "image/svg+xml;charset=utf-8",
  });
  if (format === "svg") {
    downloadBlob(svgBlob, `${safeFilename(filename)}.svg`);
    return;
  }
  const url = URL.createObjectURL(svgBlob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    // Bound both total pixels and each edge to avoid browser canvas allocation failures.
    const effectiveScale = Math.min(
      scale,
      8192 / width,
      8192 / height,
      Math.sqrt(16_000_000 / (width * height)),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * effectiveScale));
    canvas.height = Math.max(1, Math.round(height * effectiveScale));
    const context = canvas.getContext("2d");
    if (!context)
      throw new Error(
        "Your browser could not create an image canvas. Try a smaller diagram.",
      );
    if (!(transparent && format === "png")) {
      context.fillStyle = background;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    if (format === "pdf") {
      const pdf = new jsPDF({
        orientation: width > height ? "landscape" : "portrait",
        unit: "pt",
        format: "a4",
        compress: true,
      });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const ratio = Math.min(
        (pageWidth - 48) / width,
        (pageHeight - 48) / height,
      );
      const printWidth = width * ratio;
      const printHeight = height * ratio;
      pdf.setProperties({
        title: title || filename,
        creator: productName,
      });
      pdf.addImage(
        canvas,
        "PNG",
        (pageWidth - printWidth) / 2,
        (pageHeight - printHeight) / 2,
        printWidth,
        printHeight,
      );
      downloadBlob(pdf.output("blob"), `${safeFilename(filename)}.pdf`);
    } else {
      const blob = await new Promise((resolve) =>
        canvas.toBlob(
          resolve,
          format === "jpg" ? "image/jpeg" : "image/png",
          0.95,
        ),
      );
      if (!blob)
        throw new Error(
          "The image could not be created. Try standard quality or a smaller diagram.",
        );
      downloadBlob(blob, `${safeFilename(filename)}.${format}`);
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}
