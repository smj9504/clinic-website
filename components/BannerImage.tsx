"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

/**
 * 페이지 상단 제목 뒤에 깔리는 배경 이미지.
 * 장식용이라, 파일이 삭제되는 등으로 불러오지 못하면 브라우저의 깨진 이미지
 * 아이콘(iOS 사파리의 물음표)을 보여주는 대신 숨겨서 배경색만 남긴다.
 */
export default function BannerImage({ alt, ...props }: Omit<ImageProps, "onError">) {
  // 실패한 주소를 기억해 두면, 주소가 바뀌었을 때는 다시 불러온다.
  const [failedSrc, setFailedSrc] = useState<ImageProps["src"] | null>(null);
  if (failedSrc === props.src) return null;
  return <Image {...props} alt={alt} onError={() => setFailedSrc(props.src)} />;
}
