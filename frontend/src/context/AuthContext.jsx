import { createContext, useContext, useEffect, useState } from "react";
import api, { TOKEN_STORAGE_KEY } from "../api/axios";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(
    () => sessionStorage.getItem(TOKEN_STORAGE_KEY) || ""
  );
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(
    () => Boolean(sessionStorage.getItem(TOKEN_STORAGE_KEY))
  );

  // Clear local session state and sessionStorage token
  const logout = () => {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken("");
    setUser(null);
  };

  // Fetch the authenticated user's actual profile from MongoDB via backend
  const refreshProfile = async () => {
    const response = await api.get("/students/profile");
    const profile = response.data.data;
    setUser(profile);
    return profile;
  };

  // Verify existing token on page load/refresh
  useEffect(() => {
    let active = true;

    const loadCurrentUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/students/profile");
        if (active) {
          setUser(response.data.data);
        }
      } catch {
        if (active) {
          logout();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadCurrentUser();

    return () => {
      active = false;
    };
  }, []);

  // Listen for forced sign-out events triggered by the Axios interceptor
  useEffect(() => {
    const handleUnauthorized = () => {
      setToken("");
      setUser(null);
    };

    window.addEventListener("cc:unauthorized", handleUnauthorized);
    return () =>
      window.removeEventListener("cc:unauthorized", handleUnauthorized);
  }, []);

  // Authenticate against POST /api/auth/login, store JWT, and fetch profile
  const login = async (email, password) => {
    const loginResponse = await api.post("/auth/login", { email, password });
    const receivedToken = loginResponse.data.data.token;

    sessionStorage.setItem(TOKEN_STORAGE_KEY, receivedToken);
    setToken(receivedToken);

    try {
      const profile = await refreshProfile();
      return profile;
    } catch (error) {
      logout();
      throw error;
    }
  };

  // Register a new student account via POST /api/auth/register
  const register = async (formData) => {
    const response = await api.post("/auth/register", formData);
    return response.data;
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === "admin",
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
};
