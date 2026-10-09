import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { JwtUserPayload, User } from "../../types/user";
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from "../../utils/constants";

type AuthState = {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
};

const USER_KEY = "ua_user";

const getInitialUser = (): User | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const initialState: AuthState = {
  accessToken: typeof window !== "undefined" ? localStorage.getItem(ACCESS_TOKEN_KEY) : null,
  refreshToken: typeof window !== "undefined" ? localStorage.getItem(REFRESH_TOKEN_KEY) : null,
  user: getInitialUser(),
};

const persistAuth = (accessToken: string | null, refreshToken: string | null, user: User | null) => {
  if (typeof window === "undefined") {
    return;
  }
  if (accessToken) {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  } else {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
  }
  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  } else {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_KEY);
  }
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (state, action: PayloadAction<JwtUserPayload>) => {
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      state.user = action.payload.user;
      persistAuth(action.payload.accessToken, action.payload.refreshToken, action.payload.user);
    },
    setCurrentUser: (state, action: PayloadAction<User | null>) => {
      state.user = action.payload;
      if (typeof window !== "undefined") {
        if (action.payload) {
          localStorage.setItem(USER_KEY, JSON.stringify(action.payload));
        } else {
          localStorage.removeItem(USER_KEY);
        }
      }
    },
    logout: (state) => {
      state.accessToken = null;
      state.refreshToken = null;
      state.user = null;
      persistAuth(null, null, null);
    },
  },
});

export const { logout, setCredentials, setCurrentUser } = authSlice.actions;
export default authSlice.reducer;
