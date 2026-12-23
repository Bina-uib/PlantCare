import { Plant, usePlants, wasCareCompletedToday } from '@/context/PlantContext';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type CareTask = {
  id: string;
  plantId: string;
  plantName: string;
  emoji: string;
  photoURI?: string;
  type: 'watering' | 'fertilizer';
  label: string;
  date: string;
  time: string;
  completed: boolean;
};

type CareStatus = 'Overdue' | 'Due Soon' | 'Upcoming' | 'Completed';

function getStatus(date: string, completed: boolean): CareStatus {
  if (completed) return 'Completed';

  const [year, month, day] = date.split('-').map(Number);
  const dueDate = new Date(year, month - 1, day);
  const today = new Date();

  today.setHours(0, 0, 0, 0);
  dueDate.setHours(0, 0, 0, 0);

  const difference = Math.round(
    (dueDate.getTime() - today.getTime()) / 86400000
  );

  if (difference < 0) return 'Overdue';
  if (difference <= 2) return 'Due Soon';

  return 'Upcoming';
}

function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);

  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getStatusColors(status: CareStatus) {
  switch (status) {
    case 'Overdue':
      return { background: '#FCE5E2', text: '#C7473D' };
    case 'Due Soon':
      return { background: '#FFF1CC', text: '#B47B16' };
    case 'Completed':
      return { background: '#DCECF8', text: '#3475A5' };
    default:
      return { background: '#E8EFE5', text: '#60765D' };
  }
}

// Loading screen with animated cat GIF and progress bar
function LoadingScreen() {
  const progressAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progressAnimation, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(progressAnimation, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    loop.start();

    return () => loop.stop();
  }, [progressAnimation]);

  const progressMovement = progressAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [-110, 150],
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.loadingContainer}>
        <View style={styles.loadingBrand}>
          <Text style={styles.loadingBrandIcon}>🌿</Text>
          <Text style={styles.loadingBrandText}>PLANT CARE</Text>
        </View>

        <View style={styles.loadingGifContainer}>
          <Image
  source={require('../../assets/images/plantcare-loading.gif')}
  style={styles.loadingGif}
  contentFit="contain"
  autoplay
  cachePolicy="none"
/>
        </View>

        <Text style={styles.loadingTitle}>
          Loading your plants...
        </Text>

        <Text style={styles.loadingText}>
          Our little helpers are preparing your garden!
        </Text>

        <View style={styles.loadingTrack}>
          <Animated.View
            style={[
              styles.loadingProgress,
              {
                transform: [{ translateX: progressMovement }],
              },
            ]}
          />
        </View>

        <Text style={styles.loadingHint}>
          Growing with care, one day at a time 💚
        </Text>
      </View>
    </SafeAreaView>
  );
}

