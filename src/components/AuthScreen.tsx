import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { COLORS } from '../constants/theme';
import {
  mapAuthError,
  registerWithEmail,
  resetPassword,
  signInWithEmail,
  signInWithGoogleIdToken,
  signInWithGooglePopup,
} from '../services/authService';
import { googleOAuthConfig, isFirebaseConfigured } from '../services/firebase';

WebBrowser.maybeCompleteAuthSession();

interface AuthScreenProps {
  onUseLocalFallback?: () => void;
}

export function AuthScreen({ onUseLocalFallback }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const hasMobileGoogleClient = Boolean(
    googleOAuthConfig.webClientId ||
      googleOAuthConfig.androidClientId ||
      googleOAuthConfig.iosClientId
  );

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: googleOAuthConfig.webClientId || 'unconfigured',
    androidClientId: googleOAuthConfig.androidClientId || undefined,
    iosClientId: googleOAuthConfig.iosClientId || undefined,
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.params?.id_token;
      if (idToken) {
        setLoading(true);
        setErrorMsg(null);
        signInWithGoogleIdToken(idToken)
          .catch((err) => setErrorMsg(mapAuthError(err)))
          .finally(() => setLoading(false));
      }
    } else if (response?.type === 'error') {
      setErrorMsg('Accesso con Google non riuscito.');
    }
  }, [response]);

  const handleEmailSubmit = async () => {
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Inserisci email e password.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else {
        await registerWithEmail(email, password, displayName);
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg('Inserisci prima la tua email per reimpostare la password.');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email);
      setInfoMsg(
        'Email di recupero inviata! Controlla la tua casella di posta.'
      );
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGooglePress = async () => {
    setErrorMsg(null);
    setInfoMsg(null);

    if (Platform.OS === 'web') {
      setLoading(true);
      try {
        await signInWithGooglePopup();
      } catch (err) {
        setErrorMsg(mapAuthError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!hasMobileGoogleClient) {
      setErrorMsg(
        'Per usare Google su Android/iOS aggiungi EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID nel file .env (su Web invece funziona subito).'
      );
      return;
    }

    await promptAsync();
  };

  if (!isFirebaseConfigured) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.card}>
          <View style={styles.brandRow}>
            <View style={styles.logoBadge}>
              <Ionicons name="cloud-offline" size={24} color={COLORS.warning} />
            </View>
            <View style={styles.brandTextWrap}>
              <Text style={styles.title}>Firebase non configurato</Text>
              <Text style={styles.subtitle}>
                Aggiungi le chiavi nel file .env per attivare il cloud
              </Text>
            </View>
          </View>

          <Text style={styles.helperText}>
            Copia <Text style={styles.code}>.env.example</Text> in{' '}
            <Text style={styles.code}>.env</Text> dentro{' '}
            <Text style={styles.code}>car-manager/</Text> e inserisci i dati del
            tuo progetto Firebase.
          </Text>

          {onUseLocalFallback && (
            <Pressable
              onPress={onUseLocalFallback}
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryBtnText}>
                Continua in modalità locale
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <View style={styles.brandRow}>
            <View style={styles.logoBadge}>
              <Ionicons name="car-sport" size={24} color={COLORS.primary} />
            </View>
            <View style={styles.brandTextWrap}>
              <Text style={styles.title}>Papo Manager</Text>
              <Text style={styles.subtitle}>
                Accedi per sincronizzare PC e telefono
              </Text>
            </View>
          </View>

          {/* Google Sign-In */}
          <Pressable
            onPress={handleGooglePress}
            disabled={loading || (Platform.OS !== 'web' && hasMobileGoogleClient && !request)}
            style={({ pressed }) => [
              styles.googleBtn,
              pressed && styles.pressed,
              loading && styles.disabledBtn,
            ]}
          >
            <Ionicons name="logo-google" size={18} color="#DB4437" />
            <Text style={styles.googleBtnText}>Continua con Google</Text>
          </Pressable>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>oppure con email</Text>
            <View style={styles.dividerLine} />
          </View>

          {mode === 'register' && (
            <View style={styles.field}>
              <Text style={styles.label}>Nome e Cognome</Text>
              <TextInput
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Es. Mario Rossi"
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
                autoCapitalize="words"
              />
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="nome@azienda.it"
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Almeno 6 caratteri"
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
              secureTextEntry
              autoCapitalize="none"
            />
          </View>

          {errorMsg && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color={COLORS.danger} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}

          {infoMsg && (
            <View style={styles.infoBox}>
              <Ionicons name="checkmark-circle" size={16} color={COLORS.ok} />
              <Text style={styles.infoText}>{infoMsg}</Text>
            </View>
          )}

          <Pressable
            onPress={handleEmailSubmit}
            disabled={loading}
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && styles.pressed,
              loading && styles.disabledBtn,
            ]}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.primaryBtnText}>
                {mode === 'login' ? 'Accedi' : 'Crea account'}
              </Text>
            )}
          </Pressable>

          {mode === 'login' && (
            <Pressable
              onPress={handleResetPassword}
              disabled={loading}
              style={styles.linkBtn}
            >
              <Text style={styles.linkText}>Password dimenticata?</Text>
            </Pressable>
          )}

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>
              {mode === 'login' ? 'Non hai un account?' : 'Hai già un account?'}
            </Text>
            <Pressable
              onPress={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
            >
              <Text style={styles.switchAction}>
                {mode === 'login' ? 'Registrati' : 'Accedi'}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  logoBadge: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTextWrap: { flex: 1 },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  helperText: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
    marginBottom: 18,
  },
  code: {
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
    fontWeight: '700',
    color: COLORS.text,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 12,
  },
  googleBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  field: { marginBottom: 14 },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.text,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.danger,
    fontWeight: '500',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.okBg,
    borderWidth: 1,
    borderColor: COLORS.okBorder,
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.ok,
    fontWeight: '500',
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  linkBtn: {
    alignItems: 'center',
    marginTop: 12,
  },
  linkText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  switchLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  switchAction: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  pressed: { opacity: 0.8 },
  disabledBtn: { opacity: 0.6 },
});
