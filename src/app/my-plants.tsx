
import { Plant, usePlants, wasCareCompletedToday } from '@/context/PlantContext';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CustomAlert from '../components/CustomAlert';

type CareStatus = 'Overdue' | 'Due Soon' | 'Upcoming' | 'Completed';
type FilterType = 'All plants' | 'Needs care';
type AlertType = 'success' | 'error' | 'warning' | 'info';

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

function PlantCard({
  plant,
  onEdit,
  onDelete,
  onView,
}: {
  plant: Plant;
  onEdit: (id: string) => void;
  onDelete: (plant: Plant) => void;
  onView: (id: string) => void;
}) {
  const wateringStatus = getStatus(
    plant.wateringDate,
    wasCareCompletedToday(plant.wateringLastCompletedAt)
  );

  const fertilizerStatus = getStatus(
    plant.fertilizerDate,
    wasCareCompletedToday(plant.fertilizerLastCompletedAt)
  );

  const wateringColors = getStatusColors(wateringStatus);
  const fertilizerColors = getStatusColors(fertilizerStatus);

  return (
    <View style={styles.plantCard}>
      <TouchableOpacity
        style={[
          styles.plantImage,
          { backgroundColor: plant.imageColor || '#DCEEDB' },
        ]}
        onPress={() => onView(plant.id)}
        activeOpacity={0.85}
      >
        {plant.photoURI ? (
          <Image
            source={{ uri: plant.photoURI }}
            style={styles.plantPhoto}
            resizeMode="cover"
          />
        ) : (
          <Text style={styles.plantEmoji}>
            {plant.emoji || '🪴'}
          </Text>
        )}
      </TouchableOpacity>

      <View style={styles.plantContent}>
        <View style={styles.plantHeader}>
          <View style={styles.plantTitleContainer}>
            <Text style={styles.plantName}>{plant.name}</Text>
            <Text style={styles.plantSubtitle}>
              {plant.notes || 'Your indoor plant'}
            </Text>
          </View>
        </View>

        <View style={styles.statusRow}>
          <Text style={styles.careIcon}>💧</Text>
          <Text style={styles.careName}>Water</Text>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: wateringColors.background },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: wateringColors.text },
              ]}
            >
              {wateringStatus}
            </Text>
          </View>
        </View>

        <Text style={styles.frequency}>
          {plant.wateringFrequency || 'not set'}
        </Text>

        <View style={styles.statusRow}>
          <Text style={styles.careIcon}>🌱</Text>
          <Text style={styles.careName}>Fertilize</Text>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: fertilizerColors.background },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: fertilizerColors.text },
              ]}
            >
              {fertilizerStatus}
            </Text>
          </View>
        </View>

        <Text style={styles.frequency}>
          {plant.fertilizerFrequency || 'not set'}
        </Text>

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => onEdit(plant.id)}
            activeOpacity={0.8}
          >
            <Text style={styles.editButtonText}>✎ Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => onDelete(plant)}
            activeOpacity={0.8}
          >
            <Text style={styles.deleteButtonText}>🗑 Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export default function MyPlantsScreen() {
  const { plants, loading, deletePlant } = usePlants();

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] =
    useState<FilterType>('All plants');

  // Delete confirmation states
  const [selectedPlant, setSelectedPlant] = useState<Plant | null>(null);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Custom alert states
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertType, setAlertType] = useState<AlertType>('success');
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');

  const showCustomAlert = (
    type: AlertType,
    title: string,
    message: string
  ) => {
    setAlertType(type);
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertVisible(true);
  };

  const handleEdit = (id: string) => {
    router.push({
      pathname: '/edit-plant',
      params: { id },
    });
  };

  const handleView = (id: string) => {
    router.push({
      pathname: '/plant-detail',
      params: { id },
    });
  };

  // Open custom confirmation modal
  const handleDelete = (plant: Plant) => {
    setSelectedPlant(plant);
    setConfirmVisible(true);
  };

  // Cancel deletion
  const handleCancelDelete = () => {
    if (deleting) return;

    setConfirmVisible(false);
    setSelectedPlant(null);
  };

  // Confirm and delete plant
  const confirmDelete = async () => {
    if (!selectedPlant || deleting) return;

    const plantToDelete = selectedPlant;

    try {
      setDeleting(true);

      await deletePlant(plantToDelete.id);

      setConfirmVisible(false);
      setSelectedPlant(null);

      showCustomAlert(
        'success',
        'Plant Deleted!',
        `${plantToDelete.name} has been deleted successfully.`
      );
    } catch (error) {
      console.error('Failed to delete plant:', error);

      setConfirmVisible(false);
      setSelectedPlant(null);

      showCustomAlert(
        'error',
        'Delete Failed',
        'Failed to delete this plant. Please try again.'
      );
    } finally {
      setDeleting(false);
    }
  };

  const filteredPlants = useMemo(() => {
    return plants.filter(plant => {
      const matchesSearch = plant.name
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const wateringStatus = getStatus(
        plant.wateringDate,
        wasCareCompletedToday(plant.wateringLastCompletedAt)
      );

      const fertilizerStatus = getStatus(
        plant.fertilizerDate,
        wasCareCompletedToday(plant.fertilizerLastCompletedAt)
      );

      const needsCare =
        wateringStatus === 'Overdue' ||
        wateringStatus === 'Due Soon' ||
        fertilizerStatus === 'Overdue' ||
        fertilizerStatus === 'Due Soon';

      const matchesFilter =
        activeFilter === 'All plants' || needsCare;

      return matchesSearch && matchesFilter;
    });
  }, [plants, search, activeFilter]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.loadingText}>
            Loading your plants...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>My plants</Text>
            <Text style={styles.subtitle}>
              Your own little indoor jungle.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.addButton}
            onPress={() => router.push('/add-plant')}
            activeOpacity={0.8}
          >
            <Text style={styles.addButtonText}>+ Add</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            style={styles.searchInput}
            placeholder="Search by plant name"
            placeholderTextColor="#A0A99B"
            value={search}
            onChangeText={setSearch}
          />

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearSearch}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.filterContainer}>
          {(['All plants', 'Needs care'] as FilterType[]).map(
            filter => (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.filterButton,
                  activeFilter === filter && styles.activeFilter,
                ]}
                onPress={() => setActiveFilter(filter)}
              >
                <Text
                  style={[
                    styles.filterText,
                    activeFilter === filter &&
                      styles.activeFilterText,
                  ]}
                >
                  {filter}
                </Text>
              </TouchableOpacity>
            )
          )}
        </View>

        <View style={styles.listHeader}>
  <Text style={styles.listTitle}>Your plants</Text>

  <View style={styles.plantCountBadge}>
    <Text style={styles.plantCount}>
      {filteredPlants.length}
    </Text>
  </View>
