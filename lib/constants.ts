import type { MemberStatus, PostCategory } from "./types";

export const CATEGORY_LABEL: Record<PostCategory, string> = {
  notice: "공지",
  free: "자유",
  news: "동문소식",
  family: "경조사",
};

export const CATEGORIES = Object.keys(CATEGORY_LABEL) as PostCategory[];

export const STATUS_LABEL: Record<MemberStatus, string> = {
  pending: "승인 대기",
  active: "정회원",
  suspended: "정지",
  rejected: "거절",
};

export const PAGE_SIZE = 20;
