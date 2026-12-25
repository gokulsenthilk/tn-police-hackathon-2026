"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cx } from "./cx";

export type SelectOption<T extends string | number = string> = {
  value: T;
  label: string;
  sublabel?: string;
  badge?: string;
  disabled?: boolean;
  dot?: string;
  icon?: ReactNode;
};

type Pos = { top: number; left: number; width: number; side: "top" | "bottom" };

export function SearchableSelect<T extends string | number>({
  value,
  onChange,
  options,
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  emptyMessage = "No matching options",
  disabled = false,
  size = "md",
  className,
  prefix,
  fullWidth = true,
  "aria-label": ariaLabel,
}: {
  value: T | "";
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
  prefix?: ReactNode;
  fullWidth?: boolean;
  "aria-label"?: string;
}) {
  const uid = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<Pos | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const selected = options.find((o) => o.value === value);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) =>
      `${o.label} ${o.sublabel ?? ""} ${o.badge ?? ""}`.toLowerCase().includes(q),
    );
  }, [options, query]);

  const place = useCallback(() => {
    const trigger = triggerRef.current;
    const pop = popRef.current;
    if (!trigger) return;
    const r = trigger.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const maxW = Math.max(160, viewportW - 16);
    const popW = Math.min(Math.max(r.width, Math.min(220, maxW)), maxW);
    const maxH = Math.min(320, viewportH - 16);
    const popH = Math.min(pop?.offsetHeight ?? 280, maxH);
    const spaceBelow = viewportH - r.bottom - 8;
    const spaceAbove = r.top - 8;
    const side: Pos["side"] = spaceBelow < popH && spaceAbove > spaceBelow ? "top" : "bottom";
    let left = r.left;
    if (left + popW > viewportW - 8) left = Math.max(8, viewportW - popW - 8);
    if (left < 8) left = 8;
    let top = side === "bottom" ? r.bottom + 6 : Math.max(8, r.top - popH - 6);
    if (top + popH > viewportH - 8) top = Math.max(8, viewportH - popH - 8);
    if (top < 8) top = 8;
    setPos({ top, left, width: popW, side });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    place();
  }, [open, filtered.length, query, place]);

  useEffect(() => {
    if (!open) return;
    const onWin = () => place();
    window.addEventListener("resize", onWin);
    window.addEventListener("scroll", onWin, true);
    return () => {
      window.removeEventListener("resize", onWin);
      window.removeEventListener("scroll", onWin, true);
    };
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || popRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const idx = Math.max(0, filtered.findIndex((o) => o.value === value));
    setActive(idx === -1 ? 0 : idx);
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (coarse) return;
    const id = window.setTimeout(() => searchRef.current?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (opt: SelectOption<T>) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const move = (dir: 1 | -1) => {
    if (!filtered.length) return;
    setActive((i) => {
      let next = i;
      for (let n = 0; n < filtered.length; n += 1) {
        next = (next + dir + filtered.length) % filtered.length;
        if (!filtered[next]?.disabled) return next;
      }
      return i;
    });
  };

  const onTriggerKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen(true);
    }
  };

  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      move(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(-1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const opt = filtered[active];
      if (opt) choose(opt);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(Math.max(0, filtered.length - 1));
    }
  };

  const listId = `${uid}-list`;

  return (
    <div
      className={cx("ui-combo", size === "sm" && "ui-combo-sm", className)}
      data-open={open ? "true" : "false"}
      style={fullWidth ? undefined : { width: "auto" }}
    >
      <button
        ref={triggerRef}
        type="button"
        className="ui-combo-trigger"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={onTriggerKey}
      >
        {prefix}
        {selected?.dot ? <span className="ui-combo-dot" style={{ background: selected.dot }} /> : null}
        {selected?.icon}
        <span className={cx("ui-combo-value", !selected && "ui-combo-placeholder")}>
          {selected?.label ?? placeholder}
        </span>
        <svg className="ui-combo-chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {mounted && open
        ? createPortal(
            <div
              ref={popRef}
              className="ui-combo-pop"
              data-side={pos?.side ?? "bottom"}
              style={{
                top: pos?.top ?? -9999,
                left: pos?.left ?? -9999,
                width: pos?.width ?? 220,
                maxWidth: "calc(100vw - 16px)",
                maxHeight: "min(320px, calc(100dvh - 16px))",
              }}
            >
              <div className="ui-combo-search-wrap">
                <svg className="ui-combo-search-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M20 20l-3.2-3.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
                <input
                  ref={searchRef}
                  className="ui-combo-search"
                  value={query}
                  placeholder={searchPlaceholder}
                  aria-autocomplete="list"
                  aria-controls={listId}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                  }}
                  onKeyDown={onSearchKey}
                />
                {query ? (
                  <button
                    type="button"
                    className="ui-combo-search-clear"
                    aria-label="Clear search"
                    onClick={() => {
                      setQuery("");
                      searchRef.current?.focus();
                    }}
                  >
                    ×
                  </button>
                ) : null}
              </div>
              {filtered.length === 0 ? (
                <div className="ui-combo-empty">{emptyMessage}</div>
              ) : (
                <ul id={listId} className="ui-combo-list" role="listbox">
                  {filtered.map((opt, i) => {
                    const isSel = opt.value === value;
                    return (
                      <li key={String(opt.value)} role="presentation">
                        <button
                          type="button"
                          role="option"
                          aria-selected={isSel}
                          data-active={i === active ? "true" : "false"}
                          disabled={opt.disabled}
                          className="ui-combo-option"
                          onMouseEnter={() => setActive(i)}
                          onClick={() => choose(opt)}
                        >
                          {opt.dot ? <span className="ui-combo-dot" style={{ background: opt.dot }} /> : null}
                          {opt.icon}
                          <span className="ui-combo-option-copy">
                            <span className="ui-combo-option-label">{opt.label}</span>
                            {opt.sublabel ? <span className="ui-combo-option-sub">{opt.sublabel}</span> : null}
                          </span>
                          {opt.badge ? <span className="ui-combo-badge">{opt.badge}</span> : null}
                          {isSel ? (
                            <svg className="ui-combo-check" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                              <path d="M3.5 8.2 6.4 11l6.1-6.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          ) : (
                            <span className="ui-combo-check" />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

export { SearchableSelect as Combobox };
