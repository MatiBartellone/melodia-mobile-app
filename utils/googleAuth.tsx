// utils/googleAuth.tsx
import { makeRedirectUri, useAuthRequest } from 'expo-auth-session';
import * as Google from 'expo-auth-session/providers/google';
import { useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

export const useGoogleAuth = () => {
  const [request, response, promptAsync] = Google.useAuthRequest({
    androidClientId: '448858379989-ep1681j9onfqie7mhplh3ocq7jgl5r3m.apps.googleusercontent.com',
  });

  const [user, setUser] = useState(null);
  const [authAction, setAuthAction] = useState<'login' | 'register' | null>(null);

  useEffect(() => {
    if (response?.type === 'success') {
      const { authentication } = response;
      if (authentication && authentication.accessToken) {
        handleGoogleAuth(authentication.accessToken);
      }
    }
  }, [response]);

  const handleGoogleAuth = async (token: string) => {
    try {
      const response = await fetch(`${process.env.EXPO_PUBLIC_AUTH_SERVICE_URL}/auth/google`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        // Guardar token JWT
        await SecureStore.setItem('jwt_token', data.token);
        
        setUser(data.user);
        setAuthAction(data.action); // 'login' o 'register'
      } else {
        throw new Error('Error en autenticación con Google');
      }
    } catch (error) {
      console.error('Error en autenticación con Google:', error);
    }
  };

  return {
    promptAsync,
    user,
    authAction,
    isLoading: !request,
  };
};