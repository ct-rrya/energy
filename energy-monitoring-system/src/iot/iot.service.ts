import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  ServiceUnavailableException,
  Inject,
  Optional,
  forwardRef,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Cron } from '@nestjs/schedule';
import {
  EnergyReading,
  EnergyReadingDocument,
  ReadingSource,
} from './schemas/energy-reading.schema';
import {
  CreateReadingDto,
  CreatePiezoReadingDto,
  CreateReadingResponseDto,
  ReadingResponseDto,
  ReadingQueryDto,
  StatisticsQueryDto,
  PaginatedReadingsResponseDto,
  ReadingStatisticsResponseDto,
} from './dto';
import { SensorsService } from '../sensors/sensors.service';
import { DashboardService } from '../dashboard/dashboard.service';
import { NewReadingEventDto, PowerAlertEventDto } from '../dashboard/dto';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { FirebaseService } from '../firebase/firebase.service';
import { MaintenanceService } from '../maintenance/maintenance.service';

/**
 * IoT Service
 *
 * Handles all business logic for IoT data ingestion from ESP32 devices.
 *
 * Responsibilities:
 * - Validate API keys (delegate to SensorsService)
 * - Validate sensor readings (ranges, timestamp)
 * - Store readings in database
 * - Update sensor lastSeenAt timestamp
 * - Broadcast real-time events to dashboard
 * - Check power thresholds and send alerts
 * - Generate lightweight responses for ESP32
 *
 * Does NOT handle:
 * - HTTP request/response (Controller's job)
 * - API key format validation (Guard's job)
 *
 * Security:
 * - All validation before database operations
 * - Generic error messages (no internal details)
 * - Sensor status checking (only active sensors)
 *
 * Performance:
 * - Async operations (non-blocking)
 * - Fire-and-forget lastSeen update
 * - Fire-and-forget dashboard broadcasts
 * - Minimal response payload
 * - Indexed database queries
 */
@Injectable()
export class IotService {
  private readonly logger = new Logger(IotService.name);
  private dailyEnergyCache: Map<string, number> = new Map(); // Track daily energy for milestones
  private batteryAlertCache: Map<string, number> = new Map(); // Track last battery alert time
  private stepCountCache = new Map<string, number>(); // Track step milestones per sensor
  private liveCapacitorCache = new Map<
    string,
    { capacitorVoltage: number; updatedAt: Date }
  >(); // Track live capacitor voltage (including transient idle drain)

  constructor(
    @InjectModel(EnergyReading.name)
    private readingModel: Model<EnergyReadingDocument>,
    private sensorsService: SensorsService,
    @Inject(forwardRef(() => DashboardService))
    private dashboardService: DashboardService,
    private configService: ConfigService,
    private eventEmitter: EventEmitter2,
    private firebaseService: FirebaseService,
    @Optional()
    @Inject(forwardRef(() => MaintenanceService))
    private maintenanceService?: MaintenanceService,
  ) {}

  /**
   * Receive Reading from ESP32
   *
   * Main entry point for ESP32 data submission.
   * Validates API key, validates data, stores reading, updates sensor.
   *
   * @param apiKey - Sensor API key from X-API-Key header
   * @param readingDto - Reading data from ESP32
   * @returns Lightweight response with reading ID
   * @throws UnauthorizedException if API key invalid or sensor not active
   * @throws BadRequestException if data validation fails
   *
   * Process:
   * 1. Validate API key and get sensor
   * 2. Validate reading data (ranges, timestamp)
   * 3. Store reading in database
   * 4. Update sensor lastSeenAt (fire and forget)
   * 5. Return lightweight response
   *
   * Transaction Safety:
   * - Reading stored first (critical operation)
   * - LastSeen updated after (non-critical, can fail)
   * - If lastSeen fails, reading still stored
   *
   * Future Enhancements:
   * - Emit Socket.IO event for dashboard (Phase 7)
   * - Calculate energy from previous reading
   * - Rate limiting per sensor
   * - Anomaly detection
   */
  async receiveReading(
    apiKey: string,
    readingDto: CreateReadingDto,
  ): Promise<CreateReadingResponseDto> {
    // Step 0: Reject incoming hardware readings while Maintenance Mode is active
    if (this.maintenanceService && (await this.maintenanceService.isEnabled())) {
      throw new ServiceUnavailableException(
        'EcoStep is currently in Maintenance Mode. Hardware data ingestion is temporarily paused.',
      );
    }

    // Step 1: Validate API key and get sensor
    const sensor = await this.validateApiKey(apiKey);

    // Step 2: Validate reading data
    this.validateReadingData(readingDto);

    // Step 2.5: Option 2 Transient Capacitor Drain Sync (stepCount === 0)
    // Broadcast live capacitor decay over Socket.IO without inserting zero-rows into MongoDB
    if (readingDto.stepCount === 0) {
      const receivedAt = new Date();
      const capV = readingDto.capacitorVoltage ?? 0;

      this.liveCapacitorCache.set(sensor._id.toString(), {
        capacitorVoltage: capV,
        updatedAt: receivedAt,
      });

      this.broadcastTransientDrain(readingDto, sensor, receivedAt).catch(
        (err) => {
          this.logger.error('Failed to broadcast transient capacitor drain:', err);
        },
      );

      this.sensorsService.updateLastSeen(sensor._id.toString()).catch((err) => {
        this.logger.error('Failed to update sensor lastSeen:', err);
      });

      return {
        success: true,
        readingId: 'transient_drain',
        receivedAt,
      };
    }

    // Step 3: Store reading in database
    const reading = await this.storeReading(sensor._id.toString(), readingDto);

    // Keep live capacitor cache fresh on real footsteps
    if (reading.capacitorVoltage !== undefined) {
      this.liveCapacitorCache.set(sensor._id.toString(), {
        capacitorVoltage: reading.capacitorVoltage,
        updatedAt: reading.receivedAt ?? new Date(),
      });
    }

    // Step 4: Broadcast to dashboard (fire and forget)
    this.broadcastNewReading(reading, sensor).catch((error) => {
      console.error('Failed to broadcast new reading:', error);
    });

    // Step 4.5: Push to Firebase for real-time updates (fire and forget)
    this.pushToFirebase(reading, sensor).catch((error) => {
      console.error('Failed to push to Firebase:', error);
    });

    // Step 5: Check power threshold and send alert if needed
    this.checkPowerThreshold(reading, sensor).catch((error) => {
      console.error('Failed to check power threshold:', error);
    });

    // Step 5.5: Check battery alerts and emit events (Phase 7)
    this.checkBatteryAlerts(reading, sensor).catch((error) => {
      console.error('Failed to check battery alerts:', error);
    });

    // Step 5.6: Check energy milestones and emit events (Phase 7)
    this.checkEnergyMilestones(reading).catch((error) => {
      console.error('Failed to check energy milestones:', error);
    });

    // Step 6: Update sensor lastSeenAt (fire and forget)
    // Don't await - this is non-critical and shouldn't block response
    this.sensorsService.updateLastSeen(sensor._id.toString()).catch((error) => {
      // Log error but don't fail the request
      console.error('Failed to update sensor lastSeen:', error);
    });

    // Step 7: Return lightweight response
    return {
      success: true,
      readingId: reading._id.toString(),
      receivedAt: reading.receivedAt,
    };
  }

