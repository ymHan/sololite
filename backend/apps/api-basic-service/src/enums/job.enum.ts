export enum JobType {
  RECORDING = 'recording',
  CLIP = 'clip',
  THUMBNAIL = 'thumbnail',
  TRANSCODE = 'transcode'
}

export enum JobStatus {
  PENDING = 'pending',
  QUEUED = 'queued',
  RUNNING = 'running',
  SUCCEEDED = 'succeeded',
  FAILED = 'failed',
  CANCELED = 'canceled'
}

export enum OverlayPolicy {
  AUTO = 'auto',
  REQUIRED = 'required',
  NONE = 'none'
}
