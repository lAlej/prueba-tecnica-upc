import { validateEnv } from './env.validation';

describe('validateEnv', () => {
  it('accepts valid environment configuration with defaults', () => {
    const config = validateEnv({
      DATABASE_URL: 'postgresql://prueba:prueba123@localhost:5432/productos_upc',
      JWT_SECRET: 'super-secret-value-for-tests',
    });

    expect(config.PORT).toBe(3000);
    expect(config.CORS_ORIGIN).toBe('http://localhost:3001');
    expect(config.JWT_EXPIRES_IN).toBe('1h');
  });

  it('throws when required variables are missing', () => {
    expect(() => validateEnv({})).toThrow(/Invalid environment configuration/);
  });
});
