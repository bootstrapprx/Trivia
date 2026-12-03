import * as Api from "@/lib/_core/api";
import * as Auth from "@/lib/_core/auth";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";

type UseAuthOptions = {
  autoFetch?: boolean;
};

function toAuthUser(apiUser: Api.ApiUser): Auth.User {
  return {
    id: apiUser.id ?? 0,
    openId: apiUser.openId,
    name: apiUser.name,
    email: apiUser.email,
    loginMethod: apiUser.loginMethod,
    role: apiUser.role ?? "user",
    termsStatus: apiUser.termsStatus ?? "pending",
    termsVersion: apiUser.termsVersion ?? null,
    termsAcceptedAt: apiUser.termsAcceptedAt ?? null,
    lastSignedIn: new Date(apiUser.lastSignedIn),
  };
}

export function useAuth(options?: UseAuthOptions) {
  const { autoFetch = true } = options ?? {};
  const [user, setUser] = useState<Auth.User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchUser = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      if (Platform.OS === "web") {
        const apiUser = await Api.getMe();
        if (apiUser) {
          const userInfo = toAuthUser(apiUser);
          setUser(userInfo);
          await Auth.setUserInfo(userInfo);
        } else {
          setUser(null);
          await Auth.clearUserInfo();
        }
        return;
      }

      const sessionToken = await Auth.getSessionToken();
      if (!sessionToken) {
        setUser(null);
        return;
      }

      const apiUser = await Api.getMe();
      if (apiUser) {
        const userInfo = toAuthUser(apiUser);
        setUser(userInfo);
        await Auth.setUserInfo(userInfo);
        return;
      }

      const cachedUser = await Auth.getUserInfo();
      setUser(cachedUser);
    } catch (cause) {
      const err = cause instanceof Error ? cause : new Error("Falha ao carregar a conta");
      setError(err);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    setLoading(true);
    setError(null);

    try {
      const result = await Api.loginWithLms(username, password);
      const userInfo = toAuthUser(result.user);
      if (Platform.OS !== "web" && result.sessionToken) {
        await Auth.setSessionToken(result.sessionToken);
      }
      await Auth.setUserInfo(userInfo);
      setUser(userInfo);
    } catch (cause) {
      const err = cause instanceof Error ? cause : new Error("Falha ao entrar com o LMS");
      setError(err);
      setUser(null);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await Api.logout();
    } catch {
      // A sessão local é removida mesmo se a API estiver indisponível.
    } finally {
      await Auth.removeSessionToken();
      await Auth.clearUserInfo();
      setUser(null);
      setError(null);
    }
  }, []);

  const isAuthenticated = useMemo(() => Boolean(user), [user]);

  useEffect(() => {
    if (!autoFetch) {
      setLoading(false);
      return;
    }

    if (Platform.OS !== "web") {
      Auth.getUserInfo().then((cachedUser) => {
        if (cachedUser) {
          setUser(cachedUser);
          setLoading(false);
        } else {
          fetchUser();
        }
      });
      return;
    }

    fetchUser();
  }, [autoFetch, fetchUser]);

  return {
    user,
    loading,
    error,
    isAuthenticated,
    refresh: fetchUser,
    login,
    logout,
  };
}
