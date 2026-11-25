export const examples = {
  flowchart: `%% A little code. A world of possibilities.
flowchart TD
    A([A bright idea]) --> B[Put it into words]
    B --> C{Does it click?}
    C -->|Not yet| D[Try a new angle]
    D --> B
    C -->|Yes| E[Make it happen]
    E --> F([Share it with the world])

    classDef start fill:#f1ebfc,stroke:#a98acb,color:#76529f
    classDef process fill:#f8f6fd,stroke:#c0addc,color:#66517d
    classDef decision fill:#fff8ec,stroke:#d6b579,color:#917135
    classDef finish fill:#eaf6f0,stroke:#8bbfa6,color:#4d8167

    class A start
    class B,D,E process
    class C decision
    class F finish`,
  sequence: `sequenceDiagram
    participant You
    participant Studio
    participant Diagram

    You->>Studio: Write Mermaid code
    Studio->>Diagram: Render locally
    Diagram-->>You: See your ideas take shape
    You->>Studio: Download PNG, JPG, or PDF
    Studio-->>You: Your file, ready to share

    Note over You,Diagram: Everything stays on your device`,
  class: `classDiagram
    class Diagram {
        +String title
        +String source
        +render()
        +export(format)
    }
    class Editor {
        +String content
        +updateCode()
        +undo()
    }
    class Export {
        +String format
        +Number scale
        +download()
    }
    Editor --> Diagram : creates
    Diagram --> Export : generates`,
  state: `stateDiagram-v2
    [*] --> Draft
    Draft --> Preview : Write code
    Preview --> Draft : Keep editing
    Preview --> Ready : Valid syntax
    Ready --> Preview : Make a change
    Ready --> Downloaded : Export diagram
    Downloaded --> [*]`,
  er: `erDiagram
    PROJECT ||--o{ DIAGRAM : contains
    DIAGRAM ||--o{ EXPORT : generates
    PROJECT {
        int id PK
        string name
    }
    DIAGRAM {
        int id PK
        string title
        string source
    }
    EXPORT {
        int id PK
        string format
        int resolution
    }`,
  gantt: `gantt
    title From idea to launch
    dateFormat YYYY-MM-DD
    axisFormat %b %d
    section Discover
    Gather ideas       :done, ideas, 2026-11-01, 3d
    Map the journey    :done, map, after ideas, 3d
    section Create
    Build a prototype  :active, build, after map, 5d
    Review and refine  :review, after build, 3d
    section Share
    Launch             :milestone, after review, 0d`,
};
