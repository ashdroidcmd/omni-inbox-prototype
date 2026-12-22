import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'node:path';
import { PrismaModule } from './common/prisma/prisma.module';
import { AuthModule } from './features/auth/auth.module';
import { BranchesModule } from './features/branches/branches.module';
import { ConversationsModule } from './features/conversations/conversations.module';
import { NotificationsModule } from './features/notifications/notifications.module';
import { OverviewModule } from './features/overview/overview.module';
import { SimulatorModule } from './features/simulator/simulator.module';
import { UsersModule } from './features/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Serves the built web app, so a hosted demo needs only one server.
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', '..', 'web', 'dist'),
      exclude: ['/api/{*path}'],
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    NotificationsModule,
    BranchesModule,
    ConversationsModule,
    OverviewModule,
    SimulatorModule,
  ],
})
export class AppModule {}
