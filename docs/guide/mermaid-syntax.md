# Mermaid Syntax Reference

This plugin supports a subset of [Mermaid.js](https://mermaid.js.org/) syntax. All parsing happens at build time with zero dependencies.

## Diagram types

| Type | Header | Directions |
|------|--------|------------|
| Flowchart | `graph TD` or `flowchart LR` | `TD`, `TB`, `BT`, `LR`, `RL` |
| Sequence | `sequenceDiagram` | — |
| Class | `classDiagram` | Optional `direction TD` etc. |

## Flowchart

### Node shapes

| Shape | Syntax | Example |
|-------|--------|---------|
| Rectangle | `[text]` | `A[Start]` |
| Rounded | `(text)` | `A(Process)` |
| Circle | `((text))` | `A((Hub))` |
| Double circle | `(((text)))` | `A(((End)))` |
| Stadium / pill | `([text])` | `A([Terminal])` |
| Subroutine | `[[text]]` | `A[[Function]]` |
| Cylinder | `[(text)]` | `A[(Database)]` |
| Hexagon | `{{text}}` | `A{{Prepare}}` |
| Diamond | `{text}` | `A{Decision?}` |
| Asymmetric | `>text]` | `A>Flag]` |
| Parallelogram | `[/text/]` | `A[/Input/]` |
| Parallelogram alt | `[\text\]` | `A[\Output\]` |
| Trapezoid | `[/text\]` | `A[/Wide\]` |
| Trapezoid alt | `[\text/]` | `A[\Narrow/]` |

Implicit nodes (ID without shape syntax) default to rectangles: `A --> B` creates two rectangles.

### Labels

Use `<br/>` or `\n` in labels to create multiple lines:

```mermaid
graph LR
  A[First line\nSecond line] --> B[Single line]
```

Put a label in quotes when it has brackets in it: `A["Stage (left)"]`. Use `#quot;` for a quote and `#35;` for a `#`. Simple HTML tags such as `<b>` are removed and the text is kept.

### Edge types

| Pattern | Style | Arrow | Example |
|---------|-------|-------|---------|
| `-->` | solid | arrow | `A --> B` |
| `---` | solid | none | `A --- B` |
| `--o` | solid | circle | `A --o B` |
| `--x` | solid | cross | `A --x B` |
| `-.->` | dotted | arrow | `A -.-> B` |
| `==>` | thick | arrow | `A ==> B` |
| `===` | thick | none | `A === B` |
| `-.-` | dotted | none | `A -.- B` |
| `<-->` | solid | arrow at both ends | `A <--> B` |
| `~~~` | invisible | none | `A ~~~ B` |

Longer dashes increase the minimum edge length: `---->` spans more ranks than `-->`.

### Edge labels

```mermaid
graph TD
  A{Choice} -->|Yes| B[Accept]
  A -->|No| C[Reject]
```

The text can also be inside the edge: `A -- text --> B`, `A == text ==> B` and `A -. text .-> B`.

### Node chains

Multiple edges on one line:

```mermaid
graph LR
  A --> B --> C --> D
```

Use `&` for more nodes at once: `A & B --> C & D` draws four edges.

### Subgraphs

```mermaid
graph TD
  subgraph Frontend [Frontend Layer]
    A[React] --> B[Components]
  end
  subgraph Backend [Backend Layer]
    C[API] --> D[Database]
  end
  B --> C
```

Subgraphs can be nested. The title is optional: `subgraph Front of house` uses the text as both ID and title. An edge to a whole subgraph is not supported.

### Comments

Lines starting with `%%` are ignored:

```
graph TD
  %% This is a comment
  A --> B
```

### Name and description for screen readers

A screen reader says what kind of diagram it is, and then what it shows: `River → Storm: yes; Storm → Encore`. Write your own with `accTitle` and `accDescr`, as in Mermaid. They work in all three types of diagrams:

```mermaid
graph LR
  accTitle: From rehearsal to stage
  accDescr: The band rehearses, and then plays if the venue is free.
  A[Rehearse] --> B{Venue free?}
  B -->|Yes| C[Play]
```

A longer description goes in braces: `accDescr { … }`, on as many lines as you like.

### Ignored directives

The following are read but have no effect, because they only change how a diagram looks: `direction`, `classDef`, `class`, `:::name`, `style`, `linkStyle`, `click`. The same goes for `%%{init}%%` and frontmatter with settings.

---

## Sequence diagram

### Participants

```
sequenceDiagram
  participant Alice
  actor Bob
  participant Carol as Carol Smith
```

`participant` renders as a box, `actor` as a stick figure. The `as` clause sets a display label.

Participants referenced in messages are auto-created if not declared.

### Messages

| Arrow | Line | Head | Example |
|-------|------|------|---------|
| `->` | solid | open | `Alice -> Bob: text` |
| `->>` | solid | arrow | `Alice ->> Bob: text` |
| `-x` | solid | cross | `Alice -x Bob: text` |
| `-)` | solid | open | `Alice -) Bob: text` |
| `-->` | dotted | open | `Alice --> Bob: text` |
| `-->>` | dotted | arrow | `Alice -->> Bob: text` |
| `--x` | dotted | cross | `Alice --x Bob: text` |
| `--)` | dotted | open | `Alice --) Bob: text` |

### Activation

Activation is read, but not drawn. Inline with `+` (activate) and `-` (deactivate):

```
Alice ->>+ Bob: Request
Bob -->>- Alice: Response
```

Or standalone:

```
activate Alice
deactivate Alice
```

### Numbers

`autonumber` puts a number before each message.

### Notes

```
Note right of Alice: Important
Note left of Bob: Reminder
Note over Alice,Bob: Shared note
```

### Blocks

| Type | Description |
|------|-------------|
| `loop` | Loop block |
| `alt` / `else` | If-then-else |
| `opt` | Optional |
| `par` / `and` | Parallel |
| `critical` / `option` | Critical section |
| `break` | Break |
| `rect` | Box region |

```
sequenceDiagram
  Alice ->> Bob: Request
  alt Success
    Bob -->> Alice: 200 OK
  else Failure
    Bob -->> Alice: 500 Error
  end
```

Blocks can be nested without depth limit.

---

## Class diagram

### Class declaration

```
classDiagram
  class Animal
  class Dog~Breed~
  class Cat : Feline
```

Generics use `~Type~` syntax. The `: Label` syntax sets a display label.

### Class body

```
classDiagram
  class Animal {
    +String name
    -int age
    +eat(food) void
    #sleep() void
  }
```

### Member visibility

| Prefix | Visibility |
|--------|------------|
| `+` | public |
| `-` | private |
| `#` | protected |
| `~` | internal |

Suffixes: `$` for static, `*` for abstract.

### Annotations

```
classDiagram
  class List~T~ {
    <<Interface>>
    +add(item) void
    +size() int
  }
```

Supported: `<<Interface>>`, `<<Abstract>>`, `<<Enumeration>>`, `<<Service>>`.

### Relationships

| Pattern | Type | Description |
|---------|------|-------------|
| `<\|--` | Inheritance | Solid line, triangle head |
| `*--` | Composition | Solid line, filled diamond |
| `o--` | Aggregation | Solid line, open diamond |
| `<..` | Realization | Dashed line, triangle head |
| `..>` | Dependency | Dashed line, arrow head |
| `-->` | Association | Solid line, arrow head |
| `--` | Link (solid) | Solid line, no head |
| `..` | Link (dashed) | Dashed line, no head |

All patterns work in both directions (e.g. `<|--` and `--|>`).

#### Labels and cardinality

```
classDiagram
  Animal <|-- Dog : extends
  Owner "1" --> "*" Pet : owns
```

### Namespaces

```
classDiagram
  namespace Animals {
    class Dog
    class Cat
  }
```

---

## When something is not understood

A diagram is never drawn with a part of it missing. When there is something the plugin does not understand, the code block is shown as it is, and the lines are written as a warning in the build. The same happens to a diagram with more than 500 edges, 50,000 characters, or 2,000 characters in one line.

Set `lenient: true` to draw the rest of the diagram anyway.

## Differences from mermaid.js

### Supported

- Flowcharts with all 14 node shapes
- All edge styles and arrow types
- Nested subgraphs
- Sequence diagrams with participants, actors, messages, notes, and control blocks
- Class diagrams with members, relationships, annotations, generics, and namespaces
- Comments (`%%`)
- `accTitle` and `accDescr`

### Not supported

- State diagrams, ER diagrams, Gantt charts, pie charts, git graphs, and other diagram types
- Styling directives (`classDef`, `style`, `click`). They are ignored.
- Markdown in labels (bold, italic, links)
- HTML in labels, apart from `<br/>`
- Titles in frontmatter
- Edges to a whole subgraph, and the `A@{ … }` syntax
- `box`, `create` and `destroy` in sequence diagrams
- Notes in class diagrams
- Fontawesome icons
- Interaction callbacks
- Theme configuration blocks
