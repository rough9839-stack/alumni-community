export type MemberStatus = "pending" | "active" | "suspended" | "rejected";
export type MemberRole = "member" | "admin";
export type PostCategory = "notice" | "free" | "news" | "family";
export type ReportStatus = "open" | "resolved" | "dismissed";
export type RsvpStatus = "going" | "not_going";

export type Profile = {
  id: string;
  email: string;
  name: string;
  student_id: string | null;
  admission_year: number | null;
  department: string | null;
  phone: string | null;
  company: string | null;
  job_title: string | null;
  region: string | null;
  bio: string | null;
  phone_public: boolean;
  email_public: boolean;
  role: MemberRole;
  status: MemberStatus;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DirectoryEntry = Pick<
  Profile,
  "id" | "name" | "admission_year" | "department" | "company" | "job_title" | "region" | "bio" | "role"
> & { phone: string | null; email: string | null };

export type Post = {
  id: number;
  author_id: string;
  category: PostCategory;
  title: string;
  body: string;
  is_pinned: boolean;
  is_hidden: boolean;
  created_at: string;
  updated_at: string;
};

export type Comment = {
  id: number;
  post_id: number;
  author_id: string;
  body: string;
  is_hidden: boolean;
  created_at: string;
};

export type EventRow = {
  id: number;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string | null;
  capacity: number | null;
  created_at: string;
};

export type Dues = {
  id: number;
  user_id: string;
  year: number;
  amount: number;
  paid_at: string;
  memo: string | null;
};

export type AdminStats = {
  members: Partial<Record<MemberStatus, number>>;
  by_year: { year: number; count: number }[];
  posts_7d: number;
  comments_7d: number;
  new_members_30d: number;
  open_reports: number;
  upcoming_events: number;
  dues_year: number;
  dues_paid_count: number;
  dues_paid_amount: number;
};
