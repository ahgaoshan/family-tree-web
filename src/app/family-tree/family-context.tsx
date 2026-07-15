"use client";

import * as React from "react";
import type { Database } from "@/types/database";

type FamilyRow = Database["public"]["Tables"]["families"]["Row"];

export interface FamilyContextValue {
  family: FamilyRow | null;
  role: "admin" | "editor" | "viewer" | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

export const FamilyContext = React.createContext<FamilyContextValue>({
  family: null,
  role: null,
  loading: true,
  refresh: async () => {},
});

export function useFamily() {
  return React.useContext(FamilyContext);
}
