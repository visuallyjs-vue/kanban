import { nextTick, defineComponent, Teleport, shallowRef } from 'vue';
import { useSurface } from "@visuallyjs/browser-ui-vue";
import { exportMermaid, importMermaid } from "./mermaid-codec.js";
const MermaidModal = defineComponent({
  name: "MermaidModal",
  inheritAttrs: false,
  props: [],
  setup() {
    const surface = useSurface();
    const open = shallowRef(false);
    const tab = shallowRef("export");
    const copied = shallowRef(false);
    const importText = shallowRef("");
    const feedback = shallowRef(null);
    const fileInputRef = shallowRef(null);
    return () => {
      const getExported = () => {
        if (!surface.value?.model) return "";
        return exportMermaid(surface.value.model.exportData());
      };
      const handleOpen = () => {
        importText.value = getExported();
        feedback.value = null;
        tab.value = "export";
        open.value = true;
      };
      const handleCopy = async () => {
        try {
          await navigator.clipboard.writeText(getExported());
          copied.value = true;
          setTimeout(() => copied.value = false, 1800);
        } catch {
          feedback.value = {
            type: "error",
            message: "Clipboard copy failed — select and copy manually."
          };
        }
      };
      const handleDownload = () => {
        const blob = new Blob([getExported()], {
          type: "text/plain;charset=utf-8"
        });
        const href = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = href;
        a.download = "kanban.mmd";
        a.click();
        URL.revokeObjectURL(href);
      };
      const handleFileLoad = e => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          importText.value = String(reader.result || "");
          feedback.value = null;
        };
        reader.readAsText(file);
        e.target.value = "";
      };
      const handleImport = async () => {
        if (!surface.value?.model) return;
        const {
          data,
          warnings
        } = importMermaid(importText.value);
        if (data.groups.length === 0) {
          feedback.value = {
            type: "error",
            message: "No columns found in the Mermaid kanban input."
          };
          return;
        }
        surface.value.model.clear();
        await nextTick();
        surface.value.model.load({
          data
        });
        setTimeout(() => surface.value.relayout?.(), 0);
        if (warnings.length > 0) {
          feedback.value = {
            type: "warning",
            message: warnings.slice(0, 3).join("; ")
          };
        } else {
          open.value = false;
        }
      };
      return <>
            <button type="button" class="vjs-kanban-mermaid-btn" onClick={handleOpen}>
                Mermaid
            </button>

            {open.value && <Teleport to="body">{<div class="vjs-mermaid-backdrop" onClick={() => open.value = false} onWheel={e => e.stopPropagation()}>
                    <div class="vjs-mermaid-modal" onClick={e => e.stopPropagation()}>
                        <div class="vjs-mermaid-header">
                            <h3>Mermaid Kanban</h3>
                            <button type="button" class="vjs-mermaid-close" onClick={() => open.value = false} aria-label="Close">×</button>
                        </div>
                        <div class="vjs-mermaid-tabs">
                            <button type="button" class={`vjs-mermaid-tab ${tab.value === "export" ? "active" : ""}`} onClick={() => {
                  tab.value = "export";
                  feedback.value = null;
                }}>Export</button>
                            <button type="button" class={`vjs-mermaid-tab ${tab.value === "import" ? "active" : ""}`} onClick={() => {
                  tab.value = "import";
                  feedback.value = null;
                }}>Import</button>
                        </div>
                        {tab.value === "export" ? <div class="vjs-mermaid-body">
                                <textarea class="vjs-mermaid-code" readOnly value={getExported()} rows={16} />
                                {feedback.value && <div class={`vjs-mermaid-feedback ${feedback.value.type}`}>{feedback.value.message}</div>}
                                <div class="vjs-mermaid-actions">
                                    <button type="button" class="vjs-mermaid-btn" onClick={handleCopy}>{copied.value ? "Copied!" : "Copy Mermaid"}</button>
                                    <button type="button" class="vjs-mermaid-btn vjs-mermaid-btn-primary" onClick={handleDownload}>Download .mmd</button>
                                </div>
                            </div> : <div class="vjs-mermaid-body">
                                <textarea class="vjs-mermaid-code" value={importText.value} onInput={e => {
                  importText.value = e.target.value;
                  feedback.value = null;
                }} placeholder={"kanban\n  todo[Todo]\n    task1[Build feature]@{ assigned: \"Alex\", priority: \"High\" }\n  done[Done]"} rows={16} />
                                {feedback.value && <div class={`vjs-mermaid-feedback ${feedback.value.type}`}>{feedback.value.message}</div>}
                                <div class="vjs-mermaid-actions">
                                    <input ref={fileInputRef} type="file" accept=".mmd,.mermaid,.txt" style={{
                    display: "none"
                  }} onChange={handleFileLoad} />
                                    <button type="button" class="vjs-mermaid-btn" onClick={() => fileInputRef.value?.click()}>Load .mmd File</button>
                                    <button type="button" class="vjs-mermaid-btn vjs-mermaid-btn-primary" onClick={handleImport}>Import to Board</button>
                                </div>
                            </div>}
                    </div>
                </div>}</Teleport>}
        </>;
    };
  }
});
export default MermaidModal;
