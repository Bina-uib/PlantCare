
import app from '@/config/firebaseConfig';
import { avatarOptions } from '@/constants/avatars';
import { useAuth } from '@/context/AuthContext';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import {
  doc,
  getFirestore,
  onSnapshot,
  updateDoc,
} from 'firebase/firestore';

import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

const db = getFirestore(app);

export default function SettingsScreen() {
  const { user, logout } = useAuth();

  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [avatarId, setAvatarId] = useState('sunflower_cat');
  const [username, setUsername] = useState('');
  const [avatarModalVisible, setAvatarModalVisible] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);

  // Load profile from Firestore.
  useEffect(() => {
    if (!user) return;

    const userRef = doc(db, 'users', user.uid);

    const unsubscribe = onSnapshot(
      userRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const userData = snapshot.data();

          setUsername(
            userData.username || user.displayName || 'PlantCare User'
          );

          setAvatarId(userData.avatarId || 'sunflower_cat');
        }
      },
      (error) => {
        console.error('Failed to load profile:', error);
      }
    );

    return unsubscribe;
  }, [user]);

  const selectedAvatar =
    avatarOptions.find((avatar) => avatar.id === avatarId) ||
    avatarOptions[0];

  // Change and save avatar.
  const handleSelectAvatar = async (newAvatarId: string) => {
    if (!user || savingAvatar) return;

    try {
      setSavingAvatar(true);

      await updateDoc(doc(db, 'users', user.uid), {
        avatarId: newAvatarId,
      });

      setAvatarId(newAvatarId);
      setAvatarModalVisible(false);
    } catch (error) {
      console.error('Failed to update avatar:', error);

      Alert.alert(
        'Error',
        'Unable to change your avatar. Please try again.'
      );
    } finally {
      setSavingAvatar(false);
    }
  };

  // Logout confirmation.
  const handleLogout = async () => {
    if (loggingOut) return;

    try {
      setLoggingOut(true);
      setLogoutModalVisible(false);
      await logout();
    } catch (error) {
      console.error('Logout failed:', error);
      Alert.alert('Error', 'Unable to log out. Please try again.');
      setLoggingOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.replace('/dashboard')}
            style={styles.backButton}
          >
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>

          <View>
            <Text style={styles.headerTitle}>Settings</Text>
            <Text style={styles.headerSubtitle}>
              Manage your account 🌱
            </Text>
          </View>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <TouchableOpacity
            style={styles.avatar}
            onPress={() => setAvatarModalVisible(true)}
            activeOpacity={0.8}
          >
            <Image
              source={selectedAvatar.image}
              style={styles.avatarImage}
              resizeMode="contain"
            />

            <View style={styles.editAvatarBadge}>
              <Text style={styles.editAvatarText}>✎</Text>
            </View>
          </TouchableOpacity>

          <Text style={styles.profileTitle}>
            {username || user?.displayName || 'PlantCare User'}
          </Text>

          <Text style={styles.profileSubtitle}>
            Welcome to PlantCare!
          </Text>

          <TouchableOpacity
            style={styles.changeAvatarButton}
            onPress={() => setAvatarModalVisible(true)}
          >
            <Text style={styles.changeAvatarText}>
              Change Avatar
            </Text>
          </TouchableOpacity>
        </View>

        {/* Account */}
        <Text style={styles.sectionTitle}>Account</Text>

        <View style={styles.settingCard}>
          <View style={styles.settingIcon}>
            <Text style={styles.iconText}>✉️</Text>
          </View>

          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Email Address</Text>
            <Text style={styles.settingValue}>
              {user?.email || 'No email available'}
            </Text>
          </View>
        </View>

        {/* About */}
        <Text style={styles.sectionTitle}>About</Text>

        <View style={styles.settingCard}>
          <View style={styles.settingIcon}>
            <Text style={styles.iconText}>🌱</Text>
          </View>

          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Application</Text>
            <Text style={styles.settingValue}>PlantCare</Text>
          </View>
        </View>

        <View style={styles.settingCard}>
          <View style={styles.settingIcon}>
            <Text style={styles.iconText}>📱</Text>
          </View>

          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Version</Text>
            <Text style={styles.settingValue}>1.0.0</Text>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={[
            styles.logoutButton,
            loggingOut && styles.disabledButton,
          ]}
          onPress={() => setLogoutModalVisible(true)}
          disabled={loggingOut}
        >
          <Text style={styles.logoutIcon}>↪</Text>

          <Text style={styles.logoutText}>
            {loggingOut ? 'Logging Out...' : 'Log Out'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.footerText}>
          Made with 💚 for your plants
        </Text>
      </ScrollView>

      {/* Avatar Picker Modal */}
      <Modal
        visible={avatarModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAvatarModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>
                  Choose Your Avatar
                </Text>

                <Text style={styles.modalSubtitle}>
                  Pick your favorite little friend 🌱
                </Text>
              </View>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setAvatarModalVisible(false)}
              >
                <Text style={styles.closeButtonText}>×</Text>
              </TouchableOpacity>
            </View>

            {/* Nine Avatars in One Horizontal Row */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator
              contentContainerStyle={styles.avatarGrid}
            >
              {avatarOptions.map((avatar) => {
                const isSelected = avatar.id === avatarId;

                return (
                  <TouchableOpacity
                    key={avatar.id}
                    style={[
                      styles.avatarOption,
                      isSelected && styles.selectedAvatarOption,
                    ]}
                    onPress={() => handleSelectAvatar(avatar.id)}
                    disabled={savingAvatar}
                    activeOpacity={0.75}
                  >
                    <Image
                      source={avatar.image}
                      style={styles.avatarOptionImage}
                      resizeMode="contain"
                    />

                    {isSelected && (
                      <View style={styles.selectedBadge}>
                        <Text style={styles.selectedBadgeText}>✓</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.swipeHint}>
              Swipe horizontally to see all avatars →
            </Text>

            {savingAvatar && (
              <View style={styles.savingContainer}>
                <ActivityIndicator color="#4F8055" />

                <Text style={styles.savingText}>
                  Saving avatar...
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setAvatarModalVisible(false)}
              disabled={savingAvatar}
            >
              <Text style={styles.cancelButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Custom Ready to 'Leaf' Logout Modal */}
      <Modal
        visible={logoutModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setLogoutModalVisible(false)}
      >
        <View style={styles.logoutModalOverlay}>
          <View style={styles.logoutModalCard}>
            <View style={styles.logoutPlantCircle}>
              <Text style={styles.logoutPlantIllustration}>🌱</Text>
            </View>

            <Text style={styles.logoutModalTitle}>Ready to 'Leaf'?</Text>

            <Text style={styles.logoutModalMessage}>
              Are you sure you want to leave your little garden?
            </Text>

            <View style={styles.logoutModalActions}>
              <TouchableOpacity
                style={styles.stayButton}
                onPress={() => setLogoutModalVisible(false)}
                disabled={loggingOut}
                activeOpacity={0.8}
              >
                <Text style={styles.stayButtonText}>Stay</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.leafButton,
                  loggingOut && styles.disabledButton,
                ]}
                onPress={handleLogout}
                disabled={loggingOut}
                activeOpacity={0.8}
              >
                {loggingOut ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.leafButtonText}>Leaf 🌱</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navButton}
          onPress={() => router.replace('/dashboard')}
        >
          <Text style={styles.navItem}>⌂ Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navButton}
          onPress={() => router.push('/my-plants')}
        >
          <Text style={styles.navItem}>🪴 My Plants</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navButton}
          onPress={() => router.push('/explore')}
        >
          <Text style={styles.navItem}>▤ History</Text>
        </TouchableOpacity>

        <View style={styles.navButton}>
          <Text style={styles.activeTab}>⚙ Settings</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F9F5',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 30,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 25,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#E8F0E4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 30,
    color: '#426B45',
    lineHeight: 34,
  },
  headerTitle: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#294B32',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#879487',
    marginTop: 3,
  },
  profileCard: {
    backgroundColor: '#4F8055',
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    marginBottom: 28,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#E5F1E4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  editAvatarBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 29,
    height: 29,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#4F8055',
  },
  editAvatarText: {
    color: '#4F8055',
    fontSize: 17,
    fontWeight: 'bold',
  },
  profileTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  profileSubtitle: {
    fontSize: 13,
    color: '#E5F1E4',
    marginTop: 5,
  },
  changeAvatarButton: {
    backgroundColor: '#E5F1E4',
    paddingHorizontal: 17,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 14,
  },
  changeAvatarText: {
    color: '#386641',
    fontSize: 12,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#294B32',
    marginBottom: 12,
    marginTop: 5,
  },
  settingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EDF1EA',
  },
  settingIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#EAF2E7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  iconText: {
    fontSize: 20,
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 13,
    color: '#899589',
  },
  settingValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#354D38',
    marginTop: 5,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FCEAEA',
    borderRadius: 15,
    padding: 16,
    marginTop: 25,
  },
  disabledButton: {
    opacity: 0.5,
  },
  logoutIcon: {
    fontSize: 20,
    color: '#C94F4F',
    marginRight: 9,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#C94F4F',
  },
  footerText: {
    textAlign: 'center',
    fontSize: 12,
    color: '#9AA699',
    marginTop: 25,
  },

  // Avatar Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#294B32',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#879487',
    marginTop: 5,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EDF3EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 24,
    color: '#426B45',
    lineHeight: 27,
  },
  avatarGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 5,
  },
  avatarOption: {
    width: 76,
    height: 76,
    borderRadius: 18,
    backgroundColor: '#F1F5EE',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  selectedAvatarOption: {
    borderColor: '#4F8055',
    backgroundColor: '#E5F1E4',
  },
  avatarOptionImage: {
    width: '100%',
    height: '100%',
  },
  selectedBadge: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#4F8055',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  swipeHint: {
    fontSize: 11,
    color: '#899589',
    textAlign: 'center',
    marginTop: 8,
  },
  savingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 15,
  },
  savingText: {
    fontSize: 12,
    color: '#4F8055',
  },
  cancelButton: {
    backgroundColor: '#EDF3EA',
    padding: 13,
    borderRadius: 13,
    alignItems: 'center',
    marginTop: 18,
  },
  cancelButtonText: {
    color: '#426B45',
    fontSize: 14,
    fontWeight: 'bold',
  },

  // Ready to 'Leaf' Logout Modal
  logoutModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(25, 43, 28, 0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  logoutModalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E7EFE3',
    shadowColor: '#203B25',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 10,
  },
  logoutPlantCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#EAF3E6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  logoutPlantIllustration: {
    fontSize: 39,
  },
  logoutModalTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#294B32',
    textAlign: 'center',
  },
  logoutModalMessage: {
    fontSize: 14,
    lineHeight: 21,
    color: '#788778',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 24,
    paddingHorizontal: 5,
  },
  logoutModalActions: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  stayButton: {
    flex: 1,
    backgroundColor: '#EAF2E7',
    borderRadius: 15,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stayButtonText: {
    color: '#426B45',
    fontSize: 14,
    fontWeight: '700',
  },
  leafButton: {
    flex: 1,
    backgroundColor: '#4F8055',
    borderRadius: 15,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leafButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  // Bottom Navigation
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EDF1EA',
    paddingVertical: 13,
    paddingHorizontal: 5,
  },
  navButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navItem: {
    fontSize: 11,
    color: '#899589',
  },
  activeTab: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#4F8055',
  },
});
