/**
 * Supabase 대신 이 저장소의 public/ 폴더에서 내보내는 이미지·영상 목록.
 *
 * - 이미지: 2026년 9월 개편 때 개발용 Supabase 프로젝트에 올라간 파일들. 그 프로젝트가
 *   정지되면서 사이트에서 보이지 않게 되어 public/images로 옮겼다.
 * - 영상: 원본이 커서(최대 20MB) Supabase 무료 플랜 전송량(egress) 한도를 넘겼기 때문에
 *   용량을 줄인 사본을 public/videos에 두었다.
 *
 * DB에는 원래 Supabase 주소가 그대로 있고, 공개 API가 내려줄 때 주소만 바꾼다.
 * 관리자에서 파일을 새로 올리면 이름이 달라져 이 목록에 걸리지 않으므로 새 파일이 쓰인다.
 */
const LOCAL_MEDIA: Record<string, ReadonlySet<string>> = {
  images: new Set([
    "1788143227942-yw0gka.webp",
    "1788256419147-bxwudn.webp",
    "1788256801742-je5bet.webp",
    "1788256889212-0yrkzl.webp",
    "1788257673657-l8o30w.webp",
    "1788260938030-tayseq.webp",
    "1788261310556-lspvyf.webp",
    "1788261491997-50nmsf.webp",
    "1788261710264-falblt.webp",
    "1788838344579-7nodif.webp",
    "1788839598101-mykw2c.webp",
    "1788839741254-ucrpcw.webp",
    "1788839870682-c2q3b6.webp",
    "1788840080530-p83srh.webp",
    "1788840414462-wq9uf3.webp",
    "1788879733847-3d8hc0.webp",
    "1788879754341-g8tsh2.webp",
    "1789027829994-qryf2u.webp",
    "1789106504030-jz0g62.webp",
    "1789106740299-st0chq.webp",
    "1789112878743-sjyh2p.webp",
    "1789116400581-0x6zg5.webp",
    "1789117757753-uprugd.webp",
    "1789118639409-6ohp9k.webp",
    "1789121034427-29yqls.webp",
    "1789121056762-33rbw5.webp",
    "1789121145330-iy5x1f.webp",
  ]),
  videos: new Set([
    "1788143127360-ijp7q1.mp4",
    "1789028689916-9eh6e8.mp4",
    "1789121496741-rlmtzl.mp4",
    "1791308045561-7fugo9.mp4",
    "1791308087447-euoe9l.mp4",
    "1791308121614-2e2av0.mp4",
    "1791308157159-8pfetk.mp4",
    "1791374818071-10n85q.mp4",
    "1795947101464-m1r6x0.mp4",
    "1795947105212-grsdw4.mp4",
    "1795947382355-twxt1i.mp4",
  ]),
};

const STORAGE_URL_RE =
  /https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/site-assets\/(images|videos)\/([\w-]+\.\w+)/g;

/** 응답 데이터 안의 Supabase 주소 중 위 목록에 있는 파일만 사이트 자체 주소로 바꾼다. */
export function withLocalMedia<T>(data: T): T {
  const json = JSON.stringify(data);
  if (json === undefined) return data;
  return JSON.parse(
    json.replace(STORAGE_URL_RE, (url, folder: string, name: string) =>
      LOCAL_MEDIA[folder].has(name) ? `/${folder}/${name}` : url
    )
  );
}
