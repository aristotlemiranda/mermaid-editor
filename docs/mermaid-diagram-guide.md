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

## Flowchart

### Purpose and when to choose it

Choose a flowchart for a procedure, decision tree, dependency map, or a compact explanation of how work moves between stages. Begin by naming the question the reader should answer: “What happens after validation fails?” leads to a more useful diagram than trying to draw an entire application.

### First line and syntax explained

Start with `flowchart TD`. `graph TD` is an accepted alias. `TD` and `TB` mean top to bottom; `LR` means left to right, `RL` right to left, and `BT` bottom to top. These choose the overall reading direction, not exact coordinates.

In `validate[Check source]`, `validate` is the reusable identifier and `Check source` is its visible label. Refer to `validate` in later edges rather than repeating the label. Quote labels containing punctuation: `validate["Check source (local)"]`. Comments begin with `%%`.

| Node form | Shape | Useful convention |
| --- | --- | --- |
| `A[Task]` | Rectangle | An action |
| `A(Retry)` | Rounded rectangle | A stage |
| `A([Ready])` | Stadium | Start or finish |
| `A{Valid?}` | Diamond | A decision |
| `A[(Store)]` | Cylinder | Stored data |
| `A[[Routine]]` | Subroutine | A separately described operation |
| `A((Marker))` | Circle | A connector |

### Expanded shape syntax and IDs

The expanded declaration is `nodeId@{ shape: shapeId, label: "Visible text" }`. For example, `check@{ shape: diam, label: "Checks pass?" }` creates a diamond without relying on bracket shape syntax. `label` is optional; the identifier is the default label. Keep `@{` together.

The following are public `shortName` IDs verified in the installed `shapesDefs` registry. Use an ID exactly as written in `shape:`; the category is explanatory, not another keyword. The familiar bracket forms above remain valid.

| Category | Shape IDs and the outline they select |
| --- | --- |
| Basic activities | `rect` rectangle; `rounded` rounded rectangle; `fr-rect` framed subprocess |
| Process variants | `lin-rect` lined rectangle; `div-rect` divided rectangle; `st-rect` stacked rectangles; `tag-rect` tagged rectangle |
| Starts and stops | `stadium` pill; `circle` circle; `dbl-circ` double circle; `sm-circ` small start; `fr-circ` framed stop |
| Decisions and preparation | `diam` diamond; `hex` hexagon; `fork` fork/join bar |
| Input and manual work | `lean-r` right-leaning parallelogram; `lean-l` left-leaning parallelogram; `sl-rect` sloped manual input; `trap-t` top-wide trapezoid; `trap-b` bottom-wide trapezoid |
| Documents | `doc` document; `docs` stacked documents; `lin-doc` lined document; `tag-doc` tagged document; `flag` paper tape |
| Storage | `cyl` cylinder; `h-cyl` horizontal cylinder; `lin-cyl` lined cylinder; `datastore` data store; `bow-rect` stored-data outline; `win-pane` internal-storage window |
| Files and objects | `folder` folder; `bucket` bucket; `notch-rect` card; `flip-tri` manual file |
| Windows and people | `console` terminal window; `browser` browser window; `person` person |
| Processing symbols | `hourglass` collate; `tri` extract; `notch-pent` loop limit; `delay` delay; `curv-trap` display |
| Junction and summary | `f-circ` filled junction; `cross-circ` crossed circle |
| Annotations | `brace` left brace; `brace-r` right brace; `braces` paired braces; `text` text without an enclosing process box |
| Other built-in outlines | `bolt` lightning bolt; `bang` burst; `cloud` cloud; `odd` asymmetric outline |

Selected accepted aliases are `process` → `rect`, `event` → `rounded`, `terminal` → `stadium`, `subprocess` → `fr-rect`, `database` → `cyl`, `decision` → `diam`, and `document` → `doc`. Prefer the short IDs when building a reusable syntax library. This list intentionally uses shapes that do not need image files or registered icon packs.

### Complete example

```mermaid
flowchart TD
    start([Open draft]) --> inspect[Check diagram source]
    subgraph review [Local review]
        inspect --> valid{Syntax valid?}
        valid -->|No| edit[Correct the source]
        edit --> inspect
    end
    valid -->|Yes| preview[Inspect the preview]
    preview --> save([Save source])
    preview -.-> note[Keep an editable copy]
    classDef finish fill:#e7f5e9,stroke:#387645,color:#173a20
    class save finish
```

The group is a review boundary, the loop describes correction, and the dotted connection attaches advice.

### Options, relationships, and styling

| Edge form | Appearance or use |
| --- | --- |
| `A --> B` | Directed connection |
| `A --- B` | Connection without an arrowhead |
| `A -->\|Yes\| B` | Labelled directed connection |
| `A -.-> B` | Dotted directed connection |
| `A ==> B` | Thick directed connection |
| `A <--> B` | Arrowheads at both ends |
| `A -- Yes --> B` | Alternative label placement |
| `A -. optional .-> B` | Labelled dotted arrow |
| `A == priority ==> B` | Labelled thick arrow |
| `A --o B` / `A --x B` | Circle / cross endpoint |
| `A o--o B` / `A x--x B` | Matching markers at both ends |
| `A ~~~ B` | Invisible layout connection |
| `A ----> B` | Greater minimum rank separation |
| `A --> B --> C` | Chain of connections |
| `A & B --> C` | Both sources connect to the target |

`subgraph id [Label]` opens a group and `end` closes it. A group's `direction LR` may be affected by connections to nodes outside that group. For predictable editing, declare each node once and put cross-group connections after the groups.

`classDef warning fill:#fff1d6,stroke:#8c6200` defines reusable styling; `class inspect warning` applies it. `style inspect stroke-width:3px` changes one node.

| Declaration or option | Syntax fragment |
| --- | --- |
| Reusable class | `classDef warning fill:#fff1d6,stroke:#8c6200,color:#302000` |
| Apply to several nodes | `class inspect,edit warning` |
| Apply at declaration | `inspect[Check source]:::warning` |
| Style one node | `style inspect stroke:#8c6200,stroke-width:3px` |
| Style first edge | `linkStyle 0 stroke:#8c6200,stroke-width:3px` |
| Style several edges | `linkStyle 0,2 stroke:#8c6200` |
| Style all edges | `linkStyle default stroke:#596579` |
| Give an edge an ID | `inspect checkPath@--> valid` |
| Set an identified edge's curve | `checkPath@{ curve: linear }` |

`linkStyle` indices begin at zero and follow edge declaration order. A chain creates more than one edge. An explicit edge ID stays readable when earlier connections are added. CSS properties in these declarations are comma-separated.

Group and direction fragment:

```text
subgraph input [Input checks]
    direction TB
    parse[Parse source]
    validate[Validate syntax]
    parse --> validate
end
validate --> preview
```

### Common mistakes

Do not use lowercase `end` as an unquoted node identifier or label where it can be read as a block terminator; choose `finished` or quote `"End"`. Keep spaces around arrows: tightly written connections involving an identifier beginning with `o` or `x` can accidentally select a circle or cross endpoint. Balance every shape delimiter and close every subgraph. Reusing one identifier means one node, even if it is written twice with different text.

### Limitations in this offline app

Layout is automatic; moving a statement is not a promise of pixel placement. Split a crowded map into related diagrams. HTML labels, callback-driven buttons, downloaded images, and remote icon packs are outside this app's authoring workflow. Plain labels and built-in shapes work without a connection. Source length and edge limits still apply.

Optional author reference: [Mermaid flowchart syntax](https://mermaid.js.org/syntax/flowchart.html). The bundled detector also accepts `graph` and selects the flowchart v2 renderer.

### ELK layout syntax

The bundled full engine includes the ELK layout algorithm locally. To select it with a dedicated header, use `flowchart-elk` and a direction. The node, shape, class, and edge syntax is the same flowchart language; ELK changes the automatic arrangement, not the meaning of the arrows.

```mermaid
flowchart-elk LR
    input[Input] --> validate{Valid?}
    validate -->|Yes| save[Save]
    validate -->|No| revise[Revise]
    revise --> input
```

Another form is YAML `config: { layout: elk }` before a normal `flowchart` header. Use that when you want the language header to remain unchanged. Do not add a CDN script, icon pack, or worker URL: this application's ELK code is already bundled. The algorithm can arrange a dense graph differently from the default layout, so review the resulting ordering rather than relying on exact node coordinates.

## Sequence diagram

### Purpose and when to choose it

Choose a sequence diagram to explain messages between people, components, or services in order. It is particularly useful for distinguishing “request accepted” from “work finished,” or showing the response on an unsuccessful path.

### First line and syntax explained

Start with `sequenceDiagram`, without a direction suffix. Declare participants in the desired horizontal order. `actor Reader` draws a person, while `participant Desk as Local desk` gives the short identifier `Desk` a readable label. The message structure is `Sender->>Receiver: Message text`. The colon introduces text, not another participant.

### Complete example

```mermaid
sequenceDiagram
    autonumber
    actor Reader
    participant Desk as Lending desk
    participant Register as Loan register
    Reader->>Desk: Request an extension
    activate Desk
    Desk->>Register: Check current loan
    Register-->>Desk: Loan and waiting-list status
    alt No waiting reader
        Desk->>Register: Record revised due date
        Register-->>Desk: Revision recorded
        Desk-->>Reader: Confirm new due date
    else Another reader is waiting
        Desk-->>Reader: Keep the current due date
    end
    Note over Desk,Register: A response follows the recorded decision
    deactivate Desk
```

Only one alternative is taken for a request. The register is a documented participant, not a database connection.

### Options, relationships, and styling

| Message operator | Rendered convention |
| --- | --- |
| `->>` | Solid line with an arrowhead; commonly a request |
| `-->>` | Dashed line with an arrowhead; commonly a response |
| `->` / `-->` | Solid / dashed line without an arrowhead |
| `-)` / `--)` | Solid / dashed open arrow, useful for asynchronous messages |
| `-x` / `--x` | Solid / dashed connection ending in a cross |
| `<<->>` / `<<-->>` | Solid / dashed bidirectional arrowheads |

The installed lexer also recognizes half-arrow forms. These fragments show the exact punctuation; adding a second dash gives the dashed variant, for example `--|\` or `/|--`:

```text
A-|\B: Top half arrowhead
A-|/B: Bottom half arrowhead
A/|-B: Reverse top half arrowhead
A\|-B: Reverse bottom half arrowhead
A-\\B: Top stick half arrowhead
A-//B: Bottom stick half arrowhead
A//-B: Reverse top stick half arrowhead
A\\-B: Reverse bottom stick half arrowhead
```

`A->>()B: Message` attaches the receiving end centrally; `A()->>B: Message` attaches the sending end centrally. `A()->>()B: Message` uses both. These are connection decorations, not activation markers.

`activate Desk` begins an execution bar and `deactivate Desk` ends it. The shorter forms `Reader->>+Desk` and `Desk-->>-Reader` can activate and deactivate; explicit statements are easier to audit while learning.

Use `alt condition`, `else other condition`, `end` for alternatives; `opt condition` for an optional interaction; `loop explanation` for repetition; and `par activity`, `and other activity`, `end` for parallel sections. Each opens its own block. `Note right of Desk: ...` annotates one participant; `Note over Desk,Register: ...` spans two. `autonumber` helps a reviewer refer to individual messages. Prefer the app theme for consistent styling; sequence diagrams do not use flowchart `classDef` node styling.

### Control constructs and declarations

| Construct | Opening and separator keywords | Closing keyword |
| --- | --- | --- |
| Repetition | `loop condition` | `end` |
| Conditional alternatives | `alt condition`, then `else condition` | `end` |
| Optional interaction | `opt condition` | `end` |
| Parallel interactions | `par branch`, then `and branch` | `end` |
| Critical region with alternatives | `critical action`, then zero or more `option condition` | `end` |
| Interrupting scenario | `break condition` | `end` |
| Background region | `rect rgb(235, 240, 250)` | `end` |
| Participant grouping | `box transparent Group name` followed by participant declarations | `end` |

Control-fragment punctuation and nesting:

```text
loop Each selected record
    Desk->>Register: Check record
end
opt Reader requested a receipt
    Desk-->>Reader: Return receipt
end
par Prepare slip
    Desk->>Desk: Format due date
and Record activity
    Desk->>Register: Append activity
end
critical Record the change
    Desk->>Register: Save revision
option Record is locked
    Desk-->>Reader: Ask for another attempt
end
break Reader cancels
    Desk-->>Reader: Close this request
end
```

`autonumber 10 5` starts at 10 and increments by 5; `autonumber off` stops numbering. `create participant Ticket` must precede a message whose recipient is `Ticket`. `destroy Ticket` must precede the relevant message involving it. `Note left of Desk: Text`, `Note right of Desk: Text`, and `Note over Desk,Register: Text` use a colon before their text.

### Common mistakes

Balance activation bars across the whole written diagram, rather than deactivating the same participant in every alternative. Close nested blocks from the inside out. Use an identifier in messages, not its display alias. Avoid a bare `end` inside text; `(end)` or another word avoids confusion with the block delimiter.

### Limitations in this offline app

There is no playback, timing capture, API inspection, or live participant connection. Long messages widen the diagram and many participants shrink the text in a one-page export. Show one scenario per diagram when the success, timeout, and recovery stories need different explanations. Link menus and callback interactions are not a substitute for text in an offline exported image.

Optional author reference: [Mermaid sequence diagram syntax](https://mermaid.js.org/syntax/sequenceDiagram.html). Message and block tokens were also checked against the bundled sequence parser.

## Class diagram

### Purpose and when to choose it

Choose a class diagram for a software or domain model: types, members, interfaces, and their structural relationships. It answers “What depends on this interface?” or “What belongs to this aggregate?” It is less suitable for showing an actual method call order; use a sequence diagram for that.

### First line and syntax explained

Start with `classDiagram`; add `direction LR` on a later line if useful. A `class Loan { ... }` block contains attributes and operations. Parentheses distinguish an operation: `+extend(days) bool` is a public operation with a return type, while `-Date dueDate` is a private attribute. The return type follows `)` with a space.

Older material distinguishes legacy class rendering from “v2.” This installed build accepts both `classDiagram` and `classDiagram-v2` in one parser, and routes class diagrams to its v2 module. Changing the header is not a way to select a separately bundled historical renderer. Use `classDiagram` for new source.

### Complete example

```mermaid
classDiagram
    direction LR
    class Loan {
        +String reference
        -Date dueDate
        +extend(days) bool
    }
    class LoanItem {
        +String copyCode
        +markReturned() void
    }
    class Reminder {
        <<interface>>
        +send(reference) bool
    }
    class DeskReminder {
        +send(reference) bool
    }
    Loan "1" *-- "1..*" LoanItem : contains
    Loan ..> Reminder : uses
    Reminder <|.. DeskReminder
    note for Loan "One lending transaction"
    style Loan fill:#edf2ff,stroke:#4963a6
