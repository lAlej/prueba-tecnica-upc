export interface HealthCheckResponse {
  status: 'ok' | 'error';
  api: 'up';
  database: 'up' | 'down';
  timestamp: string;
}
