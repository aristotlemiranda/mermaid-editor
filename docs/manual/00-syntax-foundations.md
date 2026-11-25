# Mermaid Syntax Reference

An offline reference for the Mermaid **12.3.0** engine bundled with Mermaid Code2Graph. It explains the diagram languages themselves: declarations, keywords, shapes, connections, attributes, configuration, and complete examples. Every chapter contains the syntax locally; following a website is unnecessary. Source links are optional author references and are never fetched by the application.

The six items in the editor's starter selector are examples, not the complete list of supported languages. The editor accepts the other diagram headers documented here as well. Experimental `-beta` headers are version-sensitive; use the exact spelling shown for this bundled engine.

## Reading and writing Mermaid source

A Mermaid document normally describes **one diagram**. Its first diagram keyword selects a grammar. `classDiagram` relationships, `sequenceDiagram` messages, and `flowchart` edges have different meanings and cannot be mixed just because they use similar arrows. Replace the whole source when changing diagram families.

Paste the contents of a complete Mermaid example, including any opening YAML front matter. Do not paste the surrounding triple backticks, the word `mermaid` from a Markdown fence, or this manual's explanatory text. Blocks labeled `text` show syntax patterns and may require your own identifiers; they are not promised to be complete diagrams.

```mermaid
flowchart LR
    source[Write the source] --> check{Syntax valid?}
    check -->|Yes| image[Render the diagram]
    check -->|No| source
```

Read this as four distinct operations: select the flowchart language and direction; declare a rectangle with ID `source`; connect it to a diamond with ID `check`; branch using edge labels. IDs are references, while text inside brackets is what the reader sees. Reusing an ID points to the same node. Reusing only a label does not guarantee that two declarations represent the same node.

| Syntax concept | Meaning | Practical rule |
| --- | --- | --- |
| Header | Selects the language | Preserve capitalization and any required `-beta` suffix. |
| Identifier / alias | Names an object for later references | Prefer simple unique names such as `api`, `order`, or `step1`. |
| Label | Supplies visible text | Quote punctuation-heavy labels using the quoting form that the chapter defines. |
| Declaration | Creates a node, actor, rule, task, axis, or other object | Declare referenced objects before connecting them when the grammar requires it. |
| Relationship / edge | Describes a connection | Arrow meaning depends on the selected diagram language. |
| Group / section / boundary | Organizes objects | A visual group is not automatically a transaction, process, or database constraint. |
| Configuration | Changes renderer options | YAML uses indentation; a config namespace is not a diagram keyword. |

Most chapters use `%%` for a whole-line comment. Do not use JavaScript `//` comments unless a specific grammar supports them. Grammar diagrams also have language-specific comment rules; see their chapters. Punctuation is significant: braces may enclose a state, boundary, shape, or metadata object depending on the language. End every opened block using that language's matching brace or `end` statement.

Indentation improves ordinary flowcharts but is structural in mind maps, tree views, and other hierarchical languages. Use spaces consistently. A tab may display differently from the spaces around it. For data-based diagrams, supply the values yourself; the renderer does not obtain measurements or infer missing facts.

## Diagram header index

Choose a language by the structure you want to express. This table also provides exact starting keywords for the chapters that follow.

