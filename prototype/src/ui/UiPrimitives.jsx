import {
  BookOpen,
  Check,
  ChevronDown,
  Search,
} from "lucide-react";
import { useEffect, useRef } from "react";

export function IconAction({ label, children, className = "", ...props }) {
  return (
    <button
      type="button"
      className={`sb-icon-action ${className}`}
      aria-label={label}
      title={label}
      {...props}
    >
      {children}
    </button>
  );
}

export function ActionButton({
  children,
  icon: Icon,
  tone = "secondary",
  className = "",
  ...props
}) {
  return (
    <button
      type="button"
      className={`sb-action sb-action-${tone} ${className}`}
      {...props}
    >
      {Icon ? <Icon size={15} aria-hidden="true" /> : null}
      <span>{children}</span>
    </button>
  );
}

export function SegmentedControl({ value, options, onChange, label, disabled = false }) {
  return (
    <div className="sb-segmented" role="tablist" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          className={value === option.value ? "selected" : ""}
          disabled={disabled}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function SearchField({ value, onChange, placeholder, label, shortcut, disabled = false }) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (disabled || !shortcut) return undefined;
    const focusSearch = (event) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k" &&
        inputRef.current?.offsetParent !== null
      ) {
        event.preventDefault();
        inputRef.current.focus();
      }
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, [disabled, shortcut]);

  return (
    <label className="sb-search-field">
      <Search size={15} aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <input
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        aria-disabled={disabled || undefined}
      />
      {shortcut && !disabled ? <kbd>{shortcut}</kbd> : null}
    </label>
  );
}

export function StatusLabel({ tone = "neutral", children, compact = false }) {
  return (
    <span className={`sb-status sb-status-${tone} ${compact ? "compact" : ""}`}>
      {tone === "success" ? <Check size={12} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

export function BookIdentity({ title = "Study Builder", compact = false }) {
  return (
    <div className={`sb-book-identity ${compact ? "compact" : ""}`}>
      <BookOpen size={compact ? 18 : 22} aria-hidden="true" />
      <strong>{title}</strong>
    </div>
  );
}

export function SelectButton({ children, ...props }) {
  return (
    <button type="button" className="sb-select-button" {...props}>
      {children}
      <ChevronDown size={14} aria-hidden="true" />
    </button>
  );
}
