import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getMyProfile, isSupabaseConfigured, supabase } from '../services';
import type { UserProfile, UserRole } from '../types';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  role: UserRole | null;
  loading: boolean;
  profileError: string | null;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const requestIdRef = useRef(0);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    let isMounted = true;

    async function syncSessionAndProfile(nextSession: Session | null) {
      const requestId = ++requestIdRef.current;

      if (!isMounted) return;
      setSession(nextSession);

      if (!nextSession) {
        setProfile(null);
        setProfileError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setProfileError(null);

      try {
        const loadedProfile = await getMyProfile(nextSession.user.id);
        if (!isMounted || requestId !== requestIdRef.current) return;

        if (!loadedProfile) {
          setProfile(null);
          setProfileError(
            'Tu cuenta aún no tiene un perfil configurado en el sistema. Contacta al administrador.'
          );
        } else {
          setProfile(loadedProfile);
          setProfileError(null);
        }
      } catch (err) {
        if (!isMounted || requestId !== requestIdRef.current) return;
        setProfile(null);
        setProfileError(
          err instanceof Error
            ? err.message
            : 'No se pudo verificar el perfil del usuario.'
        );
      } finally {
        if (isMounted && requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      void syncSessionAndProfile(data.session ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void syncSessionAndProfile(nextSession);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signIn(email: string, password: string) {
    if (!supabase) {
      return {
        error:
          'La conexión con Supabase no está configurada. Revisa el archivo .env.',
      };
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return {
        error: 'Credenciales inválidas o error al iniciar sesión.',
      };
    }

    return { error: null };
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        role: profile?.role ?? null,
        loading,
        profileError,
        isConfigured: isSupabaseConfigured,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider.');
  }
  return context;
}
