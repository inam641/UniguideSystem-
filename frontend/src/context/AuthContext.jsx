import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { authService } from "../services/authService";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const signIn = useCallback((data) => {
    sessionStorage.setItem("uniguide_access", data.access);
    sessionStorage.setItem("uniguide_refresh", data.refresh);
    setUser(data.user);
  }, []);

  const signOut = useCallback(async () => {
    const refresh = sessionStorage.getItem("uniguide_refresh");
    const access = sessionStorage.getItem("uniguide_access");
    sessionStorage.removeItem("uniguide_access");
    sessionStorage.removeItem("uniguide_refresh");
    setUser(null);
    if (refresh) {
      try {
        await authService.logout(refresh, access);
      } catch {
        // The local session is already cleared; the access token may have expired.
      }
    }
  }, []);

  const reloadProfile = useCallback(async () => {
    const { data } = await authService.profile();
    setUser(data);
    return data;
  }, []);

  useEffect(() => {
    let active = true;
    if (!sessionStorage.getItem("uniguide_access")) {
      setAuthLoading(false);
      return undefined;
    }
    authService.profile()
      .then(({ data }) => { if (active) setUser(data); })
      .catch(() => {
        if (active && !sessionStorage.getItem("uniguide_access")) setUser(null);
      })
      .finally(() => { if (active) setAuthLoading(false); });
    return () => { active = false; };
  }, []);

  const value = useMemo(() => ({
    user,
    authLoading,
    signIn,
    signOut,
    reloadProfile,
  }), [user, authLoading, signIn, signOut, reloadProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
