
import { CareHistoryItem, usePlants } from '@/context/PlantContext';
import { router } from 'expo-router';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

function formatDate(timestamp: number) {
  const date = new Date(timestamp);

  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime(timestamp: number) {
  const date = new Date(timestamp);

  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function HistoryCard({ item }: { item: CareHistoryItem }) {
  const isWatering = item.type === 'watering';

  return (
    <View style={styles.historyCard}>
      <View
        style={[
          styles.historyIcon,
          {
            backgroundColor: isWatering ? '#E3F2FD' : '#FFF3D6',
          },
        ]}
      >
        <Text style={styles.iconText}>
          {isWatering ? '💧' : '🧪'}
        </Text>
      </View>

      <View style={styles.historyInfo}>
        <Text style={styles.plantName}>
          {item.plantEmoji} {item.plantName}
        </Text>

        <Text style={styles.activityName}>
          {isWatering ? 'Watering completed' : 'Fertilizing completed'}
        </Text>

        <Text style={styles.activityDate}>
          {formatDate(item.completedAt)} • {formatTime(item.completedAt)}
        </Text>
      </View>

      <View style={styles.completedBadge}>
        <Text style={styles.completedText}>Done</Text>
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const { history, loading } = usePlants();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.replace('/dashboard')}
            style={styles.backButton}
          >
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>

          <View>
            <Text style={styles.headerTitle}>Care History</Text>
            <Text style={styles.headerSubtitle}>
              Your plant care activities 🌱
            </Text>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Activities</Text>
          <Text style={styles.summaryNumber}>{history.length}</Text>
          <Text style={styles.summaryDescription}>
            Plant care activities completed
          </Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Activities</Text>
          <Text style={styles.sectionCount}>
            {history.length} activities
          </Text>
        </View>

        {loading ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Loading history...</Text>
          </View>
        ) : history.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>🌱</Text>
            <Text style={styles.emptyTitle}>No History Yet</Text>
            <Text style={styles.emptyDescription}>
              Your completed watering and fertilizing activities
              will appear here.
            </Text>
          </View>
        ) : (
          history.map((item) => (
            <HistoryCard key={item.id} item={item} />
          ))
        )}
      </ScrollView>

      
      {/* Bottom navigation */}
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

        <View style={styles.navButton}>
          <Text style={styles.activeTab}>▤ History</Text>
        </View>

        <TouchableOpacity
          style={styles.navButton}
          onPress={() => router.push('/settings')}
          activeOpacity={0.7}
        >
          <Text style={styles.navItem}>⚙ Settings</Text>
        </TouchableOpacity>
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
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 24,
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
  summaryCard: {
    backgroundColor: '#4F8055',
    borderRadius: 20,
    padding: 22,
    marginBottom: 28,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#E5F1E4',
  },
  summaryNumber: {
    fontSize: 38,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 6,
  },
  summaryDescription: {
    fontSize: 13,
    color: '#E5F1E4',
    marginTop: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#294B32',
  },
  sectionCount: {
    fontSize: 12,
    color: '#899589',
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EDF1EA',
  },
  historyIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconText: {
    fontSize: 22,
  },
  historyInfo: {
    flex: 1,
  },
  plantName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#354D38',
  },
  activityName: {
    fontSize: 12,
    color: '#627464',
    marginTop: 4,
  },
  activityDate: {
    fontSize: 11,
    color: '#A0A99F',
    marginTop: 5,
  },
  completedBadge: {
    backgroundColor: '#E5F3E5',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
  },
  completedText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#4F8055',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 25,
    paddingVertical: 45,
  },
  emptyEmoji: {
    fontSize: 45,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#35583A',
  },
  emptyText: {
    fontSize: 14,
    color: '#879487',
  },
  emptyDescription: {
    fontSize: 13,
    color: '#929D91',
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },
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
