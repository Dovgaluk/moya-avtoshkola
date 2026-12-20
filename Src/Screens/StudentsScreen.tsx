import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Instructor, Payment, Student } from '../types';
import { dateInputToISO, dateInputDisplay, displayDate } from '../Lib/format';

type Props = {
  students: Student[];
  onStudentsChange?: (students: Student[]) => void;
  instructors?: Instructor[];
  payments?: Payment[];
  theme?: 'dark'|'light';
};

const formatPhoneInput = (value: string) => {
  let digits = value.replace(/\D/g, '');
  // Убираем код страны только когда введён полный 11-значный номер.
  // Не удаляем первую цифру у короткого ввода (например, пользователь начал с 8).
  if (digits.length > 10 && (digits.startsWith('7') || digits.startsWith('8'))) digits = digits.slice(1);
  digits = digits.slice(0, 10);
  if (!digits) return '';
  let result = '+7';
  if (digits.length) result += ` (${digits.slice(0, 3)}`;
  if (digits.length >= 3) result += ')';
  if (digits.length > 3) result += ` ${digits.slice(3, 6)}`;
  if (digits.length > 6) result += ` ${digits.slice(6, 8)}`;
  if (digits.length > 8) result += ` ${digits.slice(8, 10)}`;
  return result;
};

const phoneForDial = (value: string) => {
  let digits = value.replace(/\D/g, '');
  if (digits.length === 10) digits = `7${digits}`;
  if (digits.length === 11 && digits[0] === '8') digits = `7${digits.slice(1)}`;
  return digits;
};

