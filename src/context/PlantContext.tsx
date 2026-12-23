
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

import { db } from '@/config/firebaseConfig';
import { useAuth } from '@/context/AuthContext';

import {
  cancelCareNotification,
  scheduleCareNotification,
} from '@/constants/notifications';

export type Plant = {
  id: string;
  name: string;
  emoji: string;
  imageColor: string;
  photoURI?: string;

  wateringDate: string;
  wateringTime: string;
  wateringFrequency: string;
  wateringReminder: boolean;
  wateringNotificationId?: string;
  wateringDone: boolean;
  wateringLastCompletedAt?: number;

  fertilizerDate: string;
  fertilizerTime: string;
  fertilizerFrequency: string;
  fertilizerReminder: boolean;
  fertilizerNotificationId?: string;
  fertilizerDone: boolean;
  fertilizerLastCompletedAt?: number;

  notes: string;
};

export type CareHistoryItem = {
  id: string;
  plantId: string;
  plantName: string;
  plantEmoji: string;
  type: 'watering' | 'fertilizer';
  completedAt: number;
};

type PlantContextType = {
  plants: Plant[];
  history: CareHistoryItem[];
  addPlant: (plant: Plant) => Promise<void>;
  updatePlant: (
    id: string,
    updatedPlant: Partial<Plant>
  ) => Promise<void>;
  deletePlant: (id: string) => Promise<void>;
  markCareDone: (
    id: string,
    type: 'watering' | 'fertilizer'
  ) => Promise<void>;
  loading: boolean;
};

const PlantContext = createContext<PlantContextType | undefined>(
  undefined
);

