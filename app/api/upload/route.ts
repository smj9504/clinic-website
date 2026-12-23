import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { requireAdmin } from "@/lib/adminAuth";
import { MAX_UPLOAD_BYTES } from "@/lib/imageUpload";
import sharp from "sharp";

const MAX_WIDTH = 1920;
const MAX_HEIGHT = 1920;
const WEBP_QUALITY = 80;

const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB — 시술 홍보 영상 등 짧은 클립 기준

const VIDEO_EXT_BY_TYPE: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

/**
 * POST /api/upload
 * 이미지는 리사이즈/WebP 압축 후, 동영상은 원본 그대로 Supabase Storage에 업로드하고 공개 URL 반환
 * Body: FormData { file: File }  — 관리자 세션 쿠키 필요
 */
export async function POST(request: NextRequest) {
  // 파일을 받기 전에 먼저 로그인 여부를 확인한다
  const denied = await requireAdmin();
  if (denied) return denied;

  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "file is required" }, { status: 400 });
  }

  const isVideo = file.type.startsWith("video/");

  if (isVideo) {
    const videoExt = VIDEO_EXT_BY_TYPE[file.type];
    if (!videoExt) {
      return NextResponse.json({ error: "unsupported video format (mp4, webm, mov only)" }, { status: 415 });
    }
    if (file.size > MAX_VIDEO_SIZE) {
      return NextResponse.json({ error: "file too large (max 100MB)" }, { status: 413 });
    }
  } else if (file.size > MAX_UPLOAD_BYTES) {
    // 원본 기준 25MB. 단, Vercel Functions는 요청 본문이 4.5MB를 넘으면 이 핸들러가
    // 실행되기 전에 413으로 끊으므로, admin 화면은 전송 전에 브라우저에서
    // 1920px WebP로 축소해 보낸다 (lib/imageUpload.ts).
    return NextResponse.json(
      { error: `file too large (max ${MAX_UPLOAD_BYTES / 1024 / 1024}MB)` },
      { status: 413 }
    );
  }

  const supabase = getServiceClient();

  const arrayBuffer = await file.arrayBuffer();
  const inputBuffer = Buffer.from(arrayBuffer);

  // 이미지는 sharp로 리사이즈 + WebP 변환(SVG 제외), 동영상은 트랜스코딩 없이 원본 그대로 저장
  let optimizedBuffer: Buffer;
  let contentType: string;
  let ext: string;

  // SVG는 안에 스크립트를 넣을 수 있는 형식이라 그대로 저장하지 않고 WebP 그림으로 바꾼다.
  // (300dpi로 그려서 로고 등도 1920px 안에서 선명하게 남는다)
  const isSvg = file.type === "image/svg+xml";
  if (isVideo) {
    optimizedBuffer = inputBuffer;
    contentType = file.type;
    ext = VIDEO_EXT_BY_TYPE[file.type];
  } else {
    optimizedBuffer = await sharp(inputBuffer, isSvg ? { density: 300 } : undefined)
      // 휴대폰 원본 사진은 EXIF 방향값을 갖고 있어 회전 없이는 눕는다
      .rotate()
      .resize(MAX_WIDTH, MAX_HEIGHT, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer();
    contentType = "image/webp";
    ext = "webp";
  }

  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const filePath = `${isVideo ? "videos" : "images"}/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from("site-assets")
    .upload(filePath, optimizedBuffer, {
      contentType,
      // 파일 이름이 매번 새로 만들어져 내용이 바뀔 일이 없으므로 1년간 캐시한다.
      // (기본값 1시간이면 재방문 때마다 다시 확인·전송되어 전송량을 쓴다)
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { data: urlData } = supabase.storage
    .from("site-assets")
    .getPublicUrl(filePath);

  return NextResponse.json({ url: urlData.publicUrl });
}
