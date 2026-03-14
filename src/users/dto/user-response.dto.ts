export class UserResponseDto {
  id: string;
  email: string;
  role: string;
  name?: string;
}

export class AuthUserDto {
  id: string;
  email: string;
  role: string;
  name?: string;
  password: string;
}
