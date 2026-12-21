import { defineComponent, shallowRef, computed, watch, onMounted } from 'vue';
import { EVENT_DESELECT, EVENT_SELECT, EVENT_SELECTION_CLEARED, uuid } from "@visuallyjs/browser-ui";
import { useSurface, useVisuallyJsUpdate } from "@visuallyjs/browser-ui-vue";
import { getAssigneeInfo, PRIORITIES } from "./constants";
import { useKanbanFilter } from "./FilterContext";
function getLaneLabel(config, rawValue) {
  if (!rawValue) return config.emptyLabel;
  if (config.field === "priority") {
    const meta = PRIORITIES.find(p => p.id === rawValue);
    return meta ? `${meta.label} Priority` : rawValue;
  }
  return rawValue;
}
const SwimlaneBoard = defineComponent({
  name: "SwimlaneBoard",
  inheritAttrs: false,
  props: ["config"],
  setup(props) {
    const surface = useSurface();
    const model = computed(() => surface.value?.model);
    const filters = useKanbanFilter();
    const revision = shallowRef(0);
    const selectedId = shallowRef(null);
    const collapsedLanes = shallowRef({});
    const draggedNodeId = shallowRef(null);
    const dragOverCell = shallowRef(null);
    useVisuallyJsUpdate(() => {
      revision.value = revision.value + 1;
    });
    onMounted(() => watch([() => model.value], (_, __, onCleanup) => {
      if (!model.value) return;
      const syncSelection = () => {
        const sel = model.value.getSelection();
        const nodes = sel.getNodes();
        const groups = sel.getGroups();
        if (nodes.length === 1) {
          selectedId.value = nodes[0].id;
        } else if (groups.length === 1) {
          selectedId.value = groups[0].id;
        } else {
          selectedId.value = null;
        }
      };
      syncSelection();
      const events = [EVENT_SELECT, EVENT_DESELECT, EVENT_SELECTION_CLEARED];
      events.forEach(ev => model.value.bind(ev, syncSelection));
      onCleanup(() => {
        events.forEach(ev => model.value.unbind(ev, syncSelection));
      });
    }, {
      immediate: true,
      flush: "post"
    }));
    function toggleLane(laneKey) {
      collapsedLanes.value = {
        ...collapsedLanes.value,
        [laneKey]: !collapsedLanes.value[laneKey]
      };
    }
    function handleDrop(e, targetGroup, targetLaneValue) {
      e.preventDefault();
      dragOverCell.value = null;
      const nodeId = draggedNodeId.value || e.dataTransfer.getData("text/plain");
      draggedNodeId.value = null;
      if (!nodeId || !model.value) return;
      const node = model.value.getNode(nodeId);
      if (!node) return;
      const sourceGroup = node.group;
      const sameGroup = sourceGroup?.id === targetGroup.id;
      const currentFieldValue = String(node.data[props.config.field] ?? "").trim();
      if (sameGroup && currentFieldValue === targetLaneValue) return;
      const nextOrder = targetGroup.getMembers().length;
      model.value.transaction(() => {
        if (!sameGroup) {
          model.value.addToGroup(node, targetGroup);
        }
        const updates = {
          [props.config.field]: targetLaneValue
        };
        if (!sameGroup) {
          updates.order = nextOrder;
        }
        model.value.updateNode(node, updates);
      });
    }
    function handleQuickAdd(targetGroup, targetLaneValue, event) {
      if (event.key !== "Enter" || !model.value) return;
      const input = event.currentTarget;
      const trimmed = input.value.trim();
      if (!trimmed) return;
      const node = model.value.addNode({
        group: targetGroup.id,
        id: uuid(),
        order: targetGroup.getMembers().length,
        name: trimmed,
        description: "",
        priority: props.config.field === "priority" && targetLaneValue ? targetLaneValue : "medium",
        tag: props.config.field === "tag" ? targetLaneValue : "",
        assignee: props.config.field === "assignee" ? targetLaneValue : "",
        [props.config.field]: targetLaneValue
      });
      input.value = "";
      model.value.setSelection(node);
    }
    function renderLaneBadge(rawValue) {
      if (props.config.field === "assignee" && rawValue) {
        const info = getAssigneeInfo(rawValue);
        if (info) {
          return <span class="vjs-kanban-avatar" style={{
            backgroundColor: info.bg,
            color: info.fg
          }}>
                        {info.initials}
                    </span>;
        }
      }
      if (props.config.field === "priority" && rawValue) {
        return <span class={`vjs-kanban-lane-prio-dot vjs-kanban-lane-prio-${rawValue}`} />;
      }
      return null;
    }
    return () => {
      void revision.value;
      if (!model.value) return null;
      const groups = model.value.getGroups();
      const allNodes = model.value.getNodes();
      // Filter nodes using the shared search & priority filter
      const normalizedQuery = filters.value.query.trim().toLowerCase();
      const visibleNodes = allNodes.filter(n => {
        const name = n.data.name || "";
        const description = n.data.description || "";
        const tag = n.data.tag || "";
        const assignee = n.data.assignee || "";
        const prio = n.data.priority || "medium";
        const matchesPrio = filters.value.priority === "all" || prio === filters.value.priority;
        const matchesQuery = !normalizedQuery || name.toLowerCase().includes(normalizedQuery) || description.toLowerCase().includes(normalizedQuery) || tag.toLowerCase().includes(normalizedQuery) || assignee.toLowerCase().includes(normalizedQuery);
        return matchesPrio && matchesQuery;
      });
      // Discover ordered swimlane buckets generically from config.field
      const laneValues = [];
      const seen = new Set();
      let hasEmpty = false;
      if (props.config.fixedOrder) {
        for (const val of props.config.fixedOrder) {
          laneValues.push(val);
          seen.add(val);
        }
      }
      const discovered = [];
      for (const node of allNodes) {
        const raw = String(node.data[props.config.field] ?? "").trim();
        if (!raw) {
          hasEmpty = true;
        } else if (!seen.has(raw)) {
          seen.add(raw);
          discovered.push(raw);
        }
      }
      discovered.sort((a, b) => a.localeCompare(b));
      laneValues.push(...discovered);
      if (hasEmpty) {
        laneValues.push("");
      }
      const gridStyle = {
        gridTemplateColumns: `repeat(${Math.max(1, groups.length)}, minmax(280px, 1fr))`
      };
      return <div class="vjs-kanban-swimlane-board" onClick={() => model.value.clearSelection()}>
            {/* Column Headers */}
            <div class="vjs-kanban-swimlane-col-headers" style={gridStyle}>
                {groups.map(group => {
            const count = group.getMembers().length;
            const wipLimit = Number(group.data.wipLimit) || 0;
            const isOverWip = wipLimit > 0 && count > wipLimit;
            const isSelected = selectedId.value === group.id;
            return <div key={group.id} class={`vjs-kanban-swimlane-col-header ${isSelected ? "vjs-kanban-swimlane-col-selected" : ""} ${isOverWip ? "vjs-kanban-lane-over-wip" : ""}`}>
                            <div class="vjs-kanban-lane-color" style={{
                backgroundColor: group.data.color || "#64748b"
              }} />
                            <span class="vjs-kanban-lane-title">{group.data.title}</span>
                            <span class={`vjs-kanban-wip-badge ${isOverWip ? "vjs-kanban-wip-exceeded" : ""}`} title={wipLimit > 0 ? `WIP Limit: ${wipLimit}` : `${count} tasks`}>
                                {wipLimit > 0 ? `${count} / ${wipLimit}` : count}
                            </span>
                            <button type="button" class="vjs-kanban-lane-btn vjs-kanban-swimlane-col-edit" title="Edit column" onClick={e => {
                e.stopPropagation();
                model.value.setSelection(group);
              }}>
                                ✎
                            </button>
                        </div>;
          })}
            </div>

            {/* Swimlane Rows */}
            <div class="vjs-kanban-swimlane-rows">
                {laneValues.map(laneValue => {
            const laneKey = `${props.config.field}:${laneValue}`;
            const isCollapsed = collapsedLanes.value[laneKey] === true;
            const laneNodes = visibleNodes.filter(n => String(n.data[props.config.field] ?? "").trim() === laneValue);
            return <div key={laneKey} class="vjs-kanban-swimlane">
                            <div class="vjs-kanban-swimlane-header" onClick={e => {
                e.stopPropagation();
                toggleLane(laneKey);
              }}>
                                <span class="vjs-kanban-swimlane-chevron">
                                    {isCollapsed ? "▸" : "▾"}
                                </span>
                                {renderLaneBadge(laneValue)}
                                <span class="vjs-kanban-swimlane-title">
                                    {getLaneLabel(props.config, laneValue)}
                                </span>
                                <span class="vjs-kanban-swimlane-count">
                                    {laneNodes.length}
                                </span>
                            </div>

                            {!isCollapsed && <div class="vjs-kanban-swimlane-grid" style={gridStyle}>
                                    {groups.map(group => {
                  const cellKey = `${laneKey}::${group.id}`;
                  const cellNodes = laneNodes.filter(n => n.group?.id === group.id).sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0));
                  const isOver = dragOverCell.value === cellKey;
                  return <div key={cellKey} class={`vjs-kanban-swimlane-cell ${isOver ? "vjs-kanban-swimlane-cell-over" : ""}`} onDragover={e => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (dragOverCell.value !== cellKey) {
                      dragOverCell.value = cellKey;
                    }
                  }} onDragleave={e => {
                    const related = e.relatedTarget;
                    if (!related || !e.currentTarget.contains(related)) {
                      dragOverCell.value = dragOverCell.value === cellKey ? null : dragOverCell.value;
                    }
                  }} onDrop={e => handleDrop(e, group, laneValue)}>
                                                {cellNodes.map(node => {
                      const prio = node.data.priority || "medium";
                      const prioMeta = PRIORITIES.find(p => p.id === prio) || PRIORITIES[1];
                      const assignee = getAssigneeInfo(node.data.assignee);
                      const isSelected = selectedId.value === node.id;
                      const isDragging = draggedNodeId.value === node.id;
                      return <div key={node.id} class={`vjs-kanban-item ${isSelected ? "vjs-kanban-item-selected" : ""} ${isDragging ? "vjs-drag-active" : ""}`} draggable={true} onDragstart={e => {
                        draggedNodeId.value = node.id;
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", node.id);
                      }} onDragend={() => {
                        draggedNodeId.value = null;
                        dragOverCell.value = null;
                      }} onClick={e => {
                        e.stopPropagation();
                        model.value.setSelection(node);
                      }}>
                                                            <button type="button" class="vjs-kanban-item-delete" title="Delete task" aria-label="Delete task" onClick={e => {
                          e.stopPropagation();
                          model.value.removeNode(node);
                        }}>
                                                                ×
                                                            </button>

                                                            <div class="vjs-kanban-item-title">
                                                                {node.data.name || "Untitled task"}
                                                            </div>

                                                            {node.data.description && <div class="vjs-kanban-item-desc">
                                                                    {node.data.description}
                                                                </div>}

                                                            <div class="vjs-kanban-item-footer">
                                                                <div class="vjs-kanban-item-badges">
                                                                    <span class={`vjs-kanban-prio vjs-kanban-prio-${prio}`}>
                                                                        <span class="vjs-kanban-prio-dot" />
                                                                        {prioMeta.shortLabel}
                                                                    </span>
                                                                    {node.data.tag && <span class="vjs-kanban-tag">{node.data.tag}</span>}
                                                                </div>
                                                                {assignee && <span class="vjs-kanban-avatar" style={{
                            backgroundColor: assignee.bg,
                            color: assignee.fg
                          }} title={assignee.name}>
                                                                        {assignee.initials}
                                                                    </span>}
                                                            </div>
                                                        </div>;
                    })}

                                                <input type="text" class="vjs-kanban-swimlane-quick-add" placeholder="+ Add task..." onClick={e => e.stopPropagation()} onKeydown={e => handleQuickAdd(group, laneValue, e)} />
                                            </div>;
                })}
                                </div>}
                        </div>;
          })}
            </div>
        </div>;
    };
  }
});
export default SwimlaneBoard;
