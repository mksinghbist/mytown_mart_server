import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Request } from 'express';

import { UsersService } from '../users/users.service';
import { RedisService } from '../common/redis/redis.service';
import { LoginDto } from './dto/login.dto';
import { CreateAuthDto } from './dto/create-auth.dto';

interface JwtPayload {
  sub: string;
  role: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    private readonly redisService: RedisService,
  ) {}

  /* ---------------- REGISTER ---------------- */

  async register(dto: CreateAuthDto) {
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.usersService.create({
      ...dto,
      password: hashedPassword,
    });
    return this.generateTokens(user);
  }

  /* ---------------- LOGIN ---------------- */

  async login(dto: LoginDto, req: Request) {
    const user = await this.usersService.findByEmail(dto.email);

    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(dto.password, user.password);

    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = this.generateTokens({
      id: user.id,
      role: user.role,
    });

    const device =
      typeof req.headers['user-agent'] === 'string'
        ? req.headers['user-agent']
        : 'unknown';

    await this.redisService.set(
      `session:${user.id}:${device}`,
      tokens.refreshToken,
      60 * 60 * 24 * 7,
    );

    return tokens;
  }

  /* ---------------- OTP LOGIN ---------------- */

  async otpLogin(dto: { email: string }) {
    const user = await this.usersService.findByEmail(dto.email);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    await this.redisService.set(`otp:${dto.email}`, otp, 300);

    // TODO: send OTP email
    console.log('OTP:', otp);

    return {
      message: 'OTP sent to email',
    };
  }

  /* ---------------- VERIFY OTP ---------------- */

  async verifyEmail(dto: { email: string; otp: string }) {
    const storedOtp = await this.redisService.get(`otp:${dto.email}`);

    if (!storedOtp || storedOtp !== dto.otp) {
      throw new UnauthorizedException('Invalid OTP');
    }

    const user = await this.usersService.findByEmail(dto.email);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    await this.redisService.del(`otp:${dto.email}`);

    return this.generateTokens(user);
  }

  /* ---------------- REFRESH TOKEN ---------------- */

  async refresh(refreshToken: string) {
    let payload: JwtPayload;

    try {
      payload = this.jwtService.verify<JwtPayload>(refreshToken);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.usersService.findById(payload.sub);

    if (!user) {
      throw new UnauthorizedException();
    }

    return this.generateTokens(user);
  }

  /* ---------------- GENERATE TOKENS ---------------- */

  generateTokens(user: { id: string; role: string }) {
    const payload: JwtPayload = {
      sub: user.id,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: '15m',
    });

    const refreshToken = this.jwtService.sign(payload, {
      expiresIn: '7d',
    });

    return {
      accessToken,
      refreshToken,
    };
  }

  /* ---------------- LOGOUT DEVICE ---------------- */

  async logoutDevice(userId: string, device: string) {
    await this.redisService.del(`session:${userId}:${device}`);

    return {
      message: 'Device logged out',
    };
  }

  /* ---------------- LOGOUT ALL DEVICES ---------------- */

  async logoutAllDevices(userId: string): Promise<{ message: string }> {
    const keys: string[] = await this.redisService.keys(`session:${userId}:*`);

    if (keys.length > 0) {
      await this.redisService.del(...keys);
    }

    return {
      message: 'All devices logged out',
    };
  }
}
