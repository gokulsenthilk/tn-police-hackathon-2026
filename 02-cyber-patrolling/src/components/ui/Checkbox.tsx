"use client";

import type { InputHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";

export function Checkbox({
  label,
  className,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label?: ReactNode }) {
  return (
    <label className={cx("ui-check", className)}>
      <input type="checkbox" {...props} />
      <span className="ui-check-box" aria-hidden="true">
        <svg className="ui-check-mark" viewBox="0 0 16 16">
          <path d="M3.5 8.2 6.4 11l6.1-6.4" />
        </svg>
      </span>
      {label ? <span>{label}</span> : null}
    </label>
  );
}
