import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { setupApp } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Behind a cloud load balancer, this gives the sign-in limit each visitor's real address.
  app.set('trust proxy', Number(process.env.TRUSTED_PROXIES ?? 0));
  setupApp(app);
  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap();
