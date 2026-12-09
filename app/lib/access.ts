// Identity comes from Sites' authentication gateway, never a submitted form.
export function hasYaleAccess(email: string): boolean {
  return /^[^@\s]+@yale\.edu$/i.test(email);
}
