"use client";

import { createContext, useContext, ReactNode } from "react";

// Авторизация отключена: на сайт пускаем всех как гостя.
export interface GuestUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
}

const guestUser: GuestUser = {
  uid: "guest",
  displayName: "Путешественник",
  email: "",
  photoURL: "",
};

interface AuthContextType {
  user: GuestUser;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: guestUser, loading: false });

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => (
  <AuthContext.Provider value={{ user: guestUser, loading: false }}>
    {children}
  </AuthContext.Provider>
);
