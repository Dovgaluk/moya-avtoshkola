import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Expense, Payment, Student } from '../types';
import { dateInputToISO, dateInputDisplay, displayDate } from '../Lib/format';

type Props = {
  mode: 'cash' | 'expenses';
  payments: Payment[];
  expenses: Expense[];
  students: Student[];
  onStudentsChange: (items: Student[]) => void;
  onPaymentsChange: (items: Payment[]) => void;
  onExpensesChange: (items: Expense[]) => void;
  theme?: 'dark'|'light';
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
  students,
  onStudentsChange,
  onPaymentsChange,
  onExpensesChange,
  theme = 'dark',
}: Props) {
  const dark = theme === 'dark';
  const isCash = mode === 'cash';
  const [date, setDate] = useState(today());
  const [amount, setAmount] = useState('');
  const [studentId, setStudentId] = useState('');
  const selectedStudent = students.find((student) => student.id === studentId && !student.archived);
  const studentName = selectedStudent?.fullName || ''; 
  const [category, setCategory] = useState(expenseCategories[0]);
  const [note, setNote] = useState('');

  const list = useMemo(
    () => (isCash ? payments.filter((item) => item.date === date) : expenses.filter((item) => item.date === date)),
    [isCash, payments, expenses, date],
  );
  const total = list.reduce((sum, item) => sum + item.amount, 0);

  const save = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { Alert.alert('Проверьте дату', 'Введите дату в формате ДД.ММ.ГГГГ.'); return; }
    const value = Number(amount.replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) {
      Alert.alert('Проверьте сумму', 'Введите сумму больше нуля.');
      return;
    }
    if (isCash && !selectedStudent) {
      Alert.alert('Выберите ученика', 'Выберите ученика из списка.');
      return;
    }

    if (isCash) {
      const payment: Payment = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date,
        studentName: selectedStudent!.fullName,
        studentId: selectedStudent!.id,
        amount: value,
        note: note.trim(),
      };
      onPaymentsChange([payment, ...payments]);
      onStudentsChange(students.map((student) => student.id === selectedStudent!.id ? { ...student, paid: Math.max(0, Number(student.paid || 0)) + value } : student));
      setStudentId('');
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
          if (isCash) {
            const payment = payments.find((item) => item.id === id);
            onPaymentsChange(payments.filter((item) => item.id !== id));
            if (payment) onStudentsChange(students.map((student) => student.id === payment.studentId || (!payment.studentId && student.fullName === payment.studentName) ? { ...student, paid: Math.max(0, Number(student.paid || 0) - payment.amount) } : student));
          } else onExpensesChange(expenses.filter((item) => item.id !== id));
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'} keyboardVerticalOffset={Platform.OS==='ios'?72:18}><View style={[styles.screen,dark&&{backgroundColor:'#101216'}]}>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={true} contentContainerStyle={styles.content}>
        <Text style={[styles.title,dark&&{color:'#f8fafc'}]}>{isCash ? 'Касса' : 'Расходы'}</Text>
        <Text style={[styles.label,dark&&{color:'#cbd5e1'}]}>Дата (ДД.ММ.ГГГГ)</Text>
        <TextInput value={dateInputDisplay(date)} onChangeText={v=>setDate(dateInputToISO(v))} style={[styles.input,dark&&{backgroundColor:'#1b1d22',borderColor:'#30343b',color:'#f8fafc'}]} placeholder="20.12.2026" />
        <View style={[styles.totalCard,dark&&{backgroundColor:'#24262c',borderWidth:1,borderColor:'#3b4049'}]}>
          <Text style={[styles.totalLabel,dark&&{color:'#facc15'}]}>{isCash ? 'Получено за выбранную дату' : 'Потрачено за выбранную дату'}</Text>
          <Text style={[styles.total,dark&&{color:'#f8fafc'}]}>{total.toLocaleString('ru-RU')} ₽</Text>
        </View>

        <View style={[styles.form,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#30343b'}]}>
          <Text style={[styles.formTitle,dark&&{color:'#f8fafc'}]}>{isCash ? 'Добавить оплату' : 'Добавить расход'}</Text>
          {isCash ? (
            <>
              <Text style={[styles.label,dark&&{color:'#cbd5e1'}]}>ФИО ученика</Text>
              <View style={styles.studentPicker}>
                {students.filter((student) => !student.archived).map((student) => (
                  <TouchableOpacity key={student.id} onPress={() => setStudentId(student.id)} style={[styles.studentChoice,dark&&{backgroundColor:'#292f39',borderColor:'#414957'},studentId === student.id && styles.studentChoiceActive]}>
                    <Text style={[styles.studentChoiceText,dark&&{color:'#e5e7eb'},studentId === student.id && styles.studentChoiceTextActive]}>{student.fullName}</Text>
                  </TouchableOpacity>
                ))}
                {students.filter((student) => !student.archived).length === 0 && <Text style={styles.empty}>Сначала добавьте ученика в разделе «Ученики».</Text>}
              </View>
              {!!selectedStudent && <Text style={[styles.selectedStudent,dark&&{color:'#86efac'}]}>Выбран: {selectedStudent.fullName}</Text>}
            </>
          ) : (
            <>
              <Text style={[styles.label,dark&&{color:'#cbd5e1'}]}>Категория расхода</Text>
              <View style={styles.categories}>
                {expenseCategories.map((item) => (
                  <TouchableOpacity key={item} onPress={() => setCategory(item)} style={[styles.category,dark&&{backgroundColor:'#292f39'},category === item && styles.categoryActive]}>
                    <Text style={[styles.categoryText,dark&&{color:'#e5e7eb'},category === item && styles.categoryTextActive]}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
          <Text style={[styles.label,dark&&{color:'#cbd5e1'}]}>Сумма, ₽</Text>
          <TextInput value={amount} onChangeText={setAmount} style={[styles.input,dark&&{backgroundColor:'#1b1d22',borderColor:'#30343b',color:'#f8fafc'}]} placeholder="Например, 1500" keyboardType="decimal-pad" />
          <Text style={[styles.label,dark&&{color:'#cbd5e1'}]}>Комментарий (необязательно)</Text>
          <TextInput value={note} onChangeText={setNote} style={[styles.input,dark&&{backgroundColor:'#1b1d22',borderColor:'#30343b',color:'#f8fafc'}]} placeholder="Комментарий" />
          <TouchableOpacity style={styles.saveButton} onPress={save}>
            <Text style={styles.saveText}>{isCash ? 'Сохранить оплату' : 'Сохранить расход'}</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.sectionTitle,dark&&{color:'#f8fafc'}]}>Записи за {displayDate(date)}</Text>
        {list.map((item) => (
          <View key={item.id} style={[styles.row,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#30343b'}]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.rowTitle,dark&&{color:'#f8fafc'}]}>{isCash ? (item as Payment).studentName : (item as Expense).category}</Text>
              {!!item.note && <Text style={[styles.rowNote,dark&&{color:'#a1a1aa'}]}>{item.note}</Text>}
              <Text style={styles.rowDate}>{displayDate(item.date)}</Text>
            </View>
            <View style={styles.rowRight}>
              <Text style={[styles.rowAmount,dark&&{color:'#f8fafc'}]}>{item.amount.toLocaleString('ru-RU')} ₽</Text>
              <TouchableOpacity onPress={() => remove(item.id)}>
                <Text style={styles.delete}>Удалить</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
        {list.length === 0 && <Text style={styles.empty}>За эту дату записей пока нет.</Text>}
      </ScrollView>
    </View></KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 28 },
  title: { fontSize: 25, fontWeight: '800', color: '#1f2937', marginBottom: 14 },
  label: { color: '#475569', fontWeight: '600', marginBottom: 6, marginTop: 8 },
  input: { backgroundColor: '#fff', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#fee2e2', color: '#0f172a' },
  totalCard: { backgroundColor: '#fee2e2', borderRadius: 14, padding: 16, marginTop: 14 },
  totalLabel: { color: '#1e40af', fontWeight: '600' },
  total: { color: '#1f2937', fontSize: 27, fontWeight: '800', marginTop: 5 },
  form: { backgroundColor: '#fff', padding: 14, borderRadius: 14, marginTop: 16, gap: 5 },
  formTitle: { fontSize: 18, fontWeight: '800', color: '#1f2937', marginBottom: 5 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  category: { backgroundColor: '#f1f5f9', paddingVertical: 8, paddingHorizontal: 10, borderRadius: 9 },
  categoryActive: { backgroundColor: '#dc2626' },
  categoryText: { color: '#334155', fontWeight: '600' },
  categoryTextActive: { color: '#fff' },
  saveButton: { backgroundColor: '#facc15', padding: 13, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  saveText: { color: '#171717', fontWeight: '800' },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1f2937', marginTop: 20, marginBottom: 10 },
  row: { backgroundColor: '#fff', borderRadius: 12, padding: 13, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  rowInfo: { flex: 1 },
  rowTitle: { fontWeight: '700', color: '#0f172a', fontSize: 15 },
  rowNote: { color: '#64748b', marginTop: 4 },
  rowDate: { color: '#94a3b8', fontSize: 12, marginTop: 5 },
  rowRight: { alignItems: 'flex-end' },
  rowAmount: { fontWeight: '800', color: '#1f2937' },
  delete: { color: '#dc2626', marginTop: 8, fontWeight: '600' },
  empty: { color: '#64748b', paddingVertical: 14, textAlign: 'center' },
  studentPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  studentChoice: { backgroundColor: '#f1f5f9', paddingVertical: 9, paddingHorizontal: 11, borderRadius: 9, borderWidth: 1, borderColor: '#e2e8f0' },
  studentChoiceActive: { backgroundColor: '#fee2e2', borderColor: '#ef4444' },
  studentChoiceText: { color: '#334155', fontWeight: '600' },
  studentChoiceTextActive: { color: '#dc2626', fontWeight: '800' },
  selectedStudent: { color: '#15803d', fontWeight: '700', marginTop: 7 },
});
