import { NextRequest, NextResponse } from "next/server";
import { getBucketUsageBytes, isR2Configured } from "./r2Storage";
import { getBearerToken, verifyFirebaseIdToken } from "./verifyIdToken";
import { consumeQuota, ONE_DAY_MS, ONE_MINUTE_MS } from "@/core/utils/rateLimit";

/**
 * Abuse limits shared by both upload routes. R2 is the one service in this stack that bills
 * on overage, so uploads are gated on a signed-in user and capped per account. Anonymous
 * callers are turned away and the client stores the file locally as base64.
 */
const DAILY_UPLOAD_COUNT = 20;
const DAILY_UPLOAD_BYTES = 50 * 1024 * 1024;
const BURST_UPLOAD_COUNT = 5;

/**
 * Hard stop below R2's 10GB free storage tier. The per-account limits above live in memory
 * (see rateLimit.ts), so this is what actually keeps the operator's bill at zero.
 */
const MAX_BUCKET_BYTES = 9 * 1024 * 1024 * 1024;

const ALLOWED_MIME_PREFIXES = ["image/", "audio/", "video/"];
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/json",
  "application/zip",
  "application/x-zip-compressed",
  "application/msword",
  "application/vnd.ms-excel",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  // Browsers report this for formats they don't recognise; R2 serves it as a download, never rendered.
  "application/octet-stream",
  "text/plain",
  "text/csv",
  "text/markdown",
]);

function isAllowedMimeType(type: string): boolean {
  return ALLOWED_MIME_PREFIXES.some((p) => type.startsWith(p)) || ALLOWED_MIME_TYPES.has(type);
}

/** Keeps a caller-supplied folder from escaping its prefix or injecting path segments. */
export function sanitizeFolder(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
  return cleaned || "uploads";
}

function reject(error: string, status: number, code?: string, retryAfterSec?: number): NextResponse {
  return NextResponse.json(
    { success: false, error, ...(code ? { code } : {}) },
    {
      status,
      ...(retryAfterSec ? { headers: { "Retry-After": String(retryAfterSec) } } : {}),
    }
  );
}

/** Returns the uid of a signed-in, non-anonymous caller, or the response that refuses them. */
export async function authorizeUploader(req: NextRequest): Promise<{ uid: string } | NextResponse> {
  if (!isR2Configured()) {
    return reject("Cloudflare R2 雲端儲存空間尚未在伺服器環境變數中完整設定。", 503, "R2_NOT_CONFIGURED");
  }

  const user = await verifyFirebaseIdToken(getBearerToken(req));
  if (!user) {
    return reject("請先登入才能使用雲端儲存空間，檔案將改為儲存在本機。", 401, "AUTH_REQUIRED");
  }

  // Anonymous accounts can be minted endlessly by a script, which would defeat the
  // per-account quota, so they do not get cloud storage.
  if (user.signInProvider === "anonymous") {
    return reject("訪客帳號無法使用雲端儲存空間，請使用 Google 或電子郵件登入。", 401, "AUTH_REQUIRED");
  }

  const burst = consumeQuota(`upload:burst:${user.uid}`, BURST_UPLOAD_COUNT, ONE_MINUTE_MS);
  if (!burst.ok) {
    return reject("上傳過於頻繁，請稍候再試。", 429, "RATE_LIMITED", burst.retryAfterSec);
  }

  return { uid: user.uid };
}

/** Validates one file and consumes the caller's quota. Returns the refusal, or null when allowed. */
export async function checkUploadAllowed(
  uid: string,
  size: number,
  mimeType: string,
  maxBytes: number
): Promise<NextResponse | null> {
  if (size > maxBytes) {
    return reject(`檔案大小超過 ${maxBytes / 1024 / 1024}MB 限制`, 400, "FILE_TOO_LARGE");
  }

  if (!isAllowedMimeType(mimeType)) {
    return reject(`不支援的檔案類型：${mimeType}`, 400, "UNSUPPORTED_TYPE");
  }

  try {
    if ((await getBucketUsageBytes()) + size > MAX_BUCKET_BYTES) {
      return reject("雲端儲存空間已滿，目前無法上傳新檔案。", 507, "STORAGE_FULL");
    }
  } catch (error) {
    // A listing failure should not take uploads down; the per-account quota still applies.
    console.warn("Could not read R2 bucket usage:", error);
  }

  const dailyCount = consumeQuota(`upload:count:${uid}`, DAILY_UPLOAD_COUNT, ONE_DAY_MS);
  if (!dailyCount.ok) {
    return reject(
      `已達每日 ${DAILY_UPLOAD_COUNT} 個檔案的上傳上限，請明天再試。`,
      429,
      "QUOTA_EXCEEDED",
      dailyCount.retryAfterSec
    );
  }

  const dailyBytes = consumeQuota(`upload:bytes:${uid}`, DAILY_UPLOAD_BYTES, ONE_DAY_MS, size);
  if (!dailyBytes.ok) {
    return reject("已達每日上傳容量上限，請明天再試。", 429, "QUOTA_EXCEEDED", dailyBytes.retryAfterSec);
  }

  return null;
}
