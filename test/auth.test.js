import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const authModule = pathToFileURL(path.resolve("src/auth.js")).href;

function runAuth(codexHome, expression) {
  return execFileSync(
    process.execPath,
    ["--input-type=module", "--eval", `import * as auth from ${JSON.stringify(authModule)}; ${expression}`],
    {
      encoding: "utf8",
      env: { ...process.env, CODEX_HOME: codexHome },
    },
  );
}

function jwt(payload) {
  return `x.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.x`;
}

test("uses CODEX_HOME for the Codex credential store", () => {
  const codexHome = path.join(os.tmpdir(), "custom-codex-home");
  assert.equal(
    runAuth(codexHome, "process.stdout.write(auth.CODEX_STORE)"),
    path.join(codexHome, "auth.json"),
  );
});

test("rejects relative CODEX_HOME paths", () => {
  assert.throws(
    () => runAuth("relative-codex-home", ""),
    /CODEX_HOME must be an absolute path/,
  );
});

test("reads existing Codex credentials without modifying them", () => {
  const codexHome = fs.mkdtempSync(path.join(os.tmpdir(), "gptimage-auth-"));
  const authPath = path.join(codexHome, "auth.json");
  const accessToken = jwt({
    exp: Math.floor(Date.now() / 1000) + 3600,
    "https://api.openai.com/auth": { chatgpt_account_id: "account-1" },
  });
  const original = JSON.stringify({ tokens: { access_token: accessToken, refresh_token: "untouched" } }, null, 2);
  fs.writeFileSync(authPath, original);

  const output = runAuth(
    codexHome,
    "const creds = await auth.getCodexCredentials(); process.stdout.write(JSON.stringify(creds))",
  );

  assert.deepEqual(JSON.parse(output), { access: accessToken, accountId: "account-1" });
  assert.equal(fs.readFileSync(authPath, "utf8"), original);
});

test("reports expired Codex credentials without refreshing them", () => {
  const codexHome = fs.mkdtempSync(path.join(os.tmpdir(), "gptimage-auth-"));
  const authPath = path.join(codexHome, "auth.json");
  const original = JSON.stringify({ tokens: { access_token: jwt({ exp: 1 }), refresh_token: "untouched" } });
  fs.writeFileSync(authPath, original);

  assert.throws(
    () => runAuth(codexHome, "await auth.getCodexCredentials()"),
    /Codex access token is expired or near expiry/,
  );
  assert.equal(fs.readFileSync(authPath, "utf8"), original);
});