  /**
   * Validate API Key
   *
   * Validates API key against database and checks sensor status.
   *
   * @param apiKey - Sensor API key
   * @returns Sensor document if valid
   * @throws UnauthorizedException if invalid or sensor not active
   *
   * Validation Steps:
   * 1. Check API key exists (not null/undefined)
   * 2. Query database for sensor with this API key
   * 3. Check sensor exists
   * 4. Check sensor status is 'active'
   * 5. Return sensor document
   *
   * Security:
   * - Generic error messages (don't reveal why validation failed)
   * - Same error for "not found" and "not active"
   * - Prevents API key enumeration
   *
   * Performance:
   * - Database query indexed on apiKey (fast O(log n))
   * - Single query gets sensor with all needed fields
   *
   * Why return sensor?
   * - Avoid second database query in storeReading
   * - Sensor ID needed for reading document
   * - Efficient data flow
   */
  private async validateApiKey(apiKey: string) {
    // Check API key provided (should never fail due to guard)
    if (!apiKey) {
      throw new UnauthorizedException('API key is required');
    }

    // Query database for sensor with this API key
    const sensor = await this.sensorsService.findByApiKey(apiKey);

    // Check sensor exists
    if (!sensor) {
      throw new UnauthorizedException('Unauthorized'); // Generic message
    }

    // Check sensor is active (not inactive or maintenance)
    if (sensor.status !== 'active') {
      throw new UnauthorizedException('Unauthorized'); // Generic message
    }

    // Valid API key with active sensor
    return sensor;
  }

  /**
   * Validate Reading Data
   *
   * Additional business logic validation beyond DTO validation.
   *
   * @param readingDto - Reading data to validate
   * @throws BadRequestException if validation fails
   *
   * Validation Rules:
   * 1. Timestamp not in future (vs server time)
   * 2. Timestamp not suspiciously old (log warning)
   * 3. Power calculation check (P = V × I, optional)
   * 4. Anomaly detection (optional, future)
   *
   * Why separate from DTO?
   * - DTO: Format validation (class-validator)
   * - Service: Business logic validation
   * - DTO doesn't have access to current server time
   * - Service can compare with previous readings
   *
   * DTO vs Service Validation:
   * - DTO: "Is this a number?" ✓
   * - DTO: "Is it in range 0-50?" ✓
   * - Service: "Is timestamp in the future?" ✓
   * - Service: "Is timestamp suspiciously old?" ✓ (warning only)
   */
  private validateReadingData(readingDto: CreateReadingDto): void {
    // Validate timestamp is not in the future
    const readingTime = new Date(readingDto.timestamp);
    const now = new Date();

    if (readingTime > now) {
      throw new BadRequestException('Timestamp cannot be in the future');
    }

    // Detect suspiciously old timestamps (more than 1 year old)
    // This may indicate NTP sync failure on ESP32
    const oneYearAgo = new Date(now);
    oneYearAgo.setFullYear(now.getFullYear() - 1);

    if (readingTime < oneYearAgo) {
      // Log warning but don't reject (could be legitimate historical data)
      this.logger.warn(
        `⚠️ Suspicious timestamp detected: ${readingDto.timestamp} is more than 1 year old. ` +
          `This may indicate NTP sync failure on ESP32. ` +
          `Sensor: ${readingDto.source || 'unknown'}, ` +
          `Power: ${readingDto.power}W, ` +
          `Energy: ${readingDto.energy || 0} mWh`,
      );
    }

    // Optional: Validate power calculation (P = V × I)
    // const calculatedPower = readingDto.voltage * readingDto.current;
    // const powerDifference = Math.abs(calculatedPower - readingDto.power);
    // const tolerance = 0.1; // 10% tolerance
    // if (powerDifference > calculatedPower * tolerance) {
    //   throw new BadRequestException('Power calculation mismatch');
    // }

    // All validations passed
  }

