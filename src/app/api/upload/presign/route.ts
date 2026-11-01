import { NextRequest, NextResponse } from "next/server";
import { createPresignedUpload } from "@/core/services/r2Storage";
import { authorizeUploader, checkUploadAllowed, sanitizeFolder } from "@/core/services/uploadPolicy";

export const runtime = "nodejs";

const MAX_FILE_BYTES = 25 * 1024 * 1024;

/**
 * POST /api/upload/presign
 * Approves one upload and returns a short-lived URL for the browser to PUT it straight to R2.
 * Used for files too large for /api/upload; the same account checks and quota apply.
 */
export async function POST(req: NextRequest) {
  try {
    const caller = await authorizeUploader(req);
    if (caller instanceof NextResponse) return caller;

    const body = await req.json().catch(() => null);
    const name = typeof body?.name === "string" && body.name ? body.name : "unnamed-file";
    const size = body?.size;
    const mimeType = (typeof body?.type === "string" && body.type) || "application/octet-stream";
    const folder = sanitizeFolder(typeof body?.folder === "string" ? body.folder : "uploads");

    if (!Number.isSafeInteger(size) || size <= 0) {
      return NextResponse.json(
        { success: false, error: "未收到有效的檔案大小" },
        { status: 400 }
      );
    }

    const refusal = await checkUploadAllowed(caller.uid, size, mimeType, MAX_FILE_BYTES);
    if (refusal) return refusal;

    const upload = await createPresignedUpload(name, mimeType, size, `${folder}/${caller.uid}`);

    return NextResponse.json({
      success: true,
      data: { ...upload, name, size, type: mimeType },
    });
  } catch (error: any) {
    console.error("R2 Presign API Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "無法建立上傳連結",
        details: error.name || "UploadError",
      },
      { status: 500 }
    );
  }
}