```

Composition places the diamond beside the whole, `Loan`. The realization triangle points to `Reminder`, the interface implemented by `DeskReminder`. Neither connector is an execution arrow.

### Options, relationships, and styling

| Relationship | Meaning to communicate |
| --- | --- |
| `Base <\|-- Child` | Inheritance; triangle points to the general type |
| `Whole *-- Part` | Composition; part belongs to the whole's lifecycle |
| `Group o-- Member` | Aggregation; weaker whole/member relationship |
| `A --> B` | Directed association |
| `A -- B` | Association without navigation direction |
| `A ..> B` | Dependency |
| `Interface <\|.. Implementation` | Realization of an interface |

Quoted cardinalities such as `"0..1"`, `"1"`, `"*"`, and `"1..*"` sit next to their associated endpoint. Read both ends aloud to catch reversed multiplicities. A label after `:` describes the relationship.

Member visibility prefixes are `+` public, `-` private, `#` protected, and `~` package/internal. `List~LoanItem~` expresses a generic type without HTML angle brackets. A stereotype such as `<<interface>>` describes the role of a class. Use `note for Loan "..."` for assumptions and `style Loan ...` or reusable `classDef` declarations for visual emphasis.

### Members, multiplicities, namespaces, and style declarations

| Member fragment | Meaning |
| --- | --- |
| `+String reference` | Public attribute |
| `-Date dueDate` | Private attribute |
| `#validate() bool` | Protected operation |
| `~recalculate() int` | Package/internal operation |
| `+send(reference) bool*` | Abstract operation, rendered in italics |
| `+create() Loan$` | Static operation, rendered underlined |
| `+int activeCount$` | Static attribute |
| `+List~LoanItem~ items` | Generic attribute |
| `Loan : +extend(days) bool` | Add a member outside its class block |
| `<<enumeration>>` inside a class | Stereotype/annotation |

Use quoted multiplicities at endpoints: `Shelf "1" --> "0..*" Copy : stores`. Common values are `"1"` exactly one, `"0..1"` optional single, `"*"` or `"0..*"` any count, and `"1..*"` one or more. Numeric ranges such as `"2..5"` are displayed labels; Mermaid does not enforce them.

Namespace and styling fragment:

```text
namespace Lending["Lending domain"] {
    class Loan
    class LoanItem
}
namespace Messaging {
    class Reminder
}
Loan --> Reminder : requests
classDef important fill:#edf2ff,stroke:#4963a6,stroke-width:2px
cssClass "Loan,LoanItem" important
style Reminder stroke:#6f488e
```

Nested namespace blocks and dotted namespace names such as `namespace Library.Lending` are supported. Classes still have their own diagram-wide IDs; a namespace does not create a second `Loan` class with independent identity. Apply a style class using `cssClass "Loan" important` or `class Loan:::important`; the flowchart statement `class Loan important` is not the class-diagram attachment form. Define `classDef default ...` to set baseline class styling.

### Common mistakes

Use a stable class identifier and an optional display label, rather than putting spaces into every reference. Put operations inside braces or use the separate `Loan : +extend(days) bool` member syntax. A member without `()` is rendered as an attribute. Generic types use tildes; comma-containing generic parameter lists have parser limitations. A line ending in a triangle is inheritance or realization, not a general “uses” connection. Do not imply composition solely to make a thicker-looking relationship.

### Limitations in this offline app

The model is documentation: Mermaid Code2Graph does not inspect code, validate types, enforce visibility, or generate source. Relationship meanings and multiplicities remain the author's responsibility. Strict security prevents class callbacks from becoming application controls, and no external stylesheet is required by these examples.

