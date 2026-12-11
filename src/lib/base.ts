// 배포 경로 접두사. 미리보기처럼 하위 경로에서 서비스할 때만 NEXT_PUBLIC_BASE_PATH 를 지정합니다.
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const withBase = (p: string) => (p.startsWith("/") && !p.startsWith(BASE + "/") ? BASE + p : p);
