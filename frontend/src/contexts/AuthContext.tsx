import React, { createContext, useCallback, useEffect, useState } from "react";
import { TOKEN_STORAGE_KEY } from "../services/api";
import {
  getMeRequest,
  loginRequest,
  LoginPayload,
  logoutRequest,
  registerRequest,
  RegisterPayload
} from "../services/auth.service";
import { User, Workspace } from "../types";

interface AuthContextValue {
  user: User | null;
  workspace: Workspace | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const restoreSession = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setIsLoading(false);
      return;
    }
    try {
      const profile = await getMeRequest();
      setUser(profile.user);
      setWorkspace(profile.workspace);
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setUser(null);
      setWorkspace(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  const login = async (payload: LoginPayload) => {
    const data = await loginRequest(payload);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setUser(data.user);
    setWorkspace(data.workspace);
  };

  const register = async (payload: RegisterPayload) => {
    const data = await registerRequest(payload);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setUser(data.user);
    setWorkspace(data.workspace);
  };

  const logout = async () => {
    try {
      await logoutRequest();
    } catch {
      // Stateless JWT logout proceeds with local token clearance even if network fails
    } finally {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setUser(null);
      setWorkspace(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        workspace,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
