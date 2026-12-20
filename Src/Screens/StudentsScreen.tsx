import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Image,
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
import * as ImagePicker from 'expo-image-picker';
import { Appointment, Instructor, Payment, Student } from '../types';
import DatePickerField from '../Components/DatePickerField';

type Props = {
  students: Student[];
  onStudentsChange?: (students: Student[]) => void;
  instructors?: Instructor[];
  appointments?: Appointment[];
  payments?: Payment[];
  theme?: 'dark'|'light';
};

const normalizePhone = (value: string) => {
  let digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 11 && digits[0] === '8') digits = `7${digits.slice(1)}`;
  if (digits.length === 10) digits = `7${digits}`;
  return digits;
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

export default function StudentsScreen({ students, onStudentsChange, instructors = [], appointments = [], payments = [], theme='dark' }: Props) {
  const dark=theme==='dark';
  const [items, setItems] = useState<Student[]>(students);
  const [query, setQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [photoUri,setPhotoUri]=useState('');
  const [detailStudent,setDetailStudent]=useState<Student|null>(null);
  const pickPhoto=async()=>{try{const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();if(!permission.granted){Alert.alert('Нет доступа к фото','Разреши доступ к галерее в настройках телефона.');return;}const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:0.8});if(!result.canceled&&result.assets[0])setPhotoUri(result.assets[0].uri);}catch{Alert.alert('Ошибка','Не удалось открыть галерею.');}};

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
    setPhotoUri('');
    setShowForm(true);
  };

  const startEdit = (student: Student) => {
    setEditingId(student.id);
    setPhotoUri(student.photoUri||'');
    setForm({
      fullName: student.fullName,
      phone: student.phone,
      packageLessons: String(student.packageLessons),
      drivenHours: student.drivenHours ? String(student.drivenHours) : '',
      price: student.price ? String(student.price) : '',
      paid: student.paid ? String(student.paid) : '',
      category: student.category || 'B',
      comment: student.comment || '',
      instructorId: student.instructorId || '',
      group: student.group || '',
      startDate: student.startDate || '',
      endDate: student.endDate || '',
    });
    setShowForm(true);
  };

  const saveStudent = () => {
    const fullName = form.fullName.trim();
    if (!fullName) {
      Alert.alert('Нужно ФИО', 'Введите фамилию, имя и отчество ученика.');
      return;
    }

    const packageLessons = Math.max(0, Number(form.packageLessons) || 25);
    const drivenHours = Math.max(0, Number(form.drivenHours) || 0);
    const price = Math.max(0, Number(form.price) || 0);
    const paid = Math.max(0, Number(form.paid) || 0);

    if (editingId) {
      updateItems(items.map((student) =>
        student.id === editingId
          ? { ...student, fullName, phone: normalizePhone(form.phone), packageLessons, drivenHours, price, paid, category: form.category.trim(), comment: form.comment.trim(), instructorId: form.instructorId || undefined, photoUri:photoUri||undefined, group:form.group.trim(), startDate:form.startDate||undefined, endDate:form.endDate||undefined }
          : student
      ));
    } else {
      const newStudent: Student = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        fullName,
        phone: normalizePhone(form.phone),
        packageLessons,
        drivenHours,
        archived: false,
        paid,
        price,
        category: form.category.trim() || 'B',
        comment: form.comment.trim(),
        instructorId: form.instructorId || undefined,
        photoUri:photoUri||undefined,
        group:form.group.trim(),startDate:form.startDate||undefined,endDate:form.endDate||undefined,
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
        <TouchableOpacity style={styles.secondaryButton} onPress={() => setShowArchived(!showArchived)}>
          <Text style={styles.secondaryButtonText}>{showArchived ? 'Активные' : 'Архив'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.list} automaticallyAdjustKeyboardInsets={true}>


        {filtered.map((student) => {
          const usedLessons = Math.floor(student.drivenHours / 2);
          const remaining = Math.max(0, student.packageLessons - usedLessons);
          const debt = Math.max(0, student.price - student.paid);
          return (
            <View key={student.id} style={[styles.card,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#30343b'}]}>
              <TouchableOpacity onPress={()=>setDetailStudent(student)} style={styles.studentCardHead}>{student.photoUri?<Image source={{uri:student.photoUri}} style={styles.studentAvatar}/>:<View style={styles.studentAvatarEmpty}><Text style={{fontSize:24}}>👤</Text></View>}<View style={{flex:1}}><Text style={[styles.name,dark&&{color:'#f8fafc'}]}>{student.fullName}</Text><Text style={styles.openCard}>Открыть карточку ученика ›</Text></View></TouchableOpacity>
              <TouchableOpacity disabled={!student.phone} onPress={() => Linking.openURL(`tel:${phoneForDial(student.phone)}`)}><Text style={styles.phone}>{phoneForDisplay(student.phone)}</Text></TouchableOpacity>
              <Text style={[styles.muted,dark&&{color:'#a1a1aa'}]}>Категория: {student.category || '—'}</Text>
              {!!student.group&&<Text style={[styles.muted,dark&&{color:'#a1a1aa'}]}>Группа: {student.group}</Text>}<Text style={styles.remaining}>Осталось занятий: {remaining} из {student.packageLessons}</Text>
              <Text style={[styles.muted,dark&&{color:'#a1a1aa'}]}>Проведено часов: {student.drivenHours} · Долг: {debt.toLocaleString('ru-RU')} ₽</Text>
              <Text style={[styles.muted,dark&&{color:'#a1a1aa'}]}>Инструктор: {instructors.find((x) => x.id === student.instructorId)?.fullName || 'Не назначен'}</Text>
              {!!student.comment && <Text style={[styles.commentText,dark&&{color:'#cbd5e1'}]}>{student.comment}</Text>}
              <View style={styles.toolbar}>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Редактировать ученика" style={[styles.secondaryButton,{minWidth:42,alignItems:'center'}]} onPress={() => startEdit(student)}>
                  <Text style={[styles.secondaryButtonText,{fontSize:19}]}>✎</Text>
                </TouchableOpacity>
                {!showArchived && (
                  <TouchableOpacity style={styles.secondaryButton} onPress={() => addHours(student)}>
                    <Text style={styles.secondaryButtonText}>Занятие +2 часа</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.secondaryButton} onPress={() => toggleArchive(student)}>
                  <Text style={styles.secondaryButtonText}>{student.archived ? 'Вернуть' : 'В архив'}</Text>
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
            <TouchableOpacity onPress={pickPhoto} style={styles.photoPick}>{photoUri?<Image source={{uri:photoUri}} style={styles.studentAvatar}/>:<View style={styles.studentAvatarEmpty}><Text style={{fontSize:24}}>＋</Text><Text style={styles.openCard}>Добавить фото</Text></View>}</TouchableOpacity>
            <Text style={[styles.fieldLabel,dark&&{color:'#cbd5e1'}]}>ФИО ученика *</Text>
            <TextInput style={[styles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Фамилия Имя Отчество" value={form.fullName} onChangeText={(v) => setField('fullName', v)} />
            <Text style={[styles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Номер телефона</Text>
            <TextInput style={[styles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="+7 (___) ___ __ __" value={form.phone} onChangeText={(v) => setField('phone', v.replace(/[^0-9+() -]/g, '').slice(0, 20))} keyboardType="phone-pad" maxLength={20} />
            <Text style={[styles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Обучение</Text>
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
            <Text style={[styles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Группа</Text><TextInput style={[styles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Например, Группа 12" value={form.group} onChangeText={(v)=>setField('group',v)}/>
            <DatePickerField label="Дата начала обучения" value={form.startDate} onChange={(v)=>setField('startDate',v)} dark={dark}/><DatePickerField label="Дата окончания обучения" value={form.endDate} onChange={(v)=>setField('endDate',v)} dark={dark}/>
            <Text style={[styles.assignmentLabel,dark&&{color:'#cbd5e1'}]}>Инструктор</Text>
            <View style={styles.assignmentRow}>
              <TouchableOpacity style={[styles.assignmentChip, !form.instructorId && styles.assignmentChipActive]} onPress={() => setField('instructorId', '')}><Text style={styles.assignmentText}>Не назначен</Text></TouchableOpacity>
              {instructors.map((instructor) => <TouchableOpacity key={instructor.id} style={[styles.assignmentChip, form.instructorId === instructor.id && styles.assignmentChipActive]} onPress={() => setField('instructorId', instructor.id)}><Text style={styles.assignmentText}>{instructor.fullName}</Text></TouchableOpacity>)}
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
      <Modal visible={!!detailStudent} transparent animationType="slide" onRequestClose={()=>setDetailStudent(null)}><View style={styles.modalOverlay}><ScrollView contentContainerStyle={styles.detailScroll}><View style={[styles.formCard,dark&&{backgroundColor:'#1b1d22',borderColor:'#3b4049'}]}>{!!detailStudent&&<>
        <View style={styles.detailHead}>{detailStudent.photoUri?<Image source={{uri:detailStudent.photoUri}} style={styles.detailPhoto}/>:<View style={styles.detailPhotoEmpty}><Text style={{fontSize:30}}>👤</Text></View>}<View style={{flex:1}}><Text style={[styles.formTitle,dark&&{color:'#f8fafc'}]}>{detailStudent.fullName}</Text><Text style={styles.phone}>{phoneForDisplay(detailStudent.phone)}</Text><Text style={styles.muted}>Категория: {detailStudent.category||'—'} · Группа: {detailStudent.group||'—'}</Text><Text style={styles.muted}>Обучение: {detailStudent.startDate?detailStudent.startDate.split('-').reverse().join('.'):'—'} — {detailStudent.endDate?detailStudent.endDate.split('-').reverse().join('.'):'—'}</Text></View></View>
        {!!detailStudent.group&&<Text style={[styles.muted,dark&&{color:'#a1a1aa'}]}>Группа: {detailStudent.group}</Text>}<Text style={styles.remaining}>Осталось занятий: {Math.max(0,detailStudent.packageLessons-Math.floor(detailStudent.drivenHours/2))} из {detailStudent.packageLessons}</Text><Text style={styles.muted}>Проведено: {Math.floor(detailStudent.drivenHours/2)} занятий · {detailStudent.drivenHours} часов</Text><Text style={styles.muted}>Стоимость: {detailStudent.price.toLocaleString('ru-RU')} ₽ · Оплачено: {detailStudent.paid.toLocaleString('ru-RU')} ₽ · Долг: {Math.max(0,detailStudent.price-detailStudent.paid).toLocaleString('ru-RU')} ₽</Text><Text style={styles.sectionTitle}>История занятий</Text>{appointments.filter(a=>a.studentId===detailStudent.id).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).map(a=><View key={a.id} style={styles.historyRow}><Text style={styles.historyMain}>{a.date.split('-').reverse().join('.')} · {a.time} · {a.duration} ч</Text><Text style={styles.muted}>{a.status} · {instructors.find(i=>i.id===a.instructorId)?.fullName||'Инструктор не указан'}</Text></View>)}{appointments.filter(a=>a.studentId===detailStudent.id).length===0&&<Text style={styles.muted}>Записей пока нет.</Text>}<Text style={styles.sectionTitle}>Платежи</Text>{payments.filter(p=>p.studentId===detailStudent.id||p.studentName===detailStudent.fullName).sort((a,b)=>b.date.localeCompare(a.date)).map(p=><View key={p.id} style={styles.historyRow}><Text style={styles.historyMain}>{p.date.split('-').reverse().join('.')} · {p.amount.toLocaleString('ru-RU')} ₽</Text>{!!p.method&&<Text style={styles.muted}>Способ оплаты: {p.method}</Text>}{!!p.note&&<Text style={styles.muted}>{p.note}</Text>}</View>)}{payments.filter(p=>p.studentId===detailStudent.id||p.studentName===detailStudent.fullName).length===0&&<Text style={styles.muted}>Платежей пока нет.</Text>}<View style={styles.toolbar}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Редактировать карточку ученика" style={styles.primaryButton} onPress={()=>{const st=detailStudent;setDetailStudent(null);startEdit(st);}}><Text style={styles.primaryButtonText}>✎</Text></TouchableOpacity><TouchableOpacity style={styles.secondaryButton} onPress={()=>setDetailStudent(null)}><Text style={styles.secondaryButtonText}>Закрыть</Text></TouchableOpacity></View>
      </>}</View></ScrollView></View></Modal>
    </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, backgroundColor: '#101216' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'center', padding: 12 },
  modalKeyboard: { maxHeight: '94%' },
  modalScroll: { flexGrow: 1, justifyContent: 'center' },
  title: { fontSize: 27, fontWeight: '900', letterSpacing: -0.5, color: '#f8fafc', marginBottom: 14 },
  search: { backgroundColor: '#1b2028', color: '#f8fafc', borderWidth: 1, borderColor: '#343b46', borderRadius: 15, padding: 14, marginBottom: 12 },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 8 },
  primaryButton: { backgroundColor: '#facc15', paddingVertical: 13, paddingHorizontal: 16, borderRadius: 13 },
  primaryButtonText: { color: '#171717', fontWeight: '900' },
  secondaryButton: { backgroundColor: '#292f39', borderWidth: 1, borderColor: '#414957', paddingVertical: 11, paddingHorizontal: 13, borderRadius: 12 },
  secondaryButtonText: { color: '#e5e7eb', fontWeight: '700' },
  list: { paddingBottom: 24 },
  studentCardHead:{flexDirection:'row',alignItems:'center',gap:12},studentAvatar:{width:58,height:58,borderRadius:14},studentAvatarEmpty:{width:58,height:58,borderRadius:14,backgroundColor:'#303640',alignItems:'center',justifyContent:'center'},openCard:{fontSize:11,color:'#facc15',fontWeight:'700',marginTop:4},photoPick:{alignSelf:'flex-start'},detailScroll:{flexGrow:1,justifyContent:'center'},detailHead:{flexDirection:'row',alignItems:'center',gap:12},detailPhoto:{width:82,height:82,borderRadius:18},detailPhotoEmpty:{width:82,height:82,borderRadius:18,backgroundColor:'#303640',alignItems:'center',justifyContent:'center'},sectionTitle:{fontSize:16,fontWeight:'900',color:'#facc15',marginTop:15,marginBottom:6},historyRow:{paddingVertical:8,borderTopWidth:1,borderTopColor:'#343943'},historyMain:{color:'#e5e7eb',fontWeight:'800'},
  formCard: { backgroundColor: '#1b2028', borderColor: '#facc15', borderWidth: 1, borderRadius: 20, padding: 16, marginBottom: 14, gap: 9 },
  formTitle: { fontSize: 20, fontWeight: '900', color: '#f8fafc' },
  fieldLabel: { color: '#cbd5e1', fontWeight: '800', marginTop: 5, marginBottom: -2 },
  phone: { color: '#facc15', fontWeight: '800', marginTop: 6 },
  input: { backgroundColor: '#252b35', color: '#f8fafc', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#424b59' },
  twoColumns: { flexDirection: 'row', gap: 8 },
  half: { flex: 1, minWidth: 0 },
  comment: { minHeight: 65, textAlignVertical: 'top' },
  card: { backgroundColor: '#1b2028', borderWidth: 1, borderColor: '#343b46', padding: 17, borderRadius: 19, marginBottom: 12 },
  name: { fontSize: 18, fontWeight: '900', color: '#f8fafc' },
  muted: { color: '#aab4c2', marginTop: 6 },
  remaining: { color: '#facc15', fontWeight: '900', marginTop: 10 },
  commentText: { color: '#475569', marginTop: 8 },
  empty: { color: '#64748b', textAlign: 'center', padding: 20 },
  assignmentLabel: { color: '#334155', fontWeight: '700', marginTop: 4 },
  assignmentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  assignmentChip: { backgroundColor: '#292f39', borderRadius: 11, paddingVertical: 9, paddingHorizontal: 11 },
  assignmentChipActive: { backgroundColor: '#3a3218', borderWidth: 1, borderColor: '#facc15' },
  assignmentText: { color: '#f8fafc', fontWeight: '700', fontSize: 12 },
});