  /**
   * Store Reading
   *
   * Saves the reading to MongoDB database.
   *
   * @param sensorId - Sensor ID (from validated sensor)
   * @param readingDto - Validated reading data
   * @returns Saved reading document
   * @throws Error if database operation fails
   *
   * Process:
   * 1. Create reading document
   * 2. Set sensorId (link to sensor)
   * 3. Set voltage, current, power from DTO
   * 4. Set timestamp from ESP32
   * 5. Set receivedAt to current server time (automatic)
   * 6. Set energy to 0 (calculated by analytics, Phase 8)
   * 7. Save to database
   * 8. Return saved document
   *
   * Data Transformations:
   * - timestamp: string → Date (from DTO)
   * - receivedAt: auto-set by schema default
   * - sensorId: string → ObjectId (Mongoose handles)
   * - energy: default 0 (calculated later)
   *
   * Future Enhancements:
   * - Calculate energy from previous reading
   * - Store energy per reading (not just aggregated)
   * - Add metadata field for additional ESP32 info
   */
  private async storeReading(
    sensorId: string,
    readingDto: CreateReadingDto,
  ): Promise<EnergyReadingDocument> {
    // Use ESP32's derived current value (calculated as Power/Voltage by hardware)
    // ESP32 assigns fixed 1 mJ per step, calculates Power = Energy/Time,
    // then derives Current = Power/Voltage before transmission.
    // We trust this calculation and store it as-is.
    const currentFromESP32 = readingDto.current || 0;

    // Create reading document with all new fields
    const reading = new this.readingModel({
      sensorId: Types.ObjectId.isValid(sensorId)
        ? new Types.ObjectId(sensorId)
        : sensorId, // Link to sensor as ObjectId when valid
      voltage: readingDto.voltage,
      current: currentFromESP32, // Use ESP32's calculated current (P/V)
      power: readingDto.power,
      batteryPercentage: readingDto.batteryPercentage ?? 100, // Default to 100%
      temperature: readingDto.temperature,
      frequency: readingDto.frequency,
      stepCount: readingDto.stepCount,
      capacitorVoltage: readingDto.capacitorVoltage,
      wifiConnected: readingDto.wifiConnected,
      bluetoothConnected: readingDto.bluetoothConnected,
      timestamp: new Date(readingDto.timestamp), // Convert string to Date
      receivedAt: new Date(), // Server timestamp (now)
      energy: readingDto.energy ?? 0, // Use ESP32's calculated energy, or default to 0
      source: readingDto.source ?? ReadingSource.HARDWARE, // Default to hardware
    });

    // Save to database
    return reading.save();
  }

  /**
   * Get Recent Readings
   *
   * Retrieves recent readings for dashboard or analytics.
   *
   * @param limit - Number of readings to retrieve (default: 10)
   * @returns Array of recent readings
   *
   * Usage:
   * - Dashboard: Display latest readings
   * - Analytics: Recent data analysis
   * - Monitoring: Check sensor activity
   *
   * Query:
   * - Sort by timestamp descending (newest first)
   * - Limit results to prevent large responses
   * - Populate sensor information (optional)
   *
   * Future Enhancement:
   * - Add filtering by sensor
   * - Add date range filtering
   * - Add pagination
   * - Populate sensor name/location
   */
  async getRecentReadings(
    limit: number = 10,
  ): Promise<EnergyReadingDocument[]> {
    return this.readingModel
      .find()
      .sort({ timestamp: -1 }) // Newest first
      .limit(limit)
      .exec();
  }

  /**
   * Get Readings by Sensor
   *
   * Retrieves all readings for a specific sensor.
   *
   * @param sensorId - Sensor ID
   * @param limit - Number of readings to retrieve (default: 100)
   * @returns Array of sensor readings
   *
   * Usage:
   * - Sensor detail page
   * - Analytics per sensor
   * - Historical data export
   *
   * Query:
   * - Filter by sensorId
   * - Sort by timestamp descending
   * - Limit results
   *
   * Performance:
   * - Uses compound index { sensorId, timestamp }
   * - Fast O(log n) query
   *
   * Future Enhancement:
   * - Add date range filtering
   * - Add pagination with skip/limit
   * - Add aggregation (avg, min, max)
   */
  /**
   * Build a MongoDB filter matching sensorId whether stored as ObjectId or string.
   */
  private buildSensorIdMatch(
    sensorId: string,
  ): { $in: Array<Types.ObjectId | string> } | string {
    if (!Types.ObjectId.isValid(sensorId)) {
      return sensorId;
    }
    return { $in: [new Types.ObjectId(sensorId), sensorId] };
  }

  async getReadingsBySensor(
    sensorId: string,
    limit: number = 100,
  ): Promise<EnergyReadingDocument[]> {
    return this.readingModel
      .find({ sensorId: this.buildSensorIdMatch(sensorId) })
      .sort({ timestamp: -1 }) // Newest first
      .limit(limit)
      .exec();
  }

  /**
   * Count Total Readings
   *
   * Returns the total number of readings in database.
   *
   * @returns Total count of readings
   *
   * Usage:
   * - Dashboard statistics
   * - System monitoring
   * - Data retention reports
   *
   * Performance:
   * - Count operation on indexed collection
   * - Relatively fast for moderate datasets
   *
   * Note:
   * - For large datasets, consider caching this value
   * - Update cache on each insert
   */
  async countReadings(): Promise<number> {
    return this.readingModel.countDocuments().exec();
  }

