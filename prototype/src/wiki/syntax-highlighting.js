const LANGUAGE_ALIASES = new Map([
  ["", "text"],
  ["text", "text"],
  ["txt", "text"],
  ["plaintext", "text"],
  ["plain", "text"],
  ["java", "java"],
  ["kotlin", "kotlin"],
  ["kt", "kotlin"],
  ["kts", "kotlin"],
  ["groovy", "groovy"],
  ["gradle", "groovy"],
  ["javascript", "javascript"],
  ["js", "javascript"],
  ["jsx", "jsx"],
  ["typescript", "typescript"],
  ["ts", "typescript"],
  ["tsx", "tsx"],
  ["json", "json"],
  ["jsonc", "json"],
  ["yaml", "yaml"],
  ["yml", "yaml"],
  ["properties", "properties"],
  ["property", "properties"],
  ["bash", "bash"],
  ["sh", "bash"],
  ["shell", "bash"],
  ["zsh", "bash"],
  ["powershell", "powershell"],
  ["ps1", "powershell"],
  ["sql", "sql"],
  ["html", "markup"],
  ["htm", "markup"],
  ["xml", "markup"],
  ["markup", "markup"],
  ["css", "css"],
  ["scss", "css"],
  ["sass", "css"],
  ["python", "python"],
  ["py", "python"],
  ["c", "c"],
  ["cpp", "cpp"],
  ["c++", "cpp"],
  ["cc", "cpp"],
  ["cxx", "cpp"],
  ["csharp", "csharp"],
  ["cs", "csharp"],
  ["go", "go"],
  ["rust", "rust"],
  ["rs", "rust"],
  ["http", "http"],
]);

const LANGUAGE_LABELS = new Map([
  ["text", "TEXT"],
  ["java", "JAVA"],
  ["kotlin", "KOTLIN"],
  ["groovy", "GROOVY"],
  ["javascript", "JAVASCRIPT"],
  ["jsx", "JSX"],
  ["typescript", "TYPESCRIPT"],
  ["tsx", "TSX"],
  ["json", "JSON"],
  ["yaml", "YAML"],
  ["properties", "PROPERTIES"],
  ["bash", "BASH"],
  ["powershell", "POWERSHELL"],
  ["sql", "SQL"],
  ["markup", "HTML"],
  ["css", "CSS"],
  ["python", "PYTHON"],
  ["c", "C"],
  ["cpp", "C++"],
  ["csharp", "C#"],
  ["go", "GO"],
  ["rust", "RUST"],
  ["http", "HTTP"],
]);

