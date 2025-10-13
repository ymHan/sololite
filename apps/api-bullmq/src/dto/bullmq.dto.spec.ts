import { validate } from 'class-validator';
import { 
  CreateChannelDto, 
  CreateReservationDto, 
  UpdateReservationStatusDto,
  CreateJobDto,
  CancelReservationDto,
  UpdateQueueSettingsDto,
  ReservationStatus,
  JobType
} from './bullmq.dto';

describe('CreateChannelDto', () => {
  it('should be valid with correct data', async () => {
    const createChannelDto = new CreateChannelDto();
    createChannelDto.partnerId = 'partner-123';
    createChannelDto.channelKey = 'channel-key-123';
    createChannelDto.name = 'Test Channel';

    const errors = await validate(createChannelDto);
    expect(errors).toHaveLength(0);
  });

  it('should be invalid with empty partnerId', async () => {
    const createChannelDto = new CreateChannelDto();
    createChannelDto.partnerId = '';
    createChannelDto.channelKey = 'channel-key-123';
    createChannelDto.name = 'Test Channel';

    const errors = await validate(createChannelDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('partnerId');
  });

  it('should be invalid with empty channelKey', async () => {
    const createChannelDto = new CreateChannelDto();
    createChannelDto.partnerId = 'partner-123';
    createChannelDto.channelKey = '';
    createChannelDto.name = 'Test Channel';

    const errors = await validate(createChannelDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('channelKey');
  });

  it('should be invalid with empty name', async () => {
    const createChannelDto = new CreateChannelDto();
    createChannelDto.partnerId = 'partner-123';
    createChannelDto.channelKey = 'channel-key-123';
    createChannelDto.name = '';

    const errors = await validate(createChannelDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('name');
  });

  it('should be invalid with missing required fields', async () => {
    const createChannelDto = new CreateChannelDto();

    const errors = await validate(createChannelDto);
    expect(errors.length).toBeGreaterThan(0);
    
    const errorProperties = errors.map(error => error.property);
    expect(errorProperties).toContain('partnerId');
    expect(errorProperties).toContain('channelKey');
    expect(errorProperties).toContain('name');
  });
});

describe('CreateReservationDto', () => {
  it('should be valid with correct data', async () => {
    const createReservationDto = new CreateReservationDto();
    createReservationDto.partnerId = 'partner-123';
    createReservationDto.channelKey = 'channel-key-123';
    createReservationDto.startTime = '2023-12-01T10:00:00Z';
    createReservationDto.endTime = '2023-12-01T12:00:00Z';

    const errors = await validate(createReservationDto);
    expect(errors).toHaveLength(0);
  });

  it('should be valid with optional fields', async () => {
    const createReservationDto = new CreateReservationDto();
    createReservationDto.partnerId = 'partner-123';
    createReservationDto.channelKey = 'channel-key-123';
    createReservationDto.startTime = '2023-12-01T10:00:00Z';
    createReservationDto.endTime = '2023-12-01T12:00:00Z';
    createReservationDto.overlayRequired = true;
    createReservationDto.createdBy = 'user-123';
    createReservationDto.createdByType = 'admin';

    const errors = await validate(createReservationDto);
    expect(errors).toHaveLength(0);
  });

  it('should be invalid with empty partnerId', async () => {
    const createReservationDto = new CreateReservationDto();
    createReservationDto.partnerId = '';
    createReservationDto.channelKey = 'channel-key-123';
    createReservationDto.startTime = '2023-12-01T10:00:00Z';
    createReservationDto.endTime = '2023-12-01T12:00:00Z';

    const errors = await validate(createReservationDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('partnerId');
  });

  it('should be invalid with invalid date format', async () => {
    const createReservationDto = new CreateReservationDto();
    createReservationDto.partnerId = 'partner-123';
    createReservationDto.channelKey = 'channel-key-123';
    createReservationDto.startTime = 'invalid-date';
    createReservationDto.endTime = '2023-12-01T12:00:00Z';

    const errors = await validate(createReservationDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('startTime');
  });

  it('should be invalid with missing required fields', async () => {
    const createReservationDto = new CreateReservationDto();

    const errors = await validate(createReservationDto);
    expect(errors.length).toBeGreaterThan(0);
    
    const errorProperties = errors.map(error => error.property);
    expect(errorProperties).toContain('partnerId');
    expect(errorProperties).toContain('channelKey');
    expect(errorProperties).toContain('startTime');
    expect(errorProperties).toContain('endTime');
  });
});

describe('UpdateReservationStatusDto', () => {
  it('should be valid with correct status', async () => {
    const updateStatusDto = new UpdateReservationStatusDto();
    updateStatusDto.status = ReservationStatus.ACTIVE;

    const errors = await validate(updateStatusDto);
    expect(errors).toHaveLength(0);
  });

  it('should be valid with all valid status values', async () => {
    const validStatuses = [
      ReservationStatus.WAITING,
      ReservationStatus.ACTIVE,
      ReservationStatus.COMPLETED,
      ReservationStatus.CANCELLED,
      ReservationStatus.EXPIRED
    ];
    
    for (const status of validStatuses) {
      const updateStatusDto = new UpdateReservationStatusDto();
      updateStatusDto.status = status;

      const errors = await validate(updateStatusDto);
      expect(errors).toHaveLength(0);
    }
  });

  it('should be invalid with missing status', async () => {
    const updateStatusDto = new UpdateReservationStatusDto();

    const errors = await validate(updateStatusDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('status');
  });
});

describe('CreateJobDto', () => {
  it('should be valid with correct data', async () => {
    const createJobDto = new CreateJobDto();
    createJobDto.queueName = 'recording-queue';
    createJobDto.jobName = 'Process Recording';

    const errors = await validate(createJobDto);
    expect(errors).toHaveLength(0);
  });

  it('should be valid with optional jobData', async () => {
    const createJobDto = new CreateJobDto();
    createJobDto.queueName = 'recording-queue';
    createJobDto.jobName = 'Process Recording';
    createJobDto.jobData = { priority: 'high', retries: 3 };

    const errors = await validate(createJobDto);
    expect(errors).toHaveLength(0);
  });

  it('should be invalid with empty queueName', async () => {
    const createJobDto = new CreateJobDto();
    createJobDto.queueName = '';
    createJobDto.jobName = 'Process Recording';

    const errors = await validate(createJobDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('queueName');
  });

  it('should be invalid with missing required fields', async () => {
    const createJobDto = new CreateJobDto();

    const errors = await validate(createJobDto);
    expect(errors.length).toBeGreaterThan(0);
    
    const errorProperties = errors.map(error => error.property);
    expect(errorProperties).toContain('queueName');
    expect(errorProperties).toContain('jobName');
  });
});

describe('Enums', () => {
  it('should have correct ReservationStatus values', () => {
    expect(ReservationStatus.WAITING).toBe('WAITING');
    expect(ReservationStatus.ACTIVE).toBe('ACTIVE');
    expect(ReservationStatus.COMPLETED).toBe('COMPLETED');
    expect(ReservationStatus.CANCELLED).toBe('CANCELLED');
    expect(ReservationStatus.EXPIRED).toBe('EXPIRED');
  });

  it('should have correct JobType values', () => {
    expect(JobType.PROCESS_VIDEO).toBe('PROCESS_VIDEO');
    expect(JobType.GENERATE_THUMBNAIL).toBe('GENERATE_THUMBNAIL');
    expect(JobType.TRANSCODE_VIDEO).toBe('TRANSCODE_VIDEO');
    expect(JobType.UPLOAD_TO_CDN).toBe('UPLOAD_TO_CDN');
  });
});