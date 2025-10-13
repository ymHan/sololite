// BullMQ Service Entities
export * from './channel.entity';
export * from './recording-reservation.entity';
export * from './reservation-log.entity';
export * from './queue-settings.entity';
export * from './queue-statistics.entity';
export * from './job-metadata.entity';

// Export with aliases for backward compatibility
export { RecordingReservation as Reservation } from './recording-reservation.entity';
export { ReservationLog } from './reservation-log.entity';