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
import { Appointment, Student } from '../types';

type Props = {
  students: Student[];
  appointments: Appointment[];
  onAppointmentsChange: (items: Appointment[]) => void;
};

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export default function CalendarScreen({ students, appointments, onAppointmentsChange }: Props) {
  const [date, setDate] = useState(today());
  const [time, setTime] = useState('10:00');
  const [duration, setDuration] = useState('2');
  const [studentId, setStudentId] = useState(students.find((s) => !s.archived)?.id || '');
  const [note, setNote] = useState('');

  const activeStudents = students.filter((s) => !s.archived);
  const dayItems = useMemo(
    () => appointments.filter((item) => item.date === date).sort((a, b) => a.time.localeCompare(b.time)),
    [appointments, date],
  );

  const addAppointment = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      Alert.alert('Проверьте дату', 'Введите дату в формате ГГГГ-ММ-ДД.');
      return;
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      Alert.alert('Проверьте время', 'Введите время в формате ЧЧ:ММ, например 09:30.');
      return;
    }
    const hours = Number(duration.replace(',', '.'));
    if (!Number.isFinite(hours) || hours <= 0 || hours > 12) {
      Alert.alert('Проверьте длительность', 'Укажите от 0,5 до 12 часов.');
      return;
    }
    const student = activeStudents.find((s) => s.id === studentId);
    if (!student) {
      Alert.alert('Выберите ученика', 'Сначала добавьте ученика в разделе «Ученики».');
      return;
    }
    const item: Appointment = {
      id: makeId(),
      date,
      time,
      duration: hours,
      studentId: student.id,
      studentName: student.fullName,
      status: 'Запланировано',
      note: note.trim(),
    };
    onAppointmentsChange([...appointments, item]);
    setNote('');
  };

  const updateStatus = (id: string, status: Appointment['status']) => {
    onAppointmentsChange(appointments.map((item) => item.id === id ? { ...item, status } : item));
  };

  const removeAppointment = (id: string) => {
    Alert.alert('Удалить занятие?', 'Запись будет удалена из календаря.', [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Удалить', style: 'destructive', onPress: () => onAppointmentsChange(appointments.filter((item) => item.id !== id)) },
    ]);
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Text style={s.heading}>Календарь занятий</Text>
      <Text style={s.subtitle}>Назначайте занятия ученикам и отмечайте их выполнение.</Text>

      <View style={s.card}>
        <Text style={s.section}>Новое занятие</Text>
        <Text style={s.label}>Дата (ГГГГ-ММ-ДД)</Text>
        <TextInput value={date} onChangeText={setDate} placeholder="2026-12-17" style={s.input} />
        <Text style={s.label}>Время</Text>
        <TextInput value={time} onChangeText={setTime} placeholder="10:00" style={s.input} />
        <Text style={s.label}>Длительность, часов</Text>
        <TextInput value={duration} onChangeText={setDuration} keyboardType="decimal-pad" placeholder="2" style={s.input} />

        <Text style={s.label}>Ученик</Text>
        {activeStudents.length === 0 ? (
          <Text style={s.emptyHint}>Сначала добавьте ученика в разделе «Ученики».</Text>
        ) : (
          <View style={s.studentList}>
            {activeStudents.map((student) => (
              <TouchableOpacity key={student.id} onPress={() => setStudentId(student.id)} style={[s.studentChip, studentId === student.id && s.studentChipActive]}>
                <Text style={[s.studentText, studentId === student.id && s.studentTextActive]}>{student.fullName}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        <Text style={s.label}>Примечание (необязательно)</Text>
        <TextInput value={note} onChangeText={setNote} placeholder="Например: парковка" style={[s.input, s.note]} multiline />
        <TouchableOpacity onPress={addAppointment} style={s.addButton}>
          <Text style={s.addButtonText}>Добавить занятие</Text>
        </TouchableOpacity>
      </View>

      <View style={s.card}>
        <Text style={s.section}>Занятия на выбранную дату</Text>
        <TextInput value={date} onChangeText={setDate} placeholder="ГГГГ-ММ-ДД" style={s.input} />
        {dayItems.length === 0 ? (
          <Text style={s.emptyHint}>На эту дату занятий пока нет.</Text>
        ) : dayItems.map((item) => (
          <View key={item.id} style={s.appointment}>
            <View style={s.appointmentTop}>
              <Text style={s.time}>{item.time}</Text>
              <Text style={s.duration}>{item.duration} ч.</Text>
            </View>
            <Text style={s.studentName}>{item.studentName}</Text>
            {!!item.note && <Text style={s.noteText}>{item.note}</Text>}
            <Text style={s.status}>Статус: {item.status}</Text>
            <View style={s.actions}>
              <TouchableOpacity onPress={() => updateStatus(item.id, 'Проведено')} style={s.smallButton}><Text style={s.smallButtonText}>Проведено</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => updateStatus(item.id, 'Отменено')} style={s.cancelButton}><Text style={s.smallButtonText}>Отменено</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => removeAppointment(item.id)} style={s.deleteButton}><Text style={s.deleteText}>Удалить</Text></TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f1f5f9' },
  content: { padding: 16, paddingBottom: 28 },
  heading: { fontSize: 24, fontWeight: '800', color: '#172554' },
  subtitle: { color: '#64748b', marginTop: 5, marginBottom: 14, lineHeight: 20 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 15, marginBottom: 14 },
  section: { fontSize: 18, fontWeight: '800', color: '#172554', marginBottom: 12 },
  label: { color: '#334155', fontWeight: '700', marginTop: 9, marginBottom: 5 },
  input: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 9, paddingHorizontal: 11, paddingVertical: 10, color: '#0f172a', backgroundColor: '#fff' },
  note: { minHeight: 60, textAlignVertical: 'top' },
  studentList: { gap: 7 },
  studentChip: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 9, padding: 10 },
  studentChipActive: { backgroundColor: '#dbeafe', borderColor: '#2563eb' },
  studentText: { color: '#334155', fontWeight: '600' },
  studentTextActive: { color: '#1d4ed8' },
  emptyHint: { color: '#64748b', lineHeight: 21, marginTop: 8 },
  addButton: { backgroundColor: '#1d4ed8', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 15 },
  addButtonText: { color: '#fff', fontWeight: '800' },
  appointment: { borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingTop: 12, marginTop: 12 },
  appointmentTop: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { color: '#1d4ed8', fontSize: 18, fontWeight: '800' },
  duration: { color: '#64748b', fontWeight: '700' },
  studentName: { color: '#0f172a', fontSize: 16, fontWeight: '700', marginTop: 5 },
  noteText: { color: '#64748b', marginTop: 4 },
  status: { color: '#475569', marginTop: 7 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 10 },
  smallButton: { backgroundColor: '#dcfce7', paddingVertical: 8, paddingHorizontal: 10, borderRadius: 8 },
  cancelButton: { backgroundColor: '#fee2e2', paddingVertical: 8, paddingHorizontal: 10, borderRadius: 8 },
  smallButtonText: { color: '#334155', fontWeight: '700', fontSize: 12 },
  deleteButton: { paddingVertical: 8, paddingHorizontal: 8 },
  deleteText: { color: '#dc2626', fontWeight: '700', fontSize: 12 },
});
