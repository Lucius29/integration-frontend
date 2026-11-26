import { apiLogin, apiRegister, getCurrentUser, User } from '@/lib/auth_api';
import { clearToken, getToken } from '@/lib/http';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

//const ACCOUNT_KEY = 'auth_account_v1';
//const SESSION_KEY = 'auth_session_v1';

/**
 * false = pengguna harus login lagi setiap aplikasi dibuka (halaman Login selalu tampil
 *         setelah pendaftaran pertama).
 * true  = sesi disimpan, pengguna langsung masuk sampai menekan Sign Out.
 */
//const KEEP_SIGNED_IN = false;

export type Account = {
    id_user: number;
    name: string;
    email: string;
    role: 'user' | 'admin';
    /** id gambar profil pilihan (lihat components/profile/avatar.tsx); kosong = huruf pertama nama */
    avatar?: string;
};
export type AuthMode = 'login' | 'register';
export type AuthResult = { ok: true } | { ok: false; error: string };

type SignUpData = { name: string; email: string; password: string };
type SignInData = { email: string; password: string };

type AuthState = {
    /** true setelah data dari penyimpanan selesai dibaca */
    loaded: boolean;
    /** akun yang pernah didaftarkan di perangkat ini (null = belum pernah daftar) */
    account: Account | null;
    signedIn: boolean;
    /** layar autentikasi yang sedang aktif */
    mode: AuthMode;
    setMode: (mode: AuthMode) => void;
    signUp: (data: SignUpData) => Promise<AuthResult>;
    signIn: (data: SignInData) => Promise<AuthResult>;
    signOut: () => Promise<void>;
    /** ubah nama dan/atau gambar profil akun yang sedang masuk */
    updateAccount: (patch: Partial<Pick<Account, 'name' | 'avatar'>>) => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [loaded, setLoaded] = useState(false);
    const [account, setAccount] = useState<Account | null>(null);
    const [signedIn, setSignedIn] = useState(false);
    const [mode, setMode] = useState<AuthMode>('register');

    useEffect(() => {
        let active = true;

        async function restoreSession() {
            try {
                const token = await getToken();

                if (!token) {
                    if (active) {
                        setAccount(null);
                        setSignedIn(false);
                        setMode('login');
                    }
                    return;
                }
                const user = await getCurrentUser();

                if (!active) return;

                setAccount(mapUser(user));
                setSignedIn(true);
            } catch {
                await clearToken();

                if (active) {
                    setAccount(null);
                    setSignedIn(false);
                    setMode('login');
                }
            } finally {
                if (active) {
                    setLoaded(true);
                }
            }
        }

        restoreSession();

        return () => {
            active = false;
        };
    }, []);

    const signUp = useCallback(async (data: SignUpData): Promise<AuthResult> => {
        try {
            await apiRegister({
                username: data.name,
                email: data.email,
                password: data.password,
            });

            setMode('login');

            return { ok: true };
        } catch (error) {
            return {
                ok: false,
                error: error instanceof Error ? error.message : 'Registration failed.',
            };
        }
    }, []);

    const signIn = useCallback(async (data: SignInData): Promise<AuthResult> => {
        try {
            const user = await apiLogin(data);

            setAccount(mapUser(user));
            setSignedIn(true);

            return { ok: true };
        } catch (error) {
            return {
                ok: false,
                error: error instanceof Error ? error.message : 'Login failed.',
            };
        }
    }, []);

    const signOut = useCallback(async () => {
        await clearToken();

        setAccount(null);
        setSignedIn(false);
        setMode('login');
    }, []);

    const updateAccount = useCallback(async (patch: Partial<Pick<Account, 'name' | 'avatar'>>) => {
        setAccount((current) => {
            if (!current) return current;

            return {
                ...current,
                ...patch,
            };
        });
    }, []);

    return (
        <AuthContext.Provider
            value={{
                loaded,
                account,
                signedIn,
                mode,
                setMode,
                signUp,
                signIn,
                signOut,
                updateAccount,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
    }
    return ctx;
}

function mapUser(user: User): Account {
    return {
        id_user: user.id_user,
        name: user.username,
        email: user.email,
        role: user.role,
    };
}
