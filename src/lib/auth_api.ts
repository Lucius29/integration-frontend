import { api, saveToken } from '@/lib/http';

export type User = {
    id_user: number;
    username: string;
    email: string;
    role: 'user' | 'admin';
};

type RegisterResponse = {
    user: User;
};

type LoginResponse = {
    access_token: string;
    token_type: string;
    user: User;
};

// REGISTER
export async function apiRegister(data: { username: string; email: string; password: string }) {
    return api<RegisterResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
    });
}

// LOGIN
export async function apiLogin(data: { email: string; password: string }) {
    const result = await api<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
    });

    await saveToken(result.access_token);

    return result.user;
}

// GET CURRENT USER
export async function getCurrentUser() {
    return api<User>('/auth/me', {
        method: 'GET',
    });
}
