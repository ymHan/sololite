export interface StartRecordingJobData {
  reservationId: string;
  channelKey: string;
  startTime: Date | string;
  endTime: Date | string;
  overlayRequired: boolean;
}
