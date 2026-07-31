export const WIKI_BLOCK_TYPES = [
  ["paragraph", "문단"],
  ["heading", "제목"],
  ["code", "코드"],
  ["table", "표"],
  ["image", "이미지"],
  ["source", "출처"],
];

export function parseTableContent(content) {
  return content.split("\n").map((row) => row.split("\t"));
}

export function serializeTable(rows) {
  return rows.map((row) => row.join("\t")).join("\n");
}

export function parseSourceContent(content) {
  const [title = "", url = ""] = content.split("\n", 2);
  return { title, url };
}

export function serializeSource({ title, url }) {
  return `${title}\n${url}`;
}
