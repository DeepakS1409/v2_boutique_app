export interface AuthUser {
  id: string;
  name: string;
  email: string;
  mobile_number: string | null;
  role: string;
  is_active: boolean;
  created_at?: string | null;
}

export interface AuthResponseData {
  user: AuthUser;
  token: string;
}

export interface LoginMobilePayload {
  mobile_number: string;
  password: string;
}

export interface RegisterMobilePayload {
  name: string;
  mobile_number: string;
  email?: string;
  password: string;
  password_confirmation: string;
}
