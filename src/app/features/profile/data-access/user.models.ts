export type { UserResponse, UserRole } from '@/core/auth/auth.models';

export interface UpdateProfileRequest {
  readonly username: string;
  readonly name: string;
  readonly email: string;
  readonly phoneNumber?: string;
}
