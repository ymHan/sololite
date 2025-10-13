import { validate } from 'class-validator';
import { CreateUserDto, UpdateUserDto } from './user.dto';

describe('CreateUserDto', () => {
  it('should be valid with correct data', async () => {
    const createUserDto = new CreateUserDto();
    createUserDto.username = 'testuser';
    createUserDto.email = 'test@example.com';
    createUserDto.password = 'password123';

    const errors = await validate(createUserDto);
    expect(errors).toHaveLength(0);
  });

  it('should be invalid with empty username', async () => {
    const createUserDto = new CreateUserDto();
    createUserDto.username = '';
    createUserDto.email = 'test@example.com';
    createUserDto.password = 'password123';

    const errors = await validate(createUserDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('username');
  });

  it('should be invalid with invalid email', async () => {
    const createUserDto = new CreateUserDto();
    createUserDto.username = 'testuser';
    createUserDto.email = 'invalid-email';
    createUserDto.password = 'password123';

    const errors = await validate(createUserDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('email');
  });

  it('should be invalid with empty password', async () => {
    const createUserDto = new CreateUserDto();
    createUserDto.username = 'testuser';
    createUserDto.email = 'test@example.com';
    createUserDto.password = '';

    const errors = await validate(createUserDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('password');
  });

  it('should be invalid with missing required fields', async () => {
    const createUserDto = new CreateUserDto();

    const errors = await validate(createUserDto);
    expect(errors.length).toBeGreaterThan(0);
    
    const errorProperties = errors.map(error => error.property);
    expect(errorProperties).toContain('username');
    expect(errorProperties).toContain('email');
    expect(errorProperties).toContain('password');
  });
});

describe('UpdateUserDto', () => {
  it('should be valid with empty data', async () => {
    const updateUserDto = new UpdateUserDto();

    const errors = await validate(updateUserDto);
    expect(errors).toHaveLength(0);
  });

  it('should be valid with partial data', async () => {
    const updateUserDto = new UpdateUserDto();
    updateUserDto.username = 'newusername';

    const errors = await validate(updateUserDto);
    expect(errors).toHaveLength(0);
  });

  it('should be invalid with invalid email', async () => {
    const updateUserDto = new UpdateUserDto();
    updateUserDto.email = 'invalid-email';

    const errors = await validate(updateUserDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('email');
  });

  it('should be valid with valid email', async () => {
    const updateUserDto = new UpdateUserDto();
    updateUserDto.email = 'test@example.com';

    const errors = await validate(updateUserDto);
    expect(errors).toHaveLength(0);
  });
});
