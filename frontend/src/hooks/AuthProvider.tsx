import { createContext, useState, useEffect, useContext } from "react";
import { api } from "@/lib/api";
import type { academicYear, user } from "@/types";

// 1. Create Context
const AuthContext = createContext<{
  user: user | null;
  setUser: React.Dispatch<React.SetStateAction<user | null>>;
  loading: boolean;
  year: academicYear | null;
}>({
  user: null,
  setUser: () => {},
  loading: true,
  year: null,
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<user | null>(null);
  const [loading, setLoading] = useState(true); // <--- Vital for preventing "flicker"
  const [year, setYear] = useState<academicYear | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        setLoading(true);
        const { data } = await api.get("/users/profile");
        setUser(data.user);
      } catch (error: any) {
        // Only log if it's not a 401 (expected when not logged in)
        if (error?.response?.status !== 401) {
          console.error("Auth check error:", error);
        }
        setUser(null);
      }
    };
    const fetchYear = async () => {
      try {
        const { data } = await api.get("/academic-years/current");
        setYear(data);
      } catch (error: any) {
        // Only log if it's not a 401 or 404 (expected when not logged in or no year exists)
        if (error?.response?.status !== 401 && error?.response?.status !== 404) {
          console.error("Year fetch error:", error);
        }
        setYear(null);
      } finally {
        setLoading(false);
      }
    };

    const initAuth = async () => {
      await checkAuth();
      await fetchYear();
    };

    initAuth();
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser, loading, year }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
