// Shapes returned by the Express backend. Keep these in sync with the API.

export type Rep = {
  id: string;
  email: string;
  name: string;
};

export type SessionData = {
  accessToken: string;
  expiresIn: number; // seconds
  rep: Rep;
};

export type ApiSuccess<T> = { success: true; data: T };

export type ApiFailure = {
  success: false;
  error: { code: string; message: string; details?: unknown };
};
