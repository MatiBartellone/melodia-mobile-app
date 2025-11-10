export type User = {
  id?: string;
  fullName: string;
  username: string;
  email: string;
  emailProvider: string;
  birthdate: string;
  gender: string;
  role: string;
  profilePhoto: string;
  phoneNumber: string;
  address: string;
  bio: string;
  followingCount: number;
  followersCount: number;
  country: string;
  isFollowing?: boolean;
  photos?: string[];
  links?: string[];
  preferences?: number;
};

export type UserRole = "listener" | "artist";

export type UserGender = "male" | "female" | "other";

export type UserUpdateForm = Partial<Omit<User, "id" | "email" | "role">>;

export type PublicUser = {
    id?: string;
    username?: string;
    photo_profile?: string;
};

export type AuthInfo =Pick<User, "email" | "emailProvider" | "role" | "country">;
