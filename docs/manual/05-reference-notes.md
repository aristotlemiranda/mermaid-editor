## Layout, export, and source preservation

Direction keywords describe a layout, not pixel coordinates. `LR` is useful for a short horizontal process; a long sequence may read better top to bottom. Group related content and shorten labels before trying to solve a crowded graph with colors. Exact spacing, wrapping, and placement can differ between browsers because text measurement differs.

The preview's fit, zoom, and expanded view change only the on-screen view. Downloads include the entire SVG diagram at its own aspect ratio, not a screenshot of the currently visible panel. The grid, editor, and control buttons are excluded. Keep Mermaid source as well as an image: PNG, JPG, and this tool's image-based PDF cannot recover editable node declarations.

| Output | Appropriate use | Relevant limit |
| --- | --- | --- |
| PNG | Documents and presentations requiring crisp labels | Transparency is optional; image dimensions are bounded. |
| JPG | Sharing a compact image with a solid background | Compression can soften thin lines and small text. |
| PDF | A printable diagram on one A4 page | The complete image is scaled to fit; it is not a vector editor or a multipage layout engine. |
| SVG | Scalable vector shapes, text, and diagram styles | No raster-resolution limit; fonts and SVG/HTML support depend on the receiving viewer. Keep Mermaid source for semantic edits. |
| Mermaid source | Keeping an editable diagram definition | Save `.mmd` source using the quick guide; a browser draft is not an archival copy. |

The application limits source to 50,000 characters and configures a 1,000-edge guard. Raster exports are limited to 8,192 pixels on either side and 16 million pixels in total. A quality choice of 2× or 3× cannot exceed those bounds; larger output is scaled down. Invalid, empty, and pending source disables downloads to avoid exporting an older valid preview as if it were the current one.

Select SVG in the download dialog for vector output; the resolution control is disabled because it is unnecessary. A transparent background is available for PNG and SVG. The Preview toolbar's `</>` control opens the complete SVG XML for inspection, copying, and download. The code viewer's download contains exactly the markup shown. This SVG is a rendered artifact, so save the original `.mmd` file when you need to change Mermaid relationships or recover comments and configuration.

## Syntax troubleshooting

| Symptom | Check |
| --- | --- |
| Unknown diagram type | Ensure the first diagram keyword is present, correctly capitalized, and has the beta suffix required by this version. Remove Markdown backticks. |
| Parser points at an arrow | Check the grammar first. A class inheritance arrow, an ER cardinality, and a sequence message are not substitutes for one another. |
| Parser points at a label | Quote the label using the chapter's form; check embedded quotes, braces, pipes, and reserved words. |
| A later line is flagged | Inspect the previous line for an unmatched quote, bracket, brace, parenthesis, or missing terminator. |
| Mind map or tree has the wrong hierarchy | Make indentation consistent and verify which node is the parent. |
| Wrong date or task duration | Match `dateFormat`, check the task's IDs/dependencies, and verify whether the grammar expects a duration or an end date. |
| Chart looks misleading | Check units, totals, domain bounds, list lengths, and the meaning of the axes; rendering valid syntax does not validate the data. |
| Theme selection appears ignored | Look for `config.theme`, `themeVariables`, `classDef`, or diagram-specific styling in the source. |
| Remote icon or image is missing | Use built-in shapes/icons or text. Network resources and external fonts are intentionally blocked. |
| Nothing changes while typing | Enable Live preview or press Render. Pending edits are not exported. |
| Previous diagram remains after an error | Read the error panel and correct the current source. The last valid preview is retained for context, while its download is disabled. |
| Diagram seems too small | Use zoom or expand the preview; simplify a large diagram into several source files if its labels are too dense. |

For a syntax failure, reduce the source to the header and two objects, then add declarations back in small groups. Keep a known valid copy. This distinguishes an unsupported language feature from a missing delimiter introduced later in the document. The complete examples in this manual are starting points; syntax fragments need your own values and matching declarations.

## Version and offline support boundaries

This reference describes the **installed Mermaid 12.3.0**, not every feature on a newer website or an optional plugin. The included engine registers 36 diagram families covered by the chapters, including the four railroad input dialects and the diagnostic `info` type. C4 has five view headers within its family. Aliases are documented beside their canonical headers instead of counted as new diagram families.

The registry also contains an internal error display and a `---` diagnostic for malformed front matter; these are not user diagram languages. The full bundled engine includes ELK locally. Its `flowchart-elk` header and `config.layout: elk` configuration select an alternative flowchart layout, covered in the flowchart chapter, rather than a separate semantic diagram family.

ZenUML is not installed or registered. Neither is an external icon-pack loader or a custom diagram plugin. Agentflow and architecture pictures are diagrams; they do not execute an AI agent, call a connector, provision infrastructure, or load data from a service. Online examples that require those integrations must be rewritten using the supported local syntax.

The document's content security policy blocks remote connections, images, and fonts. The manual text, search index, code examples, and Markdown download are included in the built HTML file. The file workspace uses only the same-origin service on your computer to manage `data/drafts` and `data/saved`; it does not contact an external server. That feature requires `npm run start`. The standalone HTML still renders diagrams and provides this manual and exports without a service. Browser backups are separate from disk files; keep important saved source files yourself.

The source chapters were authored against the bundled detector, grammar, renderer, and configuration definitions, with optional upstream citations for background. No chapter depends on visiting those references. When the Mermaid dependency changes, revalidate the examples and update this reference before assuming that beta syntax or configuration is compatible.
