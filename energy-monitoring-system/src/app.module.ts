import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { CacheModule } from '@nestjs/cache-manager';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import {
  appConfig,
  databaseConfig,
  jwtConfig,
  messengerConfig,
  envValidationSchema,
} from './config';
import { HealthModule } from './health/health.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { AuditModule } from './audit/audit.module';
import { EmailModule } from './email/email.module';
import { SensorsModule } from './sensors/sensors.module';
import { IotModule } from './iot/iot.module';
import { EnergyModule } from './energy/energy.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ReportsModule } from './reports/reports.module';
import { AlertsModule } from './alerts/alerts.module';
import { PublicModule } from './public/public.module';
import { DiagnosticsModule } from './diagnostics/diagnostics.module';
import { FirebaseModule } from './firebase/firebase.module';
import { ChatbotModule } from './chatbot/chatbot.module';
import { ChatModule } from './chat/chat.module';
import { MilestonesModule } from './milestones/milestones.module';
import { FeedbackModule } from './feedback/feedback.module';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { AdminManagementModule } from './admin-management/admin-management.module';
import { TurnstileModule } from './common/turnstile';

/**
 * Root Application Module
 *
 * This module:
 * 1. Loads environment variables via ConfigModule
 * 2. Establishes MongoDB connection via MongooseModule
 * 3. Registers all configuration files
 * 4. Configures caching and rate limiting for public APIs
 * 5. Imports feature modules (auth, users, sensors, chat, etc.)
 */
@Module({
  imports: [
    // Load environment variables and configuration files
    ConfigModule.forRoot({
      isGlobal: true, // Makes ConfigService available throughout the app
      load: [appConfig, databaseConfig, jwtConfig, messengerConfig],
      envFilePath: '.env',
      cache: true, // Cache environment variables for performance
      validationSchema: envValidationSchema, // Validate environment variables on startup
      validationOptions: {
        allowUnknown: true, // Allow extra variables not in schema
        abortEarly: false, // Show all validation errors, not just the first one
      },
    }),

    // Connect to MongoDB using configuration
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('database.uri'),
        ...configService.get('database.options'),
      }),
      inject: [ConfigService],
    }),

    // Enable event emitter for event-driven notifications (Phase 7)
    EventEmitterModule.forRoot(),

    // Enable scheduling for session cleanup and other cron jobs
    ScheduleModule.forRoot(),

    // Configure caching for public API (telemetry)
    CacheModule.register({
      isGlobal: true,
      ttl: 5, // 5 seconds default
      max: 100, // Max 100 cached items
    }),

    // Configure rate limiting for public APIs
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60000, // 1 minute
        limit: 10, // Default: 10 requests per minute
      },
      {
        name: 'iot',
        ttl: 60000, // 1 minute  
        limit: 100, // IoT devices: 100 requests per minute (ESP32 uploads)
      },
      {
        name: 'auth',
        ttl: 900000, // 15 minutes
        limit: 10, // 10 requests per 15 minutes for auth endpoints
      },
      {
        name: 'chat',
        ttl: 60000, // 1 minute
        limit: 10, // 10 requests per minute
      },
      {
        name: 'telemetry',
        ttl: 60000, // 1 minute
        limit: 120, // 120 requests per minute (every 0.5s)
      },
    ]),

    HealthModule,

    // Firebase real-time updates
    FirebaseModule,

    // Feature modules
    UsersModule,
    AuthModule,
    AuditModule, // Audit logging for administrator actions
    EmailModule, // Email service for access code delivery
    SensorsModule,
    IotModule,
    EnergyModule,
    DashboardModule,
    AnalyticsModule,
    NotificationsModule, // Phase 7: Notification Platform
    ReportsModule,
    AlertsModule, // Phase 8: Alert Management System
    ChatbotModule, // EcoChat: AI-powered chatbot with Gemini/Groq fallback
    ChatModule, // Public web chat interface

    PublicModule, // Public telemetry API
    MilestonesModule, // EcoStep Milestones: 1W, 1M, 3M, 6M, 1Y kinetic energy goals

    // System Diagnostics Module
    DiagnosticsModule, // Admin-only diagnostic testing

    // Public Feedback & Reviews Board
    FeedbackModule,

    // Maintenance Mode & Hardware Pause Control
    MaintenanceModule,

    // Admin Accounts & 8-Month Handover (2-Slot Cap)
    AdminManagementModule,

    // Global Cloudflare Turnstile bot protection
    TurnstileModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Global rate limiting guard - DISABLED for IoT testing
    // {
    //   provide: APP_GUARD,
    //   useClass: ThrottlerGuard,
    // },
  ],
})
export class AppModule {}
