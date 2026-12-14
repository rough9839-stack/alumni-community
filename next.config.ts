import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 같은 와이파이의 휴대폰에서 개발 서버에 접속할 수 있도록 허용 (개발 모드 전용)
  // PC의 IP가 바뀌면 여기에 새 IP를 추가하세요 (ipconfig로 확인)
  allowedDevOrigins: ["192.168.0.68"],
};

export default nextConfig;
