export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  username: string | null;
  createdAt?: string | null;
};
