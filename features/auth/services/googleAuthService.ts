import * as AuthSession from 'expo-auth-session';

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  id_token?: string;
  expires_in: number;
  token_type: string;
  scope: string;
};

type UserInfo = {
  email: string;
  given_name: string;
  family_name?: string;
  picture?: string;
  locale?: string;
};

export const exchangeCodeForToken = async (
  code: string, 
  codeVerifier: string,
  clientId: string
): Promise<TokenResponse> => {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      redirect_uri: AuthSession.makeRedirectUri({ scheme: "com.melodia.is2.app" }),
      grant_type: 'authorization_code',
      code_verifier: codeVerifier,
    }).toString(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to exchange code for tokens');
  }

  return response.json();
};

export const fetchUserInfo = async (accessToken: string): Promise<UserInfo> => {
  const response = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { 
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error_description || `Error getting user info: ${response.statusText}`);
  }
  
  const userInfo = await response.json();
  
  if (!userInfo.email || !userInfo.given_name) {
    throw new Error('Google response is missing required user information');
  }
  
  return userInfo;
};
