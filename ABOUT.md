---
documentationVersion: 1
visuallyjsVersion: 2
ready: true
---

# Kanban in Vue

Build an interactive Kanban board with drag-and-drop task cards, configurable columns and swimlanes, work-in-progress limits, task priorities and assignments, search and filtering, undo/redo and Mermaid import/export.

> **For coding agents.** This guide explains how the starter works and where to make changes. If you already have it running, jump to [Architecture](#architecture).

## Architecture

The standard board and [SwimlaneBoard](src/SwimlaneBoard.jsx) read the same tasks and column groups. `swimlaneId` changes the presentation. A move edits the model, while search and priority are local display filters.

App provides a computed `filterValue` under [FilterContext](src/FilterContext.jsx). The standard card and swimlane board read the filters with `useKanbanFilter`. Model updates reach the alternate board through `useVisuallyJsUpdate`.

## Project structure

- [App](src/App.jsx) composes the views and binds their inputs.
- [SwimlaneBoard.jsx](src/SwimlaneBoard.jsx) — `SwimlaneBoard` uses the surface model and refreshes after `useVisuallyJsUpdate` reports changes.
- [Global styles](src/index.css) provide the entry point for the layout and theme.

## Initialisation

[main.jsx](src/main.jsx) installs `VisuallyJsPlugin` on the Vue app before mounting `App` on `root` in [index.html](index.html). [Vite](vite.config.js) compiles JSX with the Vue runtime. App receives `/dataset.json` as its URL. Serve the [sample](public/dataset.json) at the site root.

## Data model

The [sample dataset](public/dataset.json) includes these fields on its first node.

```json
{
  "id": "item4",
  "name": "User authentication",
  "group": "todo",
  "order": 0,
  "priority": "high"
}
```

Each card has a stable id, a `group` identifying its column and an `order` within that column. A swimlane uses the configured task field for its row. Changing the assignee can move a card vertically without changing its column.

## Rendering

`swimlaneId` selects the presentation. [FilterContext](src/FilterContext.jsx) provides the same filter to both views.

## User interactions

Choose Assignee and move a card to a different row and column. The board compares the destination group and row with the existing values. If both match, it returns early. Otherwise a model transaction changes group membership, updates the lane field and assigns the destination order when the column changes. Undo should restore both coordinates together.

## Custom functionality

The board filters tasks by priority and searches names, descriptions, tags and assignees. Mermaid transfer omits descriptions, work limits and column colours. Check filters against the original data when comparing the two views.

## Extending the application

Add a searchable field to [ItemComponent](src/ItemComponent.jsx) and [SwimlaneBoard](src/SwimlaneBoard.jsx). Give one sample task a distinct value and search for it in both views. Repeat with the priority filter active.

## Related documentation

See [Building a rich content app](https://visuallyjs.com/docs/apps/building-an-app?lib=vue) for component setup and [Adding interactivity](https://visuallyjs.com/docs/apps/adding-interactivity?lib=vue) for event handling.
