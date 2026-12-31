"use client";

import { createContext, useContext } from "react";
import { EMPTY_DESK_OPERATOR, type DeskOperator } from "@/lib/desk-operator";

const DeskOperatorContext = createContext<DeskOperator>(EMPTY_DESK_OPERATOR);

export function DeskOperatorProvider({
  operator,
  children,
}: {
  operator: DeskOperator;
  children: React.ReactNode;
}) {
  return <DeskOperatorContext.Provider value={operator}>{children}</DeskOperatorContext.Provider>;
}

export function useDeskOperator() {
  return useContext(DeskOperatorContext);
}