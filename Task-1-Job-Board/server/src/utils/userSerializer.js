export const PUBLIC_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  companyName: true,
  bio: true,
  resumeUrl: true,
  createdAt: true,
  updatedAt: true,
};

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return safeUser;
}
