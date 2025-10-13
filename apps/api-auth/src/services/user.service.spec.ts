import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserService } from '../services/user.service';
import { User } from '@libs/entities/auth-service';
import { ReadWriteSplitService } from '@libs/saga';

describe('UserService - Database Tests', () => {
  let service: UserService;
  let userRepository: Repository<User>;
  let readWriteSplit: ReadWriteSplitService;

  const mockUserRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    count: jest.fn(),
  };

  const mockReadWriteSplit = {
    runReadQuery: jest.fn(),
    runWriteTransaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: ReadWriteSplitService,
          useValue: mockReadWriteSplit,
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    readWriteSplit = module.get<ReadWriteSplitService>(ReadWriteSplitService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findByEmail', () => {
    it('should return user when found by email', async () => {
      const email = 'test@example.com';
      const mockUser = { id: '1', email, displayName: 'Test User' };
      
      mockReadWriteSplit.runReadQuery.mockResolvedValue(mockUser);

      const result = await service.findByEmail(email);
      expect(result).toEqual(mockUser);
      expect(readWriteSplit.runReadQuery).toHaveBeenCalled();
    });

    it('should return null when user not found by email', async () => {
      const email = 'nonexistent@example.com';
      
      mockReadWriteSplit.runReadQuery.mockResolvedValue(null);

      const result = await service.findByEmail(email);
      expect(result).toBeNull();
      expect(readWriteSplit.runReadQuery).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return user when found by id', async () => {
      const userId = '1';
      const mockUser = { id: userId, email: 'test@example.com', displayName: 'Test User' };
      
      mockReadWriteSplit.runReadQuery.mockResolvedValue(mockUser);

      const result = await service.findById(userId);
      expect(result).toEqual(mockUser);
      expect(readWriteSplit.runReadQuery).toHaveBeenCalled();
    });

    it('should return null when user not found by id', async () => {
      const userId = 'nonexistent';
      
      mockReadWriteSplit.runReadQuery.mockResolvedValue(null);

      const result = await service.findById(userId);
      expect(result).toBeNull();
      expect(readWriteSplit.runReadQuery).toHaveBeenCalled();
    });
  });

  describe('create', () => {
    it('should create a new user', async () => {
      const userData = { email: 'test@example.com', displayName: 'Test User', passwordHash: 'hashed' };
      const mockUser = { id: '1', ...userData };
      
      mockReadWriteSplit.runWriteTransaction.mockResolvedValue(mockUser);

      const result = await service.create(userData);
      expect(result).toEqual(mockUser);
      expect(readWriteSplit.runWriteTransaction).toHaveBeenCalled();
    });

    it('should throw error when user creation fails', async () => {
      const userData = { email: 'test@example.com', displayName: 'Test User' };
      
      mockReadWriteSplit.runWriteTransaction.mockRejectedValue(new Error('User creation failed'));

      await expect(service.create(userData)).rejects.toThrow('User creation failed');
    });
  });

  describe('update', () => {
    it('should update user successfully', async () => {
      const userId = '1';
      const updateData = { displayName: 'Updated User' };
      const mockUser = { id: userId, email: 'test@example.com', ...updateData };
      
      mockReadWriteSplit.runWriteTransaction.mockResolvedValue(undefined);
      mockReadWriteSplit.runReadQuery.mockResolvedValue(mockUser);

      const result = await service.update(userId, updateData);
      expect(result).toEqual(mockUser);
      expect(readWriteSplit.runWriteTransaction).toHaveBeenCalled();
    });

    it('should return null when user not found for update', async () => {
      const userId = 'nonexistent';
      const updateData = { displayName: 'Updated User' };
      
      mockReadWriteSplit.runWriteTransaction.mockResolvedValue(undefined);
      mockReadWriteSplit.runReadQuery.mockResolvedValue(null);

      const result = await service.update(userId, updateData);
      expect(result).toBeNull();
    });
  });

  describe('softDelete', () => {
    it('should soft delete user successfully', async () => {
      const userId = '1';
      
      mockReadWriteSplit.runWriteTransaction.mockResolvedValue(undefined);

      await service.softDelete(userId);
      expect(readWriteSplit.runWriteTransaction).toHaveBeenCalled();
    });

    it('should throw error when soft delete fails', async () => {
      const userId = '1';
      
      mockReadWriteSplit.runWriteTransaction.mockRejectedValue(new Error('Soft delete failed'));

      await expect(service.softDelete(userId)).rejects.toThrow('Soft delete failed');
    });
  });

  describe('findAll', () => {
    it('should return all users with default pagination', async () => {
      const mockUsers = [
        { id: '1', email: 'user1@example.com', displayName: 'User 1' },
        { id: '2', email: 'user2@example.com', displayName: 'User 2' },
      ];
      
      mockReadWriteSplit.runReadQuery.mockResolvedValue(mockUsers);

      const result = await service.findAll();
      expect(result).toEqual(mockUsers);
      expect(readWriteSplit.runReadQuery).toHaveBeenCalled();
    });

    it('should return users with custom pagination', async () => {
      const mockUsers = [{ id: '1', email: 'user1@example.com', displayName: 'User 1' }];
      
      mockReadWriteSplit.runReadQuery.mockResolvedValue(mockUsers);

      const result = await service.findAll(10, 5);
      expect(result).toEqual(mockUsers);
      expect(readWriteSplit.runReadQuery).toHaveBeenCalled();
    });
  });

  describe('count', () => {
    it('should return total user count', async () => {
      const mockCount = 42;
      
      mockReadWriteSplit.runReadQuery.mockResolvedValue(mockCount);

      const result = await service.count();
      expect(result).toBe(mockCount);
      expect(readWriteSplit.runReadQuery).toHaveBeenCalled();
    });
  });
});