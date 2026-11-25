export function asString(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

export function trimString(v: unknown, max = 1000): string {
  return asString(v).trim().slice(0, max);
}

export function isValidUsername(username: string): boolean {
  return /^[a-z0-9_]{3,30}$/.test(username);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export function isValidPassword(password: string): boolean {
  return typeof password === 'string' && password.length >= 8 && password.length <= 128;
}

export function isValidUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeDisplayName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, 50);
}

export function sanitizeBio(bio: string): string {
  return bio.replace(/\r\n/g, '\n').trim().slice(0, 160);
}

export function sanitizePostContent(content: string): string {
  return content.replace(/\r\n/g, '\n').trim().slice(0, 500);
}

export function sanitizeReason(reason: string): string {
  return reason.replace(/\s+/g, ' ').trim().slice(0, 500);
}
