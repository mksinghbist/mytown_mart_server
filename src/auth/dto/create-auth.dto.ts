import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';
export class CreateAuthDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  role?: string; // admin | vendor | user
}

export class VerifyEmailDto {
  @IsEmail()
  email: string;
  otp: string;
}
