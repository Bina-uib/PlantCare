
import { avatarOptions } from '@/constants/avatars';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import {
  doc,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';

import app, { auth } from '@/config/firebaseConfig';

const db = getFirestore(app);

export default function RegisterScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);

  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');

  const handleRegister = async () => {
    setNameError('');
    setEmailError('');
    setPasswordError('');
    setConfirmPasswordError('');

    const cleanUsername = username.trim();
    const cleanEmail = email.trim();

    let hasError = false;

    if (!cleanUsername) {
      setNameError('Please enter a username.');
      hasError = true;
    }

    if (!cleanEmail) {
      setEmailError('Please enter your email address.');
      hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEmailError('Please enter a valid email address.');
      hasError = true;
    }

    if (!password) {
      setPasswordError('Please enter a password.');
      hasError = true;
    } else if (password.length < 8) {
      setPasswordError('Password must contain at least 8 characters.');
      hasError = true;
    }

    if (!confirmPassword) {
      setConfirmPasswordError('Please confirm your password.');
      hasError = true;
    } else if (password !== confirmPassword) {
      setConfirmPasswordError('Your passwords do not match.');
      hasError = true;
    }

    if (hasError) return;

    try {
      setLoading(true);

      const userCredential = await createUserWithEmailAndPassword(
        auth,
        cleanEmail,
        password
      );

      const user = userCredential.user;

      // Assign a random avatar to the new account.
      const randomAvatar =
        avatarOptions[Math.floor(Math.random() * avatarOptions.length)];

      // Save username to Firebase Authentication.
      await updateProfile(user, {
        displayName: cleanUsername,
      });

      // Save user information and avatar ID to Firestore.
      await setDoc(doc(db, 'users', user.uid), {
        username: cleanUsername,
        email: cleanEmail,
        avatarId: randomAvatar.id,
        createdAt: serverTimestamp(),
      });

      router.replace('/dashboard');
    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use') {
        setEmailError('This email is already registered.');
      } else if (error.code === 'auth/invalid-email') {
        setEmailError('Please enter a valid email address.');
      } else if (error.code === 'auth/weak-password') {
        setPasswordError('Please choose a stronger password.');
      } else if (error.code === 'auth/network-request-failed') {
        setEmailError('Network error. Please check your internet connection.');
      } else {
        setEmailError('Unable to create account. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logoContainer}>
            <Text style={styles.logo}>🌱</Text>
            <Text style={styles.appName}>PlantCare</Text>
            <Text style={styles.tagline}>
              Start your little green journey.
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>
              Join PlantCare and take care of your plants.
            </Text>

            <Text style={styles.label}>Username</Text>
            <TextInput
              style={[styles.input, nameError ? styles.inputError : null]}
              placeholder="Enter your username"
              placeholderTextColor="#999999"
              autoCapitalize="none"
              value={username}
              onChangeText={(value) => {
                setUsername(value);
                setNameError('');
              }}
            />
            {!!nameError && (
              <Text style={styles.errorText}>{nameError}</Text>
            )}

            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={[styles.input, emailError ? styles.inputError : null]}
              placeholder="Enter your email"
              placeholderTextColor="#999999"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                setEmailError('');
              }}
            />
            {!!emailError && (
              <Text style={styles.errorText}>{emailError}</Text>
            )}

            <Text style={styles.label}>Password</Text>
            <View
              style={[
                styles.passwordContainer,
                passwordError ? styles.inputError : null,
              ]}
            >
              <TextInput
                style={styles.passwordInput}
                placeholder="Create a password (min. 8 characters)"
                placeholderTextColor="#999999"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  setPasswordError('');

                  if (confirmPassword && value === confirmPassword) {
                    setConfirmPasswordError('');
                  }
                }}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPassword(!showPassword)}
                activeOpacity={0.7}
              >
                <Text style={styles.eyeIcon}>
                  {showPassword ? '🙈' : '👁️'}
                </Text>
              </TouchableOpacity>
            </View>
            {!!passwordError && (
              <Text style={styles.errorText}>{passwordError}</Text>
            )}

            <Text style={styles.label}>Confirm Password</Text>
            <View
              style={[
                styles.passwordContainer,
                confirmPasswordError ? styles.inputError : null,
              ]}
            >
              <TextInput
                style={styles.passwordInput}
                placeholder="Re-enter your password"
                placeholderTextColor="#999999"
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
                value={confirmPassword}
                onChangeText={(value) => {
                  setConfirmPassword(value);
                  setConfirmPasswordError('');
                }}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                activeOpacity={0.7}
              >
                <Text style={styles.eyeIcon}>
                  {showConfirmPassword ? '🙈' : '👁️'}
                </Text>
              </TouchableOpacity>
            </View>
            {!!confirmPasswordError && (
              <Text style={styles.errorText}>
                {confirmPasswordError}
              </Text>
            )}

            <TouchableOpacity
              style={[
                styles.registerButton,
                loading && styles.disabledButton,
              ]}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.registerButtonText}>
                  Create Account
                </Text>
              )}
            </TouchableOpacity>

            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>
                Already have an account?
              </Text>
              <TouchableOpacity onPress={() => router.replace('/')}>
                <Text style={styles.loginLink}> Login</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.footer}>
              Grow something beautiful. 💚
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F7F0',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 35,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 35,
  },
  logo: {
    fontSize: 65,
    marginBottom: 8,
  },
  appName: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#386641',
  },
  tagline: {
    fontSize: 14,
    color: '#71816B',
    marginTop: 8,
    textAlign: 'center',
  },
  form: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
  },
  title: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#315C3B',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#777777',
    lineHeight: 21,
    marginBottom: 25,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#405B43',
    marginBottom: 9,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: '#DCE5D8',
    borderRadius: 12,
    paddingHorizontal: 15,
    fontSize: 14,
    color: '#333333',
    marginBottom: 18,
    backgroundColor: '#FCFDFB',
  },
  passwordContainer: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DCE5D8',
    borderRadius: 12,
    paddingLeft: 15,
    paddingRight: 10,
    marginBottom: 18,
    backgroundColor: '#FCFDFB',
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    color: '#333333',
  },
  eyeButton: {
    padding: 8,
  },
  eyeIcon: {
    fontSize: 19,
  },
  inputError: {
    borderColor: '#DC2626',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    marginTop: -12,
    marginBottom: 18,
    marginLeft: 2,
  },
  registerButton: {
    height: 54,
    backgroundColor: '#527D55',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  disabledButton: {
    opacity: 0.6,
  },
  registerButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 22,
  },
  loginText: {
    color: '#777777',
    fontSize: 13,
  },
  loginLink: {
    color: '#386641',
    fontSize: 13,
    fontWeight: 'bold',
  },
  footer: {
    textAlign: 'center',
    color: '#81917C',
    fontSize: 12,
    marginTop: 25,
  },
});
