export function scheduleLayoutSave(callback) {
  const timer = window.setTimeout(callback, 300);
  return () => window.clearTimeout(timer);
}