const LANGUAGE_KEYWORDS = {
  java: [
    "abstract", "assert", "boolean", "break", "byte", "case", "catch",
    "char", "class", "const", "continue", "default", "do", "double",
    "else", "enum", "extends", "final", "finally", "float", "for",
    "goto", "if", "implements", "import", "instanceof", "int", "interface",
    "long", "native", "new", "package", "private", "protected", "public",
    "record", "return", "sealed", "short", "static", "strictfp", "super",
    "switch", "synchronized", "this", "throw", "throws", "transient", "try",
    "var", "void", "volatile", "while", "yield", "permits", "non-sealed",
  ],
  kotlin: [
    "as", "break", "class", "continue", "do", "else", "false", "for",
    "fun", "if", "in", "interface", "is", "null", "object", "package",
    "return", "super", "this", "throw", "true", "try", "typealias", "val",
    "var", "when", "while", "by", "catch", "constructor", "delegate",
    "dynamic", "field", "file", "finally", "get", "import", "init", "param",
    "property", "receiver", "set", "setparam", "where", "actual", "abstract",
    "annotation", "companion", "const", "crossinline", "data", "enum", "expect",
    "external", "final", "infix", "inline", "inner", "internal", "lateinit",
    "noinline", "open", "operator", "out", "override", "private", "protected",
    "public", "reified", "sealed", "suspend", "tailrec", "vararg",
  ],
  groovy: [
    "as", "assert", "break", "case", "catch", "class", "const", "continue",
    "def", "default", "do", "else", "enum", "extends", "false", "finally",
    "for", "goto", "if", "implements", "import", "in", "instanceof", "interface",
    "new", "null", "package", "return", "super", "switch", "this", "throw",
    "throws", "trait", "true", "try", "while",
  ],
  javascript: [
    "as", "async", "await", "break", "case", "catch", "class", "const",
    "continue", "debugger", "default", "delete", "do", "else", "export",
    "extends", "finally", "for", "from", "function", "get", "if", "import",
    "in", "instanceof", "let", "new", "of", "return", "set", "static", "super",
    "switch", "this", "throw", "try", "typeof", "var", "void", "while", "with",
    "yield",
  ],
  jsx: [],
  typescript: [
    "abstract", "any", "as", "asserts", "async", "await", "boolean", "break",
    "case", "catch", "class", "const", "constructor", "continue", "declare",
    "default", "delete", "do", "else", "enum", "export", "extends", "finally",
    "for", "from", "function", "get", "if", "implements", "import", "in", "infer",
    "instanceof", "interface", "is", "keyof", "let", "module", "namespace", "never",
    "new", "number", "object", "of", "override", "private", "protected", "public",
    "readonly", "require", "return", "satisfies", "set", "static", "string", "super",
    "switch", "symbol", "this", "throw", "try", "type", "typeof", "undefined",
    "unique", "unknown", "var", "void", "while", "with", "yield",
  ],
  tsx: [],
  python: [
    "and", "as", "assert", "async", "await", "break", "class", "continue",
    "def", "del", "elif", "else", "except", "False", "finally", "for", "from",
    "global", "if", "import", "in", "is", "lambda", "None", "nonlocal", "not",
    "or", "pass", "raise", "return", "True", "try", "while", "with", "yield",
    "match", "case",
  ],
  c: [
    "auto", "break", "case", "char", "const", "continue", "default", "do",
    "double", "else", "enum", "extern", "float", "for", "goto", "if", "inline",
    "int", "long", "register", "restrict", "return", "short", "signed", "sizeof",
    "static", "struct", "switch", "typedef", "union", "unsigned", "void", "volatile",
    "while", "_Bool", "_Complex", "_Imaginary",
  ],
  cpp: [
    "alignas", "alignof", "and", "and_eq", "asm", "auto", "bitand", "bitor",
    "bool", "break", "case", "catch", "char", "class", "compl", "concept",
    "const", "consteval", "constexpr", "constinit", "const_cast", "continue",
    "co_await", "co_return", "co_yield", "decltype", "default", "delete", "do",
    "double", "dynamic_cast", "else", "enum", "explicit", "export", "extern",
    "false", "float", "for", "friend", "goto", "if", "inline", "int", "long",
    "mutable", "namespace", "new", "noexcept", "not", "not_eq", "nullptr",
    "operator", "or", "or_eq", "private", "protected", "public", "register",
    "reinterpret_cast", "requires", "return", "short", "signed", "sizeof", "static",
    "static_assert", "static_cast", "struct", "switch", "template", "this",
    "thread_local", "throw", "true", "try", "typedef", "typeid", "typename", "union",
    "unsigned", "using", "virtual", "void", "volatile", "wchar_t", "while", "xor",
    "xor_eq",
  ],
  csharp: [
    "abstract", "as", "async", "await", "base", "bool", "break", "byte", "case",
    "catch", "char", "checked", "class", "const", "continue", "decimal", "default",
    "delegate", "do", "double", "else", "enum", "event", "explicit", "extern",
    "false", "finally", "fixed", "float", "for", "foreach", "goto", "if", "implicit",
    "in", "int", "interface", "internal", "is", "lock", "long", "namespace", "new",
    "null", "object", "operator", "out", "override", "params", "private", "protected",
    "public", "readonly", "record", "ref", "return", "sbyte", "sealed", "short",
    "sizeof", "stackalloc", "static", "string", "struct", "switch", "this", "throw",
    "true", "try", "typeof", "uint", "ulong", "unchecked", "unsafe", "ushort", "using",
    "virtual", "void", "volatile", "while", "yield",
  ],
  go: [
    "break", "case", "chan", "const", "continue", "default", "defer", "else",
    "fallthrough", "for", "func", "go", "goto", "if", "import", "interface", "map",
    "package", "range", "return", "select", "struct", "switch", "type", "var",
  ],
  rust: [
    "as", "async", "await", "break", "const", "continue", "crate", "dyn", "else",
    "enum", "extern", "false", "fn", "for", "if", "impl", "in", "let", "loop",
    "match", "mod", "move", "mut", "pub", "ref", "return", "self", "Self", "static",
    "struct", "super", "trait", "true", "type", "unsafe", "use", "where", "while",
  ],
  sql: [
    "add", "all", "alter", "and", "as", "asc", "between", "by", "case", "check",
    "column", "constraint", "create", "database", "default", "delete", "desc", "distinct",
    "drop", "else", "end", "exists", "foreign", "from", "full", "group", "having",
    "in", "index", "inner", "insert", "into", "is", "join", "key", "left", "like",
    "limit", "not", "null", "on", "or", "order", "outer", "primary", "references",
    "right", "select", "set", "table", "then", "union", "unique", "update", "values",
    "view", "when", "where", "with",
  ],
  bash: [
    "case", "do", "done", "elif", "else", "esac", "export", "fi", "for", "function",
    "if", "in", "local", "readonly", "return", "select", "then", "time", "until", "while",
  ],
  powershell: [
    "begin", "break", "catch", "class", "continue", "data", "do", "dynamicparam",
    "else", "elseif", "end", "enum", "exit", "filter", "finally", "for", "foreach",
    "from", "function", "if", "in", "param", "process", "return", "switch", "throw",
    "trap", "try", "until", "using", "var", "while",
  ],
};

