import { validate } from 'class-validator';
import { LoginDto } from './auth.dto';

describe('LoginDto', () => {
  it('should be valid with correct data', async () => {
    const loginDto = new LoginDto();
    loginDto.email = 'test@example.com';
    loginDto.password = 'password123';

    const errors = await validate(loginDto);
    expect(errors).toHaveLength(0);
  });

  it('should be invalid with invalid email', async () => {
    const loginDto = new LoginDto();
    loginDto.email = 'invalid-email';
    loginDto.password = 'password123';

    const errors = await validate(loginDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('email');
  });

  it('should be invalid with empty email', async () => {
    const loginDto = new LoginDto();
    loginDto.email = '';
    loginDto.password = 'password123';

    const errors = await validate(loginDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('email');
  });

  it('should be invalid with empty password', async () => {
    const loginDto = new LoginDto();
    loginDto.email = 'test@example.com';
    loginDto.password = '';

    const errors = await validate(loginDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('password');
  });

  it('should be invalid with short password', async () => {
    const loginDto = new LoginDto();
    loginDto.email = 'test@example.com';
    loginDto.password = '123'; // Less than 6 characters

    const errors = await validate(loginDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('password');
  });

  it('should be invalid with missing email', async () => {
    const loginDto = new LoginDto();
    loginDto.password = 'password123';

    const errors = await validate(loginDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('email');
  });

  it('should be invalid with missing password', async () => {
    const loginDto = new LoginDto();
    loginDto.email = 'test@example.com';

    const errors = await validate(loginDto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('password');
  });
});
