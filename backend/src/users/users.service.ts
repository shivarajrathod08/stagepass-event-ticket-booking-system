import { Injectable } from '@nestjs/common';
import { User } from '@prisma/client';
import { SafeUser, UsersRepository } from './users.repository';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findByEmail(email);
  }

  async findSafeById(id: string): Promise<SafeUser | null> {
    return this.usersRepository.findSafeById(id);
  }

  async createStandardUser(data: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<SafeUser> {
    return this.usersRepository.createStandardUser(data);
  }
}