</View>

        {filteredPlants.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>
              {plants.length === 0 ? '🪴' : '🌿'}
            </Text>

            <Text style={styles.emptyTitle}>
              {plants.length === 0
                ? 'Your garden is waiting!'
                : 'No plants found'}
            </Text>

            <Text style={styles.emptyText}>
              {plants.length === 0
                ? 'Add your first plant to get started.'
                : 'Try another search or change your filter.'}
            </Text>

            {plants.length === 0 && (
              <TouchableOpacity
                style={styles.emptyAddButton}
                onPress={() => router.push('/add-plant')}
              >
                <Text style={styles.emptyAddText}>
                  + Add your first plant
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          filteredPlants.map(plant => (
            <PlantCard
              key={plant.id}
              plant={plant}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onView={handleView}
            />
          ))
        )}
      </ScrollView>

      
      {/* Bottom navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.replace('/dashboard')}
        >
          <Text style={styles.navIcon}>⌂</Text>
          <Text style={styles.navText}>Home</Text>
        </TouchableOpacity>

        <View style={[styles.navItem, styles.activeNav]}>
          <Text style={styles.activeNavIcon}>♧</Text>
          <Text style={styles.activeNavText}>My Plants</Text>
        </View>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push('/explore')}
        >
          <Text style={styles.navIcon}>◷</Text>
          <Text style={styles.navText}>History</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push('/settings')}
        >
          <Text style={styles.navIcon}>⚙</Text>
          <Text style={styles.navText}>Settings</Text>
        </TouchableOpacity>
      </View>


      {/* Custom Delete Confirmation Modal */}
      <Modal
        visible={confirmVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCancelDelete}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.confirmCard}>
            <View style={styles.confirmIconContainer}>
              <Text style={styles.confirmIcon}>🗑️</Text>
            </View>

            <Text style={styles.confirmTitle}>
              Delete Plant?
            </Text>

            <Text style={styles.confirmMessage}>
              Are you sure you want to delete{' '}
              <Text style={styles.confirmPlantName}>
                {selectedPlant?.name || 'this plant'}
              </Text>
              ? This action cannot be undone.
            </Text>

            <View style={styles.confirmButtonRow}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={handleCancelDelete}
                disabled={deleting}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelButtonText}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.confirmDeleteButton,
                  deleting && styles.disabledButton,
                ]}
                onPress={confirmDelete}
                disabled={deleting}
                activeOpacity={0.8}
              >
                <Text style={styles.confirmDeleteText}>
                  {deleting ? 'Deleting...' : 'Delete'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Success and error CustomAlert */}
      <CustomAlert
        visible={alertVisible}
        type={alertType}
        title={alertTitle}
        message={alertMessage}
        buttonText="Done"
        onPress={() => setAlertVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F7F0',
  },
  scrollContent: {
    paddingBottom: 25,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#386641',
  },
  header: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#263D2F',
  },
  subtitle: {
    fontSize: 12,
    color: '#879183',
    marginTop: 7,
  },
  addButton: {
    backgroundColor: '#386641',
    borderRadius: 20,
    paddingHorizontal: 17,
    paddingVertical: 10,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  searchBox: {
    marginHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    paddingHorizontal: 14,
    height: 45,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchIcon: {
    fontSize: 23,
    color: '#8A9986',
    marginRight: 9,
  },
  searchInput: {
    flex: 1,
    color: '#354B38',
    fontSize: 12,
  },
  clearSearch: {
    color: '#879183',
    fontSize: 15,
    padding: 5,
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 9,
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 23,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
  },
  activeFilter: {
    backgroundColor: '#386641',
  },
  filterText: {
    color: '#748174',
    fontSize: 12,
    fontWeight: '600',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  listHeader: {
    marginHorizontal: 22,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
    plantCountBadge: {
    backgroundColor: '#E8F0E6',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    minWidth: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plantCount: {
    color: '#386641',
    fontSize: 14,
    fontWeight: 'bold',
  },
  listTitle: {
    color: '#354B38',
    fontSize: 16,
    fontWeight: 'bold',
  },
  plantCard: {
    marginHorizontal: 18,
    marginBottom: 13,
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 12,
    flexDirection: 'row',
    gap: 11,
  },
  plantImage: {
    width: 65,
    height: 76,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  plantEmoji: {
    fontSize: 34,
  },
  plantPhoto: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  plantContent: {
    flex: 1,
  },
  plantHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  plantTitleContainer: {
    flex: 1,
  },
  plantName: {
    color: '#354B38',
    fontSize: 14,
    fontWeight: 'bold',
  },
  plantSubtitle: {
    color: '#8A9686',
    fontSize: 10,
    marginTop: 3,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
    gap: 5,
  },
  careIcon: {
    fontSize: 11,
  },
  careName: {
    color: '#526B50',
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  statusBadge: {
    borderRadius: 7,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 9,
    fontWeight: 'bold',
  },
  frequency: {
    color: '#899386',
    fontSize: 10,
    marginLeft: 21,
    marginTop: 3,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  editButton: {
    flex: 1,
    backgroundColor: '#E8EFE5',
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  editButtonText: {
    color: '#386641',
    fontSize: 11,
    fontWeight: 'bold',
  },
  deleteButton: {
    flex: 1,
    backgroundColor: '#FCE5E2',
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: '#C7473D',
    fontSize: 11,
    fontWeight: 'bold',
  },
  emptyCard: {
    marginHorizontal: 18,
    backgroundColor: '#FFFFFF',
    padding: 25,
    borderRadius: 17,
    alignItems: 'center',
  },
  emptyEmoji: {
    fontSize: 35,
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#386641',
  },
  emptyText: {
    fontSize: 11,
    color: '#879183',
    textAlign: 'center',
    marginTop: 6,
  },
  emptyAddButton: {
    backgroundColor: '#386641',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 15,
  },
  emptyAddText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingTop: 9,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: '#EAEDE5',
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  navIcon: {
    fontSize: 19,
    color: '#879183',
  },
  navText: {
    fontSize: 9,
    color: '#879183',
    marginTop: 3,
  },
  activeNav: {
    backgroundColor: '#E8EFE5',
    borderRadius: 12,
    marginHorizontal: 5,
    paddingVertical: 7,
  },
  activeNavIcon: {
    fontSize: 19,
    color: '#386641',
  },
  activeNavText: {
    fontSize: 9,
    color: '#386641',
    fontWeight: 'bold',
    marginTop: 3,
  },

  // Delete confirmation modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 25,
  },
  confirmCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 30,
    paddingBottom: 25,
    alignItems: 'center',
  },
  confirmIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FCE5E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 22,
  },
  confirmIcon: {
    fontSize: 42,
  },
  confirmTitle: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#263D2F',
    textAlign: 'center',
  },
  confirmMessage: {
    color: '#879183',
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 25,
  },
  confirmPlantName: {
    color: '#354B38',
    fontWeight: 'bold',
  },
  confirmButtonRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#E8EFE5',
    paddingVertical: 15,
    borderRadius: 13,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#386641',
    fontSize: 15,
    fontWeight: 'bold',
  },
  confirmDeleteButton: {
    flex: 1,
    backgroundColor: '#C7473D',
    paddingVertical: 15,
    borderRadius: 13,
    alignItems: 'center',
  },
  confirmDeleteText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.6,
  },
});
