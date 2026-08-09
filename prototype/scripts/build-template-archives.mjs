import { deflateRawSync } from "node:zlib";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const prototypeRoot = resolve(scriptDirectory, "..");
const sourceRoot = join(prototypeRoot, "resources", "template-sources", "spring-boot-rest");
const outputPath = join(prototypeRoot, "resources", "templates", "spring-boot-rest.zip");
const DOS_TIME = 0;
const DOS_DATE = 33; // 1980-01-01
const IGNORED_TEMPLATE_DIRECTORIES = new Set([".gradle", "build", "out", "target", "node_modules"]);

const crcTable = new Uint32Array(256);
for (let index = 0; index < 256; index += 1) {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = (value & 1) === 1 ? (0xedb88320 ^ (value >>> 1)) : (value >>> 1);
  }
  crcTable[index] = value >>> 0;
}

function crc32(buffer) {
  let value = 0xffffffff;
  for (const byte of buffer) {
    value = crcTable[(value ^ byte) & 0xff] ^ (value >>> 8);
  }
  return (value ^ 0xffffffff) >>> 0;
}

async function collectFiles(directory) {
  const output = [];
  const entries = await readdir(directory, { withFileTypes: true });
  entries.sort((left, right) => left.name.localeCompare(right.name, "en"));
  for (const entry of entries) {
    const absolutePath = join(directory, entry.name);
    if (entry.isDirectory() && !IGNORED_TEMPLATE_DIRECTORIES.has(entry.name)) {
      output.push(...await collectFiles(absolutePath));
    }
    else if (entry.isFile()) output.push(absolutePath);
    else throw new Error(`Unsupported template entry: ${absolutePath}`);
  }
  return output;
}

function localHeader(name, compressedSize, size, checksum) {
  const nameBuffer = Buffer.from(name, "utf8");
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(0x0800, 6);
  header.writeUInt16LE(8, 8);
  header.writeUInt16LE(DOS_TIME, 10);
  header.writeUInt16LE(DOS_DATE, 12);
  header.writeUInt32LE(checksum, 14);
  header.writeUInt32LE(compressedSize, 18);
  header.writeUInt32LE(size, 22);
  header.writeUInt16LE(nameBuffer.length, 26);
  header.writeUInt16LE(0, 28);
  return Buffer.concat([header, nameBuffer]);
}

function centralHeader(name, compressedSize, size, checksum, offset, mode) {
  const nameBuffer = Buffer.from(name, "utf8");
  const header = Buffer.alloc(46);
  header.writeUInt32LE(0x02014b50, 0);
  header.writeUInt16LE((3 << 8) | 20, 4);
  header.writeUInt16LE(20, 6);
  header.writeUInt16LE(0x0800, 8);
  header.writeUInt16LE(8, 10);
  header.writeUInt16LE(DOS_TIME, 12);
  header.writeUInt16LE(DOS_DATE, 14);
  header.writeUInt32LE(checksum, 16);
  header.writeUInt32LE(compressedSize, 20);
  header.writeUInt32LE(size, 24);
  header.writeUInt16LE(nameBuffer.length, 28);
  header.writeUInt16LE(0, 30);
  header.writeUInt16LE(0, 32);
  header.writeUInt16LE(0, 34);
  header.writeUInt16LE(0, 36);
  header.writeUInt32LE(((mode & 0xffff) * 0x10000) >>> 0, 38);
  header.writeUInt32LE(offset, 42);
  return Buffer.concat([header, nameBuffer]);
}

function endRecord(entryCount, centralSize, centralOffset) {
  const record = Buffer.alloc(22);
  record.writeUInt32LE(0x06054b50, 0);
  record.writeUInt16LE(0, 4);
  record.writeUInt16LE(0, 6);
  record.writeUInt16LE(entryCount, 8);
  record.writeUInt16LE(entryCount, 10);
  record.writeUInt32LE(centralSize, 12);
  record.writeUInt32LE(centralOffset, 16);
  record.writeUInt16LE(0, 20);
  return record;
}

const files = await collectFiles(sourceRoot);
if (files.length === 0) throw new Error("Spring Boot template source is empty.");
const localParts = [];
const centralParts = [];
let offset = 0;
for (const absolutePath of files) {
  const info = await stat(absolutePath);
  const name = relative(sourceRoot, absolutePath).split(sep).join("/");
  const content = await readFile(absolutePath);
  const compressed = deflateRawSync(content, { level: 9 });
  const checksum = crc32(content);
  const mode = name === "gradlew" ? 0o100755 : 0o100644;
  const local = localHeader(name, compressed.length, content.length, checksum);
  localParts.push(local, compressed);
  centralParts.push(centralHeader(
    name,
    compressed.length,
    content.length,
    checksum,
    offset,
    mode,
  ));
  offset += local.length + compressed.length;
}
const centralDirectory = Buffer.concat(centralParts);
const archive = Buffer.concat([
  ...localParts,
  centralDirectory,
  endRecord(files.length, centralDirectory.length, offset),
]);
await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, archive);
console.log(`Built ${relative(prototypeRoot, outputPath)} (${files.length} files, ${archive.length} bytes)`);