  /**
   * Broadcast New Reading
   *
   * Broadcasts new energy reading to dashboard via WebSocket.
   *
   * @param reading - Energy reading document
   * @param sensor - Sensor document
   *
   * Process:
   * 1. Format reading data for broadcast
   * 2. Get dashboard gateway from service
   * 3. Broadcast to all connected clients
   *
   * Fire and Forget:
   * - Called async, doesn't block response to ESP32
   * - Errors logged but don't fail the request
   *
   * Event: 'reading:new'
   */
  private async broadcastNewReading(
    reading: EnergyReadingDocument,
    sensor: any,
  ): Promise<void> {
    try {
      // Invalidate cached dashboard metrics so next load reflects the new reading
      this.dashboardService.invalidateMetricsCache?.();

      const gateway = this.dashboardService.getGateway();

      const event: NewReadingEventDto = {
        id: reading._id.toString(),
        sensorId: sensor._id.toString(),
        sensorName: sensor.name,
        sensorLocation: sensor.location,
        voltage: reading.voltage,
        current: reading.current,
        power: reading.power,
        energy: reading.energy,
        batteryPercentage: reading.batteryPercentage,
        temperature: reading.temperature,
        frequency: reading.frequency,
        stepCount: reading.stepCount,
        capacitorVoltage: reading.capacitorVoltage,
        wifiConnected: reading.wifiConnected,
        bluetoothConnected: reading.bluetoothConnected,
        timestamp: reading.timestamp,
        receivedAt: reading.receivedAt,
      };

      gateway.broadcastNewReading(event);
    } catch (error) {
      // Log error but don't throw (fire and forget)
      console.error('Failed to broadcast new reading:', error);
    }
  }

  /**
   * Get Live Capacitor State
   *
   * Returns the latest in-memory capacitor voltage (including transient idle drain)
   * for a specific sensor or the most recently updated sensor overall.
   */
  getLiveCapacitorState(
    sensorId?: string,
  ): { capacitorVoltage: number; updatedAt: Date } | null {
    if (sensorId) {
      return this.liveCapacitorCache.get(sensorId) ?? null;
    }

    let latest: { capacitorVoltage: number; updatedAt: Date } | null = null;
    for (const entry of this.liveCapacitorCache.values()) {
      if (!latest || entry.updatedAt.getTime() > latest.updatedAt.getTime()) {
        latest = entry;
      }
    }
    return latest;
  }

  /**
   * Broadcast Transient Capacitor Drain (Option 2)
   *
   * Emits a stepCount: 0 'reading:new' WebSocket event so connected dashboards
   * animate live capacitor decay down to 0.00 V without writing to MongoDB.
   */
  private async broadcastTransientDrain(
    readingDto: CreateReadingDto,
    sensor: any,
    receivedAt: Date,
  ): Promise<void> {
    try {
      const gateway = this.dashboardService.getGateway();
      const capV = readingDto.capacitorVoltage ?? 0;

      const event: NewReadingEventDto = {
        id: `drain_${receivedAt.getTime()}`,
        sensorId: sensor._id.toString(),
        sensorName: sensor.name,
        sensorLocation: sensor.location,
        voltage: 0,
        current: 0,
        power: 0,
        energy: 0,
        batteryPercentage: readingDto.batteryPercentage ?? 100,
        temperature: readingDto.temperature,
        frequency: 0,
        stepCount: 0,
        capacitorVoltage: capV,
        wifiConnected: readingDto.wifiConnected ?? true,
        bluetoothConnected: readingDto.bluetoothConnected ?? false,
        timestamp: new Date(readingDto.timestamp),
        receivedAt,
      };

      gateway.broadcastNewReading(event);
    } catch (error) {
      this.logger.error('Failed to broadcast transient capacitor drain:', error);
    }
  }

  /**
   * Push to Firebase (fire and forget)
   *
   * Pushes latest reading to Firestore for real-time dashboard updates.
   * Complements Socket.IO for better reliability.
   *
   * @param reading - Energy reading document
   * @param sensor - Sensor document
   */
  private async pushToFirebase(
    reading: EnergyReadingDocument,
    sensor: any,
  ): Promise<void> {
    try {
      await this.firebaseService.pushLatestReading({
        voltage: reading.voltage,
        current: reading.current,
        power: reading.power,
        energy: reading.energy,
        stepCount: reading.stepCount,
        frequency: reading.frequency,
        capacitorVoltage: reading.capacitorVoltage,
        batteryPercentage: reading.batteryPercentage,
        timestamp: reading.timestamp,
        sensorId: sensor._id.toString(),
        sensorName: sensor.name,
      });
    } catch (error) {
      // Log error but don't throw (fire and forget)
      console.error('Failed to push to Firebase:', error);
    }
  }

  /**
   * Check Power Threshold
   *
   * Checks if reading power exceeds threshold and sends alert.
   *
   * @param reading - Energy reading document
   * @param sensor - Sensor document
   *
   * Process:
   * 1. Get threshold from config
   * 2. Compare reading power with threshold
   * 3. If exceeded, broadcast power alert
   *
   * Fire and Forget:
   * - Called async, doesn't block response
   * - Errors logged but don't fail request
   *
   * Event: 'alert:power'
   *
   * Future Enhancement:
   * - Per-sensor thresholds
   * - Alert throttling (don't spam alerts)
   * - Multiple severity levels
   * - Alert history tracking
   */
  private async checkPowerThreshold(
    reading: EnergyReadingDocument,
    sensor: any,
  ): Promise<void> {
    try {
      // Get threshold from config (default: 100W)
      const threshold =
        this.configService.get<number>('NOTIFICATION_THRESHOLD_POWER') || 100;

      // Check if power exceeds threshold
      if (reading.power > threshold) {
        const gateway = this.dashboardService.getGateway();

        const alert: PowerAlertEventDto = {
          alertId: `alert_${reading._id.toString()}`,
          sensorId: sensor._id.toString(),
          sensorName: sensor.name,
          sensorLocation: sensor.location,
          power: reading.power,
          threshold,
          message: `Power threshold exceeded: ${reading.power}W > ${threshold}W`,
          timestamp: new Date(),
          severity: reading.power > threshold * 1.5 ? 'critical' : 'warning',
        };

        gateway.broadcastPowerAlert(alert);
      }
    } catch (error) {
      // Log error but don't throw (fire and forget)
      console.error('Failed to check power threshold:', error);
    }
  }

