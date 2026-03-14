import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt.guard';
import { CreateAuthDto, VerifyEmailDto } from './dto/create-auth.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  register(@Body() dto: CreateAuthDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  login(@Body() dto: CreateAuthDto, @Req() req) {
    return this.authService.login(dto, req);
  }

  @Post('refresh')
  refresh(@Body('refreshToken') token: string) {
    return this.authService.refresh(token);
  }

  @Post('verify-email')
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto);
  }

  @Post('otp-login')
  otpLogin(@Body() dto: CreateAuthDto) {
    return this.authService.otpLogin(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout-device')
  logoutDevice(@Body() body: { userId: string; device: string }) {
    return this.authService.logoutDevice(body.userId, body.device);
  }
}
