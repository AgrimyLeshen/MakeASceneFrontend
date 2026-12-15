"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { FilterData } from "./Filter";

/** The tag / location lists, handed from the (server) root layout to the filter sidebar. */
export type FilterPools = { tags: FilterData[]; locations: FilterData[] };

const FilterPoolsContext = createContext<FilterPools>({ tags: [], locations: [] });

export function FilterDataProvider({ value, children }: { value: FilterPools; children: ReactNode }) {
  return <FilterPoolsContext.Provider value={value}>{children}</FilterPoolsContext.Provider>;
}

export const useFilterPools = () => useContext(FilterPoolsContext);