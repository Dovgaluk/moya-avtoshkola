import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Expense, Payment } from '../types';

type Props = {
  mode: 'cash' | 'expenses';
  payments: Payment[];
  expenses: Expense[];
  onPaymentsChange: (items: Payment[]) => void;
  onExpensesChange: (items: Expense[]) => void;
};

const today = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const expenseCategories = ['Газ', 'Бензин', 'Масло', 'Мойка автомобиля', 'Ремонт автомобиля', 'Разное'];

export default function FinanceScreen({
  mode,
  payments,
  expenses,
  onPaymentsChange,
  onExpensesChange,
}: Props) {
  const isCash = mode === 'cash';
  const [date, setDate] = useState(today());
  const [amount, setAmount] = useState('');
  const [studentName, setStudentName] = useState('');
  const [category, setCategory] = useState(expenseCategories[0]);
  const [note, setNote] = useState('');

  const list = useMemo(
    () => (isCash ? payments.filter((item) => item.date === date) : expenses.filter((item) => item.date === date)),
    [isCash, payments, expenses, date],
  );
  const total = list.reduce((sum, item) => sum + item.amount, 0);

  const save = () => {
    const value = Number(amount.replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) {
      Alert.alert('Проверьте сумму', 'Введите сумму больше нуля.');
      return;
    }
    if (isCash && !studentName.trim()) {
      Alert.alert('Укажите ученика', 'Введите ФИО ученика, от которого получена оплата.');
      return;
    }

    if (isCash) {
      const payment: Payment = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date,
        studentName: studentName.trim(),
        amount: value,
        note: note.trim(),
      };
      onPaymentsChange([payment, ...payments]);
      setStudentName('');
    } else {
      const expense: Expense = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date,
        category,
        amount: value,
        note: note.trim(),
      };
      onExpensesChange([expense, ...expenses]);
    }
    setAmount('');
    setNote('');
    Alert.alert('Сохранено', isCash ? 'Оплата добавлена в кассу.' : 'Расход добавлен.');
  };

  const remove = (id: string) => {
    Alert.alert('Удалить запись?', 'Эту запись нельзя будет восстановить.', [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: () => {
          if (isCash) onPaymentsChange(payments.filter((item) => item.id !== id));
          else onExpensesChange(expenses.filter((item) => item.id !== id));
        },
      },
    ]);
  };

  return (
    <View style={styles.screen}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Text style={styles.title}>{isCash ? 'Касса' : 'Расходы'}</Text>
        <Text style={styles.label}>Дата (ГГГГ-ММ-ДД)</Text>
        <TextInput value={date} onChangeText={setDate} style={styles.input} placeholder="2026-12-17" />
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>{isCash ? 'Получено за выбранную дату' : 'Потрачено за выбранную дату'}</Text>
          <Text style={styles.total}>{total.toLocaleString('ru-RU')} ₽</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.formTitle}>{isCash ? 'Добавить оплату' : 'Добавить расход'}</Text>
          {isCash ? (
            <>
              <Text style={styles.label}>ФИО ученика</Text>
              <TextInput value={studentName} onChangeText={setStudentName} style={styles.input} placeholder="Фамилия Имя Отчество" />
            </>
          ) : (
            <>
              <Text style={styles.label}>Категория расхода</Text>
              <View style={styles.categories}>
                {expenseCategories.map((item) => (
                  <TouchableOpacity key={item} onPress={() => setCategory(item)} style={[styles.category, category === item && styles.categoryActive]}>
                    <Text style={[styles.categoryText, category === item && styles.categoryTextActive]}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
          <Text style={styles.label}>Сумма, ₽</Text>
          <TextInput value={amount} onChangeText={setAmount} style={styles.input} placeholder="Например, 1500" keyboardType="decimal-pad" />
          <Text style={styles.label}>Комментарий (необязательно)</Text>
          <TextInput value={note} onChangeText={setNote} style={styles.input} placeholder="Комментарий" />
          <TouchableOpacity style={styles.saveButton} onPress={save}>
            <Text style={styles.saveText}>{isCash ? 'Сохранить оплату' : 'Сохранить расход'}</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Записи за {date}</Text>
        {list.map((item) => (
          <View key={item.id} style={styles.row}>
            <View style={styles.rowInfo}>
              <Text style={styles.rowTitle}>{isCash ? (item as Payment).studentName : (item as Expense).category}</Text>
              {!!item.note && <Text style={styles.rowNote}>{item.note}</Text>}
              <Text style={styles.rowDate}>{item.date}</Text>
            </View>
            <View style={styles.rowRight}>
              <Text style={styles.rowAmount}>{item.amount.toLocaleString('ru-RU')} ₽</Text>
              <TouchableOpacity onPress={() => remove(item.id)}>
                <Text style={styles.delete}>Удалить</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
        {list.length === 0 && <Text style={styles.empty}>За эту дату записей пока нет.</Text>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 28 },
  title: { fontSize: 25, fontWeight: '800', color: '#172554', marginBottom: 14 },
  label: { color: '#475569', fontWeight: '600', marginBottom: 6, marginTop: 8 },
  input: { backgroundColor: '#fff', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#dbeafe', color: '#0f172a' },
  totalCard: { backgroundColor: '#dbeafe', borderRadius: 14, padding: 16, marginTop: 14 },
  totalLabel: { color: '#1e40af', fontWeight: '600' },
  total: { color: '#172554', fontSize: 27, fontWeight: '800', marginTop: 5 },
  form: { backgroundColor: '#fff', padding: 14, borderRadius: 14, marginTop: 16, gap: 5 },
  formTitle: { fontSize: 18, fontWeight: '800', color: '#172554', marginBottom: 5 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  category: { backgroundColor: '#f1f5f9', paddingVertical: 8, paddingHorizontal: 10, borderRadius: 9 },
  categoryActive: { backgroundColor: '#1d4ed8' },
  categoryText: { color: '#334155', fontWeight: '600' },
  categoryTextActive: { color: '#fff' },
  saveButton: { backgroundColor: '#1d4ed8', padding: 13, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  saveText: { color: '#fff', fontWeight: '800' },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#172554', marginTop: 20, marginBottom: 10 },
  row: { backgroundColor: '#fff', borderRadius: 12, padding: 13, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  rowInfo: { flex: 1 },
  rowTitle: { fontWeight: '700', color: '#0f172a', fontSize: 15 },
  rowNote: { color: '#64748b', marginTop: 4 },
  rowDate: { color: '#94a3b8', fontSize: 12, marginTop: 5 },
  rowRight: { alignItems: 'flex-end' },
  rowAmount: { fontWeight: '800', color: '#172554' },
  delete: { color: '#dc2626', marginTop: 8, fontWeight: '600' },
  empty: { color: '#64748b', paddingVertical: 14, textAlign: 'center' },
});
