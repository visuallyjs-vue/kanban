import { defineComponent, shallowRef, computed, onMounted, provide } from 'vue';
import { ControlsComponent, SurfaceComponent, SurfaceProvider } from "@visuallyjs/browser-ui-vue";
import { uuid } from "@visuallyjs/browser-ui";
import { DragManager } from './drag-manager';
import KanbanInspectorComponent from "./InspectorComponent";
import MermaidModal from "./MermaidModal";
import SwimlaneBoard from "./SwimlaneBoard";
import { FilterContext } from "./FilterContext";
import { PRIORITIES, SWIMLANE_OPTIONS } from "./constants";
import renderOptions from "./render-options";
import viewOptions from "./view-options";
const App = defineComponent({
  name: "App",
  inheritAttrs: false,
  props: ["url"],
  setup(props) {
    const diagramRef = shallowRef(null);
    const initializedDiagram = shallowRef(null);
    const query = shallowRef("");
    const priority = shallowRef("all");
    const swimlaneId = shallowRef("none");
    const newColumnTitle = shallowRef("");
    const surfaceOptions = computed(() => ({
      ...renderOptions,
      vertices: {
        ...renderOptions.vertices,
        ...viewOptions
      }
    }));
    const filterValue = computed(() => ({
      query: query.value,
      priority: priority.value
    }));
    const activeSwimlane = computed(() => SWIMLANE_OPTIONS.find(opt => opt.id === swimlaneId.value));
    function handleAddColumn() {
      const title = newColumnTitle.value.trim();
      if (!title) return;
      diagramRef.value?.surface?.model.addGroup({
        id: uuid(),
        title,
        description: "",
        color: "#64748b",
        wipLimit: 0
      });
      newColumnTitle.value = "";
    }
    function handleColumnKeyDown(event) {
      if (event.key === "Enter") {
        handleAddColumn();
      }
    }
    onMounted(() => {
      const diagram = diagramRef.value?.surface;
      if (diagram && initializedDiagram.value !== diagram) {
        new DragManager(diagram);
        initializedDiagram.value = diagram;
      }
    });
    provide(FilterContext, filterValue);
    return () => <div class="vjs-kanban-main">
            <SurfaceProvider>{() => <>
                <>
                    <div class="vjs-kanban-topbar">
                        <div class="vjs-kanban-topbar-left">
                            <input type="text" class="vjs-kanban-search" placeholder="Filter tasks..." value={query.value} onInput={e => query.value = e.target.value} />
                            <div class="vjs-kanban-prio-filter" role="group" aria-label="Filter by priority">
                                <button type="button" class={`vjs-kanban-prio-btn ${priority.value === "all" ? "vjs-kanban-prio-btn-active" : ""}`} onClick={() => priority.value = "all"}>
                                    All
                                </button>
                                {PRIORITIES.map(p => <button key={p.id} type="button" class={`vjs-kanban-prio-btn ${priority.value === p.id ? "vjs-kanban-prio-btn-active" : ""}`} onClick={() => priority.value = p.id}>
                                        {p.shortLabel}
                                    </button>)}
                            </div>
                            <div class="vjs-kanban-swimlane-switcher">
                                <span class="vjs-kanban-swimlane-switcher-label">Swimlanes</span>
                                <div class="vjs-kanban-prio-filter" role="group" aria-label="Group into horizontal swimlanes">
                                    {SWIMLANE_OPTIONS.map(opt => <button key={opt.id} type="button" class={`vjs-kanban-prio-btn ${swimlaneId.value === opt.id ? "vjs-kanban-prio-btn-active" : ""}`} onClick={() => swimlaneId.value = opt.id}>
                                            {opt.label}
                                        </button>)}
                                </div>
                            </div>
                        </div>

                        <div class="vjs-kanban-topbar-right">
                            <MermaidModal />
                            <ControlsComponent zoomToExtents={false} clear={false} />
                            <div class="vjs-kanban-add-col-group">
                                <input type="text" class="vjs-kanban-add-column" placeholder="New column..." value={newColumnTitle.value} onInput={e => newColumnTitle.value = e.target.value} onKeydown={handleColumnKeyDown} />
                                <button type="button" class="vjs-kanban-add-col-btn" onClick={handleAddColumn} disabled={!newColumnTitle.value.trim()}>
                                    + Column
                                </button>
                            </div>
                        </div>
                    </div>

                    <div class="vjs-kanban-body">
                        <div class="vjs-kanban-container">
                            <div class="vjs-kanban-surface-host" style={{
                  display: activeSwimlane.value?.config ? "none" : "flex"
                }}>
                                <SurfaceComponent options={surfaceOptions.value} ref={diagramRef} url={props.url} />
                            </div>
                            {activeSwimlane.value?.config && <SwimlaneBoard config={activeSwimlane.value.config} />}
                        </div>

                        <div class="vjs-kanban-rhs">
                            <KanbanInspectorComponent />
                        </div>
                    </div>
                </>
            </>}</SurfaceProvider>
        </div>;
  }
});
export default App;
