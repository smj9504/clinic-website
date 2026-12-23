/**
 * Supabase에 원본으로 올라가 있는 영상 중, 용량을 줄인 사본을 public/videos에
 * 둔 것들. 원본이 커서(최대 20MB) 무료 플랜 전송량(egress) 한도를 넘겼기 때문에,
 * 공개 API가 내려주는 주소를 이 사본으로 바꿔 Supabase 대신 Vercel에서 받게 한다.
 *
 * 관리자에서 영상을 새로 올리면 파일 이름이 달라져 이 목록에 걸리지 않으므로
 * 새 영상이 그대로 쓰인다.
 */
const COMPRESSED_VIDEOS = [
  "1791308045561-7fugo9.mp4", // 시술 GLOW
  "1791308087447-euoe9l.mp4", // 시술 CONTOUR
  "1791308121614-2e2av0.mp4", // 시술 TIGHTENING
  "1791308157159-8pfetk.mp4", // 시술 COMPLETE
  "1791374818071-10n85q.mp4", // 소개 페이지 배너
  "1795947101464-m1r6x0.mp4", // 메인 슬라이드
  "1795947105212-grsdw4.mp4", // 메인 슬라이드
  "1795947382355-twxt1i.mp4", // 메인 슬라이드
];

const ORIGINAL_URL_RE = /https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/site-assets\/videos\/([\w-]+\.mp4)/g;

/** 응답 데이터 안의 원본 영상 주소를 압축본 주소로 바꾼다. 나머지 값은 그대로 둔다. */
export function withCompressedVideos<T>(data: T): T {
  const json = JSON.stringify(data);
  if (json === undefined) return data;
  return JSON.parse(
    json.replace(ORIGINAL_URL_RE, (url, name: string) =>
      COMPRESSED_VIDEOS.includes(name) ? `/videos/${name}` : url
    )
  );
}
