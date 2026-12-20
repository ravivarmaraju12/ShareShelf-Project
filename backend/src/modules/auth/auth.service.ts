import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import { Conflict, NotFound, Unauthorized } from '../../common/errors';
import { usersRepository, toPublicUser, UserRow } from '../users/users.repository';
import { LoginInput, RegisterInput } from './auth.schema';

const BCRYPT_ROUNDS = 10;

function signToken(user: UserRow): string {
  return jwt.sign({ id: user.id, email: user.email }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export const authService = {
  async register(input: RegisterInput) {
    const existing = await usersRepository.findByEmail(input.email);
    if (existing) throw Conflict('Email is already registered');

    const password_hash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    let id: number;
    try {
      id = await usersRepository.create({
        name: input.name,
        email: input.email,
        password_hash,
        phone: input.phone ?? null,
      });
    } catch (err: any) {
      // Two sign-ups at the same moment can both pass the check above.
      // The UNIQUE index on email catches the second one.
      if (err?.code === 'ER_DUP_ENTRY') throw Conflict('Email is already registered');
      throw err;
    }

    const user = (await usersRepository.findById(id))!;
    return { user: toPublicUser(user), token: signToken(user) };
  },

  async login(input: LoginInput) {
    const user = await usersRepository.findByEmail(input.email);
    const passwordOk = user ? await bcrypt.compare(input.password, user.password_hash) : false;

    if (!user || !passwordOk) throw Unauthorized('Invalid email or password');
    if (user.account_status !== 'ACTIVE') throw Unauthorized('Account is not active');

    return { user: toPublicUser(user), token: signToken(user) };
  },

  async getProfile(userId: number) {
    const user = await usersRepository.findById(userId);
    if (!user) throw NotFound('User not found');
    return toPublicUser(user);
  },
};