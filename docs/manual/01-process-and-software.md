# Process and software diagrams

This is a local syntax reference: no website, account, server, or plugin is needed to follow it. Copy one complete example into Mermaid Code2Graph's editor, replacing the previous diagram. The opening keyword selects a language; syntax from another diagram family is not automatically interchangeable. Fences marked `mermaid` are complete diagrams. Fences marked `text` are syntax fragments to insert below the appropriate header, not additional complete examples.

This manual targets the Mermaid **12.3.0 installed in this application**. The app keeps strict security and SVG text labels enabled. Source links at section ends are optional author references, not instructions or resources required to render a diagram.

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
