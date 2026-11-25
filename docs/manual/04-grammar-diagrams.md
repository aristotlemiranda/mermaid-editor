# Grammar and diagnostic diagrams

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