| Family | Starting keyword | Expresses |
| --- | --- | --- |
| Flowchart | `flowchart TD` or `graph LR` | Nodes, decisions, and directed connections |
| Flowchart with ELK layout | `flowchart-elk LR` | The same flowchart syntax with a different local layout algorithm |
| Sequence | `sequenceDiagram` | Ordered messages between participants |
| Class | `classDiagram` | Classes, members, and structural relationships |
| State | `stateDiagram-v2` | States and transitions |
| Entity relationship | `erDiagram` | Entities, attributes, and cardinalities |
| Requirement | `requirementDiagram` | Requirements, elements, and traceability |
| Swimlane | `swimlane-beta` | Activities organized by responsibility |
| Agentflow | `agentflow-beta` | Agent workflow nodes and connections |
| Use case | `usecase-beta` | Actors, use cases, and system boundaries |
| User journey | `journey` | Activities, participants, and satisfaction scores |
| Gantt | `gantt` | Tasks, dates, durations, and dependencies |
| Pie / donut | `pie` | Contributions to a total |
| Quadrant | `quadrantChart` | Points placed on two normalized dimensions |
| XY | `xychart` or `xychart-beta` | Bar and line series on axes |
| Git graph | `gitGraph` | Commits, branches, merges, and related history |
| Timeline | `timeline` | Events grouped by time or period |
| Mind map | `mindmap` | An indented idea hierarchy |
| Kanban | `kanban` | Columns, cards, and card metadata |
| Treemap | `treemap` | Hierarchical quantities shown as areas |
| C4 | `C4Context`, `C4Container`, `C4Component`, `C4Dynamic`, `C4Deployment` | Five views of a software system |
| Architecture | `architecture-beta` | Services, groups, ports, and connections |
| Block | `block` or `block-beta` | Explicitly arranged blocks and spaces |
| Packet | `packet` or `packet-beta` | Labeled fields across bit positions |
| Radar | `radar-beta` | Multiple series across radial axes |
| Sankey | `sankey` or `sankey-beta` | Weighted flows between sources and targets |
| Tree view | `treeView-beta` | An indented tree with optional metadata |
| Event modeling | `eventmodeling` | Events and related modeling objects |
| Ishikawa | `ishikawa` or `ishikawa-beta` | Causes and subcauses of an effect |
| Venn | `venn-beta` | Sets and their intersections |
| Wardley | `wardley-beta` | Components, evolution, visibility, and dependencies |
| Cynefin | `cynefin-beta` | Items organized by decision-making domain |
| Railroad expressions | `railroad-beta` | A grammar using explicit combinator functions |
| Railroad EBNF | `railroad-ebnf-beta` | Grammar rules using EBNF notation |
| Railroad ABNF | `railroad-abnf-beta` | Grammar rules using ABNF notation |
| Railroad PEG | `railroad-peg-beta` | Grammar rules using PEG notation |
| Engine information | `info` | A diagnostic version display |

## Shared configuration, labels, and accessibility

YAML front matter comes **before** the diagram keyword, between two unindented `---` lines. Configuration sits under `config:`. Use spaces for YAML nesting. A `title:` beside `config:` describes the document; it is different from the editable file title in the application toolbar. A diagram's own `title` statement is another supported form only in languages that define one.

```mermaid
---
title: Local review workflow
config:
  theme: base
  themeVariables:
    primaryColor: '#edf5ff'
    primaryTextColor: '#244260'
    primaryBorderColor: '#7194ba'
    lineColor: '#7194ba'
---
flowchart TD
    accTitle: A local review process
    accDescr: A draft is reviewed and then marked ready.
    draft[Draft] --> review[Review]
    review --> ready[Ready]
```

`themeVariables` customize the `base` theme. Values such as hex colors should be quoted in YAML because `#` otherwise begins a YAML comment. Use a diagram-specific namespace for its own options: for example, `config.gantt` belongs to a Gantt diagram and does not define class members or flowchart edges. Not every configuration option applies to every renderer.

The toolbar theme initializes each render. Explicit source configuration can override supported display options, so a theme specified in the code may take precedence over a toolbar selection. Security-related settings remain controlled by the application. This manual's diagram-specific tables name supported syntax and useful options; they do not promise that arbitrary configuration keys have an effect.

For visible text, use the label grammar in the relevant chapter. Flowchart quotation such as `A["A label (with punctuation)"]` is not the same as an ER attribute or an unquoted Gantt task description. Mermaid is case-sensitive in many keywords and identifiers. Use conservative IDs, then put natural language in labels.

SVG text labels are the application's default. Do not depend on HTML tags, JavaScript callbacks, remote images, web fonts, or icon packs loaded from a URL. Prefer line wrapping, short labels, and system fonts. `accTitle:` and `accDescr:` add accessible SVG metadata in diagram languages that support them; they are not a universal replacement for visible diagram labels. Exported raster images and image-based PDFs do not retain that SVG accessibility structure, so provide a written explanation alongside them when needed.

