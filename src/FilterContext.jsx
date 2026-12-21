import { inject } from "vue"
export const FilterContext = Symbol("FilterContext");
export function useKanbanFilter() {
  return inject(FilterContext);
}
