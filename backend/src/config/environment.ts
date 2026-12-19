export interface Environment {
  port: number;
  authRateLimitPerMinute: number;
  database: {
    host: string;
    port: number;
    username: string;
    password: string;
    name: string;
  };
}

const required = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'] as const;

export function validateEnvironment(
  raw: Record<string, unknown>,
): Record<string, unknown> {
  const missing = required.filter((key) => !raw[key]);
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  }
  for (const key of ['PORT', 'DB_PORT', 'AUTH_RATE_LIMIT']) {
    const value = raw[key];
    if (value !== undefined && !Number.isInteger(Number(value))) {
      throw new Error(`${key} must be an integer`);
    }
  }
  return raw;
}

export function readEnvironment(
  env: Record<string, string | undefined>,
): Environment {
  return {
    port: Number(env.PORT ?? 3001),
    authRateLimitPerMinute: Number(env.AUTH_RATE_LIMIT ?? 20),
    database: {
      host: env.DB_HOST as string,
      port: Number(env.DB_PORT ?? 5432),
      username: env.DB_USER as string,
      password: env.DB_PASSWORD as string,
      name: env.DB_NAME as string,
    },
  };
}