export default function DashboardScreen() {
  const { plants, markCareDone, loading } = usePlants();

  const tasks: CareTask[] = plants.flatMap((plant: Plant) => [
    {
      id: `${plant.id}-watering`,
      plantId: plant.id,
      plantName: plant.name,
      emoji: plant.emoji,
      photoURI: plant.photoURI,
      type: 'watering' as const,
      label: 'Watering',
      date: plant.wateringDate,
      time: plant.wateringTime,
      completed: wasCareCompletedToday(plant.wateringLastCompletedAt),
    },
    {
      id: `${plant.id}-fertilizer`,
      plantId: plant.id,
      plantName: plant.name,
      emoji: plant.emoji,
      type: 'fertilizer' as const,
      label: 'Fertilizing',
      date: plant.fertilizerDate,
      time: plant.fertilizerTime,
      completed: wasCareCompletedToday(plant.fertilizerLastCompletedAt),
    },
  ]);

  const priorityTasks = tasks
    .map(task => ({
      ...task,
      status: getStatus(task.date, task.completed),
    }))
    .filter(
      task => task.status === 'Overdue' || task.status === 'Due Soon'
    )
    .sort((a, b) => {
      if (a.status === 'Overdue' && b.status !== 'Overdue') return -1;
      if (a.status !== 'Overdue' && b.status === 'Overdue') return 1;
      return a.date.localeCompare(b.date);
    });

  const needsCare = plants.filter(plant => {
    const wateringStatus = getStatus(
      plant.wateringDate,
      wasCareCompletedToday(plant.wateringLastCompletedAt)
    );

    const fertilizerStatus = getStatus(
      plant.fertilizerDate,
      wasCareCompletedToday(plant.fertilizerLastCompletedAt)
    );

    return (
      wateringStatus === 'Overdue' ||
      wateringStatus === 'Due Soon' ||
      fertilizerStatus === 'Overdue' ||
      fertilizerStatus === 'Due Soon'
    );
  }).length;

  const completedCount = tasks.filter(task => task.completed).length;

  const markDone = async (
  plantId: string,
  type: 'watering' | 'fertilizer'
) => {
  try {
    await markCareDone(plantId, type);
  } catch (error) {
    console.error('Failed to save care history:', error);
  }
};

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good morning! ☀️</Text>
            <Text style={styles.subtitle}>
              Let's take care of your plants.
            </Text>
          </View>
          <Text style={styles.avatar}>🌿</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Overview</Text>

          <View style={styles.summaryContainer}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryEmoji}>🪴</Text>
              <Text style={styles.summaryNumber}>{plants.length}</Text>
              <Text style={styles.summaryLabel}>Total Plants</Text>
            </View>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryEmoji}>💧</Text>
              <Text style={styles.summaryNumber}>{needsCare}</Text>
              <Text style={styles.summaryLabel}>Needs Care</Text>
            </View>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryEmoji}>✓</Text>
              <Text style={styles.summaryNumber}>{completedCount}</Text>
              <Text style={styles.summaryLabel}>Completed</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Priority Plants</Text>
            <Text style={styles.smallText}>Needs attention</Text>
          </View>

          {priorityTasks.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>🌿</Text>
              <Text style={styles.emptyTitle}>
                All plants are looking good!
              </Text>
              <Text style={styles.emptyText}>
                No care tasks need your attention right now.
              </Text>
            </View>
          ) : (
            priorityTasks.map(task => {
              const colors = getStatusColors(task.status);

              return (
                <View
                  key={task.id}
                  style={[
                    styles.priorityCard,
                    { backgroundColor: colors.background },
                  ]}
                >
                  {task.photoURI ? (
  <Image
    source={{ uri: task.photoURI }}
    style={styles.priorityPhoto}
    contentFit="cover"
  />
) : (
  <Text style={styles.priorityEmoji}>
    {task.type === 'watering' ? '💧' : '🌱'}
  </Text>
)}

                  <View style={styles.taskInfo}>
                    <Text style={styles.plantName}>{task.plantName}</Text>
                    <Text style={styles.plantDescription}>
                      {task.label} · {formatDate(task.date)}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: '#FFFFFF' },
                    ]}
                  >
                    <Text style={[styles.badgeText, { color: colors.text }]}>
                      {task.status}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>My Plants</Text>

            <TouchableOpacity onPress={() => router.push('/my-plants')}>
              <Text style={styles.smallText}>See all</Text>
            </TouchableOpacity>
          </View>

          {plants.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>🪴</Text>
              <Text style={styles.emptyTitle}>No plants yet</Text>
              <Text style={styles.emptyText}>
                Add your first plant to start your garden.
              </Text>
            </View>
          ) : (
            plants.map(plant => {
              const wateringCompleted = wasCareCompletedToday(
                plant.wateringLastCompletedAt
              );
              const fertilizerCompleted = wasCareCompletedToday(
                plant.fertilizerLastCompletedAt
              );

              const wateringStatus = getStatus(
                plant.wateringDate,
                wateringCompleted
              );

              const fertilizerStatus = getStatus(
                plant.fertilizerDate,
                fertilizerCompleted
              );

              const wateringColors = getStatusColors(wateringStatus);
              const fertilizerColors = getStatusColors(fertilizerStatus);

              return (
                <View style={styles.plantCard} key={plant.id}>
                  <View
                    style={[
                      styles.plantImage,
                      { backgroundColor: plant.imageColor || '#DCEEDB' },
                    ]}
                  >
                    {plant.photoURI ? (
  <Image
    source={{ uri: plant.photoURI }}
    style={styles.plantPhoto}
    contentFit="cover"
  />
) : (
  <Text style={styles.plantEmoji}>
    {plant.emoji || '🪴'}
  </Text>
)}
                  </View>

                  <View style={styles.plantInfo}>
                    <Text style={styles.plantName}>{plant.name}</Text>

                    <View style={styles.careRow}>
                      <Text style={styles.careLabel}>💧 Watering</Text>
                      <View
                        style={[
                          styles.badge,
                          { backgroundColor: wateringColors.background },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgeText,
                            { color: wateringColors.text },
                          ]}
                        >
                          {wateringStatus}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.plantDescription}>
                      {formatDate(plant.wateringDate)} · {plant.wateringTime}
                    </Text>

                    {!wateringCompleted && (
                      <TouchableOpacity
                        style={styles.doneButton}
                        onPress={() => markDone(plant.id, 'watering')}
                      >
                        <Text style={styles.doneButtonText}>
                          ✓ Mark Watering Done
                        </Text>
                      </TouchableOpacity>
                    )}

                    <View style={[styles.careRow, { marginTop: 9 }]}>
                      <Text style={styles.careLabel}>🌱 Fertilizing</Text>
                      <View
                        style={[
                          styles.badge,
                          { backgroundColor: fertilizerColors.background },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgeText,
                            { color: fertilizerColors.text },
                          ]}
                        >
                          {fertilizerStatus}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.plantDescription}>
                      {formatDate(plant.fertilizerDate)} · {plant.fertilizerTime}
                    </Text>

                    {!fertilizerCompleted && (
                      <TouchableOpacity
                        style={styles.doneButton}
                        onPress={() => markDone(plant.id, 'fertilizer')}
                      >
                        <Text style={styles.doneButtonText}>
                          ✓ Mark Fertilizing Done
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/add-plant')}
          activeOpacity={0.8}
        >
          <Text style={styles.addButtonText}>+ Add New Plant</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navButton}
          onPress={() => router.replace('/dashboard')}
        >
          <Text style={styles.activeTab}>⌂  Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navButton}
          onPress={() => router.push('/my-plants')}
        >
          <Text style={styles.navItem}>🪴  My Plants</Text>
        </TouchableOpacity>

<TouchableOpacity
  style={styles.navButton}
  onPress={() => router.push('/explore')}
>
  <Text style={styles.navItem}>▤ History</Text>
</TouchableOpacity>

<TouchableOpacity
  style={styles.navButton}
  onPress={() => router.push('/settings')}
>
  <Text style={styles.navItem}>⚙ Settings</Text>
</TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F7F0',
  },
  scrollContent: {
    paddingBottom: 20,
  },

  // Loading screen
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F7F0',
    paddingHorizontal: 25,
  },
  loadingBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F0E5',
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 30,
    marginBottom: 45,
  },
  loadingBrandIcon: {
    fontSize: 19,
    marginRight: 8,
  },
  loadingBrandText: {
    color: '#386641',
    fontSize: 15,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  loadingGifContainer: {
    width: '100%',
    height: 190,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  loadingGif: {
    width: '100%',
    height: '100%',
  },
  loadingTitle: {
    color: '#386641',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  loadingText: {
    color: '#879183',
    fontSize: 13,
    marginBottom: 28,
    textAlign: 'center',
  },
  loadingTrack: {
    width: 250,
    height: 10,
    backgroundColor: '#DCE8D8',
    borderRadius: 10,
    overflow: 'hidden',
  },
  loadingProgress: {
    width: 110,
    height: '100%',
    backgroundColor: '#386641',
    borderRadius: 10,
  },
  loadingHint: {
    color: '#9AA493',
    fontSize: 11,
    marginTop: 17,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 22,
    paddingTop: 18,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#386641',
  },
  subtitle: {
    fontSize: 13,
    color: '#788574',
    marginTop: 5,
  },
  avatar: {
    fontSize: 32,
    backgroundColor: '#E6F0E1',
    borderRadius: 30,
    padding: 10,
  },
  section: {
    marginBottom: 22,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#386641',
    marginBottom: 14,
    marginLeft: 20,
  },
  summaryContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 10,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
  },
  summaryEmoji: {
    fontSize: 22,
  },
  summaryNumber: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#386641',
    marginTop: 7,
  },
  summaryLabel: {
    fontSize: 10,
    color: '#788574',
    textAlign: 'center',
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  smallText: {
    color: '#7C9278',
    fontSize: 12,
    marginBottom: 14,
  },
  priorityCard: {
    marginHorizontal: 18,
    marginBottom: 10,
    padding: 14,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  priorityPhoto: {
    width: 54,
    height: 54,
    borderRadius: 12,
  },
  priorityEmoji: {
    fontSize: 25,
  },
  taskInfo: {
    flex: 1,
  },
  badge: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  emptyCard: {
    marginHorizontal: 18,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
  },
  emptyEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  emptyTitle: {
    color: '#386641',
    fontWeight: 'bold',
    fontSize: 15,
  },
  emptyText: {
    color: '#788574',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
  },
  plantCard: {
    marginHorizontal: 18,
    marginBottom: 13,
    padding: 13,
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    flexDirection: 'row',
    gap: 12,
  },
  plantImage: {
    width: 70,
    height: 85,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  plantPhoto: {
    width: 70,
    height: 85,
    borderRadius: 13,
  },
  plantEmoji: {
    fontSize: 36,
  },
  plantInfo: {
    flex: 1,
    gap: 6,
  },
  plantName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#386641',
  },
  plantDescription: {
    fontSize: 11,
    color: '#788574',
  },
  careRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  careLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#526B50',
  },
  doneButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#E5F0E3',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 2,
  },
  doneButtonText: {
    color: '#386641',
    fontWeight: 'bold',
    fontSize: 10,
  },
  addButton: {
    marginHorizontal: 18,
    marginTop: 5,
    marginBottom: 20,
    backgroundColor: '#527D55',
    padding: 15,
    borderRadius: 14,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: '#EAEDE5',
  },
  navButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTab: {
    color: '#386641',
    fontWeight: 'bold',
    fontSize: 11,
  },
  navItem: {
    color: '#8A9486',
    fontSize: 11,
  },
});