// Calculate the next care date
function getNextCareDate(
  currentDate: string,
  frequency: string,
  type: 'watering' | 'fertilizer'
): string {
  const date = new Date(`${currentDate}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid care date.');
  }

  const frequencyText = frequency.toLowerCase();

  if (frequencyText.includes('2 days')) {
    date.setDate(date.getDate() + 2);
  } else if (frequencyText.includes('day')) {
    date.setDate(date.getDate() + 1);
  } else if (frequencyText.includes('2 weeks')) {
    date.setDate(date.getDate() + 14);
  } else if (frequencyText.includes('week')) {
    date.setDate(date.getDate() + 7);
  } else if (frequencyText.includes('month')) {
    const originalDay = date.getDate();
    const targetMonth = date.getMonth() + 1;
    const targetYear =
      date.getFullYear() + Math.floor(targetMonth / 12);
    const normalizedMonth = targetMonth % 12;

    const lastDay = new Date(
      targetYear,
      normalizedMonth + 1,
      0
    ).getDate();

    date.setDate(1);
    date.setFullYear(targetYear);
    date.setMonth(normalizedMonth);
    date.setDate(Math.min(originalDay, lastDay));
  } else {
    date.setDate(
      date.getDate() + (type === 'watering' ? 2 : 7)
    );
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// Check whether a care task was completed today
export function wasCareCompletedToday(
  completedAt?: number
): boolean {
  if (!completedAt) return false;

  const completedDate = new Date(completedAt);
  const today = new Date();

  return (
    completedDate.getFullYear() === today.getFullYear() &&
    completedDate.getMonth() === today.getMonth() &&
    completedDate.getDate() === today.getDate()
  );
}

export function PlantProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user, loading: authLoading } = useAuth();

  const [plants, setPlants] = useState<Plant[]>([]);
  const [history, setHistory] = useState<CareHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Listen to Firestore
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setPlants([]);
      setHistory([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const plantsRef = collection(
      db,
      'users',
      user.uid,
      'plants'
    );

    const historyRef = collection(
      db,
      'users',
      user.uid,
      'history'
    );

    const unsubscribePlants = onSnapshot(
      plantsRef,
      (snapshot) => {
        const plantList = snapshot.docs.map((document) => ({
          ...document.data(),
          id: document.id,
        })) as Plant[];

        setPlants(plantList);
        setLoading(false);
      },
      (error) => {
        console.error('Failed to load plants:', error);
        setLoading(false);
      }
    );

    const unsubscribeHistory = onSnapshot(
      historyRef,
      (snapshot) => {
        const historyList = snapshot.docs.map((document) => ({
          ...document.data(),
          id: document.id,
        })) as CareHistoryItem[];

        historyList.sort(
          (a, b) => b.completedAt - a.completedAt
        );

        setHistory(historyList);
      },
      (error) => {
        console.error('Failed to load history:', error);
      }
    );

    return () => {
      unsubscribePlants();
      unsubscribeHistory();
    };
  }, [user, authLoading]);

  // Schedule notifications for a plant
  const schedulePlantNotifications = async (plant: Plant) => {
    let wateringNotificationId: string | undefined;
    let fertilizerNotificationId: string | undefined;

    if (plant.wateringReminder) {
      wateringNotificationId = await scheduleCareNotification(
        plant.name,
        'watering',
        plant.wateringDate,
        plant.wateringTime
      );
    }

    if (plant.fertilizerReminder) {
      fertilizerNotificationId = await scheduleCareNotification(
        plant.name,
        'fertilizer',
        plant.fertilizerDate,
        plant.fertilizerTime
      );
    }

    return {
      wateringNotificationId,
      fertilizerNotificationId,
    };
  };

  // Add plant
  const addPlant = async (plant: Plant) => {
    if (!user) {
      throw new Error('User is not logged in.');
    }

    const notificationIds = await schedulePlantNotifications(plant);

    const newPlant = {
      ...plant,
      ...notificationIds,
      wateringLastCompletedAt: plant.wateringLastCompletedAt ?? null,
      fertilizerLastCompletedAt: plant.fertilizerLastCompletedAt ?? null,
    };

    await setDoc(
      doc(db, 'users', user.uid, 'plants', plant.id),
      newPlant
    );
  };

  // Update plant and reschedule notifications
  const updatePlant = async (
    id: string,
    updatedPlant: Partial<Plant>
  ) => {
    if (!user) {
      throw new Error('User is not logged in.');
    }

    const existingPlant = plants.find((item) => item.id === id);

    if (!existingPlant) {
      throw new Error('Plant not found.');
    }

    await cancelCareNotification(
      existingPlant.wateringNotificationId
    );

    await cancelCareNotification(
      existingPlant.fertilizerNotificationId
    );

    const mergedPlant: Plant = {
      ...existingPlant,
      ...updatedPlant,
    };

    const notificationIds =
      await schedulePlantNotifications(mergedPlant);

    await updateDoc(
      doc(db, 'users', user.uid, 'plants', id),
      {
        ...updatedPlant,
        ...notificationIds,
      }
    );
  };

  // Delete plant and its notifications
  const deletePlant = async (id: string) => {
    if (!user) {
      throw new Error('User is not logged in.');
    }

    const plant = plants.find((item) => item.id === id);

    if (plant) {
      await cancelCareNotification(
        plant.wateringNotificationId
      );

      await cancelCareNotification(
        plant.fertilizerNotificationId
      );
    }

    await deleteDoc(
      doc(db, 'users', user.uid, 'plants', id)
    );
  };

  // Mark watering or fertilizing as done
  const markCareDone = async (
    id: string,
    type: 'watering' | 'fertilizer'
  ) => {
    if (!user) {
      throw new Error('User is not logged in.');
    }

    const plant = plants.find((item) => item.id === id);

    if (!plant) {
      throw new Error('Plant not found.');
    }

    const isWatering = type === 'watering';

    const lastCompletedAt = isWatering
      ? plant.wateringLastCompletedAt
      : plant.fertilizerLastCompletedAt;

    // Prevent accidental duplicate completion on the same day
    if (wasCareCompletedToday(lastCompletedAt)) {
      return;
    }

    const currentDate = isWatering
      ? plant.wateringDate
      : plant.fertilizerDate;

    const frequency = isWatering
      ? plant.wateringFrequency
      : plant.fertilizerFrequency;

    const nextDate = getNextCareDate(
      currentDate,
      frequency,
      type
    );

    const completedAt = Date.now();

    const oldNotificationId = isWatering
      ? plant.wateringNotificationId
      : plant.fertilizerNotificationId;

    await cancelCareNotification(oldNotificationId);

    const nextNotificationId = isWatering
      ? plant.wateringReminder
        ? await scheduleCareNotification(
            plant.name,
            'watering',
            nextDate,
            plant.wateringTime
          )
        : undefined
      : plant.fertilizerReminder
        ? await scheduleCareNotification(
            plant.name,
            'fertilizer',
            nextDate,
            plant.fertilizerTime
          )
        : undefined;

    const historyDocument = doc(
      collection(db, 'users', user.uid, 'history')
    );

    const plantDocument = doc(
      db,
      'users',
      user.uid,
      'plants',
      id
    );

    const batch = writeBatch(db);

    batch.update(
      plantDocument,
      isWatering
        ? {
            wateringDate: nextDate,
            wateringDone: false,
            wateringLastCompletedAt: completedAt,
            wateringNotificationId: nextNotificationId ?? null,
          }
        : {
            fertilizerDate: nextDate,
            fertilizerDone: false,
            fertilizerLastCompletedAt: completedAt,
            fertilizerNotificationId: nextNotificationId ?? null,
          }
    );

    batch.set(historyDocument, {
      id: historyDocument.id,
      plantId: plant.id,
      plantName: plant.name,
      plantEmoji: plant.emoji,
      type,
      completedAt,
    });

    await batch.commit();
  };

  return (
    <PlantContext.Provider
      value={{
        plants,
        history,
        addPlant,
        updatePlant,
        deletePlant,
        markCareDone,
        loading,
      }}
    >
      {children}
    </PlantContext.Provider>
  );
}

export function usePlants() {
  const context = useContext(PlantContext);

  if (!context) {
    throw new Error(
      'usePlants must be used inside PlantProvider'
    );
  }

  return context;
}
