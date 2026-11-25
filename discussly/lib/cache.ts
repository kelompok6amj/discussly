import memjs from 'memjs';

const client = memjs.Client.create(process.env.MEMCACHED_SERVERS || '127.0.0.1:11211');

export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const { value } = await client.get(`discussly:${key}`);
    if (!value) return null;
    return JSON.parse(value.toString()) as T;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, val: any, ttlSeconds = 30): Promise<void> {
  try {
    await client.set(`discussly:${key}`, JSON.stringify(val), { expires: ttlSeconds });
  } catch {}
}

export async function cacheDel(key: string): Promise<void> {
  try {
    await client.delete(`discussly:${key}`);
  } catch {}
}
