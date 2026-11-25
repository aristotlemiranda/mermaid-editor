# Chart and planning syntax

This chapter documents chart and planning syntax in the local Mermaid 12.3.0 engine. Each `mermaid` block is complete, including any YAML configuration. A `text` block is an incomplete syntax fragment.

Choose the representation by the question you need to answer:

| Question | Diagram header |
| --- | --- |
| How does an experience feel at each step? | `journey` |
| When does work happen, and what must finish first? | `gantt` |
| What share of a total belongs to each category? | `pie` |
| Where do options sit on two qualitative scales? | `quadrantChart` |
| How do measured values compare or change? | `xychart` |
| How do branches and commits relate? | `gitGraph` |
| Which events belong to each period? | `timeline` |
| How do ideas break down into a hierarchy? | `mindmap` |
| Which work items sit in each stage? | `kanban` |
| How is a quantity divided within a hierarchy? | `treemap` |

The tables below are syntax references; their individual rows are not complete diagrams. `%% comment` introduces a source comment. Preserve punctuation and keyword spelling, and use spaces consistently for indentation. Frontmatter options belong under `config`, as shown in the complete examples.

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
