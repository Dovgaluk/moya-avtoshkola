import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Expense, Payment } from '../types';

type Props = { payments: Payment[]; expenses: Expense[] };

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function ReportsScreen({ payments, expenses }: Props) {
  const [date, setDate] = useState(today());

  const dayPayments = useMemo(() => payments.filter((item) => item.date === date), [payments, date]);
  const dayExpenses = useMemo(() => expenses.filter((item) => item.date === date), [expenses, date]);
  const income = dayPayments.reduce((sum, item) => sum + item.amount, 0);
  const costs = dayExpenses.reduce((sum, item) => sum + item.amount, 0);
  const balance = income - costs;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Отчёты</Text>
      <Text style={styles.label}>Выберите дату (ГГГГ-ММ-ДД)</Text>
      <TextInput value={date} onChangeText={setDate} style={styles.input} placeholder="2026-12-17" />
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Оплаты за день</Text>
        <Text style={styles.income}>{income.toLocaleString('ru-RU')} ₽</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Расходы за день</Text>
        <Text style={styles.cost}>{costs.toLocaleString('ru-RU')} ₽</Text>
      </View>
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Итого за день (оплаты минус расходы)</Text>
        <Text style={styles.balance}>{balance.toLocaleString('ru-RU')} ₽</Text>
      </View>

      <Text style={styles.section}>Поступления</Text>
      {dayPayments.map((item) => (
        <View key={item.id} style={styles.line}>
          <View style={styles.lineText}>
            <Text style={styles.name}>{item.studentName}</Text>
            {!!item.note && <Text style={styles.note}>{item.note}</Text>}
          </View>
          <Text style={styles.incomeSmall}>+{item.amount.toLocaleString('ru-RU')} ₽</Text>
        </View>
      ))}
      {dayPayments.length === 0 && <Text style={styles.empty}>Оплат за эту дату нет.</Text>}

      <Text style={styles.section}>Расходы</Text>
      {dayExpenses.map((item) => (
        <View key={item.id} style={styles.line}>
          <View style={styles.lineText}>
            <Text style={styles.name}>{item.category}</Text>
            {!!item.note && <Text style={styles.note}>{item.note}</Text>}
          </View>
          <Text style={styles.costSmall}>−{item.amount.toLocaleString('ru-RU')} ₽</Text>
        </View>
      ))}
      {dayExpenses.length === 0 && <Text style={styles.empty}>Расходов за эту дату нет.</Text>}
      <Text style={styles.hint}>Отчёт показывает только записи с выбранной датой. Проверьте формат даты: год-месяц-день.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 30 },
  title: { fontSize: 25, fontWeight: '800', color: '#172554', marginBottom: 14 },
  label: { color: '#475569', fontWeight: '600', marginBottom: 6 },
  input: { backgroundColor: '#fff', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#dbeafe', color: '#0f172a' },
  card: { backgroundColor: '#fff', borderRadius: 13, padding: 15, marginTop: 12 },
  cardLabel: { color: '#64748b', fontWeight: '600' },
  income: { color: '#15803d', fontSize: 24, fontWeight: '800', marginTop: 5 },
  cost: { color: '#dc2626', fontSize: 24, fontWeight: '800', marginTop: 5 },
  balanceCard: { backgroundColor: '#dbeafe', borderRadius: 13, padding: 15, marginTop: 12 },
  balanceLabel: { color: '#1e40af', fontWeight: '600' },
  balance: { color: '#172554', fontSize: 27, fontWeight: '800', marginTop: 5 },
  section: { fontSize: 18, fontWeight: '800', color: '#172554', marginTop: 22, marginBottom: 8 },
  line: { backgroundColor: '#fff', borderRadius: 10, padding: 12, marginBottom: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  lineText: { flex: 1 },
  name: { color: '#0f172a', fontWeight: '700' },
  note: { color: '#64748b', marginTop: 3 },
  incomeSmall: { color: '#15803d', fontWeight: '800' },
  costSmall: { color: '#dc2626', fontWeight: '800' },
  empty: { color: '#64748b', paddingVertical: 8 },
  hint: { color: '#94a3b8', fontSize: 12, marginTop: 18, lineHeight: 18 },
});
