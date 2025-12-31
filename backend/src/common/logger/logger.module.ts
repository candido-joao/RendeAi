import { Module } from '@nestjs/common';
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';

const isDevelopment = process.env.NODE_ENV !== 'production';

@Module({
  imports: [
    WinstonModule.forRoot({
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
            winston.format.errors({ stack: true }),
            winston.format.splat(),
            isDevelopment
              ? winston.format.combine(
                  winston.format.colorize(),
                  winston.format.printf(({ timestamp, level, message, context, ...meta }) => {
                    const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
                    return `${timestamp} [${context || 'Application'}] ${level}: ${message} ${metaStr}`;
                  }),
                )
              : winston.format.combine(winston.format.json()),
          ),
        }),
        // Add file transports for production
        ...(isDevelopment
          ? []
          : [
              new winston.transports.File({
                filename: 'logs/error.log',
                level: 'error',
                format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
              }),
              new winston.transports.File({
                filename: 'logs/combined.log',
                format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
              }),
            ]),
      ],
    }),
  ],
  exports: [WinstonModule],
})
export class LoggerModule {}