const phoneForDisplay = (value: string) => {
  const digits = value.replace(/\D/g, '');
  if (!digits) return 'Телефон не указан';
  if (digits.length === 11 && (digits[0] === '7' || digits[0] === '8')) {
    return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)} ${digits.slice(7, 9)} ${digits.slice(9, 11)}`;
  }
  if (digits.length === 10) return `+7 (${digits.slice(0, 3)}) ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)}`;
  return value;
};

const emptyForm = {
  fullName: '',
  phone: '',
  packageLessons: '25',
  drivenHours: '',
  price: '',
  paid: '',
  category: 'B',
  comment: '',
  instructorId: '',
  group: '',
  startDate: '',
  endDate: '',
};

export default function StudentsScreen({ students, onStudentsChange, instructors = [], payments = [], theme='dark' }: Props) {
  const dark=theme==='dark';
  const [items, setItems] = useState<Student[]>(students);
  const [query, setQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    setItems(students);
  }, [students]);

  const updateItems = (next: Student[]) => {
    setItems(next);
    onStudentsChange?.(next);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((student) => {
      const archiveMatch = showArchived ? student.archived : !student.archived;
      const searchMatch =
        !q || `${student.fullName} ${student.phone}`.toLowerCase().includes(q);
      return archiveMatch && searchMatch;
    });
  }, [items, query, showArchived]);

  const setField = (key: keyof typeof emptyForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const startAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const startEdit = (student: Student) => {
    setEditingId(student.id);
    setForm({
      fullName: student.fullName,
      phone: student.phone,
      packageLessons: String(student.packageLessons),
      drivenHours: String(student.drivenHours),
      price: String(student.price),
      paid: String(student.paid),
      category: student.category || 'B',
      comment: student.comment || '',
      instructorId: student.instructorId || '',
      group: student.group || '',
      startDate: student.startDate ? displayDate(student.startDate) : '',
      endDate: student.endDate ? displayDate(student.endDate) : '',
    });
    setShowForm(true);
  };

  const saveStudent = () => {
    const fullName = form.fullName.trim();
    if (!fullName) {
      Alert.alert('Нужно ФИО', 'Введите фамилию, имя и отчество ученика.');
      return;
    }

    if (form.startDate && !/^\d{4}-\d{2}-\d{2}$/.test(dateInputToISO(form.startDate))) { Alert.alert('Проверьте дату начала', 'Введите дату в формате ДД.ММ.ГГГГ.'); return; }
    if (form.endDate && !/^\d{4}-\d{2}-\d{2}$/.test(dateInputToISO(form.endDate))) { Alert.alert('Проверьте дату окончания', 'Введите дату в формате ДД.ММ.ГГГГ.'); return; }
    const packageLessons = Math.max(0, Number(form.packageLessons) || 25);
    const drivenHours = Math.max(0, Number(form.drivenHours) || 0);
    const price = Math.max(0, Number(form.price) || 0);
    const paid = Math.max(0, Number(form.paid) || 0);

    if (editingId) {
      updateItems(items.map((student) =>
        student.id === editingId
          ? { ...student, fullName, phone: form.phone.trim(), packageLessons, drivenHours, price, paid, category: form.category.trim(), comment: form.comment.trim(), instructorId: form.instructorId || undefined, group: form.group.trim(), startDate: form.startDate ? dateInputToISO(form.startDate) : undefined, endDate: form.endDate ? dateInputToISO(form.endDate) : undefined }
          : student
      ));
    } else {
      const newStudent: Student = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        fullName,
        phone: form.phone.trim(),
        packageLessons,
        drivenHours,
        archived: false,
        paid,
        price,
        category: form.category.trim() || 'B',
        comment: form.comment.trim(),
        instructorId: form.instructorId || undefined,
        group: form.group.trim(),
        startDate: form.startDate ? dateInputToISO(form.startDate) : undefined,
        endDate: form.endDate ? dateInputToISO(form.endDate) : undefined,
      };
      updateItems([newStudent, ...items]);
    }
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(false);
  };

  const toggleArchive = (student: Student) => {
    const action = student.archived ? 'вернуть из архива' : 'переместить в архив';
    Alert.alert('Подтверждение', `Вы хотите ${action} ученика ${student.fullName}?`, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Да',
        onPress: () => updateItems(items.map((item) =>
          item.id === student.id ? { ...item, archived: !item.archived } : item
        )),
      },
    ]);
  };

  const addHours = (student: Student) => {
    updateItems(items.map((item) =>
      item.id === student.id ? { ...item, drivenHours: item.drivenHours + 2 } : item
    ));
    Alert.alert('Занятие добавлено', 'Добавлено 2 часа вождения. Остаток занятий пересчитан автоматически.');
  };

  return (
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'} keyboardVerticalOffset={Platform.OS==='ios'?72:18}>
    <View style={[styles.screen,dark&&{backgroundColor:'#101216'}]}>
      <Text style={[styles.title,dark&&{color:'#f8fafc'}]}>Ученики</Text>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Поиск по ФИО или телефону"
        style={[styles.search,dark&&{backgroundColor:'#1b1d22',color:'#f8fafc',borderWidth:1,borderColor:'#30343b'}]}
      />
      <View style={styles.toolbar}>
        <TouchableOpacity style={styles.primaryButton} onPress={startAdd}>
          <Text style={styles.primaryButtonText}>+ Добавить ученика</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.secondaryButton,dark&&{backgroundColor:'#292f39',borderColor:'#414957'}]} onPress={() => setShowArchived(!showArchived)}>
          <Text style={[styles.secondaryButtonText,dark&&{color:'#e5e7eb'}]}>{showArchived ? 'Активные' : 'Архив'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.list} automaticallyAdjustKeyboardInsets={true}>


        {filtered.map((student) => {
          const usedLessons = Math.floor(student.drivenHours / 2);
          const remaining = Math.max(0, student.packageLessons - usedLessons);
          const debt = Math.max(0, student.price - student.paid);
          return (
            <View key={student.id} style={[styles.card,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#30343b'}]}>
              <Text style={[styles.name,dark&&{color:'#f8fafc'}]}>{student.fullName}</Text>
              <TouchableOpacity disabled={!student.phone} onPress={() => Linking.openURL(`tel:${phoneForDial(student.phone)}`)}><Text style={[styles.phone,dark&&{color:'#facc15'}]}>{phoneForDisplay(student.phone)}</Text></TouchableOpacity>
              <Text style={[styles.muted,dark&&{color:'#a1a1aa'}]}>Группа: {student.group || '—'} · Категория: {student.category || '—'}</Text>
              <Text style={[styles.muted,dark&&{color:'#a1a1aa'}]}>Обучение: {displayDate(student.startDate)} — {displayDate(student.endDate)}</Text>
              <Text style={[styles.remaining,dark&&{color:'#facc15'}]}>Осталось занятий: {remaining} из {student.packageLessons}</Text>
              <Text style={[styles.muted,dark&&{color:'#a1a1aa'}]}>Завершено занятий: {usedLessons}</Text>
              <Text style={[styles.muted,dark&&{color:'#a1a1aa'}]}>Долг: {debt.toLocaleString('ru-RU')} ₽</Text>
              <Text style={[styles.muted,dark&&{color:'#a1a1aa'}]}>Инструктор: {instructors.find((x) => x.id === student.instructorId)?.fullName || 'Не назначен'}</Text>
              {!!student.comment && <Text style={[styles.commentText,dark&&{color:'#cbd5e1'}]}>{student.comment}</Text>}
              <Text style={[styles.paymentHeading,dark&&{color:'#f8fafc'}]}>История оплат</Text>
              {payments.filter(p => p.studentId === student.id || (!p.studentId && p.studentName === student.fullName)).slice(0,4).map(p => <Text key={p.id} style={[styles.muted,dark&&{color:'#a1a1aa'}]}>{displayDate(p.date)} · {p.amount.toLocaleString('ru-RU')} ₽{p.note ? ` · ${p.note}` : ''}</Text>)}
              {payments.filter(p => p.studentId === student.id || (!p.studentId && p.studentName === student.fullName)).length === 0 && <Text style={[styles.muted,dark&&{color:'#a1a1aa'}]}>Оплат пока нет.</Text>}
              <View style={styles.toolbar}>
                <TouchableOpacity style={[styles.secondaryButton,dark&&{backgroundColor:'#292f39',borderColor:'#414957'}]} onPress={() => startEdit(student)}>
                  <Text style={[styles.secondaryButtonText,dark&&{color:'#e5e7eb'}]}>Изменить</Text>
                </TouchableOpacity>
                {!showArchived && (
                  <TouchableOpacity style={[styles.secondaryButton,dark&&{backgroundColor:'#292f39',borderColor:'#414957'}]} onPress={() => addHours(student)}>
                    <Text style={[styles.secondaryButtonText,dark&&{color:'#e5e7eb'}]}>Занятие +2 часа</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={[styles.secondaryButton,dark&&{backgroundColor:'#292f39',borderColor:'#414957'}]} onPress={() => toggleArchive(student)}>
                  <Text style={[styles.secondaryButtonText,dark&&{color:'#e5e7eb'}]}>{student.archived ? 'Вернуть' : 'В архив'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
        {filtered.length === 0 && <Text style={[styles.empty,dark&&{color:'#a1a1aa'}]}>Учеников пока нет.</Text>}
      </ScrollView>
      <Modal visible={showForm} transparent animationType="slide" onRequestClose={() => setShowForm(false)}>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={styles.modalKeyboard}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.modalScroll}>
          <View style={[styles.formCard,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#30343b'}]}>
            <Text style={[styles.formTitle,dark&&{color:'#f8fafc'}]}>{editingId ? 'Редактировать ученика' : 'Новый ученик'}</Text>
            <Text style={[styles.fieldLabel,dark&&{color:'#cbd5e1'}]}>ФИО ученика *</Text>
            <TextInput style={[styles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Фамилия Имя Отчество" value={form.fullName} onChangeText={(v) => setField('fullName', v)} />
            <Text style={[styles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Номер телефона</Text>
            <TextInput style={[styles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="+7 (___) ___ __ __" value={form.phone} onChangeText={(v) => setField('phone', formatPhoneInput(v))} keyboardType="phone-pad" maxLength={18} />
            <Text style={[styles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Группа</Text>
            <TextInput style={[styles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Например, Группа № 3" value={form.group} onChangeText={(v) => setField('group', v)} />
            <View style={styles.twoColumns}>
              <View style={styles.half}><Text style={[styles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Дата начала</Text><TextInput style={[styles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="ДД.ММ.ГГГГ" value={dateInputDisplay(form.startDate)} onChangeText={(v) => setField('startDate', v)} keyboardType="numbers-and-punctuation" /></View>
              <View style={styles.half}><Text style={[styles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Дата окончания</Text><TextInput style={[styles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="ДД.ММ.ГГГГ" value={dateInputDisplay(form.endDate)} onChangeText={(v) => setField('endDate', v)} keyboardType="numbers-and-punctuation" /></View>
            </View>
            <Text style={[styles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Обучение (2 часа = 1 занятие)</Text>
            <View style={styles.twoColumns}>
              <TextInput style={[styles.input, styles.half,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Количество занятий" value={form.packageLessons} onChangeText={(v) => setField('packageLessons', v)} keyboardType="numeric" />
              <TextInput style={[styles.input, styles.half,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Проведено часов" value={form.drivenHours} onChangeText={(v) => setField('drivenHours', v)} keyboardType="numeric" />
            </View>
            <Text style={[styles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Стоимость и оплата</Text>
            <View style={styles.twoColumns}>
              <TextInput style={[styles.input, styles.half,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Стоимость, ₽" value={form.price} onChangeText={(v) => setField('price', v)} keyboardType="numeric" />
              <TextInput style={[styles.input, styles.half,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Оплачено, ₽" value={form.paid} onChangeText={(v) => setField('paid', v)} keyboardType="numeric" />
            </View>
            <Text style={[styles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Категория водительских прав</Text>
            <TextInput style={[styles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Например, B" value={form.category} onChangeText={(v) => setField('category', v)} />
            <Text style={[styles.assignmentLabel,dark&&{color:'#cbd5e1'}]}>Инструктор</Text>
            <View style={styles.assignmentRow}>
              <TouchableOpacity style={[styles.assignmentChip,dark&&{backgroundColor:'#292f39'},!form.instructorId && styles.assignmentChipActive,dark&& !form.instructorId&&{backgroundColor:'#3a3218'}]} onPress={() => setField('instructorId', '')}><Text style={[styles.assignmentText,dark&&{color:'#f8fafc'}]}>Не назначен</Text></TouchableOpacity>
              {instructors.map((instructor) => <TouchableOpacity key={instructor.id} style={[styles.assignmentChip,dark&&{backgroundColor:'#292f39'},form.instructorId === instructor.id && styles.assignmentChipActive,dark&&form.instructorId === instructor.id&&{backgroundColor:'#3a3218'}]} onPress={() => setField('instructorId', instructor.id)}><Text style={[styles.assignmentText,dark&&{color:'#f8fafc'}]}>{instructor.fullName}</Text></TouchableOpacity>)}
            </View>
            <Text style={[styles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Комментарий</Text>
            <TextInput style={[styles.input, styles.comment,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Дополнительная информация" value={form.comment} onChangeText={(v) => setField('comment', v)} multiline />
            <View style={styles.toolbar}>
              <TouchableOpacity style={styles.primaryButton} onPress={saveStudent}>
                <Text style={styles.primaryButtonText}>Сохранить</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryButton} onPress={() => { setEditingId(null); setForm(emptyForm); setShowForm(false); }}>
                <Text style={styles.secondaryButtonText}>Отмена</Text>
              </TouchableOpacity>
            </View>
          </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, backgroundColor: '#f4f5f7' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'center', padding: 12 },
  modalKeyboard: { maxHeight: '94%' },
  modalScroll: { flexGrow: 1, justifyContent: 'center' },
  title: { fontSize: 27, fontWeight: '900', letterSpacing: -0.5, color: '#f8fafc', marginBottom: 14 },
  search: { backgroundColor: '#fff', color: '#0f172a', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 15, padding: 14, marginBottom: 12 },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 8 },
  primaryButton: { backgroundColor: '#facc15', paddingVertical: 13, paddingHorizontal: 16, borderRadius: 13 },
  primaryButtonText: { color: '#171717', fontWeight: '900' },
  secondaryButton: { backgroundColor: '#e2e8f0', borderWidth: 1, borderColor: '#cbd5e1', paddingVertical: 11, paddingHorizontal: 13, borderRadius: 12 },
  secondaryButtonText: { color: '#1e293b', fontWeight: '700' },
  list: { paddingBottom: 24 },
  formCard: { backgroundColor: '#fff', borderColor: '#e2e8f0', borderWidth: 1, borderRadius: 20, padding: 16, marginBottom: 14, gap: 9 },
  formTitle: { fontSize: 20, fontWeight: '900', color: '#1f2937' },
  fieldLabel: { color: '#334155', fontWeight: '800', marginTop: 5, marginBottom: -2 },
  paymentHeading: { color: '#334155', fontWeight: '900', marginTop: 10 },
  phone: { color: '#dc2626', fontWeight: '800', marginTop: 6 },
  input: { backgroundColor: '#fff', color: '#0f172a', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#424b59' },
  twoColumns: { flexDirection: 'row', gap: 8 },
  half: { flex: 1, minWidth: 0 },
  comment: { minHeight: 65, textAlignVertical: 'top' },
  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', padding: 17, borderRadius: 19, marginBottom: 12 },
  name: { fontSize: 18, fontWeight: '900', color: '#1f2937' },
  muted: { color: '#64748b', marginTop: 6 },
  remaining: { color: '#166534', fontWeight: '900', marginTop: 10 },
  commentText: { color: '#475569', marginTop: 8 },
  empty: { color: '#64748b', textAlign: 'center', padding: 20 },
  assignmentLabel: { color: '#334155', fontWeight: '700', marginTop: 4 },
  assignmentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  assignmentChip: { backgroundColor: '#e2e8f0', borderRadius: 11, paddingVertical: 9, paddingHorizontal: 11 },
  assignmentChipActive: { backgroundColor: '#3a3218', borderWidth: 1, borderColor: '#facc15' },
  assignmentText: { color: '#1e293b', fontWeight: '700', fontSize: 12 },
});
