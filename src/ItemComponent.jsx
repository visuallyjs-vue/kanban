import { defineComponent } from 'vue';
import { getAssigneeInfo, PRIORITIES } from "./constants";
import { useKanbanFilter } from "./FilterContext";
const ItemComponent = defineComponent({
  name: "ItemComponent",
  inheritAttrs: false,
  props: ["ctx"],
  setup(props) {
    const {
      obj,
      model
    } = props.ctx;
    const filters = useKanbanFilter();
    return () => {
      const name = props.ctx.data.name || "Untitled task";
      const description = props.ctx.data.description || "";
      const priority = props.ctx.data.priority || "medium";
      const tag = props.ctx.data.tag || "";
      const assignee = getAssigneeInfo(props.ctx.data.assignee);
      const prioMeta = PRIORITIES.find(p => p.id === priority) || PRIORITIES[1];
      const normalizedQuery = filters.value.query.trim().toLowerCase();
      const matchesPriority = filters.value.priority === "all" || priority === filters.value.priority;
      const matchesQuery = !normalizedQuery || name.toLowerCase().includes(normalizedQuery) || description.toLowerCase().includes(normalizedQuery) || tag.toLowerCase().includes(normalizedQuery) || (props.ctx.data.assignee || "").toLowerCase().includes(normalizedQuery);
      const isHidden = !(matchesPriority && matchesQuery);
      function handleDelete(e) {
        e.stopPropagation();
        model.removeNode(obj);
      }
      return <div class={`vjs-kanban-item ${isHidden ? "vjs-kanban-item-hidden" : ""}`} draggable={true}>
            <button type="button" class="vjs-kanban-item-delete" title="Delete task" aria-label="Delete task" onClick={handleDelete}>
                ×
            </button>

            <div class="vjs-kanban-item-title">{name}</div>

            {description && <div class="vjs-kanban-item-desc">{description}</div>}

            <div class="vjs-kanban-item-footer">
                <div class="vjs-kanban-item-badges">
                    <span class={`vjs-kanban-prio vjs-kanban-prio-${priority}`}>
                        <span class="vjs-kanban-prio-dot" />
                        {prioMeta.shortLabel}
                    </span>
                    {tag && <span class="vjs-kanban-tag">{tag}</span>}
                </div>

                {assignee && <span class="vjs-kanban-avatar" style={{
            backgroundColor: assignee.bg,
            color: assignee.fg
          }} title={assignee.name}>
                        {assignee.initials}
                    </span>}
            </div>
        </div>;
    };
  }
});
export default ItemComponent;
