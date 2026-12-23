
import {
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

type AlertType = 'success' | 'error' | 'warning' | 'info';

type CustomAlertProps = {
  visible: boolean;
  type?: AlertType;
  title: string;
  message: string;
  buttonText?: string;
  onPress: () => void;
  secondaryButtonText?: string;
  onSecondaryPress?: () => void;
};

const alertConfig = {
  success: {
    emoji: '🌱',
    background: '#DCEED4',
    color: '#386641',
  },
  error: {
    emoji: '🍂',
    background: '#FCE8E6',
    color: '#B5473C',
  },
  warning: {
    emoji: '🌿',
    background: '#FFF1D6',
    color: '#A66A16',
  },
  info: {
    emoji: '🪴',
    background: '#E4EDF5',
    color: '#416B91',
  },
};

export default function CustomAlert({
  visible,
  type = 'success',
  title,
  message,
  buttonText = 'Done',
  onPress,
  secondaryButtonText,
  onSecondaryPress,
}: CustomAlertProps) {
  const config = alertConfig[type];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onPress}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: config.background },
            ]}
          >
            <Text style={styles.emoji}>{config.emoji}</Text>
          </View>

          <Text style={styles.title}>{title}</Text>

          <Text style={styles.message}>{message}</Text>

          <Pressable
            style={[
              styles.primaryButton,
              { backgroundColor: config.color },
            ]}
            onPress={onPress}
          >
            <Text style={styles.primaryButtonText}>
              {buttonText}
            </Text>
          </Pressable>

          {secondaryButtonText && onSecondaryPress && (
            <Pressable
              style={styles.secondaryButton}
              onPress={onSecondaryPress}
            >
              <Text style={styles.secondaryButtonText}>
                {secondaryButtonText}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(28, 43, 30, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 26,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  emoji: {
    fontSize: 38,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#263D2F',
    textAlign: 'center',
    marginBottom: 10,
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
    color: '#788574',
    textAlign: 'center',
    marginBottom: 24,
  },
  primaryButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  secondaryButton: {
    paddingVertical: 12,
    marginTop: 5,
  },
  secondaryButtonText: {
    color: '#788574',
    fontSize: 14,
    fontWeight: '600',
  },
});
