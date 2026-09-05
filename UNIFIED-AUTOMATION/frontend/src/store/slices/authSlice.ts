import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { JwtUserPayload, User } from "../../types/user";
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from "../../utils/constants";

type AuthState = {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
};

const initialState: AuthState = {
  accessToken: typeof window !== "undefined" ? localStorage.getItem(ACCESS_TOKEN_KEY) : null,
  refreshToken: typeof window !== "undefined" ? localStorage.getItem(REFRESH_TOKEN_KEY) : null,
  user: null,
};

const persistTokens = (accessToken: string | null, refreshToken: string | null) => {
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
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (state, action: PayloadAction<JwtUserPayload>) => {
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      state.user = action.payload.user;
      persistTokens(action.payload.accessToken, action.payload.refreshToken);
    },
    setCurrentUser: (state, action: PayloadAction<User | null>) => {
      state.user = action.payload;
    },
    logout: (state) => {
      state.accessToken = null;
      state.refreshToken = null;
      state.user = null;
      persistTokens(null, null);
    },
  },
});

export const { logout, setCredentials, setCurrentUser } = authSlice.actions;
export default authSlice.reducer;
