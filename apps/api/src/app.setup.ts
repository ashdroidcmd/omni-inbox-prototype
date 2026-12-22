import { INestApplication, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';

/** Photos arrive as base64 text. 200 KB leaves room for one 256 px photo. */
const JSON_LIMIT = '200kb';

/** Settings shared by the real server and the tests. */
export function setupApp(app: INestApplication) {
  app.setGlobalPrefix('api');
  app.use(cookieParser());
  // Registered here, so the error handler below runs straight after it.
  (app as NestExpressApplication).useBodyParser('json', { limit: JSON_LIMIT });
  app.use(bodyErrors);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
}

/**
 * Without this, a body over the limit or broken JSON came back as a
 * confusing "404 Cannot PUT". Now it is a clear 413 or 400.
 */
function bodyErrors(
  error: { type?: string } | undefined,
  _request: Request,
  response: Response,
  next: NextFunction,
) {
  if (error?.type === 'entity.too.large') {
    response.status(413).json({ statusCode: 413, error: 'Payload Too Large', message: 'That is too large to send.' });
    return;
  }
  if (error?.type === 'entity.parse.failed') {
    response.status(400).json({ statusCode: 400, error: 'Bad Request', message: 'The request body is not valid JSON.' });
    return;
  }
  next(error);
}
