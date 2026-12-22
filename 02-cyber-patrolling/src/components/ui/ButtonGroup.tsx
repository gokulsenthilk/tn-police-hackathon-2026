"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";

export function ButtonGroup({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={cx("ui-btn-group", className)} role="group" {...props}>
      {children}
    </div>
  );
}
