import { timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';

export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password, storedPassword) {
  if (storedPassword.startsWith('$2')) {
    return bcrypt.compare(password, storedPassword);
  }

  const submitted = Buffer.from(password);
  const stored = Buffer.from(storedPassword);
  return submitted.length === stored.length && timingSafeEqual(submitted, stored);
}

export function getCourseGrade(course) {
  const match = /^([5-9]|1[0-2])th_standard$/.exec(course);
  return match ? Number(match[1]) : null;
}
