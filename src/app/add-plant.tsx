import { Plant, usePlants } from '@/context/PlantContext';
import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Image, Modal,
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

export default function AddPlantScreen() {
  const { addPlant } = usePlants();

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
  const [photoURI, setPhotoURI] = useState<string | undefined>(undefined);
  const [photoOptionsVisible, setPhotoOptionsVisible] = useState(false);
  const [wateringReminder, setWateringReminder] = useState(true);
  const [fertilizerReminder, setFertilizerReminder] = useState(true);

  const [pickerTarget, setPickerTarget] =
    useState<PickerTarget | null>(null);
  const [pickerValue, setPickerValue] = useState(new Date());

  const [alertVisible, setAlertVisible] = useState(false);
  const [alertType, setAlertType] = useState<AlertType>('success');
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertNavigate, setAlertNavigate] = useState(false);

  const [saving, setSaving] = useState(false);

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

  // Save selected photo in the app's local documents folder.
  const savePhotoLocally = async (uri: string) => {
    const directory = `${FileSystem.documentDirectory}plant-photos/`;

    const directoryInfo = await FileSystem.getInfoAsync(directory);

    if (!directoryInfo.exists) {
      await FileSystem.makeDirectoryAsync(directory, {
        intermediates: true,
      });
    }

    const extension = uri.split('.').pop()?.split('?')[0] || 'jpg';
    const destination = `${directory}${Date.now()}.${extension}`;

    await FileSystem.copyAsync({
      from: uri,
      to: destination,
    });

    return destination;
  };

  const choosePhoto = async (source: 'camera' | 'gallery') => {
    try {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        showCustomAlert(
          'warning',
          'Permission Needed',
          source === 'camera'
            ? 'Please allow camera access to take a plant photo.'
            : 'Please allow gallery access to choose a plant photo.'
        );
        return;
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              aspect: [4, 3],
              quality: 0.8,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              aspect: [4, 3],
              quality: 0.8,
            });

      if (result.canceled || !result.assets?.[0]?.uri) {
        return;
      }

      const permanentURI = await savePhotoLocally(
        result.assets[0].uri
      );

      setPhotoURI(permanentURI);
    } catch (error) {
      console.error('Failed to select plant photo:', error);

      showCustomAlert(
        'error',
        'Photo Error',
        'Could not select or save this photo. Please try again.'
      );
    }
  };

  const showPhotoOptions = () => {
    setPhotoOptionsVisible(true);
  };

  const formatISODate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  };

  const formatDisplayDate = (value: string) => {
    if (!value) return '';

    const [year, month, day] = value.split('-');
    return `${day}-${month}-${year}`;
  };

  const formatTime = (date: Date) => {
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const period = hours >= 12 ? 'PM' : 'AM';

    hours = hours % 12 || 12;

    return `${String(hours).padStart(2, '0')}:${minutes} ${period}`;
  };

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

    if (target === 'wateringTime' && wateringTime) {
      const match = wateringTime.match(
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

    if (target === 'fertilizerTime' && fertilizerTime) {
      const match = fertilizerTime.match(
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

  const openPicker = (target: PickerTarget) => {
    setPickerValue(getInitialPickerValue(target));
    setPickerTarget(target);
  };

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

  const isValidTime = (value: string) => {
    return /^(0?[1-9]|1[0-2]):[0-5]\d\s?(AM|PM)$/i.test(
      value.trim()
    );
  };

    // Save new plant
  const handleSave = async () => {
    if (saving) return;

    if (!name.trim()) {
      showCustomAlert(
        'warning',
        'Missing Information',
        'Please enter your plant name.'
      );
      return;
    }

    if (
      !isValidDate(wateringDate) ||
      !isValidDate(fertilizerDate)
    ) {
      showCustomAlert(
        'warning',
        'Invalid Date',
        'Please select valid dates.'
      );
      return;
    }

    if (
      !isValidTime(wateringTime) ||
      !isValidTime(fertilizerTime)
    ) {
      showCustomAlert(
        'warning',
        'Invalid Time',
        'Please select valid times.'
      );
      return;
    }

    const newPlant: Plant = {
      id: Date.now().toString(),
      name: name.trim(),
      emoji: '🪴',
      imageColor: '#DCEEDB',
      ...(photoURI ? { photoURI } : {}),

      wateringDate,
      wateringTime: wateringTime.trim(),
      wateringFrequency,
      wateringReminder,
      wateringDone: false,

      fertilizerDate,
      fertilizerTime: fertilizerTime.trim(),
      fertilizerFrequency,
      fertilizerReminder,
      fertilizerDone: false,

      notes: notes.trim(),
    };

    try {
      setSaving(true);
      await addPlant(newPlant);

      showCustomAlert(
        'success',
        'Plant Added!',
        `${name.trim()} has been added successfully.`,
        true
      );
    } catch (error) {
      console.error('Failed to add plant:', error);

      showCustomAlert(
        'error',
        'Add Plant Failed',
        'Failed to add your plant. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAlertPress = () => {
    setAlertVisible(false);

    if (alertNavigate) {
      setAlertNavigate(false);
      router.replace('/dashboard');
    }
  };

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
          activeOpacity={0.7}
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

        <Text style={styles.title}>Add New Plant</Text>
        <Text style={styles.subtitle}>
          Add your plant and create its care schedule.
        </Text>

        <TouchableOpacity
          style={styles.photoBox}
          onPress={showPhotoOptions}
          activeOpacity={0.85}
        >
          {photoURI ? (
            <Image
              source={{ uri: photoURI }}
              style={styles.photoPreview}
            />
          ) : (
            <Text style={styles.photoEmoji}>🪴</Text>
          )}

          <Text style={styles.photoTitle}>
            {photoURI ? 'Change Plant Photo' : 'Add Plant Photo'}
          </Text>

          <Text style={styles.photoHint}>
            {photoURI
              ? 'Tap to change or remove your photo'
              : 'Take a photo or choose from your gallery'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.label}>Plant Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Peace Lily"
          value={name}
          onChangeText={setName}
        />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            💧 Watering Schedule
          </Text>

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
            <Text style={styles.reminderLabel}>
              Watering Reminder
            </Text>

            <Switch
              value={wateringReminder}
              onValueChange={setWateringReminder}
              trackColor={{
                false: '#D5D5D5',
                true: '#A6C6A2',
              }}
              thumbColor={
                wateringReminder ? '#527D55' : '#FFFFFF'
              }
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            🌱 Fertilizing Schedule
          </Text>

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
            <Text style={styles.reminderLabel}>
              Fertilizing Reminder
            </Text>

            <Switch
              value={fertilizerReminder}
              onValueChange={setFertilizerReminder}
              trackColor={{
                false: '#D5D5D5',
                true: '#A6C6A2',
              }}
              thumbColor={
                fertilizerReminder ? '#527D55' : '#FFFFFF'
              }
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
          style={[
            styles.saveButton,
            saving && styles.saveButtonDisabled,
          ]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.8}
        >
          <Text style={styles.saveButtonText}>
            {saving ? 'Saving...' : 'Save Plant'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* PlantCare photo options popup */}
      <Modal
        visible={photoOptionsVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPhotoOptionsVisible(false)}
      >
        <View style={styles.photoModalOverlay}>
          <TouchableOpacity
            style={styles.photoOverlayTouchable}
            activeOpacity={1}
            onPress={() => setPhotoOptionsVisible(false)}
          />

          <View style={styles.photoModalCard}>
            <View style={styles.photoModalHandle} />

            <Text style={styles.photoModalTitle}>Plant Photo</Text>
            <Text style={styles.photoModalSubtitle}>
              Choose how you want to add a photo.
            </Text>

            <TouchableOpacity
              style={styles.photoOption}
              onPress={() => {
                setPhotoOptionsVisible(false);
                choosePhoto('gallery');
              }}
              activeOpacity={0.75}
            >
              <View style={styles.photoOptionIcon}>
                <Text style={styles.photoOptionEmoji}>🖼️</Text>
              </View>

              <View style={styles.photoOptionTextWrap}>
                <Text style={styles.photoOptionTitle}>
                  Choose from Gallery
                </Text>
                <Text style={styles.photoOptionDescription}>
                  Pick a photo saved on your phone
                </Text>
              </View>

              <Text style={styles.photoOptionArrow}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.photoOption}
              onPress={() => {
                setPhotoOptionsVisible(false);
                choosePhoto('camera');
              }}
              activeOpacity={0.75}
            >
              <View style={styles.photoOptionIcon}>
                <Text style={styles.photoOptionEmoji}>📷</Text>
              </View>

              <View style={styles.photoOptionTextWrap}>
                <Text style={styles.photoOptionTitle}>Take Photo</Text>
                <Text style={styles.photoOptionDescription}>
                  Use your camera to capture your plant
                </Text>
              </View>

              <Text style={styles.photoOptionArrow}>›</Text>
            </TouchableOpacity>

            {photoURI ? (
              <TouchableOpacity
                style={[styles.photoOption, styles.removePhotoOption]}
                onPress={() => {
                  setPhotoOptionsVisible(false);
                  setPhotoURI(undefined);
                }}
                activeOpacity={0.75}
              >
                <View style={styles.removePhotoIcon}>
                  <Text style={styles.photoOptionEmoji}>🗑️</Text>
                </View>

                <View style={styles.photoOptionTextWrap}>
                  <Text style={styles.removePhotoTitle}>
                    Remove Photo
                  </Text>
                  <Text style={styles.photoOptionDescription}>
                    Use the default plant illustration
                  </Text>
                </View>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={styles.photoCancelButton}
              onPress={() => setPhotoOptionsVisible(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.photoCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Android native date/time picker */}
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
                <TouchableOpacity
                  onPress={() => setPickerTarget(null)}
                >
                  <Text style={styles.modalCancel}>Cancel</Text>
                </TouchableOpacity>

                <Text style={styles.modalTitle}>
                  {isDateTarget ? 'Select Date' : 'Select Time'}
                </Text>

                <TouchableOpacity
                  onPress={() => setPickerTarget(null)}
                >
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
                      savePickerValue(
                        selectedDate,
                        pickerTarget
                      );
                    }
                  }}
                  themeVariant="light"
                />
              )}
            </View>
          </View>
        </Modal>
      )}

      <CustomAlert
        visible={alertVisible}
        type={alertType}
        title={alertTitle}
        message={alertMessage}
        buttonText="Done"
        onPress={handleAlertPress}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  photoOverlayTouchable: {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
},
  photoModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(28, 45, 31, 0.42)',
  },
  photoModalCard: {
    backgroundColor: '#F8F7F0',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 28,
  },
  photoModalHandle: {
    width: 42,
    height: 5,
    borderRadius: 5,
    backgroundColor: '#D5DFD0',
    alignSelf: 'center',
    marginBottom: 20,
  },
  photoModalTitle: {
    color: '#263D2F',
    fontSize: 21,
    fontWeight: 'bold',
  },
  photoModalSubtitle: {
    color: '#879183',
    fontSize: 13,
    marginTop: 6,
    marginBottom: 18,
  },
  photoOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 13,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5EBDD',
  },
  photoOptionIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: '#E8F0E6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  photoOptionEmoji: {
    fontSize: 20,
  },
  photoOptionTextWrap: {
    flex: 1,
  },
  photoOptionTitle: {
    color: '#354B38',
    fontSize: 13,
    fontWeight: 'bold',
  },
  photoOptionDescription: {
    color: '#879183',
    fontSize: 10,
    marginTop: 4,
  },
  photoOptionArrow: {
    color: '#8A9986',
    fontSize: 25,
    marginLeft: 8,
  },
  removePhotoOption: {
    borderColor: '#F1DDDA',
  },
  removePhotoIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: '#FCEBE8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  removePhotoTitle: {
    color: '#C7473D',
    fontSize: 13,
    fontWeight: 'bold',
  },
  photoCancelButton: {
    backgroundColor: '#E8EFE5',
    borderRadius: 14,
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 5,
  },
  photoCancelText: {
    color: '#386641',
    fontSize: 13,
    fontWeight: 'bold',
  },

  // Main screen
  container: {
    flex: 1,
    backgroundColor: '#F8F7F0',
  },
  content: {
    padding: 22,
    paddingBottom: 40,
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
  photoPreview: {
    width: '100%',
    height: 190,
    borderRadius: 13,
    marginBottom: 12,
    resizeMode: 'cover',
  },
  photoEmoji: {
    fontSize: 45,
    marginBottom: 8,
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
    textAlign: 'center',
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
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  // iOS date/time picker modal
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