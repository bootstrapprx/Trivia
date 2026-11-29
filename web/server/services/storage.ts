/**
 * File storage service (uploads of professor materials, etc.).
 *
 * TODO(replace-manus): currently backed by the Manus "Forge" gateway, which
 * hands out presigned S3 URLs (BUILT_IN_FORGE_API_URL / BUILT_IN_FORGE_API_KEY).
 * Replace with a bucket we own (S3/R2) by changing only this file.
 *
 * Public URLs look like `/storage/<key>` and are served by
 * `registerStorageRoutes`, which 307-redirects to a fresh signed URL.
 * `/manus-storage/<key>` is still served because older rows in the database
 * point there.
 */
import type { Express, RequestHandler } from "express";
import { ENV } from "../_core/env";

const PUBLIC_PREFIX = "/storage";
const LEGACY_PUBLIC_PREFIX = "/manus-storage";

function getForgeConfig() {
  const forgeUrl = ENV.forgeApiUrl;
  const forgeKey = ENV.forgeApiKey;

  if (!forgeUrl || !forgeKey) {
    throw new Error(
      "Storage config missing: set BUILT_IN_FORGE_API_URL and BUILT_IN_FORGE_API_KEY",
    );
  }

  return { forgeUrl: forgeUrl.replace(/\/+$/, ""), forgeKey };
}

function normalizeKey(relKey: string): string {
  return relKey.replace(/^\/+/, "");
}

function appendHashSuffix(relKey: string): string {
  const hash = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  const lastDot = relKey.lastIndexOf(".");
  if (lastDot === -1) return `${relKey}_${hash}`;
  return `${relKey.slice(0, lastDot)}_${hash}${relKey.slice(lastDot)}`;
}

async function presign(kind: "put" | "get", key: string): Promise<string> {
  const { forgeUrl, forgeKey } = getForgeConfig();
  const url = new URL(`v1/storage/presign/${kind}`, forgeUrl + "/");
  url.searchParams.set("path", key);

  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${forgeKey}` },
  });
  if (!resp.ok) {
    const msg = await resp.text().catch(() => resp.statusText);
    throw new Error(`Storage presign ${kind} failed (${resp.status}): ${msg}`);
  }
  const { url: signed } = (await resp.json()) as { url: string };
  if (!signed) throw new Error(`Storage returned empty presign ${kind} URL`);
  return signed;
}

export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream",
): Promise<{ key: string; url: string }> {
  const key = appendHashSuffix(normalizeKey(relKey));
  const uploadUrl = await presign("put", key);

  const blob =
    typeof data === "string"
      ? new Blob([data], { type: contentType })
      : new Blob([data as any], { type: contentType });

  const uploadResp = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: blob,
  });
  if (!uploadResp.ok) {
    throw new Error(`Storage upload failed (${uploadResp.status})`);
  }

  return { key, url: `${PUBLIC_PREFIX}/${key}` };
}

/** Serves `/storage/<key>` (and legacy `/manus-storage/<key>`) as redirects to signed URLs. */
export function registerStorageRoutes(app: Express) {
  const handler: RequestHandler = async (req, res) => {
    const key = (req.params as Record<string, string>)[0];
    if (!key) {
      res.status(400).send("Missing storage key");
      return;
    }
    if (!ENV.forgeApiUrl || !ENV.forgeApiKey) {
      res.status(500).send("Storage proxy not configured");
      return;
    }
    try {
      const url = await presign("get", normalizeKey(key));
      res.set("Cache-Control", "no-store");
      res.redirect(307, url);
    } catch (err) {
      console.error("[Storage] failed:", err);
      res.status(502).send("Storage backend error");
    }
  };

  app.get(`${PUBLIC_PREFIX}/*`, handler);
  app.get(`${LEGACY_PUBLIC_PREFIX}/*`, handler);
}
