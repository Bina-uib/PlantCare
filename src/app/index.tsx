
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function WelcomeScreen() {
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -12,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();
    return () => animation.stop();
  }, [floatAnim]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.logoBadge}>
          <Text style={styles.logoBadgeText}>🌿 PLANT CARE</Text>
        </View>

        <Animated.View
          style={[
            styles.illustration,
            { transform: [{ translateY: floatAnim }] },
          ]}
        >
          <View style={styles.circle}>
            <Text style={styles.plantEmoji}>🪴</Text>
            <Text style={styles.sparkle}>✨</Text>
            <Text style={styles.smallLeaf}>🌱</Text>
          </View>
        </Animated.View>

        <Text style={styles.welcome}>Welcome to</Text>
        <Text style={styles.appName}>PlantCare!</Text>

        <Text style={styles.description}>
          Your little green companion for happier,
          healthier plants.
        </Text>

        <View style={styles.features}>
          <Text style={styles.feature}>💧  Never miss watering day</Text>
          <Text style={styles.feature}>🌱  Keep track of plant care</Text>
          <Text style={styles.feature}>💚  Help your plants grow</Text>
        </View>

        <TouchableOpacity
          style={styles.button}
          activeOpacity={0.85}
          onPress={() => router.push('/login')}
        >
          <Text style={styles.buttonText}>Let's Get Started</Text>
          <Text style={styles.buttonArrow}>→</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          Grow with care, one day at a time.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F7F0',
  },
  content: {
    flex: 1,
    paddingHorizontal: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoBadge: {
    backgroundColor: '#E8EFE5',
    paddingHorizontal: 17,
    paddingVertical: 9,
    borderRadius: 25,
    marginBottom: 35,
  },
  logoBadgeText: {
    color: '#386641',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  illustration: {
    marginBottom: 30,
  },
  circle: {
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: '#E5F0DF',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  plantEmoji: {
    fontSize: 105,
  },
  sparkle: {
    position: 'absolute',
    top: 22,
    right: 20,
    fontSize: 28,
  },
  smallLeaf: {
    position: 'absolute',
    bottom: 20,
    left: 18,
    fontSize: 30,
  },
  welcome: {
    color: '#526B50',
    fontSize: 23,
    fontWeight: '600',
  },
  appName: {
    color: '#386641',
    fontSize: 39,
    fontWeight: 'bold',
    marginTop: 3,
  },
  description: {
    color: '#879183',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 12,
    maxWidth: 280,
  },
  features: {
    alignSelf: 'stretch',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginTop: 28,
    gap: 13,
  },
  feature: {
    color: '#526B50',
    fontSize: 13,
    fontWeight: '500',
  },
  button: {
    width: '100%',
    height: 57,
    backgroundColor: '#386641',
    borderRadius: 16,
    marginTop: 28,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonArrow: {
    color: '#FFFFFF',
    fontSize: 21,
    position: 'absolute',
    right: 22,
  },
  footer: {
    color: '#9AA595',
    fontSize: 11,
    marginTop: 23,
  },
});
