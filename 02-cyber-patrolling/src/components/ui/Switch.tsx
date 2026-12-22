"use client";

import type { InputHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";

export function Switch({
  label,
  className,
  checked,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label?: ReactNode }) {
  return (
    <label className={cx("ui-switch", className)}>
      <input type="checkbox" role="switch" checked={checked} aria-checked={checked} {...props} />
      <span className="ui-switch-track" aria-hidden="true">
        <span className="ui-switch-thumb" />
      </span>
      {label ? <span>{label}</span> : null}
    </label>
  );
}
