export interface StopRecordingJobData {
  reservationId: string;
  channelKey: string;
  endTime: Date | string;
  reason?: string;
}
