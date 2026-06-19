import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { fetchCurrentUser, logoutUser } from "../api/authApi";

const AuthContext = createContext(null);
const previewStorageKey = "rwa-ui-preview-auth";
const isBrowser = typeof window !== "undefined";
const isProduction = process.env.NODE_ENV === "production";

const readPreviewMode = () => {
  if (!isBrowser || isProduction) {
    return false;
  }

  return window.localStorage.getItem(previewStorageKey) === "true";
};

const previewUser = {
  _id: "preview-user",
  name: "Preview Admin",
  email: "preview@billiontowers.local",
  gender: "N/A",
  role: "admin",
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readPreviewMode() ? previewUser : null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(readPreviewMode);

  const refreshUser = useCallback(async () => {
    setIsLoading(true);

    if (readPreviewMode()) {
      setIsPreviewMode(true);
      setUser(previewUser);
      setIsLoading(false);
      return;
    }

    try {
      const currentUser = await fetchCurrentUser();
      setUser(currentUser);
    } catch (error) {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await logoutUser();
    } catch (error) {
      // Keep client state cleanup deterministic even if API call fails.
    } finally {
      if (isBrowser) {
        window.localStorage.removeItem(previewStorageKey);
      }

      setIsPreviewMode(false);
      setUser(null);
    }
  }, []);

  const enablePreviewMode = useCallback(() => {
    if (!isBrowser || isProduction) {
      return;
    }

    window.localStorage.setItem(previewStorageKey, "true");
    setIsPreviewMode(true);
    setUser(previewUser);
    setIsLoading(false);
  }, []);

  const disablePreviewMode = useCallback(() => {
    if (!isBrowser || isProduction) {
      return;
    }

    window.localStorage.removeItem(previewStorageKey);
    setIsPreviewMode(false);
    setUser(null);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isPreviewMode,
      canUsePreviewMode: !isProduction,
      isAuthenticated: Boolean(user),
      refreshUser,
      signOut,
      enablePreviewMode,
      disablePreviewMode,
      hasRole: (role) => user?.role === role,
    }),
    [
      user,
      isLoading,
      isPreviewMode,
      refreshUser,
      signOut,
      enablePreviewMode,
      disablePreviewMode,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuthContext must be used within AuthProvider");
  }

  return context;
};