  /**
   * Get Latest Reading for Sensor
   *
   * Retrieves the most recent reading for a specific sensor.
   *
   * @param sensorId - Sensor ID
   * @returns Latest reading with virtual fields
   * @throws NotFoundException if no readings found
   */
  async getLatestReading(sensorId: string): Promise<EnergyReadingDocument> {
    // Validate sensor ID format
    if (!Types.ObjectId.isValid(sensorId)) {
      throw new BadRequestException('Invalid sensor ID format');
    }

    const reading = await this.readingModel
      .findOne({ sensorId: this.buildSensorIdMatch(sensorId) })
      .sort({ timestamp: -1 })
      .exec();

    if (!reading) {
      throw new NotFoundException(`No readings found for sensor ${sensorId}`);
    }

    return reading;
  }

  /**
   * Get Latest Readings for All Sensors
   *
   * Retrieves the most recent reading for each sensor.
   * Uses aggregation pipeline for efficient query.
   *
   * @returns Array of latest readings per sensor
   */
  async getLatestReadings(): Promise<EnergyReadingDocument[]> {
    // Aggregation pipeline to get latest reading per sensor
    const latestReadings = await this.readingModel.aggregate([
      // Sort by timestamp descending
      { $sort: { timestamp: -1 } },

      // Group by sensorId and take first (latest) reading
      {
        $group: {
          _id: '$sensorId',
          latestReading: { $first: '$$ROOT' },
        },
      },

      // Replace root with the latest reading document
      { $replaceRoot: { newRoot: '$latestReading' } },

      // Sort by timestamp for consistent ordering
      { $sort: { timestamp: -1 } },
    ]);

    return latestReadings;
  }

