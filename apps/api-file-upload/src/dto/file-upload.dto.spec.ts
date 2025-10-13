import { validate } from 'class-validator';
import { UploadFileDto, FileType, FileStatus } from './file-upload.dto';

describe('UploadFileDto', () => {
  it('should be valid with minimal data', async () => {
    const uploadFileDto = new UploadFileDto();

    const errors = await validate(uploadFileDto);
    expect(errors).toHaveLength(0);
  });

  it('should be valid with all optional fields', async () => {
    const uploadFileDto = new UploadFileDto();
    uploadFileDto.description = 'Test file description';
    uploadFileDto.tags = ['tag1', 'tag2'];
    uploadFileDto.uploadedBy = '123e4567-e89b-12d3-a456-426614174000';
    uploadFileDto.expiresAt = '2024-12-31T23:59:59Z';
    uploadFileDto.metadata = { category: 'test', priority: 'high' };

    const errors = await validate(uploadFileDto);
    expect(errors).toHaveLength(0);
  });

  it('should be invalid with non-string description', async () => {
    const uploadFileDto = new UploadFileDto();
    uploadFileDto.description = 123 as any;

    const errors = await validate(uploadFileDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('description');
  });

  it('should be invalid with non-array tags', async () => {
    const uploadFileDto = new UploadFileDto();
    uploadFileDto.tags = 'not-an-array' as any;

    const errors = await validate(uploadFileDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('tags');
  });

  it('should be invalid with non-string tags elements', async () => {
    const uploadFileDto = new UploadFileDto();
    uploadFileDto.tags = ['tag1', 123, 'tag3'] as any;

    const errors = await validate(uploadFileDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('tags');
  });

  it('should be invalid with invalid UUID for uploadedBy', async () => {
    const uploadFileDto = new UploadFileDto();
    uploadFileDto.uploadedBy = 'invalid-uuid';

    const errors = await validate(uploadFileDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('uploadedBy');
  });

  it('should be valid with valid UUID for uploadedBy', async () => {
    const uploadFileDto = new UploadFileDto();
    uploadFileDto.uploadedBy = '123e4567-e89b-12d3-a456-426614174000';

    const errors = await validate(uploadFileDto);
    expect(errors).toHaveLength(0);
  });
});

describe('FileType enum', () => {
  it('should have correct values', () => {
    expect(FileType.IMAGE).toBe('image');
    expect(FileType.VIDEO).toBe('video');
    expect(FileType.DOCUMENT).toBe('document');
    expect(FileType.ARCHIVE).toBe('archive');
    expect(FileType.AUDIO).toBe('audio');
    expect(FileType.OTHER).toBe('other');
  });
});

describe('FileStatus enum', () => {
  it('should have correct values', () => {
    expect(FileStatus.UPLOADING).toBe('uploading');
    expect(FileStatus.COMPLETED).toBe('completed');
    expect(FileStatus.FAILED).toBe('failed');
    expect(FileStatus.DELETED).toBe('deleted');
  });
});