LANGUAGE_KEYWORDS.jsx = LANGUAGE_KEYWORDS.javascript;
LANGUAGE_KEYWORDS.tsx = LANGUAGE_KEYWORDS.typescript;

const LANGUAGE_TYPES = {
  java: [
    "String", "Integer", "Long", "Double", "Float", "Boolean", "Character", "Byte",
    "Short", "Object", "Class", "List", "Set", "Map", "Optional", "Stream", "UUID",
    "LocalDate", "LocalDateTime", "Instant", "ResponseEntity",
  ],
  kotlin: [
    "String", "Int", "Long", "Double", "Float", "Boolean", "Char", "Byte", "Short",
    "Any", "Unit", "Nothing", "List", "Set", "Map", "Sequence", "Result",
  ],
  javascript: ["Array", "Object", "String", "Number", "Boolean", "Promise", "Map", "Set", "Date", "Error"],
  jsx: [],
  typescript: ["Array", "Object", "String", "Number", "Boolean", "Promise", "Map", "Set", "Date", "Error"],
  tsx: [],
  python: ["str", "int", "float", "bool", "list", "dict", "set", "tuple", "bytes", "object"],
  c: ["size_t", "FILE", "uint8_t", "uint16_t", "uint32_t", "uint64_t"],
  cpp: ["string", "vector", "map", "set", "optional", "unique_ptr", "shared_ptr", "size_t"],
  csharp: ["String", "Int32", "Int64", "Decimal", "DateTime", "Guid", "Task", "List", "Dictionary"],
  go: ["string", "bool", "byte", "rune", "int", "int32", "int64", "uint", "uint64", "float32", "float64", "error"],
  rust: ["String", "str", "bool", "char", "usize", "isize", "u8", "u16", "u32", "u64", "i8", "i16", "i32", "i64", "f32", "f64", "Option", "Result", "Vec"],
};

LANGUAGE_TYPES.jsx = LANGUAGE_TYPES.javascript;
LANGUAGE_TYPES.tsx = LANGUAGE_TYPES.typescript;

const LITERALS = new Set([
  "true", "false", "null", "undefined", "NaN", "Infinity", "None", "True", "False",
  "nil", "nullptr",
]);

const BUILT_INS = new Set([
  "console", "window", "document", "globalThis", "navigator", "process", "require",
  "module", "exports", "Math", "JSON", "System", "SpringApplication", "println",
  "print", "len", "range", "open", "echo", "printf", "cd", "pwd", "npm", "pnpm",
  "yarn", "git", "docker", "kubectl", "gradle", "mvn",
]);

