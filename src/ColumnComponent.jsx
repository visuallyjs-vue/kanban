import { defineComponent, shallowRef } from 'vue';
import { uuid } from "@visuallyjs/browser-ui";
import { useVisuallyJsUpdate } from "@visuallyjs/browser-ui-vue";
/**
 * Component for a column in the Kanban board.
 */
const ColumnComponent = defineComponent({
  name: "ColumnComponent",
  inheritAttrs: false,
  props: ["ctx"],
  setup(props) {
    const {
      ui,
      model,
      obj
    } = props.ctx;
    const collapsed = shallowRef(false);
    const memberCount = shallowRef(obj.getMembers().length);
    useVisuallyJsUpdate(() => {
      memberCount.value = obj.getMembers().length;
    });
    return () => {
      const wipLimit = Number(props.ctx.data.wipLimit) || 0;
      const isOverWip = wipLimit > 0 && memberCount.value > wipLimit;
      function addItem(event) {
        if (event.key === "Enter") {
          const input = event.currentTarget;
          const trimmed = input.value.trim();
          if (!trimmed) return;
          const order = obj.getMembers().length;
          const node = model.addNode({
            group: obj.id,
            id: uuid(),
            order,
            name: trimmed,
            description: "",
            priority: "medium",
            tag: "",
            assignee: ""
          });
          setTimeout(() => {
            const el = ui.getRenderedElement(node);
            el?.scrollIntoView({
              block: "nearest"
            });
            model.setSelection(node);
          }, 0);
          input.value = "";
        }
      }
      function handleEdit(e) {
        e.stopPropagation();
        model.setSelection(obj);
      }
      function handleToggleCollapse(e) {
        e.stopPropagation();
        collapsed.value = !collapsed.value;
      }
      return <div class={`vjs-kanban-lane ${collapsed.value ? "vjs-kanban-lane-collapsed" : ""} ${isOverWip ? "vjs-kanban-lane-over-wip" : ""}`} data-vjs-draggable="false">
            <div class="vjs-kanban-lane-header">
                <div class="vjs-kanban-lane-titlebar">
                    <div class="vjs-kanban-lane-color" style={{
              backgroundColor: props.ctx.data.color || "#64748b"
            }} />
                    <div class="vjs-kanban-lane-title">{props.ctx.data.title}</div>
                    <span class={`vjs-kanban-wip-badge ${isOverWip ? "vjs-kanban-wip-exceeded" : ""}`} title={wipLimit > 0 ? `WIP Limit: ${wipLimit}` : `${memberCount.value} tasks`}>
                        {wipLimit > 0 ? `${memberCount.value} / ${wipLimit}` : memberCount.value}
                    </span>
                    <div class="vjs-kanban-lane-actions">
                        <button type="button" class="vjs-kanban-lane-btn" title={collapsed.value ? "Expand column" : "Collapse column"} aria-label={collapsed.value ? "Expand column" : "Collapse column"} onClick={handleToggleCollapse}>
                            {collapsed.value ? "+" : "−"}
                        </button>
                        <button type="button" class="vjs-kanban-lane-btn" title="Edit column" aria-label="Edit column" onClick={handleEdit}>
                            ✎
                        </button>
                    </div>
                </div>

                {!collapsed.value && props.ctx.data.description && <div class="vjs-kanban-lane-description">{props.ctx.data.description}</div>}
            </div>

            {/* Task cards render inside this element */}
            <div data-vjs-group-content="true" class={collapsed.value ? "vjs-kanban-content-hidden" : ""} />

            {!collapsed.value && <div class="vjs-kanban-lane-footer">
                    <input type="text" placeholder="+ Add task..." onKeydown={addItem} />
                </div>}
        </div>;
    };
  }
});
export default ColumnComponent;
