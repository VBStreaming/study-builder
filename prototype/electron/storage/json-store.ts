import { randomUUID } from "node:crypto";
import {
  mkdir,
  open,
  readFile,
  rename,
  rm,
} from "node:fs/promises";
import { join } from "node:path";
import {
  parseAppData,
  StorageCorruptError,
  StorageIoError,
  StorageUnavailableError,
  type AppData,
} from "./app-schema.js";
import { createSeedData } from "./seed-data.js";

type JsonStoreOptions = {
  readonly userDataRoot: string;
  readonly clock: () => Date;
  readonly beforeRename?: () => Promise<void>;
};

type ReadResult =
  | { readonly kind: "missing" }
  | { readonly kind: "valid"; readonly data: AppData }
  | { readonly kind: "corrupt" }
  | { readonly kind: "unknown"; readonly error: StorageUnavailableError };

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}

function corruptTimestamp(date: Date): string {
  return date.toISOString().replaceAll(":", "-").replace(".", "-");
}

export class JsonStore {
  readonly directory: string;
  readonly dataPath: string;
  readonly backupPath: string;
  private queue: Promise<void> = Promise.resolve();

  constructor(private readonly options: JsonStoreOptions) {
    this.directory = join(options.userDataRoot, "study-builder");
    this.dataPath = join(this.directory, "app-data.json");
    this.backupPath = `${this.dataPath}.bak`;
  }

  load(): Promise<AppData> {
    return this.serialized(() => this.loadNow());
  }

  save(data: AppData): Promise<void> {
    return this.serialized(async () => {
      const validated = parseAppData(data);
      const primary = await this.readValidated(this.dataPath);
      if (primary.kind === "unknown") throw primary.error;
      if (primary.kind === "valid") {
        await this.replace(this.dataPath, this.backupPath, "rotate-backup");
      } else if (primary.kind === "corrupt") {
        await this.preserveCorrupt(this.dataPath);
      }
      await this.writeAtomic(validated);
    });
  }

  private serialized<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.queue.then(operation);
    this.queue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  private async loadNow(): Promise<AppData> {
    await this.ensureDirectory();
    const primary = await this.readValidated(this.dataPath);
    if (primary.kind === "valid") return primary.data;
    if (primary.kind === "unknown") throw primary.error;
    if (primary.kind === "corrupt") await this.preserveCorrupt(this.dataPath);

    const backup = await this.readValidated(this.backupPath);
    if (backup.kind === "valid") {
      await this.writeAtomic(backup.data);
      return backup.data;
    }
    if (backup.kind === "unknown") throw backup.error;
    if (backup.kind === "corrupt") await this.preserveCorrupt(this.backupPath);

    const seed = createSeedData();
    await this.writeAtomic(seed);
    return seed;
  }

  private async ensureDirectory(): Promise<void> {
    try {
      await mkdir(this.directory, { recursive: true, mode: 0o700 });
    } catch (error) {
      throw new StorageIoError("create-directory", { cause: error });
    }
  }

  private async readValidated(path: string): Promise<ReadResult> {
    let source: string;
    try {
      source = await readFile(path, "utf8");
    } catch (error) {
      if (isNodeError(error) && error.code === "ENOENT") return { kind: "missing" };
      throw new StorageIoError("read", { cause: error });
    }

    let decoded: unknown;
    try {
      decoded = JSON.parse(source);
    } catch (error) {
      if (error instanceof SyntaxError) return { kind: "corrupt" };
      throw error;
    }

    try {
      return { kind: "valid", data: parseAppData(decoded) };
    } catch (error) {
      if (error instanceof StorageUnavailableError) {
        return { kind: "unknown", error };
      }
      if (error instanceof StorageCorruptError) return { kind: "corrupt" };
      throw error;
    }
  }

  private async preserveCorrupt(path: string): Promise<void> {
    const suffix = corruptTimestamp(this.options.clock());
    await this.replace(
      path,
      `${path}.corrupt-${suffix}-${randomUUID()}`,
      "preserve-corrupt",
    );
  }

  private async replace(
    source: string,
    destination: string,
    operation: string,
  ): Promise<void> {
    try {
      await rename(source, destination);
    } catch (error) {
      throw new StorageIoError(operation, { cause: error });
    }
  }

  private async writeAtomic(data: AppData): Promise<void> {
    await this.ensureDirectory();
    const temporaryPath = `${this.dataPath}.${process.pid}-${randomUUID()}.tmp`;
    const serialized = `${JSON.stringify(data, null, 2)}\n`;

    try {
      const handle = await open(temporaryPath, "wx", 0o600);
      try {
        await handle.writeFile(serialized, "utf8");
        await handle.sync();
      } finally {
        await handle.close();
      }
      await this.options.beforeRename?.();
      await rename(temporaryPath, this.dataPath);
    } catch (error) {
      await rm(temporaryPath, { force: true });
      throw new StorageIoError("atomic-write", { cause: error });
    }
  }
}
