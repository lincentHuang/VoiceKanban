import { compressImage } from "./imageUtils";
import { getIdToken } from "./authToken";

/** Keep in sync with MAX_FILE_BYTES in /api/upload/presign. */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

/**
 * Vercel rejects request bodies over 4.5MB with a 413, so anything larger goes straight from
 * the browser to R2. Keep in sync with MAX_FILE_BYTES in /api/upload.
 */
const MAX_PROXIED_BYTES = 4 * 1024 * 1024;

export interface UploadResult {
  url: string;
  name: string;
  size: number;
  type: string;
  storage: "r2" | "base64";
}

/** Upload failure with a message that is safe to show to the user as-is. */
export class UploadError extends Error {}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, body] = dataUrl.split(",");
  const mime = header.match(/^data:([^;,]+)/)?.[1] || "application/octet-stream";
  const binary = header.includes(";base64") ? atob(body) : decodeURIComponent(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/** Photos don't need full resolution in a task, and shrinking saves the daily byte quota. */
async function shrinkLargeImage(fileOrBlob: File | Blob, type: string): Promise<Blob> {
  if (fileOrBlob.size <= MAX_PROXIED_BYTES || !type.startsWith("image/")) return fileOrBlob;
  return dataUrlToBlob(await compressImage(fileOrBlob, 1600, 1600, 0.85));
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(blob);
  });
}

/** Device-only copy for callers with no cloud storage. Never reaches the user's other devices. */
async function storeLocally(payload: Blob, name: string, size: number, type: string): Promise<UploadResult> {
  let url: string | null = null;
  if (type.startsWith("image/")) {
    try {
      url = await compressImage(payload, 1600, 1600, 0.85);
    } catch (e) {
      console.warn("Image compression failed, using direct data URL:", e);
    }
  }
  return { url: url ?? (await readAsDataUrl(payload)), name, size, type, storage: "base64" };
}

/** PUTs to a presigned URL. Uses XHR because fetch cannot report upload progress. */
function putToR2(
  uploadUrl: string,
  payload: Blob,
  type: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const failed = () => reject(new UploadError("檔案上傳中斷，請確認網路連線後重試"));
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl);
    xhr.setRequestHeader("Content-Type", type);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : failed());
    xhr.onerror = failed;
    xhr.onabort = failed;
    xhr.send(payload);
  });
}

/**
 * Universal file upload utility. Signed-in accounts always upload to Cloudflare R2, because
 * that is the only path other devices can see: a failure is thrown rather than quietly saved
 * as base64, which would stay on this device and can push the single Firestore sync document
 * past its 1MB limit. Only guests, and servers without R2, keep a local base64 copy.
 */
export async function uploadFile(
  fileOrBlob: File | Blob,
  fileName?: string,
  folder: string = "uploads",
  onProgress?: (percent: number) => void
): Promise<UploadResult> {
  const name = fileName || (fileOrBlob instanceof File ? fileOrBlob.name : `file-${Date.now()}`);
  const originalType = fileOrBlob.type || "application/octet-stream";

  const payload = await shrinkLargeImage(fileOrBlob, originalType);
  if (payload.size > MAX_UPLOAD_BYTES) {
    throw new UploadError(`檔案超過 ${MAX_UPLOAD_BYTES / 1024 / 1024}MB 上限，無法上傳`);
  }
  const type = payload.type || originalType;
  const size = payload.size;

  const idToken = await getIdToken();
  if (!idToken) return storeLocally(payload, name, size, type);

  const direct = size > MAX_PROXIED_BYTES;
  const headers = { Authorization: `Bearer ${idToken}` };
  let response: Response;
  try {
    if (direct) {
      response = await fetch("/api/upload/presign", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ name, size, type, folder }),
      });
    } else {
      const formData = new FormData();
      formData.append("file", new File([payload], name, { type }));
      formData.append("folder", folder);
      response = await fetch("/api/upload", { method: "POST", headers, body: formData });
    }
  } catch (error) {
    console.warn("R2 Cloudflare upload failed:", error);
    throw new UploadError("網路連線失敗，檔案尚未上傳，請確認連線後重試");
  }

  const json = await response.json().catch(() => null);
  if (response.ok && json?.success && json.data?.url) {
    if (direct) await putToR2(json.data.uploadUrl, payload, type, onProgress);
    return {
      url: json.data.url,
      name: json.data.name || name,
      size: json.data.size || size,
      type: json.data.type || type,
      storage: "r2",
    };
  }

  if (json?.code === "AUTH_REQUIRED" || json?.code === "R2_NOT_CONFIGURED") {
    return storeLocally(payload, name, size, type);
  }
  throw new UploadError(json?.error || "檔案上傳失敗，請稍後重試");
}
