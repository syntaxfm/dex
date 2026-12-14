import * as fs from "node:fs";
import * as path from "node:path";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createStorageEngine, parseGlobalOptions } from "../bootstrap.js";
import { testEnv } from "../test-utils/test-env.js";
import { runCli } from "./index.js";
import {
  captureOutput,
  createTempStorage,
  type CapturedOutput,
} from "./test-helpers.js";

describe("dir command", () => {
  let output: CapturedOutput;
  let cleanup: () => void;
  let originalCwd: string;
  let configuredPath: string;
  let overridePath: string;

  beforeEach(() => {
    const temp = createTempStorage();
    const projectPath = temp.storage.getIdentifier();
    cleanup = temp.cleanup;
    originalCwd = process.cwd();
    process.chdir(projectPath);
    output = captureOutput();
    vi.stubEnv("DEX_STORAGE_PATH", undefined);

    configuredPath = path.join(projectPath, "configured");
    overridePath = path.join(projectPath, "override");
    fs.mkdirSync(".git");
    fs.mkdirSync(".dex");
    fs.writeFileSync(
      path.join(".dex", "config.toml"),
      `[storage.file]\npath = ${JSON.stringify(configuredPath)}\n`,
    );
  });

  afterEach(() => {
    output.restore();
    vi.unstubAllEnvs();
    process.chdir(originalCwd);
    cleanup();
  });

  async function runDir(...args: string[]): Promise<void> {
    const { storagePath, configPath, filteredArgs } = parseGlobalOptions([
      "dir",
      ...args,
    ]);
    await runCli(filteredArgs, {
      storage: createStorageEngine(storagePath, configPath),
    });
  }

  it("prints the configured task storage path", async () => {
    await runDir();
    expect(output.stdout).toEqual([configuredPath]);
  });

  it("prints the --storage-path override instead of the configured path", async () => {
    await runDir("--storage-path", overridePath);
    expect(output.stdout).toEqual([overridePath]);
  });

  it("prints the DEX_STORAGE_PATH override when storage is not configured", async () => {
    fs.unlinkSync(path.join(".dex", "config.toml"));
    vi.stubEnv("DEX_STORAGE_PATH", overridePath);

    await runDir();
    expect(output.stdout).toEqual([overridePath]);
  });

  it.each(["--global", "-g"])(
    "prints the global directory with %s",
    async (flag) => {
      await runDir(flag, "--storage-path", overridePath);
      expect(output.stdout).toEqual([testEnv.dexHome]);
    },
  );
});
