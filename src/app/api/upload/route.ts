import { NextRequest, NextResponse } from "next/server";
import { isR2Configured, uploadToR2 } from "@/core/services/r2Storage";
import { authorizeUploader, checkUploadAllowed, sanitizeFolder } from "@/core/services/uploadPolicy";

export const runtime = "nodejs";

/**
 * Files up to this size pass through this route, which needs no bucket CORS. Vercel rejects
 * bodies over 4.5MB before the route runs, so larger files use /api/upload/presign instead.
 */
const MAX_FILE_BYTES = 4 * 1024 * 1024;

/**
 * GET /api/upload
 * Health check to verify if Cloudflare R2 is configured
 */
export async function GET() {
  const configured = isR2Configured();
  return NextResponse.json({
    success: true,
    isConfigured: configured,
    storageType: configured ? "cloudflare-r2" : "local-fallback",
    hasPublicUrl: Boolean(process.env.NEXT_PUBLIC_R2_PUBLIC_URL || process.env.R2_PUBLIC_URL),
  });
}

/**
 * POST /api/upload
 * Upload a file to Cloudflare R2 through the server. Requires a valid Firebase ID token from
 * a non-anonymous account, and stays within the per-account daily quota.
 */
export async function POST(req: NextRequest) {
  try {
    const caller = await authorizeUploader(req);
    if (caller instanceof NextResponse) return caller;

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const folder = sanitizeFolder((formData.get("folder") as string) || "uploads");

    if (!file) {
      return NextResponse.json(
        { success: false, error: "未收到任何上傳檔案" },
        { status: 400 }
      );
    }

    const mimeType = file.type || "application/octet-stream";
    const refusal = await checkUploadAllowed(caller.uid, file.size, mimeType, MAX_FILE_BYTES);
    if (refusal) return refusal;

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const result = await uploadToR2(
      buffer,
      file.name || "unnamed-file",
      mimeType,
      `${folder}/${caller.uid}`
    );

    return NextResponse.json({ success: true, data: result });
  } catch (error: any) {
    console.error("R2 Upload API Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "上傳至 Cloudflare R2 失敗",
        details: error.name || "UploadError",
      },
      { status: 500 }
    );
  }
}
