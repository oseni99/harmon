/**
 * Upload beat MP3 files to R2.
 * Usage:
 *   node scripts/upload-beats.mjs --placeholder   # uploads silent test beats
 *   node scripts/upload-beats.mjs --dir ./my-beats # uploads real beats from a folder
 *
 * Reads R2 vars from .env.local automatically.
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  S3Client,
  PutObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";

const __dir = dirname(fileURLToPath(import.meta.url));
const root = join(__dir, "..");

// Load .env.local
const envPath = join(root, ".env.local");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const [k, ...rest] = line.split("=");
    if (k && rest.length && !process.env[k.trim()]) {
      process.env[k.trim()] = rest.join("=").trim();
    }
  }
}

const {
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
  R2_BUCKET_NAME,
} = process.env;

if (
  !R2_ACCOUNT_ID ||
  !R2_ACCESS_KEY_ID ||
  !R2_SECRET_ACCESS_KEY ||
  !R2_BUCKET_NAME
) {
  console.error("Missing R2 env vars. Check your .env.local.");
  process.exit(1);
}

const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

const BEAT_KEYS = ["afrobeat-001", "rap-001", "rnb-001", "soul-001"];

// Minimal valid MP3: 1 second of silence (ID3v2 + one silent MPEG frame repeated)
function makeSilentMp3() {
  // ID3v2 header (10 bytes, no frames)
  const id3 = Buffer.from([
    0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  ]);
  // ~1 second worth of 128kbps silence frames (each frame = 417 bytes at 44100Hz)
  const frame = Buffer.alloc(417, 0);
  frame[0] = 0xff;
  frame[1] = 0xfb;
  frame[2] = 0x90;
  frame[3] = 0x00; // MPEG1 Layer3 128kbps
  const frames = Buffer.concat(Array(215).fill(frame)); // ~90s
  return Buffer.concat([id3, frames]);
}

async function exists(key) {
  try {
    await s3.send(new HeadObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key }));
    return true;
  } catch {
    return false;
  }
}

async function upload(key, body) {
  await s3.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      Body: body,
      ContentType: "audio/mpeg",
    }),
  );
  console.log(`✓ Uploaded ${key}`);
}

const args = process.argv.slice(2);
const isPlaceholder = args.includes("--placeholder");
const dirIndex = args.indexOf("--dir");
const dirArg =
  args.find((a) => a.startsWith("--dir="))?.split("=")[1] ??
  (dirIndex !== -1 ? args[dirIndex + 1] : undefined);

if (!isPlaceholder && !dirArg) {
  console.log("Usage:");
  console.log("  node scripts/upload-beats.mjs --placeholder");
  console.log("  node scripts/upload-beats.mjs --dir ./my-beats");
  process.exit(0);
}

if (isPlaceholder) {
  console.log("Uploading silent placeholder beats (for pipeline testing)...");
  const silent = makeSilentMp3();
  for (const id of BEAT_KEYS) {
    const key = `beats/${id}.mp3`;
    if (await exists(key)) {
      console.log(`  skipping ${key} (already exists)`);
      continue;
    }
    await upload(key, silent);
  }
  console.log("\nDone. Replace these with real beats when ready.");
}

if (dirArg) {
  const beatDir = join(process.cwd(), dirArg);
  if (!existsSync(beatDir)) {
    console.error(`Directory not found: ${beatDir}`);
    process.exit(1);
  }
  const files = readdirSync(beatDir).filter((f) => f.endsWith(".mp3"));
  if (!files.length) {
    console.error("No .mp3 files found in directory.");
    process.exit(1);
  }

  for (const file of files) {
    const name = file.replace(".mp3", "");
    if (!BEAT_KEYS.includes(name)) {
      console.warn(
        `  skipping ${file} (not a recognised beat ID: ${BEAT_KEYS.join(", ")})`,
      );
      continue;
    }
    const key = `beats/${file}`;
    const body = readFileSync(join(beatDir, file));
    await upload(key, body);
  }
  console.log("\nDone.");
}