  /**
   * Get Reading History
   *
   * Retrieves paginated reading history for a sensor with filters.
   *
   * @param sensorId - Sensor ID
   * @param query - Query parameters (date range, pagination, source)
   * @returns Paginated readings with metadata
   */
  async getReadingHistory(
    sensorId: string,
    query: ReadingQueryDto,
  ): Promise<PaginatedReadingsResponseDto> {
    // Validate sensor ID format
    if (!Types.ObjectId.isValid(sensorId)) {
      throw new BadRequestException('Invalid sensor ID format');
    }

    // Build query filter
    const filter: any = { sensorId: this.buildSensorIdMatch(sensorId) };

    // Add date range filter
    if (query.startDate || query.endDate) {
      filter.timestamp = {};
      if (query.startDate) {
        filter.timestamp.$gte = new Date(query.startDate);
      }
      if (query.endDate) {
        filter.timestamp.$lte = new Date(query.endDate);
      }
    }

    // Add source filter
    if (query.source) {
      filter.source = query.source;
    }

    // Calculate pagination
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    // Execute query with pagination
    const [readings, total] = await Promise.all([
      this.readingModel
        .find(filter)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.readingModel.countDocuments(filter).exec(),
    ]);

    // Calculate total pages
    const totalPages = Math.ceil(total / limit);

    return {
      readings: readings as any,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  /**
   * Get Reading Statistics
   *
   * Calculates aggregated statistics for sensor readings.
   *
   * @param sensorId - Sensor ID
   * @param query - Query parameters (date range, source)
   * @returns Aggregated statistics
   */
  async getReadingStatistics(
    sensorId: string,
    query: StatisticsQueryDto,
  ): Promise<ReadingStatisticsResponseDto> {
    // Validate sensor ID format
    if (!Types.ObjectId.isValid(sensorId)) {
      throw new BadRequestException('Invalid sensor ID format');
    }

    // Build match filter
    const matchFilter: any = { sensorId: this.buildSensorIdMatch(sensorId) };

    // Add date range filter
    if (query.startDate || query.endDate) {
      matchFilter.timestamp = {};
      if (query.startDate) {
        matchFilter.timestamp.$gte = new Date(query.startDate);
      }
      if (query.endDate) {
        matchFilter.timestamp.$lte = new Date(query.endDate);
      }
    }

    // Add source filter
    if (query.source) {
      matchFilter.source = query.source;
    }

    // Aggregation pipeline
    const stats = await this.readingModel.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: null,
          totalReadings: { $sum: 1 },
          minVoltage: { $min: '$voltage' },
          maxVoltage: { $max: '$voltage' },
          avgVoltage: { $avg: '$voltage' },
          minCurrent: { $min: '$current' },
          maxCurrent: { $max: '$current' },
          avgCurrent: { $avg: '$current' },
          minPower: { $min: '$power' },
          maxPower: { $max: '$power' },
          avgPower: { $avg: '$power' },
          totalEnergy: { $sum: '$energy' },
          minBattery: { $min: '$batteryPercentage' },
          maxBattery: { $max: '$batteryPercentage' },
          avgBattery: { $avg: '$batteryPercentage' },
          minTemperature: { $min: '$temperature' },
          maxTemperature: { $max: '$temperature' },
          avgTemperature: { $avg: '$temperature' },
          minFrequency: { $min: '$frequency' },
          maxFrequency: { $max: '$frequency' },
          avgFrequency: { $avg: '$frequency' },
          totalSteps: { $sum: '$stepCount' },
          minCapacitorVoltage: { $min: '$capacitorVoltage' },
          maxCapacitorVoltage: { $max: '$capacitorVoltage' },
          avgCapacitorVoltage: { $avg: '$capacitorVoltage' },
          minTimestamp: { $min: '$timestamp' },
          maxTimestamp: { $max: '$timestamp' },
        },
      },
    ]);

    // No readings found
    if (stats.length === 0) {
      throw new NotFoundException(`No readings found for sensor ${sensorId}`);
    }

    const result = stats[0];

    // Build response
    const response: ReadingStatisticsResponseDto = {
      sensorId,
      totalReadings: result.totalReadings,
      startDate: result.minTimestamp,
      endDate: result.maxTimestamp,
      voltage: {
        min: result.minVoltage,
        max: result.maxVoltage,
        avg: result.avgVoltage,
      },
      current: {
        min: result.minCurrent,
        max: result.maxCurrent,
        avg: result.avgCurrent,
      },
      power: {
        min: result.minPower,
        max: result.maxPower,
        avg: result.avgPower,
      },
      totalEnergy: result.totalEnergy,
      battery: {
        min: result.minBattery,
        max: result.maxBattery,
        avg: result.avgBattery,
      },
      totalSteps: result.totalSteps || 0,
    };

    // Add temperature stats if available
    if (result.minTemperature !== null) {
      response.temperature = {
        min: result.minTemperature,
        max: result.maxTemperature,
        avg: result.avgTemperature,
      };
    }

    // Add frequency stats if available
    if (result.minFrequency !== null) {
      response.frequency = {
        min: result.minFrequency,
        max: result.maxFrequency,
        avg: result.avgFrequency,
      };
    }

    // Add capacitor voltage stats if available
    if (result.minCapacitorVoltage !== null) {
      response.capacitorVoltage = {
        min: result.minCapacitorVoltage,
        max: result.maxCapacitorVoltage,
        avg: result.avgCapacitorVoltage,
      };
    }

    return response;
  }

  // ============================================================
  // PHASE 7: EVENT EMISSION FOR NOTIFICATIONS
  // ============================================================

  /**
   * Check Battery Alerts (Phase 7)
   *
   * Checks battery level and emits alert events if thresholds crossed.
   *
   * Thresholds:
   * - <20%: Low battery warning
   * - <10%: Critical battery warning
   * - 100%: Full battery notification
   *
   * Throttling:
   * - Max 1 alert per threshold per 30 minutes
   *
   * @param reading - Energy reading document
   * @param sensor - Sensor document
   */
  private async checkBatteryAlerts(
    reading: EnergyReadingDocument,
    sensor: any,
  ): Promise<void> {
    // Skip if no battery data
    if (!reading.batteryPercentage) return;

    const battery = reading.batteryPercentage;
    const sensorId = sensor._id.toString();
    const now = Date.now();

    // Check throttling (30 minutes = 1800000ms)
    const lastAlertTime = this.batteryAlertCache.get(sensorId) || 0;
    if (now - lastAlertTime < 1800000) {
      return; // Throttled
    }

    // Get thresholds from config
    const lowThreshold =
      this.configService.get<number>('BATTERY_ALERT_LOW_1') || 20;
    const criticalThreshold =
      this.configService.get<number>('BATTERY_ALERT_LOW_2') || 10;
    const fullThreshold =
      this.configService.get<number>('BATTERY_ALERT_FULL') || 100;

    // Determine alert type
    let alertType: 'low' | 'critical' | 'full' | null = null;
    let threshold = 0;

    if (battery >= fullThreshold) {
      alertType = 'full';
      threshold = fullThreshold;
    } else if (battery <= criticalThreshold) {
      alertType = 'critical';
      threshold = criticalThreshold;
    } else if (battery <= lowThreshold) {
      alertType = 'low';
      threshold = lowThreshold;
    }

    // Emit event if alert triggered
    if (alertType) {
      this.eventEmitter.emit('battery.alert', {
        sensorId,
        sensorName: sensor.name,
        sensorLocation: sensor.location,
        batteryLevel: battery,
        threshold,
        timestamp: new Date(),
        alertType,
      });

      // Update cache
      this.batteryAlertCache.set(sensorId, now);
    }
  }

  /**
   * Check Energy Milestones (Phase 7)
   *
   * Tracks daily energy and emits milestone events.
   *
   * Milestones:
   * - 100Wh, 500Wh, 1000Wh (1kWh), 5000Wh (5kWh)
   *
   * @param reading - Energy reading document
   */
  private async checkEnergyMilestones(
    reading: EnergyReadingDocument,
  ): Promise<void> {
    // Get today's date key
    const today = new Date().toISOString().split('T')[0];
    const cacheKey = `energy_${today}`;

    // Get current daily total from cache (or calculate)
    let dailyTotal = this.dailyEnergyCache.get(cacheKey) || 0;

    // Add this reading's contribution (power * time interval)
    // For simplicity, assume power is sustained for 1 minute = 60 seconds
    // Energy (Wh) = Power (W) * Time (hours)
    // If reading every minute: Energy += Power / 60
    const energyContribution = reading.power / 60; // Wh
    dailyTotal += energyContribution;

    // Update cache
    this.dailyEnergyCache.set(cacheKey, dailyTotal);

    // Check milestones
    const milestones = [100, 500, 1000, 5000];
    const enabledMilestones = milestones.filter((m) => {
      const key = `MILESTONE_${m}WH`;
      return this.configService.get<string>(key) === 'true';
    });

    // Check if any milestone was just crossed
    const previousTotal = dailyTotal - energyContribution;
    for (const milestone of enabledMilestones) {
      if (previousTotal < milestone && dailyTotal >= milestone) {
        // Milestone reached!
        this.eventEmitter.emit('energy.milestone.reached', {
          milestone,
          totalEnergy: dailyTotal,
          timestamp: new Date(),
        });
        break; // Only emit once per reading
      }
    }

    // Reset cache at midnight (cleanup old entries)
    this.cleanupEnergyCache();
  }

  /**
   * Cleanup Energy Cache
   *
   * Removes old date entries from cache.
   */
  private cleanupEnergyCache(): void {
    const today = new Date().toISOString().split('T')[0];
    const keys = Array.from(this.dailyEnergyCache.keys());

    for (const key of keys) {
      if (!key.includes(today)) {
        this.dailyEnergyCache.delete(key);
      }
    }
  }

  // ============================================================
  // PIEZOELECTRIC SENSOR SUPPORT
  // ============================================================

  /**
   * Receive Piezo Reading
   *
   * Handles piezoelectric sensor readings with trigger detection.
   *
   * @param apiKey - Sensor API key for authentication
   * @param readingDto - Piezo reading data with required capacitorVoltage and stepCount
   * @returns Response with reading ID and timestamp
   */
  async receivePiezoReading(
    apiKey: string,
    readingDto: CreatePiezoReadingDto,
  ): Promise<CreateReadingResponseDto> {
    // Step 0: Reject incoming piezo readings while Maintenance Mode is active
    if (this.maintenanceService && (await this.maintenanceService.isEnabled())) {
      throw new ServiceUnavailableException(
        'EcoStep is currently in Maintenance Mode. Hardware data ingestion is temporarily paused.',
      );
    }

    // Step 1: Validate API key
    const sensor = await this.validateApiKey(apiKey);

    // Step 2: Validate piezo-specific data
    this.validatePiezoData(readingDto);

    // Step 3: Store reading
    const reading = await this.storeReading(sensor._id.toString(), readingDto);

    if (reading.capacitorVoltage !== undefined) {
      this.liveCapacitorCache.set(sensor._id.toString(), {
        capacitorVoltage: reading.capacitorVoltage,
        updatedAt: reading.receivedAt ?? new Date(),
      });
    }

    // Step 3.5: Broadcast new reading to dashboard and push to Firebase (fire and forget)
    this.broadcastNewReading(reading, sensor).catch((error) => {
      this.logger.error('Failed to broadcast new piezo reading:', error);
    });
    this.pushToFirebase(reading, sensor).catch((error) => {
      this.logger.error('Failed to push piezo reading to Firebase:', error);
    });

    // Step 4: Detect piezo trigger (async, don't await)
    this.detectPiezoTrigger(reading, sensor).catch((error) => {
      this.logger.error('Failed to detect piezo trigger:', error);
    });

    // Step 5: Check step milestones (async, don't await)
    this.checkStepMilestones(sensor._id, readingDto.stepCount).catch(
      (error) => {
        this.logger.error('Failed to check step milestones:', error);
      },
    );

    // Step 6: Check capacitor full (async, don't await)
    this.checkCapacitorFull(reading, sensor).catch((error) => {
      this.logger.error('Failed to check capacitor full:', error);
    });

    // Step 7: Update sensor lastSeen (fire and forget)
    this.sensorsService
      .updateLastSeen(sensor._id.toString())
      .catch((error) => {
        this.logger.error('Failed to update sensor lastSeen:', error);
      });

    // Step 8: Return lightweight response
    return {
      success: true,
      readingId: reading._id.toString(),
      receivedAt: reading.receivedAt,
    };
  }

  /**
   * Validate Piezo Data
   *
   * Additional validation for piezo-specific fields.
   *
   * @param readingDto - Piezo reading DTO
   * @throws BadRequestException if validation fails
   */
  private validatePiezoData(readingDto: CreatePiezoReadingDto): void {
    // Capacitor voltage required (enforced by DTO, double-check here)
    if (
      readingDto.capacitorVoltage === undefined ||
      readingDto.capacitorVoltage === null
    ) {
      throw new BadRequestException(
        'Capacitor voltage is required for piezo sensors',
      );
    }

    // Step count required
    if (readingDto.stepCount === undefined || readingDto.stepCount === null) {
      throw new BadRequestException(
        'Step count is required for piezo sensors',
      );
    }

    // Timestamp validation (timestamp cannot be in future)
    const readingTime = new Date(readingDto.timestamp);
    const now = new Date();
    if (readingTime > now) {
      throw new BadRequestException('Timestamp cannot be in the future');
    }
  }

  /**
   * Detect Piezo Trigger
   *
   * Detects footstep trigger by comparing with previous reading.
   * Emits 'piezo:trigger' WebSocket event.
   *
   * @param reading - Current energy reading
   * @param sensor - Sensor document
   */
  private async detectPiezoTrigger(
    reading: EnergyReadingDocument,
    sensor: any,
  ): Promise<void> {
    try {
      const sensorId = sensor._id.toString();

      // Get previous reading
      const previousReading = await this.readingModel
        .findOne({ sensorId: this.buildSensorIdMatch(sensorId) })
        .sort({ timestamp: -1 })
        .skip(1) // Skip current reading
        .limit(1)
        .exec();

      if (!previousReading) {
        // First reading, no comparison possible
        return;
      }

      const currentVoltage = reading.capacitorVoltage || 0;
      const previousVoltage = previousReading.capacitorVoltage || 0;
      const deltaVoltage = currentVoltage - previousVoltage;

      // Get threshold from config (default: 0.030V = 30mV)
      const threshold =
        this.configService.get<number>('PIEZO_VOLTAGE_THRESHOLD') || 0.030;
      const maxCredibleChange =
        this.configService.get<number>('PIEZO_MAX_VOLTAGE_CHANGE') || 1.5;

      // Detect trigger
      const detected =
        deltaVoltage >= threshold && deltaVoltage <= maxCredibleChange;

      if (detected) {
        // Calculate energy (clamp to 0 to handle voltage drops)
        const capacitance =
          this.configService.get<number>('PIEZO_CAPACITANCE') || 0.0001;
        const energy = Math.max(
          0,
          0.5 * capacitance * (currentVoltage ** 2 - previousVoltage ** 2),
        );

        // Broadcast trigger event
        const gateway = this.dashboardService.getGateway();
        gateway.server.to('dashboard').emit('piezo:trigger', {
          sensorId,
          sensorName: sensor.name,
          sensorLocation: sensor.location,
          capacitorVoltage: currentVoltage,
          deltaVoltage,
          energy,
          stepCount: reading.stepCount,
          timestamp: reading.timestamp,
        });

        this.logger.debug(
          `Piezo trigger detected for sensor ${sensorId}: ΔV=${deltaVoltage.toFixed(3)}V, E=${energy.toFixed(6)}J`,
        );
      }
    } catch (error) {
      this.logger.error('Error detecting piezo trigger:', error);
      throw error;
    }
  }

  /**
   * Check Step Milestones
   *
   * Checks if step count crossed a milestone and emits event.
   * Milestones: 100, 500, 1000, 5000, 10000 steps.
   *
   * Detects step count resets and clears cache.
   *
   * @param sensorId - Sensor ObjectId
   * @param currentSteps - Current step count
   */
  private async checkStepMilestones(
    sensorId: any,
    currentSteps: number,
  ): Promise<void> {
    try {
      // Explicit .toString() conversion
      const cacheKey = `piezo_steps_${sensorId.toString()}`;
      const previousSteps = this.stepCountCache.get(cacheKey) || 0;

      // Detect step count reset
      if (currentSteps < previousSteps) {
        this.logger.warn(
          `Step count reset detected for sensor ${sensorId}: ${previousSteps} -> ${currentSteps}`,
        );
        this.stepCountCache.delete(cacheKey);
        return; // Skip milestone checks on reset
      }

      // Get milestones from config
      const milestones = [
        { value: 100, key: 'PIEZO_STEP_MILESTONE_100' },
        { value: 500, key: 'PIEZO_STEP_MILESTONE_500' },
        { value: 1000, key: 'PIEZO_STEP_MILESTONE_1000' },
        { value: 5000, key: 'PIEZO_STEP_MILESTONE_5000' },
        { value: 10000, key: 'PIEZO_STEP_MILESTONE_10000' },
      ];

      // Check each milestone
      for (const milestone of milestones) {
        const enabled =
          this.configService.get<string>(milestone.key) !== 'false'; // Default enabled

        if (
          enabled &&
          previousSteps < milestone.value &&
          currentSteps >= milestone.value
        ) {
          // Milestone crossed!
          const gateway = this.dashboardService.getGateway();
          gateway.server.to('dashboard').emit('piezo:milestone', {
            sensorId: sensorId.toString(),
            milestone: milestone.value,
            totalSteps: currentSteps,
            message: `🎉 Milestone reached: ${milestone.value} steps!`,
            timestamp: new Date(),
          });

          this.logger.log(
            `Piezo milestone reached: ${milestone.value} steps for sensor ${sensorId}`,
          );
          break; // Only emit once per reading
        }
      }

      // Update cache
      this.stepCountCache.set(cacheKey, currentSteps);
    } catch (error) {
      this.logger.error('Error checking step milestones:', error);
      throw error;
    }
  }

  /**
   * Check Capacitor Full
   *
   * Checks if capacitor voltage is at 90% or higher and emits alert.
   *
   * @param reading - Energy reading document
   * @param sensor - Sensor document
   */
  private async checkCapacitorFull(
    reading: EnergyReadingDocument,
    sensor: any,
  ): Promise<void> {
    try {
      const maxVoltage =
        this.configService.get<number>('PIEZO_MAX_VOLTAGE') || 50;
      const thresholdPercent =
        this.configService.get<number>('PIEZO_CAPACITOR_FULL_THRESHOLD') ||
        0.9;
      const threshold = maxVoltage * thresholdPercent; // Default: 90%

      if (reading.capacitorVoltage && reading.capacitorVoltage >= threshold) {
        const gateway = this.dashboardService.getGateway();
        gateway.server.to('dashboard').emit('capacitor:full', {
          sensorId: sensor._id.toString(),
          sensorName: sensor.name,
          capacitorVoltage: reading.capacitorVoltage,
          maxVoltage,
          percentage: (reading.capacitorVoltage / maxVoltage) * 100,
          message: '⚡ Capacitor at 90% capacity!',
          timestamp: new Date(),
        });
      }
    } catch (error) {
      this.logger.error('Error checking capacitor full:', error);
      throw error;
    }
  }

  /**
   * Daily Step Cache Cleanup
   *
   * Clears step count cache daily at midnight to prevent memory leaks.
   * Runs via @nestjs/schedule cron decorator.
   */
  @Cron('0 0 * * *') // Daily at midnight
  cleanupStepCache() {
    this.stepCountCache.clear();
    this.logger.log('Step count cache cleared (daily cleanup)');
  }
}
