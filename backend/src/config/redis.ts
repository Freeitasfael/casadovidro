import Redis from 'ioredis';
import { env } from './env';
import { logger } from '../utils/logger';

export const createRedisConnection = () => {
  const connection = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    retryStrategy: (times) => Math.min(times * 200, 5000),
  });
  connection.on('connect', () => logger.info('Redis connected'));
  connection.on('error', (err) => logger.error('Redis error:', err));
  return connection;
};
