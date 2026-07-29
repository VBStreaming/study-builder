import { GripHorizontal, GripVertical } from "lucide-react";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function ResizeHandle({
  orientation = "vertical",
  label,
  value,
  min,
  max,
  direction = 1,
  onResize,
}) {
  const vertical = orientation === "vertical";

  const startResize = (event) => {
    event.preventDefault();
    const handle = event.currentTarget;
    const neighbor = vertical
      ? handle.previousElementSibling
      : handle.nextElementSibling;
    const measured = neighbor?.getBoundingClientRect();
    const startSize = vertical ? measured?.width : measured?.height;
    const startPoint = vertical ? event.clientX : event.clientY;
    if (!startSize) return;

    handle.classList.add("dragging");
    document.body.classList.add(vertical ? "resizing-x" : "resizing-y");

    const move = (moveEvent) => {
      const point = vertical ? moveEvent.clientX : moveEvent.clientY;
      onResize(clamp(startSize + (point - startPoint) * direction, min, max));
    };
    const stop = () => {
      handle.classList.remove("dragging");
      document.body.classList.remove("resizing-x", "resizing-y");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop, { once: true });
  };

  const handleKeyDown = (event) => {
    const delta =
      event.key === (vertical ? "ArrowLeft" : "ArrowUp")
        ? -8
        : event.key === (vertical ? "ArrowRight" : "ArrowDown")
          ? 8
          : 0;
    if (!delta) return;
    event.preventDefault();
    onResize(clamp(value + delta * direction, min, max));
  };

  const Icon = vertical ? GripVertical : GripHorizontal;

  return (
    <div
      className={`resize-handle ${vertical ? "vertical" : "horizontal"}`}
      role="separator"
      aria-label={label}
      aria-orientation={orientation}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      tabIndex={0}
      onPointerDown={startResize}
      onKeyDown={handleKeyDown}
      title={`${label} · 드래그하거나 방향키로 조절`}
    >
      <Icon size={13} aria-hidden="true" />
    </div>
  );
}
