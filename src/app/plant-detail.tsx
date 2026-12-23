import { Plant, usePlants } from '@/context/PlantContext';
import { router, useLocalSearchParams } from 'expo-router';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type CareStatus = 'Overdue' | 'Due Soon' | 'Upcoming' | 'Completed';

function getStatus(date: string, completed: boolean): CareStatus {
  if (completed) return 'Completed';
  if (!date) return 'Upcoming';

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

function formatDate(value: string) {
  if (!value) return 'Not set';
  const [year, month, day] = value.split('-');
  return `${day}-${month}-${year}`;
}

function statusColors(status: CareStatus) {
  switch (status) {
    case 'Overdue':
      return { backgroundColor: '#FCE5E2', color: '#C7473D' };
    case 'Due Soon':
      return { backgroundColor: '#FFF1CC', color: '#B47B16' };
    case 'Completed':
      return { backgroundColor: '#DCECF8', color: '#3475A5' };
    default:
      return { backgroundColor: '#E8EFE5', color: '#60765D' };
  }
}

function CareCard({
  icon,
  title,
  date,
  time,
  frequency,
  reminder,
  completed,
}: {
  icon: string;
  title: string;
  date: string;
  time: string;
  frequency: string;
  reminder: boolean;
  completed: boolean;
}) {
  const status = getStatus(date, completed);
  const colors = statusColors(status);

  return (
    <View style={styles.careCard}>
      <View style={styles.careHeader}>
        <View style={styles.careTitleRow}>
          <Text style={styles.careIcon}>{icon}</Text>
          <Text style={styles.careTitle}>{title}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: colors.backgroundColor }]}>
          <Text style={[styles.statusText, { color: colors.color }]}>{status}</Text>
        </View>
      </View>

      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Next date</Text>
        <Text style={styles.detailValue}>{formatDate(date)}</Text>
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Time</Text>
        <Text style={styles.detailValue}>{time || 'Not set'}</Text>
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Frequency</Text>
        <Text style={styles.detailValue}>{frequency || 'Not set'}</Text>
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Reminder</Text>
        <Text style={styles.detailValue}>{reminder ? 'On' : 'Off'}</Text>
      </View>
    </View>
  );
}

export default function PlantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { plants, loading } = usePlants();

  const plant: Plant | undefined = plants.find(item => item.id === id);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.loadingText}>Loading plant details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!plant) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.notFoundTitle}>Plant not found</Text>
          <Text style={styles.notFoundText}>
            This plant may have been deleted or is no longer available.
          </Text>
          <TouchableOpacity style={styles.primaryButton} onPress={() => router.replace('/my-plants')}>
            <Text style={styles.primaryButtonText}>Back to My Plants</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7}>
          <Text style={styles.backButton}>‹ Back to My Plants</Text>
        </TouchableOpacity>

        <View style={styles.hero}>
          {plant.photoURI ? (
            <Image source={{ uri: plant.photoURI }} style={styles.heroPhoto} resizeMode="cover" />
          ) : (
            <View style={[styles.heroPlaceholder, { backgroundColor: plant.imageColor || '#DCEEDB' }]}>
              <Text style={styles.heroEmoji}>{plant.emoji || '🪴'}</Text>
            </View>
          )}
          <Text style={styles.plantName}>{plant.name}</Text>
          <Text style={styles.plantSubtitle}>Your little green friend</Text>
        </View>

        <Text style={styles.sectionTitle}>Care Schedule</Text>

        <CareCard
          icon="💧"
          title="Watering"
          date={plant.wateringDate}
          time={plant.wateringTime}
          frequency={plant.wateringFrequency}
          reminder={plant.wateringReminder}
          completed={plant.wateringDone}
        />

        <CareCard
          icon="🌱"
          title="Fertilizing"
          date={plant.fertilizerDate}
          time={plant.fertilizerTime}
          frequency={plant.fertilizerFrequency}
          reminder={plant.fertilizerReminder}
          completed={plant.fertilizerDone}
        />

        <Text style={styles.sectionTitle}>About this plant</Text>
        <View style={styles.notesCard}>
          <Text style={styles.notesLabel}>Notes</Text>
          <Text style={styles.notesText}>
            {plant.notes?.trim() ? plant.notes : 'No notes added yet.'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push({ pathname: '/edit-plant', params: { id: plant.id } })}
          activeOpacity={0.8}
        >
          <Text style={styles.primaryButtonText}>✎ Edit Plant</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F7F0',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },
  loadingText: {
    color: '#386641',
    fontSize: 14,
  },
  notFoundTitle: {
    color: '#386641',
    fontSize: 21,
    fontWeight: 'bold',
  },
  notFoundText: {
    color: '#879183',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  backButton: {
    color: '#527D55',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 18,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 25,
  },
  heroPhoto: {
    width: '100%',
    height: 235,
    borderRadius: 20,
    backgroundColor: '#E6F0E1',
  },
  heroPlaceholder: {
    width: '100%',
    height: 235,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroEmoji: {
    fontSize: 76,
  },
  plantName: {
    color: '#263D2F',
    fontSize: 25,
    fontWeight: 'bold',
    marginTop: 16,
    textAlign: 'center',
  },
  plantSubtitle: {
    color: '#879183',
    fontSize: 12,
    marginTop: 5,
  },
  sectionTitle: {
    color: '#386641',
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 12,
    marginTop: 8,
  },
  careCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 16,
    marginBottom: 12,
  },
  careHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },
  careTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  careIcon: {
    fontSize: 19,
  },
  careTitle: {
    color: '#354B38',
    fontSize: 15,
    fontWeight: 'bold',
  },
  statusBadge: {
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderTopWidth: 1,
    borderTopColor: '#F0F2EC',
  },
  detailLabel: {
    color: '#879183',
    fontSize: 12,
  },
  detailValue: {
    color: '#405B43',
    fontSize: 12,
    fontWeight: '600',
  },
  notesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 17,
    marginBottom: 20,
  },
  notesLabel: {
    color: '#527D55',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  notesText: {
    color: '#526052',
    fontSize: 13,
    lineHeight: 20,
  },
  primaryButton: {
    backgroundColor: '#527D55',
    padding: 15,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
