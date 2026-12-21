import { defineComponent, shallowRef, triggerRef } from 'vue';
import { InspectorComponent, useSurface } from "@visuallyjs/browser-ui-vue";
import { Node, Group } from "@visuallyjs/browser-ui";
import { ASSIGNEES, PRIORITIES } from "./constants";
const KanbanInspectorComponent = defineComponent({
  name: "KanbanInspectorComponent",
  inheritAttrs: false,
  props: [],
  setup() {
    const surface = useSurface();
    function deleteTask(node) {
      surface.value?.model?.removeNode(node);
    }
    function deleteColumn(group) {
      const model = surface.value?.model;
      if (!model) return;
      model.transaction(() => {
        group.getMembers().slice().forEach(m => model.removeNode(m));
        model.removeGroup(group);
      });
    }
    const selection = shallowRef(null);
    function updateSelection(value) {
      selection.value = value;
      triggerRef(selection);
    }
    const renderSelection = current => <>
                    {current.objectType === Node.objectType && <div class="vjs-kanban-inspector">
                            <div class="vjs-kanban-inspector-heading">Task</div>

                            <label>Title</label>
                            <input vjs-att="name" type="text" vjs-focus="true" />

                            <label>Description</label>
                            <textarea vjs-att="description" rows={4} />

                            <div class="vjs-kanban-inspector-row">
                                <div>
                                    <label>Priority</label>
                                    <select vjs-att="priority">
                                        {PRIORITIES.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label>Tag</label>
                                    <input vjs-att="tag" type="text" placeholder="e.g. API" />
                                </div>
                            </div>

                            <label>Assignee</label>
                            <select vjs-att="assignee">
                                <option value="">Unassigned</option>
                                {ASSIGNEES.map(a => <option key={a.name} value={a.name}>{a.name}</option>)}
                            </select>

                            <button type="button" class="vjs-kanban-delete-btn" onClick={() => deleteTask(current)}>
                                Delete Task
                            </button>
                        </div>}

                    {current.objectType === Group.objectType && <div class="vjs-kanban-inspector">
                            <div class="vjs-kanban-inspector-heading">Column</div>

                            <label>Title</label>
                            <input vjs-att="title" type="text" vjs-focus="true" />

                            <label>Description</label>
                            <textarea vjs-att="description" rows={3} />

                            <div class="vjs-kanban-inspector-row">
                                <div>
                                    <label>WIP Limit</label>
                                    <input type="number" min={0} step={1} vjs-att="wipLimit" vjs-datatype="integer" placeholder="0 = none" />
                                </div>
                                <div>
                                    <label>Color</label>
                                    <input type="color" vjs-att="color" />
                                </div>
                            </div>

                            <button type="button" class="vjs-kanban-delete-btn" onClick={() => deleteColumn(current)}>
                                Delete Column
                            </button>
                        </div>}
                </>;
    return () => <InspectorComponent class="vjs-kanban-inspector-wrap" onUpdate:modelValue={updateSelection}>{() => selection.value != null ? renderSelection(selection.value) : <div class="vjs-kanban-inspector-empty">
                    Select a task or click <strong>✎</strong> on a column to edit its properties.
                </div>}</InspectorComponent>;
  }
});
export default KanbanInspectorComponent;
