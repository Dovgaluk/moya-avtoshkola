import React, { useEffect, useMemo, useState } from 'react';
import { useThemedStyles } from '../ThemeContext';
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
import { Appointment, Instructor, Methodist, Payment, Student } from '../types';
import DatePickerField from '../Components/DatePickerField';

type Props = {
  students: Student[];
  onStudentsChange?: (students: Student[]) => void;
  instructors?: Instructor[];
  appointments?: Appointment[];
  payments?: Payment[];
  methodists?: Methodist[];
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
  methodistId: '',
  group: '',
  startDate: '',
  endDate: '',
};

export default function StudentsScreen({ students, onStudentsChange, instructors = [], appointments = [], payments = [], methodists = [], theme='dark' }: Props) {
  const themedStyles = useThemedStyles(styles);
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
      methodistId: student.methodistId || '',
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
          ? { ...student, fullName, phone: normalizePhone(form.phone), packageLessons, drivenHours, price, paid, category: form.category.trim(), comment: form.comment.trim(), instructorId: form.instructorId || undefined, methodistId: form.methodistId || undefined, photoUri:photoUri||undefined, group:form.group.trim(), startDate:form.startDate||undefined, endDate:form.endDate||undefined }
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
        methodistId: form.methodistId || undefined,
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
    <View style={[themedStyles.screen,dark&&{backgroundColor:'#101216'}]}>
      <Text style={[themedStyles.title,dark&&{color:'#f8fafc'}]}>Ученики</Text>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Поиск по ФИО или телефону"
        style={[themedStyles.search,dark&&{backgroundColor:'#1b1d22',color:'#f8fafc',borderWidth:1,borderColor:'#30343b'}]}
      />
      <View style={themedStyles.toolbar}>
        <TouchableOpacity style={themedStyles.primaryButton} onPress={startAdd}>
          <Text style={themedStyles.primaryButtonText}>+ Добавить ученика</Text>
        </TouchableOpacity>
        <TouchableOpacity style={themedStyles.secondaryButton} onPress={() => setShowArchived(!showArchived)}>
          <Text style={themedStyles.secondaryButtonText}>{showArchived ? 'Активные' : 'Архив'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={themedStyles.list} automaticallyAdjustKeyboardInsets={true}>


        {filtered.map((student) => {
          const usedLessons = Math.floor(student.drivenHours / 2);
          const remaining = Math.max(0, student.packageLessons - usedLessons);
          const debt = Math.max(0, student.debtOverride ?? (student.price - student.paid));
          return (
            <View key={student.id} style={[themedStyles.card,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#30343b'}]}>
              <TouchableOpacity onPress={()=>setDetailStudent(student)} style={themedStyles.studentCardHead}>{student.photoUri?<Image source={{uri:student.photoUri}} style={themedStyles.studentAvatar}/>:<View style={themedStyles.studentAvatarEmpty}><Text style={{fontSize:24}}>👤</Text></View>}<View style={{flex:1}}><Text style={[themedStyles.name,dark&&{color:'#f8fafc'}]}>{student.fullName}</Text><Text style={themedStyles.openCard}>Открыть карточку ученика ›</Text></View></TouchableOpacity>
              <TouchableOpacity disabled={!student.phone} onPress={() => Linking.openURL(`tel:${phoneForDial(student.phone)}`)}><Text style={themedStyles.phone}>{phoneForDisplay(student.phone)}</Text></TouchableOpacity>
              <Text style={[themedStyles.muted,dark&&{color:'#a1a1aa'}]}>Категория: {student.category || '—'}</Text>
              {!!student.group&&<Text style={[themedStyles.muted,dark&&{color:'#a1a1aa'}]}>Группа: {student.group}</Text>}<Text style={themedStyles.remaining}>Осталось занятий: {remaining} из {student.packageLessons}</Text>
              <Text style={[themedStyles.muted,dark&&{color:'#a1a1aa'}]}>Проведено часов: {student.drivenHours} · Долг: {debt.toLocaleString('ru-RU')} ₽</Text>
              <Text style={[themedStyles.muted,dark&&{color:'#a1a1aa'}]}>Инструктор: {instructors.find((x) => x.id === student.instructorId)?.fullName || 'Не назначен'}</Text>
              {!!student.comment && <Text style={[themedStyles.commentText,dark&&{color:'#cbd5e1'}]}>{student.comment}</Text>}
              <View style={themedStyles.toolbar}>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Редактировать ученика" style={[themedStyles.secondaryButton,{minWidth:42,alignItems:'center'}]} onPress={() => startEdit(student)}>
                  <Text style={[themedStyles.secondaryButtonText,{fontSize:19}]}>✎</Text>
                </TouchableOpacity>
                {!showArchived && (
                  <TouchableOpacity style={themedStyles.secondaryButton} onPress={() => addHours(student)}>
                    <Text style={themedStyles.secondaryButtonText}>Занятие +2 часа</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={themedStyles.secondaryButton} onPress={() => toggleArchive(student)}>
                  <Text style={themedStyles.secondaryButtonText}>{student.archived ? 'Вернуть' : 'В архив'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
        {filtered.length === 0 && <Text style={[themedStyles.empty,dark&&{color:'#a1a1aa'}]}>Учеников пока нет.</Text>}
      </ScrollView>
      <Modal visible={showForm} transparent animationType="slide" onRequestClose={() => setShowForm(false)}>
        <View style={themedStyles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={themedStyles.modalKeyboard}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={themedStyles.modalScroll}>
          <View style={[themedStyles.formCard,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#30343b'}]}>
            <Text style={[themedStyles.formTitle,dark&&{color:'#f8fafc'}]}>{editingId ? 'Редактировать ученика' : 'Новый ученик'}</Text>
            <TouchableOpacity onPress={pickPhoto} style={themedStyles.photoPick}>{photoUri?<Image source={{uri:photoUri}} style={themedStyles.studentAvatar}/>:<View style={themedStyles.studentAvatarEmpty}><Text style={{fontSize:24}}>＋</Text><Text style={themedStyles.openCard}>Добавить фото</Text></View>}</TouchableOpacity>
            <Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>ФИО ученика *</Text>
            <TextInput style={[themedStyles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Фамилия Имя Отчество" value={form.fullName} onChangeText={(v) => setField('fullName', v)} />
            <Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Номер телефона</Text>
            <TextInput style={[themedStyles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="+7 (___) ___ __ __" value={form.phone} onChangeText={(v) => setField('phone', v.replace(/[^0-9+() -]/g, '').slice(0, 20))} keyboardType="phone-pad" maxLength={20} />
            <Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Обучение</Text>
            <View style={themedStyles.twoColumns}>
              <TextInput style={[themedStyles.input, themedStyles.half,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Количество занятий" value={form.packageLessons} onChangeText={(v) => setField('packageLessons', v)} keyboardType="numeric" />
              <TextInput style={[themedStyles.input, themedStyles.half,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Проведено часов" value={form.drivenHours} onChangeText={(v) => setField('drivenHours', v)} keyboardType="numeric" />
            </View>
            <Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Стоимость и оплата</Text>
            <View style={themedStyles.twoColumns}>
              <TextInput style={[themedStyles.input, themedStyles.half,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Стоимость, ₽" value={form.price} onChangeText={(v) => setField('price', v)} keyboardType="numeric" />
              <TextInput style={[themedStyles.input, themedStyles.half,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Оплачено, ₽" value={form.paid} onChangeText={(v) => setField('paid', v)} keyboardType="numeric" />
            </View>
            <Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Категория водительских прав</Text>
            <TextInput style={[themedStyles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Например, B" value={form.category} onChangeText={(v) => setField('category', v)} />
            <Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Группа</Text><TextInput style={[themedStyles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Например, Группа 12" value={form.group} onChangeText={(v)=>setField('group',v)}/>
            <DatePickerField label="Дата начала обучения" value={form.startDate} onChange={(v)=>setField('startDate',v)} dark={dark}/><DatePickerField label="Дата окончания обучения" value={form.endDate} onChange={(v)=>setField('endDate',v)} dark={dark}/>
            <Text style={[themedStyles.assignmentLabel,dark&&{color:'#cbd5e1'}]}>Инструктор</Text>
            <View style={themedStyles.assignmentRow}>
              <TouchableOpacity style={[themedStyles.assignmentChip, !form.instructorId && themedStyles.assignmentChipActive]} onPress={() => setField('instructorId', '')}><Text style={themedStyles.assignmentText}>Не назначен</Text></TouchableOpacity>
              {instructors.map((instructor) => <TouchableOpacity key={instructor.id} style={[themedStyles.assignmentChip, form.instructorId === instructor.id && themedStyles.assignmentChipActive]} onPress={() => setField('instructorId', instructor.id)}><Text style={themedStyles.assignmentText}>{instructor.fullName}</Text></TouchableOpacity>)}
            </View>
            <Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Комментарий</Text>
            <TextInput style={[themedStyles.input, themedStyles.comment,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Дополнительная информация" value={form.comment} onChangeText={(v) => setField('comment', v)} multiline />
            <View style={themedStyles.toolbar}>
              <TouchableOpacity style={themedStyles.primaryButton} onPress={saveStudent}>
                <Text style={themedStyles.primaryButtonText}>Сохранить</Text>
              </TouchableOpacity>
              <TouchableOpacity style={themedStyles.secondaryButton} onPress={() => { setEditingId(null); setForm(emptyForm); setShowForm(false); }}>
                <Text style={themedStyles.secondaryButtonText}>Отмена</Text>
              </TouchableOpacity>
            </View>
          </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
      <Modal visible={!!detailStudent} transparent animationType="slide" onRequestClose={()=>setDetailStudent(null)}><View style={themedStyles.modalOverlay}><ScrollView contentContainerStyle={themedStyles.detailScroll}><View style={[themedStyles.formCard,dark&&{backgroundColor:'#1b1d22',borderColor:'#3b4049'}]}>{!!detailStudent&&<>
        <View style={themedStyles.detailHead}>{detailStudent.photoUri?<Image source={{uri:detailStudent.photoUri}} style={themedStyles.detailPhoto}/>:<View style={themedStyles.detailPhotoEmpty}><Text style={{fontSize:30}}>👤</Text></View>}<View style={{flex:1}}><Text style={[themedStyles.formTitle,dark&&{color:'#f8fafc'}]}>{detailStudent.fullName}</Text><Text style={themedStyles.phone}>{phoneForDisplay(detailStudent.phone)}</Text><Text style={themedStyles.muted}>Категория: {detailStudent.category||'—'} · Группа: {detailStudent.group||'—'}</Text><Text style={themedStyles.muted}>Инструктор: {instructors.find(x=>x.id===detailStudent.instructorId)?.fullName||'Не назначен'}</Text><Text style={themedStyles.muted}>Методист: {methodists.find(x=>x.id===detailStudent.methodistId)?.fullName||'Не назначен'}</Text><Text style={themedStyles.muted}>Статус: {detailStudent.archived?'В архиве':'Обучается'}</Text><Text style={themedStyles.muted}>Обучение: {detailStudent.startDate?detailStudent.startDate.split('-').reverse().join('.'):'—'} — {detailStudent.endDate?detailStudent.endDate.split('-').reverse().join('.'):'—'}</Text></View></View>
        {!!detailStudent.group&&<Text style={[themedStyles.muted,dark&&{color:'#a1a1aa'}]}>Группа: {detailStudent.group}</Text>}<Text style={themedStyles.remaining}>Осталось занятий: {Math.max(0,detailStudent.packageLessons-Math.floor(detailStudent.drivenHours/2))} из {detailStudent.packageLessons}</Text><Text style={themedStyles.muted}>Проведено: {Math.floor(detailStudent.drivenHours/2)} занятий · {detailStudent.drivenHours} часов</Text><Text style={themedStyles.muted}>Стоимость: {detailStudent.price.toLocaleString('ru-RU')} ₽ · Оплачено: {detailStudent.paid.toLocaleString('ru-RU')} ₽ · Долг: {Math.max(0,detailStudent.debtOverride ?? (detailStudent.price-detailStudent.paid)).toLocaleString('ru-RU')} ₽</Text><Text style={themedStyles.sectionTitle}>История занятий</Text>{appointments.filter(a=>a.studentId===detailStudent.id).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).map(a=><View key={a.id} style={themedStyles.historyRow}><Text style={themedStyles.historyMain}>{a.date.split('-').reverse().join('.')} · {a.time} · {a.duration} ч</Text><Text style={themedStyles.muted}>{a.status} · {instructors.find(i=>i.id===a.instructorId)?.fullName||'Инструктор не указан'}</Text></View>)}{appointments.filter(a=>a.studentId===detailStudent.id).length===0&&<Text style={themedStyles.muted}>Записей пока нет.</Text>}<Text style={themedStyles.sectionTitle}>Платежи</Text>{payments.filter(p=>p.studentId===detailStudent.id||p.studentName===detailStudent.fullName).sort((a,b)=>b.date.localeCompare(a.date)).map(p=><View key={p.id} style={themedStyles.historyRow}><Text style={themedStyles.historyMain}>{p.date.split('-').reverse().join('.')} · {p.amount.toLocaleString('ru-RU')} ₽</Text>{!!p.method&&<Text style={themedStyles.muted}>Способ оплаты: {p.method}</Text>}{!!p.note&&<Text style={themedStyles.muted}>{p.note}</Text>}</View>)}{payments.filter(p=>p.studentId===detailStudent.id||p.studentName===detailStudent.fullName).length===0&&<Text style={themedStyles.muted}>Платежей пока нет.</Text>}<View style={themedStyles.toolbar}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Редактировать карточку ученика" style={themedStyles.primaryButton} onPress={()=>{const st=detailStudent;setDetailStudent(null);startEdit(st);}}><Text style={themedStyles.primaryButtonText}>✎</Text></TouchableOpacity><TouchableOpacity style={themedStyles.secondaryButton} onPress={()=>setDetailStudent(null)}><Text style={themedStyles.secondaryButtonText}>Закрыть</Text></TouchableOpacity></View>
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
