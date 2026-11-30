import { Module, forwardRef } from '@nestjs/common';
import { PublicController } from './public.controller';
import { EnergyModule } from '../energy/energy.module';
import { IotModule } from '../iot/iot.module';

/**
 * PublicModule
 *
 * Provides public API endpoints (telemetry, etc.)
 *
 * Requirements: 11.1, 11.2, 11.10
 */
@Module({
  imports: [
    EnergyModule, // For accessing EnergyService to get telemetry data
    forwardRef(() => IotModule), // For live in-memory capacitor voltage state
    // CacheModule configuration at app level
  ],
  controllers: [PublicController],
})
export class PublicModule {}
