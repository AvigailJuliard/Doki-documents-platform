import config from 'config';
import winston from 'winston';

export const logger = winston.createLogger({
  level: config.get<string>('logger.level'),
  defaultMeta: { service: config.get<string>('logger.serviceName') },
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json(),
  ),
  transports: [new winston.transports.Console()],
});
