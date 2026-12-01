import DOMPurify from "dompurify";
import { marked } from "marked";

marked.setOptions({ gfm: true, breaks: true });

DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node.tagName === "A") {
    const h = node.getAttribute("href") ?? "";
    if (/^https?:/i.test(h)) {
      node.setAttribute("target", "_blank");
      node.setAttribute("rel", "noopener noreferrer");
    }
  }
});

export function renderMarkdown(md: string): string {
  const html = marked.parse(md, { async: false });
  return DOMPurify.sanitize(html, { ADD_ATTR: ["target"] });
}

/** In-page anchors (#source-…, #chapter-…) must not touch the hash router. */
export function handleAnchorClick(e: React.MouseEvent<HTMLElement>) {
  const a = (e.target as HTMLElement).closest("a");
  const h = a?.getAttribute("href");
  if (a && h && h.startsWith("#") && !h.startsWith("#/")) {
    e.preventDefault();
    const el = document.getElementById(h.slice(1));
    // Targets inside a closed fold (참고 자료, 아는 내용) open it first.
    for (let d = el?.closest("details"); d; d = d.parentElement?.closest("details")) d.open = true;
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}
