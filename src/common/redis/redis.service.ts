import { Injectable } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService {
  private readonly client: Redis;

  constructor() {
    this.client = new Redis();
  }

  async set(key: string, value: string, ttl?: number): Promise<void> {
    if (ttl) {
      await this.client.set(key, value, 'EX', ttl);
    } else {
      await this.client.set(key, value);
    }
  }

  async get(key: string): Promise<string | null> {
    const value: string | null = await this.client.get(key);
    return value;
  }

  async del(...keys: string[]): Promise<number> {
    if (!keys.length) return 0;

    return await this.client.del(...keys);
  }

  async keys(pattern: string): Promise<string[]> {
    const result: string[] = await this.client.keys(pattern);
    return result;
  }
}