const DOUBLE_QUOTED_STRING = /"(?:\\[\s\S]|[^"\\])*"/uy;
const SINGLE_QUOTED_STRING = /'(?:\\[\s\S]|[^'\\])*'/uy;
const TEMPLATE_STRING = /`(?:\\[\s\S]|[^`\\])*`/uy;
const JAVA_TEXT_BLOCK = /"""[\s\S]*?(?:"""|$)/uy;
const PYTHON_TRIPLE_SINGLE = /'''[\s\S]*?(?:'''|$)/uy;
const BLOCK_COMMENT = /\/\*[\s\S]*?(?:\*\/|$)/uy;
const LINE_COMMENT = /\/\/[^\n]*/uy;
const HASH_COMMENT = /#[^\n]*/uy;
const SQL_COMMENT = /--[^\n]*/uy;
const MARKUP_COMMENT = /<!--[\s\S]*?(?:-->|$)/uy;
const MARKUP_TAG = /<\/?[A-Za-z][^>]*?>/uy;
const ANNOTATION = /@[$_\p{L}][.$\p{L}\p{N}_]*/uy;
const BASH_VARIABLE = /\$(?:\{[^}\n]+\}|[$_\p{L}][$\p{L}\p{N}_]*)/uy;
const POWERSHELL_VARIABLE = /\$[$_\p{L}][$\p{L}\p{N}_:]*/uy;
const NUMBER = /(?:0[xX][0-9A-Fa-f](?:_?[0-9A-Fa-f])*|0[bB][01](?:_?[01])*|\d(?:_?\d)*(?:\.\d(?:_?\d)*)?(?:[eE][+-]?\d(?:_?\d)*)?)[fFdDlL]?/uy;
const IDENTIFIER = /[$_\p{L}][$\p{L}\p{N}_]*/uy;
const OPERATOR = /(?:===|!==|>>>|<<=|>>=|=>|::|->|\+\+|--|&&|\|\||==|!=|<=|>=|\+=|-=|\*=|\/=|%=|\?\?|\?\.|<<|>>|\*\*|[+\-*/%=!<>?:&|^~])/uy;
const PUNCTUATION = /[{}[\]();,.]/uy;
const JSON_PROPERTY = /"(?:\\[\s\S]|[^"\\])*"(?=\s*:)/uy;
const YAML_PROPERTY = /(?:[$_\p{L}][$\p{L}\p{N}_.-]*|"(?:\\[\s\S]|[^"\\])*")(?=\s*:)/uy;
const CSS_PROPERTY = /--?[$_\p{L}][$\p{L}\p{N}_-]*|[$_\p{L}][$\p{L}\p{N}_-]*(?=\s*:)/uy;
const HTTP_METHOD = /(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|TRACE|CONNECT)(?=\s)/uy;
const HTTP_HEADER = /[A-Za-z][A-Za-z0-9-]*(?=:\s*)/uy;

function createWordSet(values = []) {
  return new Set(values.map((value) => value.toLowerCase()));
}

const KEYWORD_SETS = Object.fromEntries(
  Object.entries(LANGUAGE_KEYWORDS).map(([language, values]) => [language, createWordSet(values)]),
);
const TYPE_SETS = Object.fromEntries(
  Object.entries(LANGUAGE_TYPES).map(([language, values]) => [language, createWordSet(values)]),
);

function matchAt(pattern, source, index) {
  pattern.lastIndex = index;
  return pattern.exec(source)?.[0] ?? null;
}

function pushToken(tokens, type, value) {
  if (!value) return;
  const previous = tokens.at(-1);
  if (previous?.type === type) previous.value += value;
  else tokens.push({ type, value });
}

function nextNonWhitespace(source, index) {
  for (let cursor = index; cursor < source.length; cursor += 1) {
    if (!/\s/u.test(source[cursor])) return source[cursor];
  }
  return "";
}

function supportsSlashComments(language) {
  return [
    "java", "kotlin", "groovy", "javascript", "jsx", "typescript", "tsx",
    "c", "cpp", "csharp", "go", "rust", "css",
  ].includes(language);
}

function supportsHashComments(language) {
  return ["python", "bash", "powershell", "yaml", "properties"].includes(language);
}

function supportsBlockComments(language) {
  return supportsSlashComments(language) || language === "sql";
}

function supportsTemplateStrings(language) {
  return ["javascript", "jsx", "typescript", "tsx"].includes(language);
}

function identifierType(value, language, source, endIndex) {
  const normalized = value.toLowerCase();
  if (KEYWORD_SETS[language]?.has(normalized)) return "keyword";
  if (TYPE_SETS[language]?.has(normalized)) return "type";
  if (
    ["java", "kotlin", "groovy", "typescript", "tsx", "csharp", "cpp", "rust"].includes(language) &&
    /^\p{Lu}/u.test(value)
  ) {
    return "type";
  }
  if (LITERALS.has(value) || LITERALS.has(normalized)) return "literal";
  if (BUILT_INS.has(value)) return "builtin";
  if (nextNonWhitespace(source, endIndex) === "(") return "function";
  if (language === "yaml" && nextNonWhitespace(source, endIndex) === ":") return "property";
  return "plain";
}

export function normalizeCodeLanguage(language) {
  const value = String(language ?? "")
    .trim()
    .toLowerCase()
    .replace(/^language-/u, "")
    .split(/\s+/u, 1)[0];
  return LANGUAGE_ALIASES.get(value) ?? (value.replace(/[^a-z0-9+#.-]/gu, "") || "text");
}

export function codeLanguageLabel(language) {
  const normalized = normalizeCodeLanguage(language);
  return LANGUAGE_LABELS.get(normalized) ?? normalized.toUpperCase();
}

export function highlightCode(source, language) {
  const value = String(source ?? "");
  const normalizedLanguage = normalizeCodeLanguage(language);
  if (normalizedLanguage === "text") return [{ type: "plain", value }];

  const tokens = [];
  let index = 0;
  while (index < value.length) {
    let match = null;
    let type = "plain";

    if (normalizedLanguage === "markup") {
      match = matchAt(MARKUP_COMMENT, value, index);
      type = "comment";
      if (!match) {
        match = matchAt(MARKUP_TAG, value, index);
        type = "tag";
      }
    }

    if (!match && supportsBlockComments(normalizedLanguage)) {
      match = matchAt(BLOCK_COMMENT, value, index);
      type = "comment";
    }
    if (!match && supportsSlashComments(normalizedLanguage)) {
      match = matchAt(LINE_COMMENT, value, index);
      type = "comment";
    }
    if (!match && normalizedLanguage === "sql") {
      match = matchAt(SQL_COMMENT, value, index);
      type = "comment";
    }
    if (!match && supportsHashComments(normalizedLanguage)) {
      match = matchAt(HASH_COMMENT, value, index);
      type = "comment";
    }

    if (!match && ["java", "kotlin", "groovy"].includes(normalizedLanguage)) {
      match = matchAt(JAVA_TEXT_BLOCK, value, index);
      type = "string";
    }
    if (!match && normalizedLanguage === "python") {
      match = matchAt(JAVA_TEXT_BLOCK, value, index) ?? matchAt(PYTHON_TRIPLE_SINGLE, value, index);
      type = "string";
    }
    if (!match && normalizedLanguage === "json") {
      match = matchAt(JSON_PROPERTY, value, index);
      type = "property";
    }
    if (!match && normalizedLanguage === "yaml") {
      match = matchAt(YAML_PROPERTY, value, index);
      type = "property";
    }
    if (!match && normalizedLanguage === "css") {
      match = matchAt(CSS_PROPERTY, value, index);
      type = "property";
    }
    if (!match && normalizedLanguage === "http") {
      match = matchAt(HTTP_METHOD, value, index);
      type = "keyword";
      if (!match) {
        match = matchAt(HTTP_HEADER, value, index);
        type = "property";
      }
    }

    if (!match) {
      match = matchAt(DOUBLE_QUOTED_STRING, value, index) ?? matchAt(SINGLE_QUOTED_STRING, value, index);
      type = "string";
    }
    if (!match && supportsTemplateStrings(normalizedLanguage)) {
      match = matchAt(TEMPLATE_STRING, value, index);
      type = "string";
    }
    if (!match && ["java", "kotlin", "groovy", "csharp", "python"].includes(normalizedLanguage)) {
      match = matchAt(ANNOTATION, value, index);
      type = "annotation";
    }
    if (!match && normalizedLanguage === "bash") {
      match = matchAt(BASH_VARIABLE, value, index);
      type = "variable";
    }
    if (!match && normalizedLanguage === "powershell") {
      match = matchAt(POWERSHELL_VARIABLE, value, index);
      type = "variable";
    }
    if (!match) {
      match = matchAt(NUMBER, value, index);
      type = "number";
    }
    if (!match) {
      match = matchAt(IDENTIFIER, value, index);
      if (match) type = identifierType(match, normalizedLanguage, value, index + match.length);
    }
    if (!match) {
      match = matchAt(OPERATOR, value, index);
      type = "operator";
    }
    if (!match) {
      match = matchAt(PUNCTUATION, value, index);
      type = "punctuation";
    }

    if (!match) {
      pushToken(tokens, "plain", value[index]);
      index += 1;
    } else {
      pushToken(tokens, type, match);
      index += match.length;
    }
  }

  return tokens;
}
