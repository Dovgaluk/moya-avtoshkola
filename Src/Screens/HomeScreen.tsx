import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Stat from '../Components/Stat';
import { AppData } from '../types';

export default function HomeScreen({ data }: { data: AppData }) {
  const active = data.students.filter((student) => !student.archived);
  const income = data.payments.reduce((total, payment) => total + payment.amount, 0);
  const costs = data.expenses.reduce((total, expense) => total + expense.amount, 0);

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Моя автошкола</Text>
      <Text style={styles.sub}>Главная панель</Text>
      <View style={styles.grid}>
        <Stat label="Активные ученики" value={active.length} />
        <Stat label="Получено оплат" value={`${income} ₽`} />
        <Stat label="Расходы" value={`${costs} ₽`} />
        <Stat label="Остаток" value={`${income - costs} ₽`} />
      </View>
      <Text style={styles.note}>
        Данные пока сохраняются на этом устройстве. Облачная синхронизация подключается после проверки базы Supabase.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 18, gap: 12 },
  title: { fontSize: 28, fontWeight: '800', color: '#172554' },
  sub: { color: '#64748b', marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  note: { marginTop: 10, color: '#64748b', lineHeight: 20 },
});
