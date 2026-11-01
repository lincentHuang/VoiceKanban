import { S3Client, PutObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * Server-side Cloudflare R2 Client & Helper Utilities
 */

const getR2Config = () => {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucketName = process.env.R2_BUCKET_NAME?.trim();
  let publicUrl = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || process.env.R2_PUBLIC_URL || "").trim();

  // Strip trailing slash
  if (publicUrl.endsWith("/")) {
    publicUrl = publicUrl.slice(0, -1);
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl,
  };
};

export const isR2Configured = (): boolean => {
  const config = getR2Config();
  return Boolean(
    config.accountId &&
    config.accessKeyId &&
    config.secretAccessKey &&
    config.bucketName
  );
};

export const getR2Client = (): S3Client | null => {
  const config = getR2Config();
  if (!isR2Configured()) {
    return null;
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId!,
      secretAccessKey: config.secretAccessKey!,
    },
  });
};

export interface UploadResult {
  url: string;
  key: string;
  size: number;
  name: string;
  type: string;
}

function buildObjectKey(fileName: string, folder: string): string {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  const cleanName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${folder}/${timestamp}-${randomSuffix}-${cleanName}`;
}

function buildPublicUrl(key: string): string {
  const config = getR2Config();
  const publicUrl = config.publicUrl || `https://${config.bucketName}.${config.accountId}.r2.cloudflarestorage.com`;
  return `${publicUrl}/${key}`;
}

/**
 * Upload a file buffer directly to Cloudflare R2
 */
export async function uploadToR2(
  fileBuffer: Buffer | Uint8Array,
  fileName: string,
  contentType: string,
  folder: string = "uploads"
): Promise<UploadResult> {
  const config = getR2Config();
  const client = getR2Client();

  if (!client || !config.bucketName) {
    throw new Error("Cloudflare R2 is not configured on the server");
  }

  const key = buildObjectKey(fileName, folder);

  const command = new PutObjectCommand({
    Bucket: config.bucketName,
    Key: key,
    Body: fileBuffer,
    ContentType: contentType || "application/octet-stream",
  });

  await client.send(command);

  return {
    url: buildPublicUrl(key),
    key,
    size: fileBuffer.length,
    name: fileName,
    type: contentType,
  };
}

const PRESIGNED_URL_TTL_SEC = 10 * 60;

export interface PresignedUpload {
  uploadUrl: string;
  url: string;
  key: string;
}

/**
 * Creates a short-lived URL the browser can PUT one file to, bypassing Vercel's 4.5MB body
 * limit. Length and type are part of the signature, so the holder of this URL cannot store
 * anything larger or of a different type than the server approved.
 */
export async function createPresignedUpload(
  fileName: string,
  contentType: string,
  size: number,
  folder: string = "uploads"
): Promise<PresignedUpload> {
  const config = getR2Config();
  const client = getR2Client();

  if (!client || !config.bucketName) {
    throw new Error("Cloudflare R2 is not configured on the server");
  }

  const key = buildObjectKey(fileName, folder);
  const command = new PutObjectCommand({
    Bucket: config.bucketName,
    Key: key,
    ContentType: contentType,
    ContentLength: size,
  });
  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: PRESIGNED_URL_TTL_SEC,
    signableHeaders: new Set(["content-length", "content-type"]),
  });

  return { uploadUrl, url: buildPublicUrl(key), key };
}

const BUCKET_USAGE_TTL_MS = 60 * 60 * 1000;
let cachedBucketUsage: { bytes: number; expiresAt: number } | null = null;

/** Total bytes stored in the bucket. Listing costs R2 operations, so the answer is cached. */
export async function getBucketUsageBytes(): Promise<number> {
  if (cachedBucketUsage && cachedBucketUsage.expiresAt > Date.now()) {
    return cachedBucketUsage.bytes;
  }

  const config = getR2Config();
  const client = getR2Client();
  if (!client || !config.bucketName) {
    throw new Error("Cloudflare R2 is not configured on the server");
  }

  let bytes = 0;
  let ContinuationToken: string | undefined;
  do {
    const page = await client.send(
      new ListObjectsV2Command({ Bucket: config.bucketName, ContinuationToken })
    );
    bytes += (page.Contents || []).reduce((sum, object) => sum + (object.Size || 0), 0);
    ContinuationToken = page.NextContinuationToken;
  } while (ContinuationToken);

  cachedBucketUsage = { bytes, expiresAt: Date.now() + BUCKET_USAGE_TTL_MS };
  return bytes;
}
