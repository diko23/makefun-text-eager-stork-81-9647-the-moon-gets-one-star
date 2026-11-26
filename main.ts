import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const MAX_ENTRY_CHARS = 120;
const OUTPUT_FILENAME = "entry.txt";
const ENTRY_LINE: string =
  "Doesn't even make its own light, just bounces the sun straight into my bedroom at 3 AM like a freeloader.";

function validateEntry(text: string): void {
  if (text.length < 1 || text.length > MAX_ENTRY_CHARS) {
    throw new Error(
      `Entry length ${text.length} outside allowed 1..${MAX_ENTRY_CHARS} characters`
    );
  }
  if (/[\r\n]/.test(text)) {
    throw new Error("Entry must be a single line with no newline characters");
  }
  if (text.trim().length === 0) {
    throw new Error("Entry must not consist solely of whitespace");
  }
  const encoded = Buffer.from(text, "utf8");
  if (encoded.toString("utf8") !== text) {
    throw new Error("Entry failed UTF-8 round-trip validation");
  }
}

function resolveOutputDir(): string {
  const raw: string | undefined = process.env.MAKEFUN_OUTPUT_DIR;
  if (raw !== undefined && raw.trim().length > 0) {
    return raw.trim();
  }
  return "/output";
}

function writeAndVerifyEntry(outputPath: string, payload: Buffer): void {
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, payload, { mode: 0o644 });
  chmodSync(outputPath, 0o644);

  const written: Buffer = readFileSync(outputPath);
  if (!written.equals(payload)) {
    throw new Error(`Written bytes at ${outputPath} did not match payload`);
  }
}

function main(): void {
  validateEntry(ENTRY_LINE);
  const outputDir: string = resolveOutputDir();
  const outputPath: string = join(outputDir, OUTPUT_FILENAME);
  const payload: Buffer = Buffer.from(ENTRY_LINE, "utf8");

  writeAndVerifyEntry(outputPath, payload);
}

try {
  main();
} catch (error: unknown) {
  const message: string =
    error instanceof Error ? error.message : String(error);
  process.stderr.write(`Failed to write entry: ${message}\n`);
  process.exit(1);
}
