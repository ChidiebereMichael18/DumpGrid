import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const { imageBase64 } = await request.json();
    if (!imageBase64) {
      return NextResponse.json({ error: "Image data is required." }, { status: 400 });
    }

    // Extract base64 data and extension
    const matches = imageBase64.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      return NextResponse.json({ error: "Invalid image format." }, { status: 400 });
    }

    const mimeType = matches[1];
    const base64Data = matches[2];
    const extension = mimeType.split("/")[1] || "png";
    const filename = `${crypto.randomUUID()}.${extension}`;

    // Define storage path
    const uploadDir = path.join(process.cwd(), "public", "shared");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, filename);
    await fs.promises.writeFile(filePath, Buffer.from(base64Data, "base64"));

    return NextResponse.json({ success: true, url: `/shared/${filename}` });
  } catch (err) {
    console.error("[share]", err);
    return NextResponse.json({ error: err.message || "Failed to share image." }, { status: 500 });
  }
}
