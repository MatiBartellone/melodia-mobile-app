import React, { createContext, useContext, useState } from "react";

const API_AUTH_URL = process.env.EXPO_PUBLIC_AUTH_SERVICE_URL || 'http://localhost:8001';

type AuthContextType = {
  isSignedIn: boolean;
  signIn: () => void;
  signOut: () => void;
};

interface LoginRequest {
  email: string;
  password: string;
}

interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

const AuthContext = createContext<AuthContextType>({
  isSignedIn: false,
  signIn: () => {},
  signOut: () => {},
});

export const useAuth = () => useContext(AuthContext);

export const authService = {
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    try {
      console.log('Intentando login con URL:', `${API_AUTH_URL}/login`);
      console.log('Credentials:', credentials);
      
      const response = await fetch(`${API_AUTH_URL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'accept': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      console.log('Response recibida - status:', response.status);
      console.log('Response ok:', response.ok);

      if (!response.ok) {
        let errorMessage = 'Error en el login';
        try {
          const errorData = await response.json();
          console.log('Error data:', errorData);
          errorMessage = errorData.detail || errorData.message || errorMessage;
        } catch (e) {
          console.log('No se pudo parsear JSON del error');
          errorMessage = `Error ${response.status}: ${response.statusText}`;
        }
        
        console.log('Lanzando error con formato:', `${response.status}|${errorMessage}`);
        throw new Error(`${response.status}|${errorMessage}`);
      }

      const data = await response.json();
      console.log('Login exitoso:', data);
      return data;
    } catch (error) {
      console.error('Error en authService.login:', error);
      
      // Si es un error de fetch, lo relanzamos tal como está
      if (error instanceof Error && error.message.includes('Failed to fetch')) {
        throw error;
      }
      
      // Si es nuestro error formateado, lo relanzamos
      throw error;
    }
  },
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isSignedIn, setIsSignedIn] = useState(false);

  const signIn = () => setIsSignedIn(true);
  const signOut = () => setIsSignedIn(false);

  return (
    <AuthContext.Provider value={{ isSignedIn, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}