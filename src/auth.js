// Read-only authentication from the Codex CLI credential store.
//
// Codex owns login, refresh, and persistence. GPTImage only reads the current
// access token from $CODEX_HOME/auth.json (or ~/.codex/auth.json).

import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const JWT_CLAIM_PATH = "https://api.openai.com/auth";
const EXPIRY_MARGIN_MS = 60_000;

const codexHome = process.env.CODEX_HOME || path.join(os.homedir(), ".codex");
if (!path.isAbsolute(codexHome)) {
  throw new Error("CODEX_HOME must be an absolute path");
}

export const CODEX_STORE = path.join(codexHome, "auth.json");

export function decodeJwt(token) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

export function accountIdFromToken(accessToken) {
  return decodeJwt(accessToken)?.[JWT_CLAIM_PATH]?.chatgpt_account_id;
}

export function planFromToken(accessToken) {
  return decodeJwt(accessToken)?.[JWT_CLAIM_PATH]?.chatgpt_plan_type;
}

function expiryFromToken(accessToken) {
  const expiry = decodeJwt(accessToken)?.exp;
  return typeof expiry === "number" ? expiry * 1000 : null;
}

function authCommand() {
  return `CODEX_HOME=${JSON.stringify(codexHome)} codex login`;
}

export async function loadAuth() {
  let data;
  try {
    data = JSON.parse(await fs.readFile(CODEX_STORE, "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw new Error(`Unable to read Codex credentials at ${CODEX_STORE}: ${error?.message || error}`);
  }

  const access = data?.tokens?.access_token;
  if (!access) {
    throw new Error(`Codex credentials at ${CODEX_STORE} do not contain an access token. Run \`${authCommand()}\`.`);
  }

  return {
    access,
    accountId: data.tokens.account_id ?? accountIdFromToken(access) ?? null,
    expires: expiryFromToken(access),
  };
}

export async function getCodexCredentials() {
  const record = await loadAuth();
  if (!record) {
    throw new Error(`Codex credentials not found at ${CODEX_STORE}. Run \`${authCommand()}\`.`);
  }
  if (record.expires && Date.now() >= record.expires - EXPIRY_MARGIN_MS) {
    throw new Error(
      `Codex access token is expired or near expiry. Let Codex refresh it using \`${authCommand()}\`, then retry.`,
    );
  }
  return { access: record.access, accountId: record.accountId };
}
