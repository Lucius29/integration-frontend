import { API_URL } from '@/lib/api';
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'balication_access_token';

export async function saveToken(token: string) {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getToken() {
    return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function clearToken() {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export class ApiError extends Error {
    constructor(
        public status: number,
        message: string,
        public code: string = 'UNKNOWN',
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
    if (!API_URL) {
        throw new Error('EXPO_PUBLIC_API_URL belum dikonfigurasi');
    }

    const token = await getToken();

    let response: Response;

    try {
        response = await fetch(`${API_URL}${path}`, {
            ...options,
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
                ...options.headers,
            },
        });
    } catch {
        throw new Error('Tidak dapat terhubung ke server. Periksa koneksi dan URL APi');
    }

    const result = await response.json().catch(() => null);

    if (!response.ok) {
        const detail = result?.detail;

        const message = typeof detail === 'string' ? detail : Array.isArray(detail) ? detail.map((item: any) => item.msg).join(', ') : (result?.error?.message ?? result?.message ?? `HTTP ERROR ${response.status}`);

        throw new ApiError(response.status, message, result?.error?.code ?? 'UNKNOWN');
    }

    return result as T;
}
