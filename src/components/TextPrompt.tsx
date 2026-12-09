import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fonts, radius, shadow } from '../theme';

type Props = {
  visible: boolean;
  title: string;
  placeholder?: string;
  initialValue?: string;
  confirmLabel?: string;
  keyboardType?: 'default' | 'email-address';
  onCancel: () => void;
  onConfirm: (value: string) => void;
};

export function TextPrompt({ visible, title, placeholder, initialValue = '', confirmLabel = 'Salvar', keyboardType = 'default', onCancel, onConfirm }: Props) {
  const [value, setValue] = useState(initialValue);
  useEffect(() => {
    if (visible) setValue(initialValue);
  }, [visible, initialValue]);

  const ok = value.trim().length > 0;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <TextInput
            value={value}
            onChangeText={setValue}
            placeholder={placeholder}
            placeholderTextColor={colors.muted}
            style={styles.input}
            autoFocus
            keyboardType={keyboardType}
            autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'}
            returnKeyType="done"
            onSubmitEditing={() => ok && onConfirm(value)}
          />
          <View style={styles.row}>
            <Pressable onPress={onCancel} style={styles.btn}>
              <Text style={styles.cancel}>Cancelar</Text>
            </Pressable>
            <Pressable onPress={() => ok && onConfirm(value)} style={[styles.btn, styles.primary, !ok && { opacity: 0.5 }]}>
              <Text style={styles.primaryText}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(58,31,43,0.5)', justifyContent: 'center', padding: 24 },
  card: { ...shadow, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 22 },
  title: { fontFamily: fonts.title, fontSize: 22, color: colors.text, marginBottom: 14 },
  input: {
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  row: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 18, gap: 8 },
  btn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 },
  cancel: { fontFamily: fonts.bodyBold, color: colors.muted, fontSize: 15 },
  primary: { backgroundColor: colors.roseDeep },
  primaryText: { fontFamily: fonts.bodyBold, color: '#fff', fontSize: 15 },
});