Optional author reference: [Mermaid class diagram syntax](https://mermaid.js.org/syntax/classDiagram.html). Compatibility wording follows the installed `classDiagram-v2` grammar and core detector.

## State diagram

### Purpose and when to choose it

Choose a state diagram for the lifecycle of one thing: a document, booking, connection, or job. Name states as conditions that persist, and label transitions with the event or condition that permits a change. “Under review” is a state; “send review request” is usually an action. Before drawing, decide whose state you are describing, so that user actions and document status do not become mixed into one list.

### First line and syntax explained

Use `stateDiagram-v2`. `stateDiagram` is also accepted; although older documentation describes it as the old renderer, this installed build routes both spellings through the state v2 module. `[*]` is an initial marker when it is the source and a final marker when it is the destination. Write `Draft --> Review: submit` for a transition, and `state "Working copy" as Editing` to separate a display name from its identifier.

### Complete example

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Editing
    state "Working copy" as Editing {
        [*] --> Draft
        Draft --> Review: submit
        Review --> Draft: request changes
        Review --> [*]: approve
    }
    Editing --> Published: publish approved copy
    Published --> Archived: retention expires
    Archived --> [*]
    note right of Published: Readers see the released revision
    classDef released fill:#e7f5e9,stroke:#387645,color:#173a20
    class Published released
```

The inner final marker completes the working-copy lifecycle. The outer publication transition is explicitly labelled with its own event. Do not infer that reaching a marker calls a service or runs a publication action.

### Options, relationships, and styling

| Form | Use |
| --- | --- |
| `A --> B: event` | Transition with an explanatory label |
| `State: description` | Description within a state |
| `state Group { ... }` | Composite state with an internal lifecycle |
| `state Pick <<choice>>` | Choice pseudostate |
| `state Split <<fork>>` | Fork marker |
| `state Together <<join>>` | Join marker |

Choices should have labelled outgoing conditions. Forks and joins can clarify concurrent work, but require the author to explain the synchronization rule. Within a composite state, `--` separates concurrent regions; it is not the same statement as a transition arrow. `direction LR` changes the reading direction, and notes can sit to the left or right of a state.

The sample uses `classDef` and `class` to mark a released state. Use styling to reinforce a named status rather than defining status only through colour.

### Composite, choice, fork/join, and concurrency fragments

Composite states use braces and can have their own initial and final markers:

```text
state "Editorial work" as Editorial {
    [*] --> Writing
    Writing --> Checking: submit
    Checking --> [*]: accept
}
```

A choice has one incoming transition and labelled alternatives. A fork fans out; a join gathers the paths:

```text
state Route <<choice>>
Submitted --> Route
Route --> Accepted: complete
Route --> Returned: details missing

state Split <<fork>>
state Gather <<join>>
Accepted --> Split
Split --> PrepareText
Split --> PrepareImage
PrepareText --> Gather
PrepareImage --> Gather
Gather --> Ready
```

Concurrent regions are separated by a standalone `--` inside a composite state. Each region can have its own start:

```text
state Preparing {
    [*] --> TextPending
    TextPending --> TextReady: text approved
    --
    [*] --> ImagePending
    ImagePending --> ImageReady: image approved
}
```

For styles, `classDef released fill:#e7f5e9,stroke:#387645` declares a class; `class Published,Archived released` attaches it; `Published:::released --> Archived` is shorthand. `note right of Published` opens a multiline note closed with `end note`. Styling ordinary top-level states is the most portable choice; do not rely on styling the `[*]` markers or composite internals. Transitions between internals of separate composite states are not supported as a general cross-boundary shortcut.

### Common mistakes

Close a composite state with `}`, not `end`. Use the state identifier in arrows, not its quoted label. State identifiers are shared across the diagram; repeating `Waiting` in two groups can create unintended ambiguity, so use `PaymentWaiting` and `ReviewWaiting` with readable labels. Check every exit and final marker against the lifecycle you intended.

### Limitations in this offline app

This is a rendered model, not an executable state machine. Mermaid Code2Graph does not check guard expressions, unreachable states, conflicting transitions, or transaction rules. Composite and concurrent diagrams become dense quickly; separate an overview from a detailed subsystem lifecycle. The app's SVG text setting favours plain labels over HTML formatting.

Optional author reference: [Mermaid state diagram syntax](https://mermaid.js.org/syntax/stateDiagram.html). Header compatibility was checked in the installed state detector and grammar.

## Entity relationship diagram

### Purpose and when to choose it

Choose an ER diagram for a data model: entities, their attributes, and how many records may relate. Establish whether the model is conceptual or describes a physical schema. The example below treats a loan item as a record identified within its loan, while a physical copy exists independently.

### First line and syntax explained

Start with `erDiagram`. `MEMBER ||..o{ LOAN : borrows` reads: one member may borrow zero or more loans, and each loan is associated with exactly one member.

### Complete example

```mermaid
erDiagram
    direction LR
    MEMBER ||..o{ LOAN : borrows
    LOAN ||--|{ LOAN_ITEM : contains
    COPY ||..o{ LOAN_ITEM : appears_in
    MEMBER {
        int member_id PK
        string display_name
    }
    LOAN {
        int loan_id PK
        int member_id FK
        date due_date
    }
    LOAN_ITEM {
        int loan_id PK, FK
        int line_number PK
        int copy_id FK
    }
    COPY {
        int copy_id PK
        string shelf_code
    }
```

Multiple `PK` attributes represent a composite key in the drawing. `COPY` may appear in many historical loan items; this does not claim that it can have several simultaneous active loans. That time-dependent restriction needs a separate rule.

### Options, relationships, and styling

| Cardinality | Left endpoint | Right endpoint |
| --- | --- | --- |
| Exactly one | `\|\|` | `\|\|` |
| Zero or one | `\|o` | `o\|` |
| Zero or more | `}o` | `o{` |
| One or more | `}\|` | `\|{` |

`--` between endpoints draws an identifying relationship; `..` draws a non-identifying relationship. These describe identity/dependence, not whether a foreign-key value is nullable. Optionality belongs to the endpoint markers. A relationship label follows the first entity's perspective.

An entity block contains `type attributeName`, optionally followed by `PK`, `FK`, or `UK`, and an optional quoted comment. Combined keys use commas, as shown. Attribute types are descriptive text, not database-specific type checking. `direction LR` helps compare wide tables; the app theme provides baseline colours. The ER language also supports `classDef`, `class`, and `style` for deliberate emphasis.

### Attribute and relationship syntax reference

| Attribute line | Syntax illustrated |
| --- | --- |
| `int copy_id PK` | Primary key |
| `int member_id FK` | Foreign key |
| `string barcode UK` | Unique key |
| `int loan_id PK, FK` | More than one key marker |
| `string shelf_code "Printed on the shelf"` | Quoted attribute comment |
| `string[] keywords` | Type with an array suffix |
| `decimal(8,2) replacement_cost` | Descriptive type with parameters |

Attribute lines do not end with SQL commas. A comma belongs between combined key markers. The grammar accepts type punctuation such as `[]` and `(8,2)`, but not a full SQL column declaration. An attribute comment cannot contain an unescaped double quote as ordinary text.

Relationship templates are `LEFT cardinality--cardinality RIGHT : label` and `LEFT cardinality..cardinality RIGHT : label`; replace both `cardinality` placeholders with endpoint symbols from the table. For example, `COPY o|..o{ INSPECTION : has` permits zero or one copy per inspection and zero or more inspections per copy. `MEMBER[Library member]` supplies an entity display label while retaining `MEMBER` as its identifier. `classDef keyEntity stroke:#4963a6,stroke-width:2px`, followed by `class MEMBER keyEntity`, defines and attaches a style.

### Common mistakes

Check minimum and maximum counts independently at both ends. A crow's foot alone does not specify whether zero is allowed. Do not assume a dashed relationship is optional. Marking an attribute `FK` does not draw or infer a relationship; write the relationship statement too. Do not copy SQL column declarations with constraints, commas, or table-creation syntax into an attribute block. Quote comments, especially when they contain punctuation.

### Limitations in this offline app

No schema is connected or imported automatically. Mermaid Code2Graph does not verify key targets, normalize data, create indexes, or generate migration SQL. This diagram also cannot enforce a uniqueness rule filtered by status or date. Explain those rules alongside the image, and keep large schemas in separate subject-area diagrams so exported attribute names remain readable.

Optional author reference: [Mermaid ER diagram syntax](https://mermaid.js.org/syntax/entityRelationshipDiagram.html). Cardinality, key, and styling tokens were checked against the bundled ER grammar.

## Requirement diagram

### Purpose and when to choose it

Use a requirement diagram to connect a requirement to its implementation or verification evidence. Give the requirement a measurable statement so that the drawing explains what must be demonstrated. A reference to a test is traceability information, not proof that the test passed.

### First line and syntax explained

Start with `requirementDiagram`. Declare requirements and elements in brace-delimited blocks, then connect their identifiers. The `id` field is the visible requirement reference; the name following `requirement` is the identifier used by relationships.

### Complete example

```mermaid
requirementDiagram
    direction LR
    requirement offline_preview {
        id: "OFF-01"
        text: "Render saved source without a network connection."
        risk: medium
        verifymethod: test
    }
    element bundled_renderer {
        type: "application component"
    }
    element disconnected_check {
        type: "browser check"
        docref: "checks/offline-preview.md"
    }
    bundled_renderer - satisfies -> offline_preview
    disconnected_check - verifies -> offline_preview
```

### Options, relationships, and styling

Requirement kinds include `requirement`, `functionalRequirement`, `interfaceRequirement`, `performanceRequirement`, `physicalRequirement`, and `designConstraint`. Risk values are `low`, `medium`, and `high`; verification methods are `analysis`, `inspection`, `test`, and `demonstration`. Relationships use `source - relation -> destination`, with `contains`, `copies`, `derives`, `satisfies`, `verifies`, `refines`, or `traces`. `direction LR` changes orientation. The language supports `style`, `classDef`, and `class` for highlighting selected requirements.

| Declaration | Exact field or relationship form |
| --- | --- |
| Requirement | `requirement requirement_name {` then `id:`, `text:`, `risk:`, `verifymethod:`, then `}` |
| Typed requirement | Replace `requirement` with e.g. `performanceRequirement` |
| Supporting element | `element element_name {` then `type:` and optional `docref:`, then `}` |
| Forward relationship | `implementation - satisfies -> requirement_name` |
| Reversed spelling | `requirement_name <- satisfies - implementation` |

### Common mistakes

Quote prose to stop words from being mistaken for syntax. Use the declared node name in a relationship, not its `id` value. Keep `satisfies` for an implementation claim and `verifies` for verification evidence. Do not replace the relationship keyword with free-form wording.

### Limitations in this offline app

`docref` is visible descriptive information; Mermaid Code2Graph does not open a requirements system, resolve files, or run checks. Maintain evidence separately.

Optional author reference: [Mermaid requirement diagram syntax](https://mermaid.js.org/syntax/requirementDiagram.html).

## Swimlane diagram

### Purpose and when to choose it

Choose swimlanes when responsibility is essential to understanding a procedure. A lane should consistently mean a team, person, or system. Drawing “Organizer,” “Approved,” and “Tomorrow” as peer lanes mixes ownership, status, and time, making the handoffs hard to interpret.

### First line and syntax explained

Start with `swimlane-beta LR`. Other directions are `TB`/`TD`, `BT`, and `RL`; omitting the direction uses top to bottom. Top-level `subgraph` blocks become lanes. Node shapes, arrows, labels, and classes use flowchart-style syntax.

### Complete example

```mermaid
swimlane-beta LR
    subgraph organizer [Event organizer]
        request[Request a room]
        revise[Choose another time]
        hold([Booking ready])
    end
    subgraph facilities [Facilities]
        free{Room available?}
        reserve[Reserve the room]
    end
    subgraph technician [AV technician]
        check[Check the projector]
    end
    request --> free
    free -->|No| revise --> request
    free -->|Yes| reserve
    reserve -->|Equipment needed| check
    check --> hold
```

### Options, relationships, and styling

Use `subgraph facilities [Facilities]` for a stable lane identifier and a readable title. Put a decision in the lane that owns that decision. `-->` connects tasks, `-->` with a pipe-delimited label explains a handoff, and `-.->` can show a secondary connection. `classDef` and `class` apply node styling as in a flowchart. Nested subgraphs are ordinary boxes inside a lane.

| Construct | Exact form |
| --- | --- |
| Header | `swimlane-beta LR` |
| Named lane | `subgraph owner [Visible owner]` ... `end` |
| Task / decision / terminal | `A[Task]`, `B{Question?}`, `C([Done])` |
| Labelled handoff | `A -->\|Ready\| B` |
| Node class | `classDef important stroke:#4963a6` then `class A important` |

### Common mistakes

Give each task one owner. Repeating a node identifier in another lane refers to the existing task rather than making a second copy; the first lane retains it. Close every lane with `end`. Put cross-lane edges after the declarations to make ownership easier to review.

### Limitations in this offline app

This beta syntax may change in later Mermaid releases; keep source with the app version used. Lanes do not implement permissions, assignments, or workflow execution. Automatic routing may need a smaller process when many lines cross between lanes.

Optional author reference: [Mermaid swimlane syntax](https://mermaid.js.org/syntax/swimlanes.html).

## Agentflow diagram

### Purpose and when to choose it

Use agentflow to document a workflow that distinguishes tasks, inputs, decisions, reference material, and actions. For example, a review step can consult guidance without passing execution into that document.

### First line and syntax explained

Use `agentflow-beta LR` in this bundled build. Some current upstream documentation also describes the shorter `agentflow` header, but this installed detector and grammar recognize `agentflow-beta`; retain that spelling here. Nodes have stable IDs and optional `@{ shape: ... }` metadata. A `flow ... end` block groups related work.

### Complete example

```mermaid
agentflow-beta LR
    flow review["Local note review"]
        notes["Saved notes"]@{ shape: input }
        draft["Write a summary"]@{ shape: task }
        guide["Review checklist"]@{ shape: refdoc }
        accurate["Accurate?"]@{ shape: decision }
        revise["Revise the summary"]@{ shape: task }
        save["Save the approved summary"]@{ shape: action }
        notes --> draft --> accurate
        draft -.- guide
        accurate -- yes --> save
        accurate -- no --> revise
        revise --> accurate
    end
```

### Options, relationships, and styling

The useful shape aliases are `task`, `tool`, `input`, `decision`, `refdoc`, and `action`. `-->` expresses sequence; `-.-` attaches a reference without transferring execution; `--x` marks a failure path. Label branches in the middle of the arrow, as the example does. `global ... end` can declare shared nodes outside container ownership. Prefer the app theme for a consistent baseline, and use classes for restrained emphasis.

| Construct | Exact form |
| --- | --- |
| Header | `agentflow-beta LR` |
| Typed node | `read["Read notes"]@{ shape: task }` |
| Flow container | `flow editor["Editor"]` ... `end` |
| Shared declarations | `global` ... `end` |
| Sequence / reference / failure | `A --> B`, `A -.- Guide`, `A --x Recovery` |
| Branch label | `Decision -- yes --> Continue` |
| Collapsed container | `editor@{ view: collapsed }` after the flow declaration |

### Common mistakes

Do not assume all flowchart shapes and edge operators carry agentflow semantics. This bundled implementation restricts its supported shape set. Use `flow`, not a copied flowchart `subgraph`, for containers. Keep metadata values descriptive; they are not executable commands.

### Limitations in this offline app

The app renders the diagram only. It does not run an agent, invoke a tool, select a model, read the referenced document, or save the described output. Container and shape behavior should be checked again when upgrading Mermaid, because upstream syntax and the bundled beta implementation may differ.

Optional author reference: [Mermaid agentflow syntax](https://mermaid.js.org/syntax/agentflow.html). Header and shape restrictions above come from the installed detector, parser, and shape catalogue.

## Use case diagram

### Purpose and when to choose it

Use a use case diagram to show which roles interact with a system and which capabilities are in scope. Use goal-oriented names such as “Reserve a seat.” It is useful during scope discussions before deciding the detailed order of screens, messages, or internal operations.

### First line and syntax explained

Start with `usecase-beta`, then optionally `direction LR`. Declare people or roles with `actor`. A use case such as `Reserve("Reserve a seat")` is an ellipse. `systemBoundary ... end` groups capabilities into a named system boundary. Keep each statement on its own physical line.

### Complete example

```mermaid
usecase-beta
    direction LR
    actor Visitor("Museum visitor")
    actor Curator
    systemBoundary room["Reading room"]
        Reserve("Reserve a seat")
        CheckCard("Check reader card")
        Equipment("Request magnifier")
        Manage[Set room availability]
    end
    Visitor --> Reserve
    Curator --> Manage
    Reserve ..> : include CheckCard
    Equipment ..> : extend Reserve
```

### Options, relationships, and styling

`Actor --> Goal` is an association. `Goal ..> : include Other` means the source includes the target capability. `Extra ..> : extend Base` models an extension of the base. `Specialist --|> GeneralRole` points from a specialized actor toward its general role. Use cases can also be rectangular, as `Manage` is here. `note for Reserve "..."` adds context; `classDef`, `class`, and `style` provide emphasis.

| Construct | Exact form |
| --- | --- |
| Actor with alias | `actor Reader("Registered reader")` |
| Hollow actor | `actor Reader@{ type: hollow }` |
| Ellipse / rectangle | `Read("Read an item")` / `Read[Read an item]` |
| System boundary | `systemBoundary reading["Reading service"]` ... `end` |
| Association with label | `Reader -- opens --> Read` |
| Include | `Read ..> : include CheckCard` |
| Extend | `RequestHelp ..> : extend Read` |
| Generalization | `Specialist --\|> Reader` |
| Stereotype | `Read("Read an item") <<Core>>` |
| Direct styling | `style Read stroke:#4963a6,stroke-width:2px` |

### Common mistakes

Declare every actor explicitly: an undeclared relationship endpoint becomes a use case. Include and extend need their exact operators; putting the word “include” into an ordinary association label does not create that relationship. Put relationships outside the system boundary. Boundaries support one level of containment, not arbitrary nested packages.

### Limitations in this offline app

Use case syntax is beta. This drawing does not enforce role access, execute a capability, or establish screen order. Use built-in actor shapes; external icon packs are not registered by this app. For a specific interaction or decision path, accompany the use case with a sequence diagram or flowchart.

Optional author reference: [Mermaid use case syntax](https://mermaid.js.org/syntax/usecase.html).

## User journey

Choose a journey for experiences involving activities, participants, and satisfaction scores. Choose Gantt when duration or dependency matters.

Start with `journey`. An optional `title` names the experience, and `section` groups related activities. Each task follows this pattern:

| Syntax | Meaning |
| --- | --- |
| `journey` | Diagram header |
| `title Borrowing a book` | Diagram title |
| `section Find` | Begin a group of tasks |
| `Search: 4: Reader` | Task, numeric score, and one actor |
| `Ask for help: 2: Reader, Librarian` | Multiple comma-separated actors |
| `Wait: 1` | Task without actors |

```mermaid
journey
    title Borrowing a library book
    section Find
      Search the catalogue: 4: Reader
      Ask about an unavailable title: 2: Reader, Librarian
    section Borrow
      Locate the shelf: 3: Reader
      Scan the library card: 5: Reader, Librarian
      Receive the due date: 4: Reader
```

Write participants consistently: `Reader` and `Readers` create different entries. Commas separate participants, so avoid commas inside a role name. An activity can omit the final participant field, but including roles makes shared responsibility easier to read.

| Value | Practical meaning |
| --- | --- |
| `1` | Very difficult or disappointing |
| `3` | Neutral or mixed |
| `5` | Very easy or satisfying |

Use integer scores from 1 through 5 as the authoring convention. The parser converts the score to a number without establishing whether it is meaningful on the visual scale.

Customization lives under `config.journey` in frontmatter. Useful controls include `width`, `height`, `taskMargin`, `taskFontSize`, `actorColours`, and `sectionFills`. Increase task width when short labels still collide; increasing font size alone can make the problem worse. Use a small palette with readable contrast.

Common mistakes include adding a colon inside a task description, forgetting the score, and treating the horizontal order as a measured time axis. The journey is an authored snapshot. Offline rendering does not collect feedback, calculate survey results, or update scores from another system.

## Gantt schedule

Choose Gantt for dated activities, overlaps, handoffs, and milestones. The source defines the schedule explicitly.

Start with `gantt`, set the input date format, then define task rows under optional `section Name` statements. Task fields follow a colon and are comma-separated. Status tags precede the scheduling fields; explicit IDs are essential when another task refers to a row.

| Task syntax | Meaning |
| --- | --- |
| `Read :3d` | Start after the previous task and run for three days |
| `Read :2026-11-02, 3d` | Explicit start and duration, generated ID |
| `Read :read, 2026-11-02, 3d` | Explicit ID, start, and duration |
| `Read :read, 2026-11-02, 2026-11-05` | Explicit start and end dates |
| `Review :review, after read, 2d` | Dependency start |
| `Review :review, after read edit, 2d` | Start after both referenced tasks finish |
| `Support :support, 2026-11-02, until review` | End when the referenced task starts |
| `Read :crit, active, read, 2026-11-02, 3d` | Combine leading visual tags |

```mermaid
gantt
    title Reading room refurbishment
    dateFormat YYYY-MM-DD
    axisFormat %d %b
    excludes weekends
    todayMarker off
    section Prepare
      Confirm furniture list :done, list, 2026-11-02, 2d
      Order furniture :active, order, after list, 3d
    section Install
      Prepare the room :crit, room, after order, 2d
      Fit desks :desks, after room, 2d
      Reopen :milestone, open, after desks, 0d
```

| Field or command | Meaning and rule |
| --- | --- |
| `dateFormat YYYY-MM-DD` | Input dates use year, month, day tokens |
| `axisFormat %d %b` | Axis labels use a separate display format |
| `3d`, `2w`, `4h`, `30m` | Days, weeks, hours, minutes |
| `500ms`, `15s`, `1M`, `1y` | Milliseconds, seconds, months, years; case matters |
| `after a b` | Start after the latest end among the referenced IDs |
| `until a` | Use the referenced task's start as the end |
| `milestone, id, date, 0d` | A milestone still needs its ID and duration |
| `done`, `active`, `crit` | Visual status markers; they do not change dependency rules |
| `excludes weekends, 2026-11-09` | Exclude weekends and a listed date |
| `includes 2026-11-07` | Include a specific day otherwise excluded |
| `weekend friday` | Use Friday and Saturday as weekend days |
| `weekend saturday` | Use Saturday and Sunday as weekend days |

Dates can also specify an explicit end instead of a duration. End dates are exclusive by default; `inclusiveEndDates` changes how explicit end dates are interpreted. Excluded days affect scheduling, so a three-day task may occupy more than three calendar days. `excludes weekends` uses the configured weekend convention; list specific holidays explicitly when they matter. There is no automatic holiday calendar.

Declare referenced tasks before their dependants and use simple unique IDs. Unknown IDs can produce warnings and fallback dates, so a rendered bar is not proof of a valid dependency. Avoid circular plans and ambiguous browser date strings.

Customize `config.gantt.barHeight`, `barGap`, `leftPadding`, and `fontSize` to accommodate dense schedules. `tickInterval 1week`, `weekday monday`, and `topAxis` help adjust the axis. `todayMarker off` makes historical examples independent of the current date. The offline chart neither reads a project tracker nor recalculates staffing capacity; maintain source dates when plans change.

## Pie and donut chart

Choose pie for a few non-overlapping categories that form one total. Use XY bars to compare small differences or many categories.

Start with `pie`. Add `showData` on the header to include raw values in the legend, then provide quoted category labels and numeric values separated by colons.

| Syntax | Meaning |
| --- | --- |
| `pie` | Pie header without raw legend values |
| `pie showData` | Pie header with raw legend values |
| `title Workshop hours` | Chart title |
| `"Tool maintenance": 9` | Quoted slice label and numeric amount |

```mermaid
---
config:
  pie:
    donutHole: 0.35
    textPosition: 0.75
    legendPosition: right
---
pie showData
    title Weekly workshop hours
    "Repair benches" : 18
    "Safety training" : 6
    "Tool maintenance" : 9
    "Planning" : 3
```

The values above are hours, not percentages. Mermaid derives the proportions from their sum. Values need not total 100, and adding a percent sign to a value is invalid numeric syntax. Use a common unit for every slice. Keep category names distinct: repeated labels do not provide a reliable way to define separate slices.

| Option under `config.pie` | Usage |
| --- | --- |
| `donutHole` | `0` gives a solid pie; supported ratio runs through `0.9` |
| `textPosition` | Label position from the center (`0`) toward the outer edge (`1`) |
| `legendPosition` | `top`, `bottom`, `left`, `right`, or `center` |
| `highlightSlice` | Match a category label to emphasize it |

Use positive finite values for visible slices and at least one positive value for a useful total. A zero-size category cannot communicate its presence through area; mention it in accompanying prose if it matters. Negative quantities and mixed totals belong in another chart.

For appearance, use the application theme or pie theme variables such as `pie1`, `pie2`, and `pieTitleTextColor` with a base theme. Many tiny categories make both labels and legends hard to scan; combine minor categories only when that grouping is honest. Offline rendering performs no accounting validation and imports no spreadsheet. Hover emphasis, where configured, is interactive behavior and cannot be preserved in a still image or PDF.

## Quadrant chart

Choose a quadrant chart to compare options on two qualitative dimensions, such as effort and benefit. Explain what a high score means on each axis.

Start with the case-sensitive family name `quadrantChart`. Axis descriptions use `-->` between low and high ends. Define the four region labels and place each item using `[x, y]`.

```mermaid
quadrantChart
    title Library improvement options
    x-axis Low effort --> High effort
    y-axis Low benefit --> High benefit
    quadrant-1 Plan carefully
    quadrant-2 Start here
    quadrant-3 Optional
    quadrant-4 Reconsider
    Catalogue shortcuts: [0.22, 0.80]
    New reservation desk: [0.78, 0.76]
    Shelf decorations: [0.24, 0.25]
    Storage rebuild: [0.85, 0.18]
```

| Coordinate or region | Interpretation |
| --- | --- |
| `x = 0` / `x = 1` | Left / right limit |
| `y = 0` / `y = 1` | Bottom / top limit |
| Quadrant 1 | Upper right |
| Quadrant 2 | Upper left |
| Quadrant 3 | Lower left |
| Quadrant 4 | Lower right |

Coordinates must be between 0 and 1 inclusive. Normalize an existing score before writing it; `75` is not another spelling of `0.75`.

Customize dimensions and label spacing using `config.quadrantChart.chartWidth`, `chartHeight`, `pointRadius`, `pointLabelFontSize`, and `pointTextPadding`. Region colors have theme variables including `quadrant1Fill` through `quadrant4Fill`. Point classes provide a smaller targeted change:

```text
Catalogue shortcuts:::selected: [0.22, 0.80]
classDef selected color:#176b87,radius:7,stroke-color:#083344,stroke-width:2px
```

Use quadrant point styling keys, not arbitrary flowchart styles: `color`, `radius`, `stroke-color`, and `stroke-width`. Similar coordinates can cause overlapping labels; shorten labels or increase the chart size before moving data merely for appearance. The offline chart does not score alternatives, optimize priorities, or connect points to a live evaluation sheet.

## XY bar and line chart

Choose XY charts for numerical comparisons, ordered categories, and trends. The `xychart` header is preferred in this manual; `xychart-beta` is accepted by the installed engine as an alias. Supported plot statements are `bar` and `line`.

Declare axis labels before plots. Use a bracketed list for categorical x values and `minimum --> maximum` for a numerical range. Multiword text should be quoted.

| Syntax | Meaning |
| --- | --- |
| `xychart` / `xychart-beta` | Equivalent headers in this engine |
| `xychart horizontal` | Horizontal chart orientation |
| `title "Weekly attendance"` | Chart title |
| `x-axis "Week" ["One", "Two"]` | Named categorical axis |
| `x-axis "Distance" 0 --> 100` | Named numeric x range |
| `y-axis "People" 0 --> 40` | Named numeric y range |
| `bar [18, 24]` | Unnamed bar series |
| `line "Capacity" [32, 32]` | Named line series |

```mermaid
---
config:
  xyChart:
    width: 760
    height: 420
    showLegend: true
---
xychart
    title "Workshop attendance"
    x-axis "Week" ["Week 1", "Week 2", "Week 3", "Week 4"]
    y-axis "People" 0 --> 40
    bar "Attended" [18, 24, 21, 30]
    line "Capacity" [32, 32, 32, 32]
```

Names between the plot keyword and values support the legend. Multiple plots share the same axes and should use compatible units.

| Authoring rule | Reason |
| --- | --- |
| Match every series length to the category count | Each value needs the intended category |
| Use finite numbers without unit suffixes | Units belong in axis labels |
| Keep numeric axis maximum above minimum | A meaningful range needs nonzero width |
| Include zero for ordinary magnitude bars | Truncated baselines can exaggerate differences |
| Put axes before data | Plot positions and automatic ranges are built from current axis definitions |

With a numerical x range, the engine distributes a plain series evenly across that range. It is not a list of arbitrary `(x,y)` pairs. For a category axis, this engine truncates values beyond the category count; do not depend on that behavior to hide surplus data. Short series can still leave categories without useful values.

Append `horizontal` to the header for horizontal orientation. Under `config.xyChart`, use `showDataLabel`, `showDataLabelOutsideBar`, `showLegend`, and `xAxis.labelRotation` for presentation. The configuration key uses a capital `C`, unlike the diagram header. Theme variable `xyChart.plotColorPalette` controls series colors. Choose contrasting colors and descriptive series names together. Offline charts read only literal values in the document; they do not fetch CSV data or refresh a measurement feed.

Optional upstream syntax reference: [XY chart](https://mermaid.js.org/syntax/xyChart.html).

## Git branch graph

Choose Git graph to explain branching, integration, release tags, or an example history. Statements create a visual model in source order. Rendering these statements never executes Git commands or reads the repository beside the application.

Start with `gitGraph`, optionally followed by `LR`, `TB`, or `BT`. A default main branch already exists. `branch` creates and switches to a new branch; `checkout` selects an existing branch.

```mermaid
gitGraph LR:
    commit id: "baseline"
    branch catalogue
    commit id: "search-update"
    commit id: "search-tests" type: HIGHLIGHT
    checkout main
    commit id: "copy-edit"
    merge catalogue id: "combined" tag: "release-2"
    commit id: "follow-up"
```

| Statement or field | Rule |
| --- | --- |
| `commit id: "label"` | Adds a commit on the current branch; keep explicit IDs unique |
| `type: NORMAL` | Ordinary commit marker |
| `type: HIGHLIGHT` | Emphasized marker |
| `type: REVERSE` | Alternate marker often used to illustrate a reversal |
| `tag: "release-2"` | Adds a displayed tag |
| `commit id: "c1" msg: "Add search"` | Explicit identifier and commit message |
| `branch review order: 2` | Creates a branch with an explicit lane order |
| `checkout main` | Requires the named branch to exist |
| `switch main` | Alias for `checkout main` |
| `merge review` | Merges the named branch into the current branch |
| `merge review id: "m1" tag: "v1" type: HIGHLIGHT` | Merge with optional marker metadata |
| `cherry-pick id: "c1"` | Copy an existing commit from another branch |
| `cherry-pick id: "m1" parent: "c1" tag: "picked"` | Copy a merge commit using an immediate parent |

Commit marker types are visual annotations. `REVERSE` does not identify or undo an earlier commit. Merge requires suitable existing branches with commits; merging a branch into itself is invalid. Check out the intended target before a merge to avoid explaining the opposite integration direction.

`cherry-pick` requires an existing source commit on another branch and a current branch with commits. A merge source additionally needs an immediate `parent` ID.

Customize `config.gitGraph.mainBranchName`, `showCommitLabel`, `showBranches`, `rotateCommitLabel`, and `parallelCommits`. Changing the configured main branch name also changes the name used in checkout statements. Short IDs and vertical orientation can help a narrow page. There is no date-based spacing or automatic import of real hashes; curate the history explicitly for offline use.

Optional upstream syntax reference: [Git graph](https://mermaid.js.org/syntax/gitgraph.html).

## Timeline

Choose timeline for an ordered narrative: releases, discoveries, incidents, or milestones grouped into phases. Unlike Gantt, it does not calculate task lengths. Period labels can be dates, quarters, or plain descriptions.

Start with `timeline`; use `title` for the subject and `section` for a phase. A period is followed by `: ` and an event. Additional colon-prefixed lines add events to the preceding period.

| Syntax | Meaning |
| --- | --- |
| `timeline` / `timeline LR` | Horizontal timeline |
| `timeline TD` | Vertical timeline |
| `section Preparation` | Begin a named phase |
| `Week 1 : Gather proposals` | Period and first event |
| `: Select venue` | Additional event for the preceding period |

```mermaid
timeline
    title Community workshop launch
    section Preparation
      Week 1 : Collect proposals
             : Select a venue
      Week 2 : Trial the repair benches
    section Opening
      Week 4 : Run the first session
             : Gather participant feedback
      Week 6 : Publish the revised timetable
```

Source order determines period order; Mermaid does not sort dates. A jump from Week 2 to Week 4 does not create proportional spacing. Text such as `Pilot` is not a calendar value.

The installed engine also accepts `timeline LR` and `timeline TD`. `LR` lays the narrative horizontally; `TD` is useful for a longer account in a narrow space. Choose the direction according to the final page or export, then shorten event text before shrinking it below a readable size.

Customize `config.timeline.disableMulticolor` to reduce color variation. `sectionFills`, `sectionColours`, `taskFontSize`, and `padding` provide further presentation controls. Sections can give readers a useful phase grouping, but color should supplement the written phase labels.

Common mistakes are putting a colon inside a period label, writing an event before any period, and treating a gap between period labels as an elapsed-time measurement. A colon followed by whitespace is syntax, so rewrite punctuation inside an event if it unintentionally starts another event. Offline rendering keeps the story exactly as authored; it does not inspect a calendar, fetch release notes, or update the timeline when time passes.

## Mind map

Choose a mind map for decomposing an idea into topics, exploring a scope, or arranging related concepts. It is a rooted hierarchy. Use a flowchart when the relationships require cycles, arbitrary cross-links, or labelled directional edges.

Start with `mindmap`. Indentation determines parent and child relationships. Keep a single root and use the same number of spaces for each level. Shapes can separate a stable ID from its visible text.

```mermaid
mindmap
  root((Community library))
    collection[Collection]
      Fiction
      Local history
      Reference books
    access(Access)
      Opening hours
      Home delivery
    events{{Events}}
      Reading groups
      Repair workshops
```

| Node form | Appearance |
| --- | --- |
| `Topic` | Default node with its own text as the label |
| `id[Topic]` | Rectangle |
| `id(Topic)` | Rounded rectangle |
| `id((Topic))` | Circle |
| `id{{Topic}}` | Hexagon |
| `id)Topic(` | Cloud |
| `id))Topic((` | Bang |

A child has more leading spaces than its parent; siblings have equal indentation. Dedenting returns to an earlier ancestor. Two spaces per level are a convenient convention, not a required fixed width. Shape choice does not assign business semantics automatically.

Under `config.mindmap`, `padding` controls surrounding space, `maxNodeWidth` limits label width, and `colorBy` selects `branch` or `depth`. Branch coloring follows the root's immediate subtrees; depth coloring follows distance from the root, independent of the indentation width. Preserve readable contrast when changing the application theme.

Do not paste flowchart edges or flowchart `classDef` statements into this grammar. Keep sibling indentation equal and avoid mixing tabs with spaces: an extra indent can change a topic's parent.

Icon directives depend on icon resources supplied by the host. The examples deliberately use plain text so they work without an icon font or network request. The offline renderer does not create missing icons or infer relationships from a list of terms.

## Kanban board

Choose Kanban for a snapshot of work grouped into stages such as queued, active, and completed. It communicates current placement and ownership; it does not provide a dependency graph or a dated schedule.

Start with `kanban`. Columns have an ID and a bracketed title. Indent cards underneath their column, giving each card its own ID. Optional `@{ ... }` metadata follows the card.

```mermaid
kanban
  queued[Queued]
    signs[Draft shelf signs]@{ assigned: 'Library team', priority: 'Low' }
    survey[Prepare visitor survey]
  active[In progress]
    benches[Check repair benches]@{ assigned: 'Workshop team', priority: 'High' }
  complete[Complete]
    venue[Confirm room booking]@{ ticket: 'PLAN-42' }
```

Metadata is a small mapping, with commas between fields. Quote multiword values and use consistent team names. `assigned` displays an owner, `ticket` displays a ticket reference, and `priority` adds priority information. Supported documented priority names are `Very High`, `High`, `Low`, and `Very Low`; use the exact capitalization rather than inventing a numerical scale.

| Syntax | Meaning |
| --- | --- |
| `queued[Queued]` | Column ID and displayed title |
| `signs[Draft shelf signs]` | Card ID and displayed label, indented below a column |
| `@{ assigned: 'Library team' }` | Owner metadata appended to a card |
| `@{ ticket: 'PLAN-42' }` | Ticket reference metadata |
| `@{ priority: 'Very High' }` | Priority metadata |
| `@{ assigned: 'Library team', priority: 'Low' }` | Multiple metadata fields |

For layout, `config.kanban.sectionWidth` controls column width. The application theme affects card and column styling. Wider columns allow longer labels but increase the board's overall width.

Keep column IDs and card IDs distinct throughout the board. A card at the same indentation as a column can become another column. Extra nesting does not turn the board into a general task hierarchy. The order of columns and cards follows the authored document, not priority metadata.

The offline board is a rendered view of text. Move a card by moving its source line under another column; no drag-and-drop task management or shared live state is implied. `ticketBaseUrl` is an optional host configuration for forming ticket links, but a ticket reference alone does not connect to a tracker. No link target or external service is needed for the example or its exports.

Optional upstream syntax reference: [Kanban](https://mermaid.js.org/syntax/kanban.html).

## Treemap

Choose a treemap for hierarchical quantities, such as storage usage within departments and categories. Rectangle area represents quantity, and nesting represents membership. Use pie for a few flat shares or XY bars when exact category comparisons matter more than the hierarchy.

Start with `treemap`; the installed parser also recognizes `treemap-beta`. Quote node names. Parent rows have a name; leaf rows add a colon and number. Indentation establishes containment. This example uses one enclosing root, which avoids the installed parser's multiple-root validation.

| Syntax | Meaning |
| --- | --- |
| `treemap` / `treemap-beta` | Equivalent headers in this engine |
| `title Archive storage` | Diagram title |
| `"Archive"` | Root or parent node without an explicit value |
| `"Guides": 24` | Leaf with a numeric value |
| More leading spaces | Place a node inside the preceding parent |
| Equal leading spaces | Place nodes at the same hierarchy level |
| `classDef mediaTile fill:#dbeafe,stroke:#1e40af;` | Define a class for `:::mediaTile` styling |

```mermaid
---
config:
  treemap:
    showValues: true
    valueFormat: ".0f"
---
treemap
    title Archive storage in GB
    "Archive"
        "Documents"
            "Guides": 24
            "Reports": 36
        "Media"
            "Recordings": 72
            "Photographs": 48
```

Enter leaf values in a single unit, using positive numbers for visible areas. Parent areas are derived from the hierarchy; do not repeat the total as an additional leaf unless it represents separate data. For example, adding an `All media: 120` leaf alongside the two media leaves would count the same storage twice.

| Setting under `config.treemap` | Purpose |
| --- | --- |
| `showValues` | Show numeric values inside tiles |
| `valueFormat` | Number format such as `.0f` for rounded whole numbers |
| `labelFontSize`, `valueFontSize` | Separate label and value sizes |
| `padding`, `diagramPadding` | Internal and overall spacing |
| `nodeWidth`, `nodeHeight` | Layout sizing inputs |

Node styling uses `:::className` with a `classDef` declaration. For example, attach `:::mediaTile` to a leaf and define `classDef mediaTile fill:#dbeafe,stroke:#1e40af,color:#172554;`. Check text contrast on small tiles.

Common mistakes are unquoted names, inconsistent indentation, negative values, and mixing units such as megabytes and gigabytes. Very small leaves may have too little space for labels even when the source is valid. Aggregate carefully, enlarge the chart, or accompany the image with a value table when exact figures are required. Offline rendering does not scan disk usage, import folders, or refresh totals; update the literal source values yourself.

Optional upstream syntax reference: [Treemap](https://mermaid.js.org/syntax/treemap.html).

## C4: context, containers, components, dynamic interactions, and deployment

Choose C4 when the audience needs to understand software responsibilities at a named level of detail. A useful review starts by choosing the view: users and neighboring systems, runnable applications and data stores, internal components, a particular interaction, or deployment locations. Mixing all five into one picture usually makes the boundaries less useful. The five accepted headers are `C4Context`, `C4Container`, `C4Component`, `C4Dynamic`, and `C4Deployment`.

The language uses function-like statements. The first argument is an alias used by relationships; quoted arguments supply visible text. A boundary contains statements inside braces. Declare aliases before relationships and keep them unique throughout the document, including nested boundaries.

```text
Person(alias, "Label", "Description")
System(alias, "Label", "Description")
Container(alias, "Label", "Technology", "Description")
Component(alias, "Label", "Technology", "Description")
Rel(sourceAlias, destinationAlias, "Action", "Protocol")
```

| View header | Main declarations | Typical grouping |
| --- | --- | --- |
| `C4Context` | `Person`, `System`, external systems | `Enterprise_Boundary`, `System_Boundary` |
| `C4Container` | `Person`, `Container`, `ContainerDb`, `ContainerQueue` | `System_Boundary` |
| `C4Component` | `Component`, `ComponentDb`, `ComponentQueue`, neighboring containers | `Container_Boundary` |
| `C4Dynamic` | Elements participating in a scenario, then ordered `Rel` statements | A boundary matching the scenario's scope |
| `C4Deployment` | Runtime nodes containing container instances | Nested `Deployment_Node`, `Node`, `Node_L`, or `Node_R` blocks |

These are modeling conventions, not separate restricted grammars: the five headers share the parser's declaration vocabulary.

| Function or statement | Signature / meaning |
| --- | --- |
| `title` | `title Text for this view` |
| Person | `Person(id, "Name", "Description")`; `Person_Ext` has the same argument order |
| System | `System(id, "Name", "Description")`; alternatives: `SystemDb`, `SystemQueue` |
| Container | `Container(id, "Name", "Technology", "Description")`; alternatives: `ContainerDb`, `ContainerQueue` |
| Component | `Component(id, "Name", "Technology", "Description")`; alternatives: `ComponentDb`, `ComponentQueue` |
| External variants | Append `_Ext` to the system, container, or component function, including its `Db` or `Queue` form |
| Boundaries | `Enterprise_Boundary(id, "Name") { … }`, `System_Boundary(id, "Name") { … }`, `Container_Boundary(id, "Name") { … }` |
| Generic boundary | `Boundary(id, "Name", "Type") { … }` |
| Deployment nodes | `Deployment_Node(id, "Name", "Type", "Description") { … }`; `Node`, `Node_L`, and `Node_R` are additional node forms |
| Directed relationship | `Rel(a, b, "Action", "Technology", "Description")`; technology and description can be omitted |
| Bidirectional / directional | `BiRel(a, b, "Action")`; `Rel_U`, `Rel_D`, `Rel_L`, `Rel_R`; long forms include `Rel_Up`, `Rel_Down`, `Rel_Left`, `Rel_Right` |
| Reverse presentation | `Rel_Back(a, b, "Action")` |
| Indexed relationship | `RelIndex(1, a, b, "Action")` parses, but this version discards its supplied index; dynamic labels follow declaration order |
| Element style | `UpdateElementStyle(id, $bgColor="#dbeafe", $fontColor="#172554", $borderColor="#2563eb")` |
| Relationship style | `UpdateRelStyle(a, b, $textColor="#172554", $lineColor="#2563eb", $offsetX="10", $offsetY="5")` |
| Row layout | `UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")` |

Descriptions at the ends of element signatures can be omitted when unnecessary. Named attributes use a `$` prefix, an equals sign, and a quoted value. Prefer the small documented argument sets above to copying sprite, tag, or link metadata from other C4 implementations.

Configuration namespace: `config.c4`.

| Keys | Value / effect |
| --- | --- |
| `width`, `height` | Numeric element dimensions |
| `diagramMarginX`, `diagramMarginY`, `boxMargin` | Numeric outside and boundary margins |
| `c4ShapeMargin`, `c4ShapePadding`, `nextLinePaddingX` | Numeric spacing and padding |
| `c4ShapeInRow`, `c4BoundaryInRow` | Positive integer row counts |
| `personFontSize`, `personFontFamily`, `personFontWeight` | Person typography; corresponding system/container/component and external-family keys also exist |
| `boundaryFontSize`, `boundaryFontFamily`, `boundaryFontWeight` | Boundary label typography |
| `messageFontSize`, `messageFontFamily`, `messageFontWeight` | Relationship label typography |

### Context view

`C4Context` explains who uses a system and which other systems it depends on. Keep implementation choices out of this view unless they help distinguish a dependency. The example separates a person, the system being described, and an external notification service.

```mermaid
C4Context
  title Community workshop booking context
  Person(member, "Workshop member", "Reserves a place at a class")
  System(booking, "Workshop booking", "Tracks classes and reservations")
  System_Ext(mail, "Mail delivery", "Delivers booking confirmations")
  Rel(member, booking, "Reserves a place")
  Rel(booking, mail, "Requests a confirmation")
```

Use `Person_Ext` for an external person when that distinction matters. `SystemDb` and `SystemQueue` provide database and queue forms, with `_Ext` variants for external systems. `Enterprise_Boundary(alias, "Label") { ... }`, `System_Boundary(...)`, and the generic `Boundary(...)` organize a larger context. A boundary expresses the grouping you supply; Mermaid cannot determine organizational ownership from an alias.

### Container view

`C4Container` describes separately runnable or deployable parts of one system, together with their storage. In C4 terminology a container can be a browser application or service; the word does not require a container runtime. Keep technology names separate from the responsibility description.

```mermaid
C4Container
  title Workshop booking containers
  Person(member, "Member", "Books classes")
  System_Boundary(workshop, "Workshop booking") {
    Container(web, "Booking website", "Browser application", "Shows availability")
    Container(api, "Reservation API", "HTTP service", "Applies booking rules")
    ContainerDb(store, "Reservation store", "Relational database", "Stores places and reservations")
  }
  Rel(member, web, "Selects a class")
  Rel(web, api, "Submits a reservation", "HTTPS")
  Rel(api, store, "Reads and writes", "SQL")
```

`ContainerQueue` represents messaging infrastructure. `_Ext` variants distinguish external containers, stores, and queues. Include only the stores that explain an important relationship: filling the view with every cache or temporary file can obscure the actual application boundaries.

### Component view

`C4Component` zooms into one container and names its internal responsibilities. It works well for onboarding and architectural reviews when class-level details would be excessive. A component is not automatically a source file or class; choose a scope readers can recognize in the code.

```mermaid
C4Component
  title Reservation API components
  Container_Boundary(api, "Reservation API") {
    Component(endpoint, "Reservation endpoint", "HTTP adapter", "Validates the request format")
    Component(policy, "Capacity policy", "Domain service", "Checks remaining places")
    Component(repository, "Reservation repository", "Persistence adapter", "Saves accepted reservations")
  }
  ContainerDb(store, "Reservation store", "Relational database", "Durable records")
  Rel(endpoint, policy, "Requests a capacity decision")
  Rel(policy, repository, "Persists an accepted reservation")
  Rel(repository, store, "Writes", "SQL")
```

`ComponentDb`, `ComponentQueue`, and their `_Ext` forms are available when the extra distinction serves the review. Label relationships with what crosses the boundary. A line labeled only “uses” can hide whether the dependency is a synchronous call, an event, or data access.

### Dynamic view

`C4Dynamic` presents an ordered scenario using C4 elements. The bundled renderer prefixes relationship labels with consecutive numbers in declaration order. Write the relationships in the sequence you want readers to follow, without adding your own numeric prefixes.

```mermaid
C4Dynamic
  title Accepting one workshop reservation
  Person(member, "Member", "Requests one place")
  Container(web, "Website", "Browser", "Collects the choice")
  Container(api, "Reservation API", "HTTP service", "Checks and records the booking")
  ContainerDb(store, "Store", "Database", "Retains the reservation")
  Rel(member, web, "Chooses a class")
  Rel(web, api, "Requests a reservation", "HTTPS")
  Rel(api, store, "Commits the reservation", "SQL")
  Rel(api, web, "Returns the reservation number", "HTTPS")
```

This view gives an interaction order, not a measured time axis. A subtle implementation limit matters here: relationships with the same source and destination aliases share a stored entry, so repeating the same directed pair updates it rather than creating independent messages. Use a sequence diagram when repeated calls, loops, activations, or detailed return timing are central to the story.

### Deployment view

`C4Deployment` places instances inside execution environments. Nest `Deployment_Node` blocks to describe environments, machines, or runtime locations, then put container instances inside them. The alias identifies an instance in this picture; its visible name can match a container from a separate design view.

```mermaid
C4Deployment
  title Small workshop installation
  Deployment_Node(site, "Community centre", "Local network") {
    Deployment_Node(host, "Application host", "Linux") {
      Container(api, "Reservation API", "Service process", "Handles booking requests")
    }
    Deployment_Node(data, "Data host", "Linux") {
      ContainerDb(store, "Reservation store", "Database process", "Stores reservations")
    }
  }
  Rel(api, store, "Reads and writes", "SQL")
```

**Options and layout.** The `c4` configuration includes `width`, `height`, `c4ShapeMargin`, `c4ShapePadding`, `c4ShapeInRow`, and `c4BoundaryInRow`, plus typography for different element families. `UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")` adjusts row counts in the document. `UpdateElementStyle` and `UpdateRelStyle` provide local styling. Directional relationship forms include `Rel_L`, `Rel_R`, `Rel_U`, and `Rel_D`; use them as layout hints and inspect the result. `BiRel` makes a bidirectional relationship. Prefer a clear label over relying on direction alone to communicate intent.

**Common mistakes and offline caveats.** C4 syntax resembles other C4 tools but does not import their macro libraries. Pasting PlantUML includes or expecting every upstream C4 macro to exist will fail. Keep descriptions short enough for the selected box dimensions; tune spacing before expanding the whole diagram. Undefined relationship aliases fail rendering. All examples use local vector shapes. A `$link` or a URL in a label does not embed the linked page for offline access, and a static image cannot provide navigation to another view.

Implementation reference: the installed `mermaid/dist/diagrams/c4` declarations, bundled C4 parser/database/renderer, and `mermaid/dist/config.type.d.ts`. Optional reference: [official C4 syntax](https://mermaid.js.org/syntax/c4.html).

## Architecture (`architecture-beta`)

Choose an architecture diagram for a topology of services and resources whose placement and connection sides matter: a small network, a deployment cluster, or a build environment. It emphasizes grouped resources and ports rather than C4 responsibility levels. Start with `architecture-beta`; declare groups and services, then join service sides with edges.

| Syntax | Meaning |
| --- | --- |
| `group network(cloud)[Network]` | Group ID, built-in icon, and visible label |
| `group subnet(cloud)[Subnet] in network` | Nested group |
| `service api(server)[API] in network` | Service; omit `in network` for an ungrouped service |
| `junction split in network` | Branch point; membership clause is optional |
| `a:R -- L:b` | Join right side of `a` to left side of `b`; sides are `L`, `R`, `T`, `B` |
| `a:R --> L:b` | Arrow toward `b`; `<--` points toward `a`, `<-->` points both ways |
| `a{group}:R --> L:b{group}` | Attach at the containing group boundaries through member services |
| `align row a b c` | Align at least two services/junctions in a row |
| `align column a b` | Align services/junctions in a column |
| `(cloud)`, `(internet)`, `(server)`, `(database)`, `(disk)` | Built-in icon names used by this offline reference |

Configuration namespace: `config.architecture`.

| Keys | Value / effect |
| --- | --- |
| `padding`, `iconSize`, `fontSize` | Numeric geometry and text size |
| `nodeSeparation`, `idealEdgeLengthMultiplier` | Numeric sibling separation and relative same-group edge length |
| `edgeElasticity`, `numIter` | Layout spring setting and iteration count |
| `randomize` | Boolean initial-position behavior |
| `seed` | Nonzero numeric seed for repeatable layout; `0` opts out |

```mermaid
architecture-beta
  group studio(cloud)[Workshop network]
  service kiosk(internet)[Booking kiosk]
  service app(server)[Booking service] in studio
  service records(database)[Reservations] in studio
  service archive(disk)[Daily archive] in studio
  kiosk:R --> L:app
  app:R --> L:records
  app:B --> T:archive
```

The built-in resource icons used here are `cloud`, `internet`, `server`, `database`, and `disk`. A group can be nested with `in parentGroup`, and a service joins a group with the same clause. `L`, `R`, `T`, and `B` identify attachment sides. `--` is an unarrowed connection; `-->`, `<--`, and `<-->` add direction. A `junction id` creates a branching connection point. To attach a connection to a containing group boundary, use a member service with `{group}`, for example `app{group}:R -- L:other`; the group alias itself is not an edge endpoint.

**Options.** `config.architecture` controls `padding`, `iconSize`, `fontSize`, `nodeSeparation`, and `idealEdgeLengthMultiplier`. `align row serviceA serviceB` or `align column serviceA serviceB` constrains sibling alignment. Use these only after the topology is correct. A nonzero `seed` selects a reproducible layout; `numIter` adjusts layout effort, and `edgeElasticity` affects spacing inside groups. Changing spacing can move many resources, so compare the whole result after a layout adjustment.

**Common mistakes and offline caveats.** Declare a group before placing resources in it. Keep service IDs distinct from display labels, and use the required colon-and-side edge syntax instead of flowchart arrows. An icon name is not automatically available merely because it exists in an online icon catalogue. This manual deliberately uses the built-in set, which needs no icon registration or network fetch. Keep those names when adapting the example for an offline document. The layout is computed locally; attaching edges to particular sides constrains placement but does not turn the diagram into a manually positioned drawing.

Implementation reference: bundled architecture parser, database, icons, layout seed implementation, and `ArchitectureDiagramConfig`. Optional reference: [official architecture syntax](https://mermaid.js.org/syntax/architecture.html).

## Block diagrams (`block` and `block-beta`)

Choose a block diagram when you want a predictable grid: a product stack, a processing pipeline, or a rough allocation of space. Blocks are placed in source order across the declared number of columns. This makes the language useful when a general graph layout would hide the intended rows and spans. Both `block` and `block-beta` are accepted in the bundled version.

| Syntax | Meaning |
| --- | --- |
| `block` or `block-beta` | Diagram header |
| `columns 3` / `columns auto` | Explicit column count / automatic columns |
| `a["Label"]` | One-cell rectangular block |
| `a["Label"]:2` | Block spanning two columns |
| `a("Rounded")`, `a(("Circle"))`, `a[("Store")]` | Alternative node shapes |
| `space` / `space:2` | One-cell / two-cell invisible spacer |
| `block:cluster:2` followed by contents and `end` | Composite block occupying two parent-grid columns |
| `a --> b` / `a --- b` | Arrowed / plain connection |
| `a -.-> b` / `a ==> b` | Dotted / thick connection |
| `a -- "Sends" --> b` | Labeled connection |
| `arrow<["Next"]>(right)` | Visible arrow-shaped block; direction names include `left`, `right`, `up`, `down`, `x`, `y` |
| `style a fill:#dbeafe,stroke:#2563eb` | Style one block |
| `classDef group fill:#dbeafe` / `class a,b group` | Define and apply a shared style |

Configuration namespace: `config.block`.

| Key | Value / effect |
| --- | --- |
| `padding` | Numeric padding; use columns, spans, and spacer statements for the grid itself |

```mermaid
block
  columns 3
  heading["Workshop booking"]:3
  web["Website"] api["Reservation API"] db[("Reservation store")]
  space:1 audit["Audit record"]:2
  web --> api
  api --> db
  api --> audit
```

`columns 3` defines a three-column grid. `:3` makes a block span three columns, while `space:1` consumes a cell without drawing a visible node. Omitting a span means one column. Place blocks first and describe connections afterward so the grid remains easy to read. Connections refer to IDs, not visible labels.

**Options and extensions.** `block:groupId ... end` introduces a composite block with its own contents and `columns` setting. Use a matching `end` for every composite. Familiar forms provide rectangles `a["Label"]`, rounded nodes `a("Label")`, circles `a(("Label"))`, and database-like nodes `a[("Label")]`. `style id fill:#dbeafe,stroke:#1d4ed8` styles a block; `classDef` and `class` share styles across several blocks. `config.block.padding` changes space within the rendered diagram. A block arrow shape is a separate visible block, while `a --> b` is a relationship between blocks.

**Common mistakes and offline caveats.** A span larger than the available grid or an unintended spacer can move later content into another row. Count the occupied columns before changing connection routing. Flowchart syntax knowledge helps with shapes but does not replace the block grammar; a flowchart `subgraph` is not a block composite. Use local labels and shapes for portable exports. Screen size can change the displayed scale, while the source grid still has the same columns; inspect the actual export size before relying on small labels in a report. No external layout service or asset is required by this example.

Implementation reference: bundled block parser, layout and renderer, and `BlockDiagramConfig`. Optional reference: [official block syntax](https://mermaid.js.org/syntax/block.html).

## Packet diagrams (`packet` and `packet-beta`)

Choose a packet diagram to describe the bit layout of a binary record, protocol header, or hardware register. It documents field widths and ordering, rather than control flow. The accepted headers are `packet` and `packet-beta`. Ranges are inclusive and bit numbering starts at zero.

| Syntax | Meaning |
| --- | --- |
| `packet` or `packet-beta` | Diagram header |
| `title Record layout` | Optional visible title |
| `0: "Flag"` | One bit at index zero |
| `1-7: "Flags"` | Seven bits, inclusive endpoints |
| `+8: "Value"` | Eight bits immediately after the previous field |
| `+1: "Reserved"` | Explicit one-bit field; reserved positions still occupy space |

Configuration namespace: `config.packet`.

| Keys | Value / effect |
| --- | --- |
| `bitsPerRow` | Positive word width such as `16` or `32` |
| `bitWidth`, `rowHeight` | Numeric bit and row dimensions |
| `paddingX`, `paddingY` | Numeric horizontal and vertical padding |
| `showBits` | `true` or `false` |
| `bitOrder` | `ascending` or `descending`; source fields still proceed from lower to higher indexes |

```mermaid
---
config:
  packet:
    bitsPerRow: 16
    showBits: true
---
packet
  title Workshop badge record
  0-3: "Format"
  4-7: "Flags"
  8-15: "Workshop number"
  16-31: "Reservation number"
  32-47: "Check value"
```

`0-3` occupies four bits. A single number declares one bit; `+8: "Field"` appends an eight-bit field after the preceding one. Explicit and relative forms can be mixed when every field follows immediately after the previous field. A field longer than the remaining row width is split across rows by the renderer.

**Options.** Set `bitsPerRow` to the word width readers expect, such as 16 or 32. `bitWidth`, `rowHeight`, `paddingX`, and `paddingY` tune geometry; `showBits` controls bit labels. `bitOrder: descending` reverses the visual numbering within each row for register conventions. Even with descending display, declare fields starting at the lowest bit and continue upward; the display option does not reverse the source ordering rules.

**Common mistakes and offline caveats.** The parser rejects a gap, overlapping range, backward range, or zero-width relative field. If bits are reserved, declare a field named “Reserved” for them instead of skipping numbers. Remember that `8-15` is eight bits, not seven. A packet diagram does not validate endianness, checksums, numeric encoding, alignment requirements, or the real protocol: explain those separately where they affect implementation. This example is an invented format. Labels and geometry render locally without a packet capture, server, or schema fetch. Select a sufficiently large export width to keep bit labels legible.

Implementation reference: bundled packet parser and renderer and `PacketDiagramConfig`. Optional reference: [official packet syntax](https://mermaid.js.org/syntax/packet.html).

## Radar charts (`radar-beta`)

Choose radar charts to compare a few profiles across the same set of dimensions, especially when each dimension shares a meaningful scale. They help readers see a profile's shape, but precise comparisons are easier in a table. The header is `radar-beta`. Declare named axes, then one curve per profile.

| Syntax | Meaning |
| --- | --- |
| `radar-beta` | Diagram header |
| `title Readiness` | Optional title |
| `axis speed["Speed"], quality["Quality"], cost["Cost"]` | Axes with optional display labels |
| `curve a["Candidate A"]{60, 80, 40}` | Positional values following axis order |
| `curve b{cost: 50, speed: 75, quality: 90}` | Named values referencing every axis |
| `min 0` / `max 100` | Scale bounds |
| `ticks 5` | Number of scale rings; the implementation caps this at 32 |
| `graticule circle` / `graticule polygon` | Ring geometry |
| `showLegend true` / `showLegend false` | Legend visibility |

Configuration namespace: `config.radar`. Bounds, ticks, legend, and graticule use the body statements above.

| Keys | Value / effect |
| --- | --- |
| `width`, `height` | Numeric canvas size |
| `marginTop`, `marginRight`, `marginBottom`, `marginLeft` | Numeric margins |
| `axisScaleFactor`, `axisLabelFactor` | Numeric geometry and label-position factors |
| `curveTension` | Numeric curve smoothing setting |

```mermaid
radar-beta
  title Release rehearsal scores
  axis setup["Setup"], recovery["Recovery"], clarity["Clarity"], repeatability["Repeatability"]
  curve first["First rehearsal"]{55, 40, 70, 60}
  curve second["Second rehearsal"]{setup: 80, recovery: 75, clarity: 85, repeatability: 90}
  min 0
  max 100
  ticks 4
  graticule polygon
  showLegend true
```

Positional curve values follow axis declaration order. Named values associate each value with an axis ID and make later reordering safer. Do not mix the two entry styles inside a curve. Axis labels and curve labels use brackets while their IDs stay short and stable.

**Options.** `min` and `max` define a shared range; explicit bounds make related charts comparable. `graticule` accepts `circle` or `polygon`, `ticks` controls the scale rings, and `showLegend` enables profile identification. Under `config.radar`, `width`, `height`, the four margins, `axisScaleFactor`, and `axisLabelFactor` adjust the drawing and label placement. `curveTension` adjusts curve smoothing. Use smoothing cautiously because a curved outline can suggest values between unrelated dimensions.

**Common mistakes and offline caveats.** Missing named entries fail rather than silently supplying a score. Keep the number of positional entries equal to the number of axes. A larger filled area is not automatically a better result when some dimensions are costs or risks; normalize the interpretation before plotting. Avoid presenting unrelated units on a common numerical range without explaining the transformation. All values are literal local data, so the chart will not refresh itself from a spreadsheet or monitoring system. A printed legend remains necessary when color differences are subtle or the image is viewed in grayscale.

Implementation reference: bundled radar database, parser, renderer, and `RadarDiagramConfig`. Optional reference: [official radar syntax](https://mermaid.js.org/syntax/radar.html).

## Sankey diagrams (`sankey` and `sankey-beta`)

Choose a Sankey diagram to show how a quantity divides and recombines: material, energy, budget, or another flow with consistent units. Link thickness carries magnitude, so this language is useful when proportions matter more than individual events. Both `sankey` and `sankey-beta` are accepted. After the header, each CSV record contains source, destination, and numeric amount.

| Syntax | Meaning |
| --- | --- |
| `sankey` or `sankey-beta` | Diagram header |
| `Input,Output,12.5` | Source name, target name, amount |
| `"Input, treated",Output,12.5` | CSV-quoted name containing a comma |
| `"Grade ""A""",Output,12.5` | Double an internal quote in a quoted field |
| Repeated exact node name | Reuses that node across records |

Configuration namespace: `config.sankey`.

| Keys | Value / effect |
| --- | --- |
| `width`, `height`, `useMaxWidth` | Numeric canvas dimensions and Boolean responsive sizing |
| `nodeWidth`, `nodePadding` | Numeric node width and vertical separation |
| `nodeAlignment` | `left`, `right`, `center`, `justify` |
| `linkColor` | `source`, `target`, `gradient`, or a color string |
| `nodeColors` | Mapping such as `{ Supply: '#2563eb' }` |
| `showValues`, `prefix`, `suffix` | Boolean amount display and string unit formatting |
| `labelStyle` | `legacy` or `outlined` |

```mermaid
---
config:
  sankey:
    showValues: true
    suffix: " L"
    linkColor: gradient
    nodeAlignment: justify
---
sankey
Supply,Filter,90
Supply,Bypass,10
Filter,Clean water,80
Filter,Residue,10
Bypass,Residue,10
```

This example accounts for 100 litres entering and 100 litres leaving. A repeated node name denotes the same node wherever it appears. CSV quoting is available for names containing commas: double-quote the complete field and double any quote inside it. Do not insert a CSV heading such as `source,target,value`; the diagram body consists of data records.

**Options.** `config.sankey` includes `width`, `height`, `nodeWidth`, `nodePadding`, `showValues`, `prefix`, and `suffix`. `nodeAlignment` accepts `left`, `right`, `center`, or `justify`. `linkColor` accepts `source`, `target`, `gradient`, or a color string. `nodeColors` maps node names to explicit colors. `labelStyle: outlined` gives text an outline to help it remain visible against links. These are presentation settings, so a suffix changes displayed units without converting the numeric data.

**Common mistakes and offline caveats.** Cycles cannot be laid out by the bundled Sankey algorithm. Give recurrent flows a deliberate reporting boundary rather than drawing an endless loop. Use finite nonnegative amounts and one unit throughout. Mermaid draws the data supplied; it does not prove conservation, identify missing losses, or reconcile different totals for you. Similar but nonidentical names create separate nodes, so check spaces and spelling. The CSV is embedded in the document, not linked to a local file or online data feed; update the source when measurements change. All colors and links render locally.

Implementation reference: bundled Sankey CSV parser, database, d3-sankey layout, renderer, and `SankeyDiagramConfig`. Optional reference: [official Sankey syntax](https://mermaid.js.org/syntax/sankey.html).

## TreeView (`treeView-beta`)

Choose TreeView for a directory layout, navigation hierarchy, or another small outline where connector lines and indentation communicate parentage. It is especially useful in installation guides because filenames stay recognizable. Start with the case-sensitive spelling `treeView-beta`. A trailing slash marks a directory; indentation determines the hierarchy.

| Syntax | Meaning |
| --- | --- |
| `treeView-beta` | Diagram header; preserve this capitalization |
| `source/` | Directory label |
| `index.js` / `"Quick start.txt"` | Bare / quoted node label |
| Indented child line | Parentage follows relative indentation |
| `index.js ## Entry point` | Inline description |
| `index.js :::highlight` | Built-in highlighted row |
| `source/ icon(folder)` / `index.js icon(file)` | Explicit built-in icon |
| `index.js icon()` | Hide that node's icon |
| `├── source/` and `└── file.txt` | Alternative box-drawing input; column positions determine hierarchy |

Configuration namespace: `config.treeView`.

| Keys | Value / effect |
| --- | --- |
| `rowIndent`, `paddingX`, `paddingY`, `lineThickness` | Numeric indentation, padding, and stroke thickness |
| `showIcons` | Boolean default file/folder icon display |
| `defaultIconPack` | Registered pack name; unnecessary for built-in `file` and `folder` |
| `filenameIcons`, `extensionIcons` | Filename/extension-to-icon maps; use built-ins or `none` to remain self-contained |

```mermaid
---
config:
  treeView:
    showIcons: true
---
treeView-beta
  workshop-kit/
    source/
      booking.js ## reservation screen
      capacity.js :::highlight ## class capacity rules
    examples/
      sample-reservation.json
    "Quick start.txt" ## local instructions
```

Bare labels suit simple filenames. Quote names containing spaces. `##` adds a visible description and `:::highlight` applies the built-in highlight class. Children need a deeper indent than their parent, while siblings return to the same column. Existing trees using `├──`, `└──`, and `│` can also be pasted after the header: a local preprocessor converts box-drawing input to indentation.

**Options.** `config.treeView` exposes `rowIndent`, `paddingX`, `paddingY`, and `lineThickness`. `showIcons: true` enables built-in file and folder icons. An explicit `icon(file)` or `icon(folder)` chooses one of those local icons for a node; `icon()` suppresses a node's icon. The source also supports filename and extension icon mappings, but these mappings are not automatically supplied for programming languages.

**Common mistakes and offline caveats.** A node with children is not automatically a directory; add `/` when directory styling is intended. Inconsistent indentation can attach a file to the wrong folder even when the document parses. Descriptions are diagram text, not file contents. This diagram neither reads your disk nor verifies that the paths exist. Only the two built-in icons are assumed available here. Pack-prefixed icons require separately registered icon data, so copying an online example containing them can produce missing icons offline. Use built-in icons, plain labels, and the supplied highlight class for a self-contained export.

Implementation reference: bundled TreeView parser, box-drawing preprocessor, icons, renderer, and `TreeViewDiagramConfig`. Optional reference: [official TreeView syntax](https://mermaid.js.org/syntax/treeView.html).

## Event Modeling (`eventmodeling`)

Choose Event Modeling to discuss how information changes through user actions, commands, events, and read models. The diagram organizes these categories into swimlanes, making a short business scenario easier to review with both implementers and domain experts. The header is `eventmodeling`. Frames appear in declaration order; their unique numbers identify them for references.

| Syntax | Meaning |
| --- | --- |
| `eventmodeling` | Diagram header |
| `tf 01 ui Form` | Ordinary time frame with a unique frame number |
| `timeframe 01 ui Form` | Relaxed spelling of `tf` |
| `rf 02 evt Imported` / `resetframe 02 event Imported` | Reset frame; suppress preceding inferred relationship |
| `ui` | User-interface entity |
| `cmd` / `command` | Command entity |
| `evt` / `event` | Event entity |
| `rmo` / `readmodel` | Read-model entity |
| `pcr` / `processor` | Automation/processor entity |
| `tf 03 cmd Booking.Reserve` | Namespace before the dot determines swimlane grouping |
| `tf 03 cmd Reserve { places: 1 }` | Inline example data |
| `tf 03 cmd Reserve [[ReservationData]]` | Reference to a named multiline data block |
| `tf 04 rmo Availability ->> 02 ->> 03` | Explicit source-frame references |
| `data ReservationData` followed by a brace block | Named example data; use the multiline form below |

Standalone data blocks require a newline after the opening brace. In the bundled grammar, put their closing brace at column zero. This is a fragment to add to an Event Modeling document:

```text
data ReservationData {
  classCode: 'POTTERY'
  places: 1
}
```

Configuration namespace: `config.eventmodeling`.

| Keys | Value / effect |
| --- | --- |
| `padding` | Numeric outside padding |
| `rowHeight` | Numeric swimlane row height |

```mermaid
eventmodeling
  tf 01 ui Booking.ReservationForm
  tf 02 cmd Booking.ReservePlace
  tf 03 evt Booking.PlaceReserved
  tf 04 rmo Booking.AvailablePlaces ->> 03
  tf 05 ui Booking.Confirmation
  rf 06 evt Venue.ClassCancelled
  tf 07 pcr Booking.CancellationProcessor
  tf 08 cmd Booking.ReleasePlaces
```

The compact entity tokens are `ui`, `cmd`, `evt`, `rmo`, and `pcr`. Relaxed forms replace the last four with `command`, `event`, `readmodel`, and `processor`; `timeframe` replaces `tf`. A namespace before the dot separates groups of swimlanes. Inline braces provide example data, while `[[dataBlockId]]` references a separately declared `data dataBlockId { ... }` block.

**Safari/WebKit limitation in this bundled version.** Event Modeling data fields introduce blank lines into the renderer's text measurement. WebKit reports a zero-size bounding box for those lines, which Mermaid 12.3.0 rejects with `svg element not in render tree`. The complete example therefore uses frames without inline/reference data, and works in both tested engines. The field forms above document the grammar, but render those forms in Chrome or omit the fields in Safari. The application does not change your source or patch browser APIs to hide this upstream limitation.

**Relations and options.** Ordinary time frames infer their relationship from the preceding flow. `rf` (`resetframe`) begins a frame without inheriting that preceding relationship. `->> frameNumber` explicitly names a source frame; repeat it to name several sources. This is useful when a read model is built from several events. `config.eventmodeling.padding` and `rowHeight` tune space. Increase row height only after shortening labels and example data; a wide timeline is often clearer when split into separate scenarios.

**Common mistakes and offline caveats.** Frame numbers must be unique, including reset frames. Reusing an entity identifier is allowed; reusing a frame number is not. Do not assume numerical IDs sort the scenario: source order remains meaningful. Check inferred arrows after inserting a frame in the middle, particularly when switching between unrelated workflows. Explicit source references make an intended dependency easier to audit. A data block is illustrative content, not an executable schema, and a `uri`, `figma`, or other data type marker does not make an external artifact available offline. Keep the information needed to understand the scenario directly in the local diagram.

Implementation reference: bundled Event Modeling parser, database relation inference, renderer, `EventModelingDiagramConfig`, and the installed parser's event-model validator. Optional reference: [official Event Modeling syntax](https://mermaid.js.org/syntax/eventmodeling).

## Ishikawa / fishbone (`ishikawa` and `ishikawa-beta`)

Choose an Ishikawa diagram to organize possible causes of one effect during a retrospective or investigation. The effect forms the head of the fish; main cause categories become large bones and deeper causes branch from them. Both `ishikawa` and `ishikawa-beta` are accepted. The first content line is the effect, and indentation organizes the causes.

| Syntax | Meaning |
| --- | --- |
| `ishikawa` or `ishikawa-beta` | Diagram header |
| First content line | Effect/problem label and diagram title |
| First cause indentation level | Major cause category |
| More deeply indented line | Subcause of the preceding less-indented cause |
| Return to a previous indentation column | Sibling at that hierarchy level |
| `%% Investigation note` | Source comment rather than a visible cause |

Configuration namespace: `config.ishikawa`.

| Keys | Value / effect |
| --- | --- |
| `diagramPadding` | Numeric outside margin |
| `useMaxWidth` | Boolean responsive sizing |

```mermaid
ishikawa
  Late workshop confirmations
    Delivery
      Mail queue grows during registration
      Retry interval is too long
    Application
      Confirmation waits for report generation
      Worker shares a small thread pool
    Operations
      Queue depth has no alert
      Peak registration was not rehearsed
```

Use a small number of cause categories whose names readers can distinguish. The first cause establishes the base indentation; relative depth controls parentage thereafter. Consistent spaces make the structure visible in both the editor and the exported diagram. Further nesting can distinguish an observed symptom from an underlying condition without requiring another diagram language.

**Options.** `config.ishikawa.diagramPadding` sets the outside margin and `useMaxWidth` controls responsive sizing. The hierarchy, number of categories, and label lengths do most of the layout work. Shorten a crowded branch or divide the investigation into multiple effects before shrinking the text. The effect itself also supplies the diagram's title, so avoid adding a separate pseudo-heading as another content line.

**Common mistakes and offline caveats.** Multiple root problems do not create separate fish; later lines become causes under the first effect. Extra indentation can place a whole category under the previous cause. Arrows and node IDs from flowcharts do not belong in this language. The drawing organizes hypotheses and evidence supplied by the author; a cause appearing on a bone does not establish causation or priority. Label uncertain statements accordingly in the surrounding report. The complete hierarchy is embedded text, with no incident tracker or monitoring lookup. Preserve supporting evidence locally if readers must review it without a network connection.

Implementation reference: bundled Ishikawa parser, indentation stack in its database, renderer, and `IshikawaDiagramConfig`. Optional reference: [official Ishikawa syntax](https://mermaid.js.org/syntax/ishikawa.html).

## Venn diagrams (`venn-beta`)

Choose Venn diagrams for membership and overlap between a few sets: permissions, capabilities, or groups sharing responsibilities. The header is `venn-beta`. `set` declares an individual set; the DSL's `union` statement describes its shared overlap with other named sets. Despite that token's name, use it for the overlapping region rather than the full combined area of mathematical set union.

| Syntax | Meaning |
| --- | --- |
| `venn-beta` | Diagram header |
| `title Shared capabilities` | Optional title |
| `set A` / `set A["Alpha"]` | Declare a set, optionally with a display label |
| `set A["Alpha"]:20` | Declare a set with numeric size |
| `union A,B["Shared"]:4` | Shared region of earlier-declared sets |
| `union A,B,C["All three"]:2` | Higher-order overlap |
| Indented `text note["Detail"]` | Place text in the preceding set/overlap |
| `style A fill:#dbeafe,stroke:#2563eb` | Region styling |
| `style A,B fill-opacity:0.4` | Styling for the named overlap |

Configuration namespace: `config.venn`.

| Keys | Value / effect |
| --- | --- |
| `width`, `height`, `padding` | Numeric canvas size and margin |
| `theme`, `look` | Diagram-scoped Mermaid theme and look |
| `useDebugLayout` | Boolean placement debugging |

```mermaid
venn-beta
  title Workshop volunteer responsibilities
  set Setup["Room setup"]:24
  set Welcome["Welcome desk"]:20
  set Safety["Safety checks"]:18
  union Setup,Welcome["Arrival preparation"]:6
  union Setup,Safety["Room inspection"]:5
  union Welcome,Safety["Visitor guidance"]:4
  union Setup,Welcome,Safety["Shift lead"]:2
```

Bracketed labels separate a short identifier from visible text. A `:number` suffix supplies an area size. When sizes are omitted, the database supplies defaults; do not interpret an unmeasured diagram as a quantitative survey. Declare every set before using it in an overlap. The renderer supplies implied pairwise overlap regions for a higher-order overlap when necessary.

**Options.** `config.venn.width`, `height`, and `padding` size the canvas. `theme` and `look` can be scoped under `venn`. A `style Setup fill:#dbeafe,stroke:#2563eb` statement colors a region; styles also support text color, stroke width, and fill opacity. An indented `text noteId["Visible note"]` after a set or overlap attaches a text item there. Keep notes short because small overlap regions offer little label space. `useDebugLayout` is intended for inspecting placement rather than presentation.

**Common mistakes and offline caveats.** Unknown set IDs and one-ID `union` statements fail validation. Overlap sizes should be consistent with the individual set sizes; impossible combinations cannot yield a faithful geometric picture. More sets and long labels make the layout harder to read, even if the syntax remains valid. The renderer uses a local geometric layout, not a membership database. It neither counts participants nor confirms that the pictured overlap exists. All shapes and labels are generated locally; use text and embedded colors instead of expecting an external illustration to load into a region.

Implementation reference: bundled Venn parser, subset database, overlap completion and geometry renderer, and `VennDiagramConfig`. Optional reference: [official Venn syntax](https://mermaid.js.org/syntax/venn.html).

## Wardley maps (`wardley-beta`)

Choose a Wardley map when discussing a value chain together with how evolved its components are. It combines dependency links with author-selected positions, so it is useful for examining sourcing or investment choices. It is not a project schedule. Start with `wardley-beta`; positions use **[visibility, evolution]**, which means vertical position first and horizontal position second.

| Syntax | Meaning |
| --- | --- |
| `wardley-beta` | Diagram header |
| `title Value chain` | Optional title |
| `anchor Member [0.9, 0.8]` | User/need anchor at visibility then evolution |
| `component "Capacity rules" [0.6, 0.3]` | Positioned component |
| `component Store [0.2, 0.9] label [-30, 10]` | Component with label offsets in drawing units |
| `component Legacy [0.3, 0.4] (inertia)` | Mark resistance to change |
| `Member -> "Capacity rules"` | Dependency between declared names |
| `note "Review this choice" [0.5, 0.6]` | Positioned note |
| `evolve Store 0.95` | Evolution target, retaining the component's visibility |
| `evolution Genesis -> Custom -> Product -> Commodity` | Custom stage labels |
| `pipeline Store { … }` | Alternative components sharing the parent's visibility |
| `component Alternative [0.7]` inside a pipeline | Alternative's evolution coordinate |

Configuration namespace: `config.wardley`.

| Keys | Value / effect |
| --- | --- |
| `width`, `height`, `padding` | Numeric canvas size and padding |
| `nodeRadius`, `nodeLabelOffset` | Numeric node radius and default label offset |
| `axisFontSize`, `labelFontSize` | Numeric axis and component text sizes |
| `showGrid` | Boolean background grid |

```mermaid
wardley-beta
  title Workshop reservation capability
  anchor Member [0.94, 0.90]
  component "Reserve a place" [0.78, 0.42]
  component "Capacity rules" [0.58, 0.30]
  component "Message delivery" [0.36, 0.86]
  component "Record storage" [0.18, 0.92]
  Member -> "Reserve a place"
  "Reserve a place" -> "Capacity rules"
  "Reserve a place" -> "Message delivery"
  "Capacity rules" -> "Record storage"
  note "Revisit the custom rules each term" [0.62, 0.65]
```

Higher visibility places a component nearer the user need. Increasing evolution moves it toward the more established end of the horizontal axis. Use decimal coordinates from zero to one consistently; the parser also accepts percentages, but mixing conventions makes source review harder. An `anchor` marks a user or other value-chain starting point. Dependency endpoints use the same names as their declarations.

**Options and extensions.** `config.wardley` includes `width`, `height`, `padding`, `nodeRadius`, `nodeLabelOffset`, `axisFontSize`, `labelFontSize`, and `showGrid`. `label [offsetX, offsetY]` after a component adjusts a label in drawing units to avoid collisions. `evolution StageOne -> StageTwo -> StageThree -> StageFour` customizes axis stage labels. A `pipeline ComponentName { component "Alternative" [0.7] }` puts alternatives at the parent component's visibility. Declare the parent first. Notes require quoted text. Numbered annotations can preserve longer explanations without putting a paragraph beside every node.

**Common mistakes and offline caveats.** Swapping visibility and evolution can produce a plausible-looking but misleading map. Component coordinates, label offsets, and the coordinates used by some advanced trend statements have different roles; do not apply a label offset as if it were a normalized map position. Coordinate bounds are checked, but the renderer cannot judge whether a capability is actually commoditized. Treat positions as explicit analytical claims and record their rationale. Names and numbers are embedded; no market data, vendor catalogue, or map service is contacted. Add relevant assumptions to local documentation so the exported image remains understandable later.

Implementation reference: bundled Wardley parser coordinate normalization, builder, database, renderer, and `WardleyDiagramConfig`. Optional reference: [official Wardley syntax](https://mermaid.js.org/syntax/wardley.html).

## Cynefin (`cynefin-beta`)

Choose Cynefin when a group needs to discuss what kind of situation it faces and how that affects its response. The diagram groups items into five domains rather than plotting numerical scores. Use the header `cynefin-beta`, then domain names followed by quoted items. A new domain keyword switches the destination for following items.

| Syntax | Meaning |
| --- | --- |
| `cynefin-beta` | Diagram header |
| `title Season planning` | Optional title |
| `clear` | Begin the clear domain |
| `complicated` | Begin the complicated domain |
| `complex` | Begin the complex domain |
| `chaotic` | Begin the chaotic domain |
| `confusion` | Begin the central confusion domain |
| `"Item label"` | Item inside the most recently opened domain |
| `complex --> complicated` | Domain transition |
| `complicated --> clear : "Procedure established"` | Transition with a quoted explanation |

Configuration namespace: `config.cynefin`.

| Keys | Value / effect |
| --- | --- |
| `width`, `height`, `padding` | Numeric canvas size and padding |
| `showDomainDescriptions` | Boolean decision-model/practice labels |
| `boundaryAmplitude` | Numeric boundary waviness; `0` draws straight boundaries |
| `seed` | Nonzero numeric seed for repeatable boundaries; `0` derives it from the render ID |

```mermaid
---
config:
  cynefin:
    seed: 7
    showDomainDescriptions: true
---
cynefin-beta
  title Preparing a new workshop season
  clear
    "Publish the approved class timetable"
  complicated
    "Assess access requirements for the venue"
  complex
    "Discover which new class format attracts repeat visits"
  chaotic
    "Respond to a sudden venue closure"
  confusion
    "Investigate an unexplained booking drop"
  chaotic --> complex : "Immediate disruption contained"
  complicated --> clear : "Procedure documented"
```

Use `clear` for an understood repeatable response, `complicated` where analysis or expertise is needed, `complex` where experiments help reveal patterns, `chaotic` for an immediate stabilizing response, and `confusion` while the nature of the situation remains uncertain. These are discussion categories, not severity rankings. A serious task may still have a clear procedure, while a low-impact question can remain complex.

**Options.** `config.cynefin.width`, `height`, and `padding` size the diagram. `showDomainDescriptions` controls the explanatory response labels. `boundaryAmplitude` adjusts the waviness of domain boundaries; zero makes them straight. A nonzero `seed` makes those boundaries reproducible across renders. Top-level transitions use `sourceDomain --> destinationDomain : "Explanation"`. They show a proposed or observed domain change; they do not move a specific item automatically. Self-loop transitions are skipped by the implementation.

**Common mistakes and offline caveats.** Items must be quoted. A repeated domain block replaces its earlier stored list in this version, so collect each domain's items together. Keep lists short: the layout has fixed domain regions, and long quadrant lists can overflow. The central confusion area can summarize excess items, so an export may not show every central label verbatim. Do not treat a transition as an executed workflow or a prediction. All classification and text are supplied by the author, with no assessment engine or live incident integration. Use short local explanations and a stable seed when comparing exported revisions.

Implementation reference: bundled Cynefin parser, domain map, transition filtering, boundaries and renderer, and `CynefinDiagramConfig`. Optional reference: [official Cynefin syntax](https://mermaid.js.org/syntax/cynefin.html).

## Railroad expressions

Start with `railroad-beta`. A railroad diagram visualizes paths through a grammar. It describes what a valid expression can contain; it does not execute a parser against user data. Each named rule has the form `name = expression;`. The final semicolon is required. Function names are case-sensitive, and string arguments must be quoted.

```mermaid
railroad-beta
entry = sequence(nonterminal("name"), zeroOrMore(sequence(terminal(","), nonterminal("name"))));
name = choice(terminal("oak"), terminal("pine"));
```

| Expression | Grammar meaning |
| --- | --- |
| `terminal("value")` | A literal token shown in a terminal box |
| `nonterminal("rule")` | A reference to another rule |
| `sequence(first, second)` | Take each expression in order |
| `choice(first, second)` | Take one alternative |
| `optional(expression)` | Take the expression zero or one time |
| `oneOrMore(expression)` | Repeat at least once |
| `zeroOrMore(expression)` | Repeat any number of times, including none |
| `special("annotation")` | A special condition described as text |

Arguments can nest. A comma separates function arguments; `terminal(",")` represents an actual comma in the language being described. That distinction is why quoting and balanced parentheses matter. A nonterminal reference documents a rule relationship and is not a fetched dependency. Include the referenced rules locally so a reader has the complete grammar.

The railroad configuration namespace exposes layout and appearance settings such as `compactMode`, `padding`, `verticalSeparation`, `horizontalSeparation`, `arcRadius`, `fontSize`, `showMarkers`, terminal/nonterminal fills, and line colors. Add them under `config.railroad` in YAML front matter when needed. Text and spacing settings affect readability, not grammar meaning.

Common errors are a missing rule semicolon, lowercase `oneormore` instead of `oneOrMore`, passing unquoted text to `terminal`, and using an EBNF infix expression inside the combinator grammar. Use the separate EBNF header when you want infix notation.

Reference basis: bundled `railroadParser`, `railroadTypes`, `railroadDb`, and `railroadRenderer` in Mermaid 12.3.0; the function forms above match the installed grammar.

## Railroad EBNF

Start with `railroad-ebnf-beta`. Rules use `name = expression;`. EBNF is useful for a concise language specification with alternatives, optional parts, and repetition. This renderer's accepted notation is defined by its bundled EBNF parser; another EBNF dialect may use punctuation differently.

```mermaid
railroad-ebnf-beta
entry = name, { ",", name };
name = "oak" | "pine";
```

| Form | Meaning |
| --- | --- |
| `"literal"` or `'literal'` | A terminal string |
| `ruleName` | A nonterminal reference |
| `a, b` | Sequence / concatenation |
| `a \| b` | Choice between alternatives |
| `(expression)` | Group an expression |
| `[expression]` | Optional expression |
| `{expression}` | Zero or more repetitions |
| `expression?` | Optional postfix form |
| `expression*` | Zero-or-more postfix form |
| `expression+` | One-or-more postfix form |
| `? descriptive condition ?` | A special sequence rendered as an annotation |

Use grouping when an operator should apply to several terms. For example, a repeated comma-and-name pair differs from repeating the name alone after one comma. Keep punctuation inside quotes when it is a literal token. A rule's final `;` belongs to the EBNF document; a quoted `";"` belongs to the language the document describes.

The parser also has repetition and exception constructs beyond the introductory forms. An exception is drawn as descriptive grammar content; a railroad picture is not a validator for a complete EBNF standard. Prefer simple explicit alternatives when the intended exception would otherwise need a long explanation. All four railroad input dialects feed the same local renderer and share railroad layout/color options.

Common mistakes include using ABNF `/` alternatives, omitting commas from this EBNF sequence notation, leaving a closing bracket or brace unmatched, and copying a production without its semicolon. Do not assume a reference to a rule causes the application to retrieve a grammar file.

Reference basis: bundled `createRailroadEbnfServices` grammar and `ebnfParser` transforms in Mermaid 12.3.0.

## Railroad ABNF

Start with `railroad-abnf-beta`. A production uses `rule = alternatives;`. The **semicolon terminates each rule in this renderer's dialect**, including the last rule. This differs from familiar ABNF documents where a semicolon can introduce a comment, so retain the examples' exact form.

```mermaid
railroad-abnf-beta
entry = name *( "," name );
name = "oak" / "pine";
```

| Form | Meaning |
| --- | --- |
| `"literal"` | A string terminal |
| `name` | A rule reference |
| `a b` | Concatenation in order |
| `a / b` | Alternative |
| `(expression)` | Grouping |
| `[expression]` | Optional group |
| `*expression` | Zero or more repetitions |
| `1*expression` | One or more repetitions |
| `2*4expression` | Repetition with lower and upper bounds |
| `3expression` | Exactly three repetitions |
| `%x30-39` | A numeric terminal expression, displayed as its notation |

The parser reads a repetition prefix, then the element it qualifies. Use a group when a count applies to several elements. Repetition bounds are diagram metadata used by the renderer; an image does not test runtime input or prove that a larger protocol specification is complete. Numeric terminal expressions are shown as labels rather than expanded into an external character database.

ABNF and EBNF are not interchangeable. ABNF uses `/` for alternatives and whitespace for concatenation; the EBNF chapter uses `|` and commas. Keep rule names, quotes, groups, and terminators consistent throughout one document. Define supporting rules in the same source when readers need to understand them.

Common mistakes are using `|`, adding an EBNF comma between every symbol, assuming that a missing referenced rule will be downloaded, or treating this bundled beta grammar as a full protocol-validation implementation. Theme and railroad layout settings change the drawing but do not change repetition counts.

Reference basis: bundled `createRailroadAbnfServices`, `abnfParser`, and shared railroad AST/rendering types in Mermaid 12.3.0.

## Railroad PEG

Start with `railroad-peg-beta`. A production uses `name <- expression;`. Each rule needs its final semicolon in this renderer. PEG notation is useful when you want ordered alternatives, postfix repetition, and lookahead annotations in a compact grammar reference.

```mermaid
railroad-peg-beta
entry <- name ("," name)*;
name <- "oak" / "pine";
```

| Form | Meaning |
| --- | --- |
| `"literal"` or `'literal'` | A literal terminal |
| `ruleName` | A nonterminal reference |
| `a b` | Sequence |
| `a / b` | Ordered choice |
| `(expression)` | Grouping |
| `expression?` | Optional |
| `expression*` | Zero or more |
| `expression+` | One or more |
| `&expression` | Positive lookahead, drawn as a special annotation |
| `!expression` | Negative lookahead, drawn as a special annotation |
| `.` | Any-symbol expression, drawn as a special annotation |

Ordering is part of PEG semantics: a more general alternative before a more specific alternative may consume input differently in a real PEG parser. A railroad chart presents the alternatives and annotations; it does not execute them. The bundled transform draws lookahead as explanatory labels, rather than simulating its zero-width behavior.

Keep the grammar small enough that the reader can follow each path. Share repeated structures through nonterminal rules instead of copying a large sequence into multiple branches. Use the same railroad theme/layout options as the other three dialects; no generated parser or remote grammar package is required.

Common mistakes are using `=` instead of `<-`, substituting EBNF `|` for ordered `/`, leaving a rule unterminated, or assuming a `!` annotation represents a running validation check. Give readers a written explanation when a special condition cannot be conveyed by the path alone.

Reference basis: bundled `createRailroadPegServices` and `pegParser` transforms in Mermaid 12.3.0.

## Engine information

The diagnostic header is `info`. It asks the bundled engine to render its information display. It is a useful syntax smoke test when you want to distinguish a renderer/loading problem from a problem in a larger document.

```mermaid
info
```

This is a diagnostic diagram, not a graph language. Do not append flowchart nodes, sequence participants, grammar rules, or an application version you expect the engine to look up. It does not contact a service to retrieve the latest Mermaid release. The version relevant to this reference is the application's bundled dependency, 12.3.0.

Reference basis: bundled `infoDetector` and `infoDiagram` in Mermaid 12.3.0.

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
