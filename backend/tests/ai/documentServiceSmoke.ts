
/// <reference types="node" />

import * as fs from "node:fs/promises";
import * as path from "node:path";

import { extractDocumentToMarkdown } from "../../src/services/ai/documentService";

// ==================================================
// TEST A SINGLE DOCUMENT
// ==================================================

async function testDocument(
  filePath: string,
): Promise<boolean> {
  console.log("\n========================================");
  console.log(`Testing: ${path.basename(filePath)}`);
  console.log("========================================");

  try {
    const buffer = await fs.readFile(filePath);

    const markdown = await extractDocumentToMarkdown({
      originalname: path.basename(filePath),
      buffer,
    });

    console.log("\n[PASS] Document extracted successfully.");
    console.log(`Characters: ${markdown.length}`);

    console.log("\n--- EXTRACTED MARKDOWN ---");
    console.log(markdown);
    console.log("--- END ---\n");

    return true;
  } catch (error: unknown) {
    console.error("\n[FAIL] Document extraction failed.");

    if (error instanceof Error) {
      console.error(error.message);
    } else {
      console.error(String(error));
    }

    return false;
  }
}

// ==================================================
// MAIN
// ==================================================

async function main(): Promise<void> {
  const files = process.argv.slice(2);

  if (files.length === 0) {
    console.error(
      "Usage: npx tsx tests/ai/documentServiceSmoke.ts <file1> <file2>",
    );

    process.exitCode = 1;
    return;
  }

  let passed = 0;
  let failed = 0;

  for (const filePath of files) {
    const result = await testDocument(filePath);

    if (result) {
      passed++;
    } else {
      failed++;
    }
  }

  console.log("========================================");
  console.log("DOCUMENT SERVICE TEST SUMMARY");
  console.log("========================================");
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
