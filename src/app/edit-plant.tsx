
import { Plant, usePlants } from '@/context/PlantContext';
import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert, Image, Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CustomAlert from '../components/CustomAlert';

type PickerTarget =
  | 'wateringDate'
  | 'wateringTime'
  | 'fertilizerDate'
  | 'fertilizerTime';

type AlertType = 'success' | 'error' | 'warning' | 'info';

export default function EditPlantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { plants, loading, updatePlant } = usePlants();

  const plant = plants.find(item => item.id === id);

  const [formReady, setFormReady] = useState(false);

  // Custom Alert states
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertType, setAlertType] = useState<AlertType>('success');
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertNavigate, setAlertNavigate] = useState(false);

  const showCustomAlert = (
    type: AlertType,
    title: string,
    message: string,
    navigate = false
  ) => {
    setAlertType(type);
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertNavigate(navigate);
    setAlertVisible(true);
  };

  // Form states
  const [name, setName] = useState('');
  const [wateringDate, setWateringDate] = useState('');
  const [wateringTime, setWateringTime] = useState('');
  const [wateringFrequency, setWateringFrequency] =
    useState('Every 2 days');

  const [fertilizerDate, setFertilizerDate] = useState('');
  const [fertilizerTime, setFertilizerTime] = useState('');
  const [fertilizerFrequency, setFertilizerFrequency] =
    useState('Every 2 weeks');

  const [notes, setNotes] = useState('');
  const [wateringReminder, setWateringReminder] = useState(true);
  const [fertilizerReminder, setFertilizerReminder] = useState(true);
  const [photoURI, setPhotoURI] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  // Date and time picker states
  const [pickerTarget, setPickerTarget] =
    useState<PickerTarget | null>(null);
  const [pickerValue, setPickerValue] = useState(new Date());

  // Load selected plant data
  useEffect(() => {
    if (!loading && plant && !formReady) {
      setName(plant.name);
      setWateringDate(plant.wateringDate);
      setWateringTime(plant.wateringTime);
      setWateringFrequency(plant.wateringFrequency);

      setFertilizerDate(plant.fertilizerDate);
      setFertilizerTime(plant.fertilizerTime);
      setFertilizerFrequency(plant.fertilizerFrequency);

      setNotes(plant.notes);
      setWateringReminder(plant.wateringReminder);
      setFertilizerReminder(plant.fertilizerReminder);
      setPhotoURI(plant.photoURI || null);

      setFormReady(true);
    }
  }, [loading, plant, formReady]);

  // Format date to YYYY-MM-DD
  const formatISODate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  };

  // Format date to DD-MM-YYYY
  const formatDisplayDate = (value: string) => {
    if (!value) return '';

    const [year, month, day] = value.split('-');
    return `${day}-${month}-${year}`;
  };

  // Format time to 12-hour format
  const formatTime = (date: Date) => {
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const period = hours >= 12 ? 'PM' : 'AM';

    hours = hours % 12 || 12;

    return `${String(hours).padStart(2, '0')}:${minutes} ${period}`;
  };

  // Get initial date/time picker value
  const getInitialPickerValue = (target: PickerTarget) => {
    let value = new Date();

    if (target === 'wateringDate' && wateringDate) {
      const [year, month, day] = wateringDate.split('-').map(Number);
      value = new Date(year, month - 1, day);
    }

    if (target === 'fertilizerDate' && fertilizerDate) {
      const [year, month, day] = fertilizerDate.split('-').map(Number);
      value = new Date(year, month - 1, day);
    }

    const selectedTime =
      target === 'wateringTime'
        ? wateringTime
        : target === 'fertilizerTime'
          ? fertilizerTime
          : '';

    if (selectedTime) {
      const match = selectedTime.match(
        /^(\d{1,2}):(\d{2})\s?(AM|PM)$/i
      );

      if (match) {
        let hours = Number(match[1]) % 12;

        if (match[3].toUpperCase() === 'PM') {
          hours += 12;
        }

        value.setHours(hours, Number(match[2]), 0, 0);
      }
    }

    return value;
  };

  // Open date/time picker
  const openPicker = (target: PickerTarget) => {
    setPickerValue(getInitialPickerValue(target));
    setPickerTarget(target);
  };

  // Save selected picker value
  const savePickerValue = (date: Date, target: PickerTarget) => {
    if (target === 'wateringDate') {
      setWateringDate(formatISODate(date));
    } else if (target === 'fertilizerDate') {
      setFertilizerDate(formatISODate(date));
    } else if (target === 'wateringTime') {
      setWateringTime(formatTime(date));
    } else if (target === 'fertilizerTime') {
      setFertilizerTime(formatTime(date));
    }
  };

  // Handle Android date/time picker
  const handlePickerChange = (
    event: DateTimePickerEvent,
    selectedDate?: Date
  ) => {
    if (Platform.OS === 'android') {
      setPickerTarget(null);
    }

    if (event.type === 'set' && selectedDate && pickerTarget) {
      setPickerValue(selectedDate);
      savePickerValue(selectedDate, pickerTarget);
    }
  };

  const isDateTarget =
    pickerTarget === 'wateringDate' ||
    pickerTarget === 'fertilizerDate';

  // Validate date
  const isValidDate = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    return (
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    );
  };

  // Validate time
  const isValidTime = (value: string) => {
    return /^(0?[1-9]|1[0-2]):[0-5]\d\s?(AM|PM)$/i.test(value.trim());
  };

  // Keep selected photos inside the app's persistent document folder.
  const savePhotoLocally = async (uri: string) => {
    const directory = FileSystem.documentDirectory;

    if (!directory) {
      throw new Error('App storage is unavailable.');
    }

    const extension = uri.split('?')[0].split('.').pop()?.toLowerCase();
    const safeExtension = extension && extension.length <= 5 ? extension : 'jpg';
    const destination = `${directory}plant_${plant?.id || 'photo'}_${Date.now()}.${safeExtension}`;

    await FileSystem.copyAsync({ from: uri, to: destination });
    return destination;
  };

  const chooseFromGallery = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'Please allow photo library access to choose a plant photo.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.[0]?.uri) return;

      setPhotoBusy(true);
      const permanentURI = await savePhotoLocally(result.assets[0].uri);
      setPhotoURI(permanentURI);
    } catch (error) {
      console.error('Failed to choose plant photo:', error);
      Alert.alert('Photo Error', 'Could not select this photo. Please try again.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const takePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'Please allow camera access to take a plant photo.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.[0]?.uri) return;

      setPhotoBusy(true);
      const permanentURI = await savePhotoLocally(result.assets[0].uri);
      setPhotoURI(permanentURI);
    } catch (error) {
      console.error('Failed to take plant photo:', error);
      Alert.alert('Camera Error', 'Could not take this photo. Please try again.');
    } finally {
      setPhotoBusy(false);
    }
  };

    const openPhotoOptions = () => {
    if (photoBusy) return;

    const options: any[] = [
      { text: 'Take Photo', onPress: takePhoto },
      { text: 'Choose from Gallery', onPress: chooseFromGallery },
    ];

    if (photoURI) {
      options.push({
        text: 'Remove Photo',
        onPress: () => setPhotoURI(null),
      });
    }

    options.push({
      text: 'Cancel',
      style: 'cancel',
    });

    Alert.alert('Plant Photo', 'Choose an option', options);
  };

  // Save plant changes
  const handleSave = async () => {
    console.log('SAVE BUTTON PRESSED');

    if (!plant) {
      showCustomAlert(
        'error',
        'Plant Not Found',
        'Plant data could not be found.'
      );
      return;
    }

    if (!name.trim()) {
      showCustomAlert(
        'warning',
        'Missing Information',
        'Please enter your plant name.'
      );
      return;
    }

    if (!isValidDate(wateringDate) || !isValidDate(fertilizerDate)) {
      showCustomAlert(
        'warning',
        'Invalid Date',
        'Please select valid dates.'
      );
      return;
    }

    if (!isValidTime(wateringTime) || !isValidTime(fertilizerTime)) {
      showCustomAlert(
        'warning',
        'Invalid Time',
        'Please select valid times.'
      );
      return;
    }

    try {
      const changes: Partial<Plant> = {
        name: name.trim(),

        wateringDate,
        wateringTime: wateringTime.trim(),
        wateringFrequency,
        wateringReminder,
        wateringDone:
          wateringDate === plant.wateringDate
            ? plant.wateringDone
            : false,

        fertilizerDate,
        fertilizerTime: fertilizerTime.trim(),
        fertilizerFrequency,
        fertilizerReminder,
        fertilizerDone:
          fertilizerDate === plant.fertilizerDate
            ? plant.fertilizerDone
            : false,

        notes: notes.trim(),
        photoURI: photoURI || '',
      };

      await updatePlant(plant.id, changes);

      showCustomAlert(
        'success',
        'Changes Saved!',
        `${name.trim()} has been updated successfully.`,
        true
      );
    } catch (error) {
      console.error('Failed to update plant:', error);

      showCustomAlert(
        'error',
        'Update Failed',
        'Failed to update your plant. Please try again.'
      );
    }
  };

  // Render frequency options
  const renderFrequency = (
    value: string,
    onChange: (value: string) => void,
    options: string[]
  ) => (
    <View style={styles.frequencyContainer}>
      {options.map(option => (
        <TouchableOpacity
          key={option}
          style={[
            styles.frequencyOption,
            value === option && styles.frequencySelected,
          ]}
          onPress={() => onChange(option)}
        >
          <Text
            style={[
              styles.frequencyText,
              value === option && styles.frequencySelectedText,
            ]}
          >
            {option}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  // Render date/time picker field
  const renderPickerField = (
    label: string,
    value: string,
    placeholder: string,
    target: PickerTarget,
    icon: string
  ) => (
    <>
      <Text style={styles.label}>{label}</Text>

      <TouchableOpacity
        style={styles.pickerInput}
        onPress={() => openPicker(target)}
        activeOpacity={0.7}
      >
        <Text
          style={[
            styles.pickerText,
            !value && styles.placeholderText,
          ]}
        >
          {value || placeholder}
        </Text>

        <Text style={styles.pickerIcon}>{icon}</Text>
      </TouchableOpacity>
    </>
  );

  // Loading screen
  if (loading || !formReady) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.loadingText}>
            Loading plant information...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Plant not found screen
  if (!plant) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.loadingText}>Plant not found.</Text>

          <TouchableOpacity
            style={styles.backToPlantsButton}
            onPress={() => router.replace('/my-plants')}
          >
            <Text style={styles.backToPlantsText}>
              Back to My Plants
            </Text>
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
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>‹ Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Edit Plant</Text>
        <Text style={styles.subtitle}>
          Update your plant information and care schedule.
        </Text>

        <TouchableOpacity
          style={styles.photoBox}
          onPress={openPhotoOptions}
          activeOpacity={0.85}
          disabled={photoBusy}
        >
          {photoURI ? (
            <Image source={{ uri: photoURI }} style={styles.photoPreview} />
          ) : (
            <Text style={styles.photoEmoji}>{plant.emoji || '🪴'}</Text>
          )}
          <Text style={styles.photoTitle}>
            {photoBusy
              ? 'Preparing Photo...'
              : photoURI
                ? 'Change Plant Photo'
                : 'Add Plant Photo'}
          </Text>
          <Text style={styles.photoHint}>
            Tap to take a photo or choose from your gallery
          </Text>
          {photoURI ? (
            <Text style={styles.photoRemoveHint}>You can remove the photo from the options</Text>
          ) : null}
        </TouchableOpacity>

        <Text style={styles.label}>Plant Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Peace Lily"
          value={name}
          onChangeText={setName}
        />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💧 Watering Schedule</Text>

          {renderPickerField(
            'Date (DD-MM-YYYY)',
            formatDisplayDate(wateringDate),
            'Select watering date',
            'wateringDate',
            '📅'
          )}

          {renderPickerField(
            'Time',
            wateringTime,
            'Select watering time',
            'wateringTime',
            '🕒'
          )}

          <Text style={styles.label}>Repeat Frequency</Text>

          {renderFrequency(
            wateringFrequency,
            setWateringFrequency,
            ['Every day', 'Every 2 days', 'Every week']
          )}

          <View style={styles.reminderRow}>
            <Text style={styles.reminderLabel}>Watering Reminder</Text>

            <Switch
              value={wateringReminder}
              onValueChange={setWateringReminder}
              trackColor={{ false: '#D5D5D5', true: '#A6C6A2' }}
              thumbColor={wateringReminder ? '#527D55' : '#FFFFFF'}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🌱 Fertilizing Schedule</Text>

          {renderPickerField(
            'Date (DD-MM-YYYY)',
            formatDisplayDate(fertilizerDate),
            'Select fertilizing date',
            'fertilizerDate',
            '📅'
          )}

          {renderPickerField(
            'Time',
            fertilizerTime,
            'Select fertilizing time',
            'fertilizerTime',
            '🕒'
          )}

          <Text style={styles.label}>Repeat Frequency</Text>

          {renderFrequency(
            fertilizerFrequency,
            setFertilizerFrequency,
            ['Every week', 'Every 2 weeks', 'Every month']
          )}

          <View style={styles.reminderRow}>
            <Text style={styles.reminderLabel}>Fertilizing Reminder</Text>

            <Switch
              value={fertilizerReminder}
              onValueChange={setFertilizerReminder}
              trackColor={{ false: '#D5D5D5', true: '#A6C6A2' }}
              thumbColor={fertilizerReminder ? '#527D55' : '#FFFFFF'}
            />
          </View>
        </View>

        <Text style={styles.label}>Notes</Text>

        <TextInput
          style={[styles.input, styles.notesInput]}
          placeholder="Write something about your plant..."
          value={notes}
          onChangeText={setNotes}
          multiline
          textAlignVertical="top"
        />

        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          disabled={photoBusy}
          activeOpacity={0.8}
        >
          <Text style={styles.saveButtonText}>Save Changes</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Android date/time picker */}
      {Platform.OS === 'android' && pickerTarget && (
        <DateTimePicker
          value={pickerValue}
          mode={isDateTarget ? 'date' : 'time'}
          display="default"
          onChange={handlePickerChange}
        />
      )}

      {/* iOS date/time picker */}
      {Platform.OS === 'ios' && (
        <Modal
          visible={pickerTarget !== null}
          transparent
          animationType="slide"
          onRequestClose={() => setPickerTarget(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <TouchableOpacity onPress={() => setPickerTarget(null)}>
                  <Text style={styles.modalCancel}>Cancel</Text>
                </TouchableOpacity>

                <Text style={styles.modalTitle}>
                  {isDateTarget ? 'Select Date' : 'Select Time'}
                </Text>

                <TouchableOpacity onPress={() => setPickerTarget(null)}>
                  <Text style={styles.modalDone}>Done</Text>
                </TouchableOpacity>
              </View>

              {pickerTarget && (
                <DateTimePicker
                  value={pickerValue}
                  mode={isDateTarget ? 'date' : 'time'}
                  display="spinner"
                  onChange={(event, selectedDate) => {
                    if (selectedDate && pickerTarget) {
                      setPickerValue(selectedDate);
                      savePickerValue(selectedDate, pickerTarget);
                    }
                  }}
                  themeVariant="light"
                />
              )}
            </View>
          </View>
        </Modal>
      )}

      {/* PlantCare Custom Alert */}
      <CustomAlert
        visible={alertVisible}
        type={alertType}
        title={alertTitle}
        message={alertMessage}
        buttonText="Done"
        onPress={() => {
          setAlertVisible(false);

          if (alertNavigate) {
            setAlertNavigate(false);
            router.replace('/my-plants');
          }
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F7F0',
  },
  content: {
    padding: 22,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#386641',
  },
  backButton: {
    color: '#527D55',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 20,
  },
  title: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#386641',
  },
  subtitle: {
    color: '#788574',
    fontSize: 13,
    marginTop: 7,
    marginBottom: 22,
  },
  photoBox: {
    backgroundColor: '#E6F0E1',
    borderRadius: 17,
    padding: 24,
    alignItems: 'center',
    marginBottom: 22,
  },
  photoEmoji: {
    fontSize: 45,
    marginBottom: 8,
  },
  photoPreview: {
    width: '100%',
    height: 190,
    borderRadius: 13,
    resizeMode: 'cover',
    marginBottom: 12,
  },
  photoRemoveHint: {
    fontSize: 10,
    color: '#A16A5B',
    marginTop: 6,
  },
  photoTitle: {
    fontSize: 15,
    color: '#386641',
    fontWeight: 'bold',
  },
  photoHint: {
    fontSize: 11,
    color: '#788574',
    marginTop: 5,
  },
  label: {
    fontSize: 13,
    color: '#405B43',
    fontWeight: '600',
    marginBottom: 9,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE5D8',
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    color: '#333333',
  },
  pickerInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE5D8',
    borderRadius: 12,
    padding: 14,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerText: {
    fontSize: 14,
    color: '#333333',
  },
  placeholderText: {
    color: '#999999',
  },
  pickerIcon: {
    fontSize: 18,
  },
  section: {
    backgroundColor: '#FFFFFF',
    padding: 17,
    borderRadius: 17,
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 17,
    color: '#386641',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  frequencyContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 3,
  },
  frequencyOption: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#F1F3ED',
  },
  frequencySelected: {
    backgroundColor: '#527D55',
  },
  frequencyText: {
    color: '#687765',
    fontSize: 11,
  },
  frequencySelectedText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  reminderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
  },
  reminderLabel: {
    color: '#405B43',
    fontSize: 13,
    fontWeight: '600',
  },
  notesInput: {
    height: 100,
    marginTop: 3,
  },
  saveButton: {
    backgroundColor: '#527D55',
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 25,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  backToPlantsButton: {
    backgroundColor: '#527D55',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 15,
  },
  backToPlantsText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingBottom: 30,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#386641',
  },
  modalCancel: {
    color: '#777777',
    fontSize: 14,
  },
  modalDone: {
    color: '#527D55',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
