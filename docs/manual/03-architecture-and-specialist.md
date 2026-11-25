# Architecture and specialist diagrams

This volume covers the specialist languages included in this application's Mermaid **12.3.0** dependency. Every Mermaid fence below is a complete document that can be pasted into the local editor. Short syntax patterns are marked `text` because they need your own identifiers or values. The examples use invented systems and measurements; they do not describe a deployed environment.

Configuration belongs in YAML front matter before the diagram header. Diagram options have their own namespaces, such as `config.packet` or `config.wardley`; they are not interchangeable. Keep the source alongside exported images so readers can recover the meaning of arrows, coordinates, and measurements. Headers ending in `-beta` identify languages whose syntax may change in a later Mermaid upgrade. These instructions target the bundled version, and need no network connection, downloaded icon packs, or external images.

The tables are a syntax reference: replace sample IDs and labels with your own values. An ellipsis means omitted content, not a literal Mermaid token. Configuration values shown are examples or allowed choices, rather than a list of defaults. Configuration table keys are relative to the namespace named above each table.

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
