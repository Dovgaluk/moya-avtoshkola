import React, { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Linking, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Appointment, Instructor, Student, Vehicle } from '../types';
import { dateInputToISO, dateInputDisplay, displayDate, formatRuPhoneInput, formatRuPhoneDisplay, phoneForDial } from '../Lib/format';

type Props = {
  instructors: Instructor[];
  onChange: (items: Instructor[]) => void;
  students: Student[];
  appointments: Appointment[];
  onAppointmentsChange: (items: Appointment[]) => void;
  vehicles?: Vehicle[];
  onVehiclesChange?: (items: Vehicle[]) => void;
  theme?: 'dark'|'light';
};

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const emptyAppointment = { date: '', time: '', studentId: '', status: 'Запланировано' as Appointment['status'] };

export default function InstructorsScreen({ instructors, onChange, students, appointments, onAppointmentsChange, vehicles = [], onVehiclesChange, theme='dark' }: Props) {
  const dark=theme==='dark';
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [car, setCar] = useState('');
  const [plate, setPlate] = useState('');
  const [description, setDescription] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [appointmentForm, setAppointmentForm] = useState(emptyAppointment);

  const activeStudents = useMemo(() => students.filter(student => !student.archived), [students]);
  const reset = () => { setEditingId(null); setName(''); setPhone(''); setCar(''); setPlate(''); setDescription(''); setSelectedVehicleId(''); };
  const add = () => {
    if (!name.trim()) { Alert.alert('Укажите ФИО', 'Введите имя инструктора.'); return; }
    const id = editingId || makeId();
    const selectedVehicle = vehicles.find(v => v.id === selectedVehicleId);
    const item: Instructor = { id, fullName: name.trim(), phone: phone.trim(), car: selectedVehicle?.name || car.trim(), plate: selectedVehicle?.plate || plate.trim(), description: description.trim(), vehicleId: selectedVehicle?.id };
    onChange(editingId ? instructors.map(x => x.id === editingId ? item : x) : [...instructors, item]);
    const previousVehicleId = instructors.find(x => x.id === id)?.vehicleId;
    onVehiclesChange?.(vehicles.map(v => ((v.instructorId === id || v.id === previousVehicleId) && v.id !== selectedVehicleId) ? { ...v, instructorId: undefined } : v.id === selectedVehicleId ? { ...v, instructorId: id } : v));
    reset();
  };
  const edit = (item: Instructor) => { setEditingId(item.id); setName(item.fullName); setPhone(item.phone); setCar(item.car); setPlate(item.plate); setDescription(item.description); setSelectedVehicleId(item.vehicleId || vehicles.find(v => v.instructorId === item.id)?.id || ''); };
  const remove = (item: Instructor) => {
    const linked = appointments.filter(a => a.instructorId === item.id && a.status !== 'Отменено');
    if (linked.length) { Alert.alert('Нельзя удалить инструктора', `У него есть активные записи: ${linked.length}. Сначала перенесите или отмените их.`); return; }
    Alert.alert('Удалить инструктора?', item.fullName, [{ text: 'Отмена', style: 'cancel' }, { text: 'Удалить', style: 'destructive', onPress: () => { onChange(instructors.filter(x => x.id !== item.id)); onVehiclesChange?.(vehicles.map(v => v.instructorId === item.id || v.id === item.vehicleId ? { ...v, instructorId: undefined } : v)); } }]);
  };

  const openAppointment = (item: Appointment) => {
    setEditingAppointment(item);
    setAppointmentForm({ date: displayDate(item.date), time: item.time, studentId: item.studentId, status: item.status });
  };
  const closeAppointment = () => setEditingAppointment(null);
  const saveAppointment = () => {
    if (!editingAppointment) return;
    const date = dateInputToISO(appointmentForm.date);
    const time = appointmentForm.time.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { Alert.alert('Проверьте дату', 'Введите дату в формате ДД.ММ.ГГГГ.'); return; }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) { Alert.alert('Проверьте время', 'Введите время в формате ЧЧ:ММ.'); return; }
    const student = activeStudents.find(x => x.id === appointmentForm.studentId);
    if (!student) { Alert.alert('Выберите ученика', 'Для записи нужен активный ученик.'); return; }
    const collision = appointments.some(a => a.id !== editingAppointment.id && a.instructorId === editingAppointment.instructorId && a.date === date && a.time === time && a.status !== 'Отменено' && appointmentForm.status !== 'Отменено');
    if (collision) { Alert.alert('Время занято', 'У этого инструктора уже есть другая запись на выбранные дату и время.'); return; }
    onAppointmentsChange(appointments.map(a => a.id === editingAppointment.id ? { ...a, date, time, studentId: student.id, studentName: student.fullName, status: appointmentForm.status } : a));
    closeAppointment();
  };

  return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'} keyboardVerticalOffset={Platform.OS==='ios'?72:18}><ScrollView style={[s.screen,dark&&{backgroundColor:'#101216'}]} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <Text style={[s.heading,dark&&{color:'#f8fafc'}]}>Инструкторы</Text>
    <Text style={[s.sub,dark&&{color:'#a1a1aa'}]}>Карточки инструкторов и управление их записями на занятия.</Text>
    <View style={[s.card,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#30343b'}]}>
      <Text style={[s.section,dark&&{color:'#f8fafc'}]}>{editingId ? 'Редактирование инструктора' : 'Новый инструктор'}</Text>
      <Text style={[s.label,dark&&{color:'#cbd5e1'}]}>ФИО инструктора</Text><TextInput value={name} onChangeText={setName} placeholder="Иванов Иван Иванович" style={[s.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]}/>
      <Text style={[s.label,dark&&{color:'#cbd5e1'}]}>Телефон</Text><TextInput value={phone} onChangeText={v=>setPhone(formatRuPhoneInput(v))} placeholder="+7 ..." keyboardType="phone-pad" style={[s.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]}/>
      <Text style={[s.label,dark&&{color:'#cbd5e1'}]}>Закрепить автомобиль из автопарка</Text>
      <View style={s.vehiclePicker}>
        <TouchableOpacity onPress={()=>{setSelectedVehicleId('');setCar('');setPlate('')}} style={[s.vehicleChip,!selectedVehicleId&&s.vehicleChipOn]}><Text style={[s.vehicleText,dark&&{color:'#e5e7eb'}]}>Не выбран</Text></TouchableOpacity>
        {vehicles.filter(v=>!v.instructorId||v.instructorId===editingId).map(v=><TouchableOpacity key={v.id} onPress={()=>{setSelectedVehicleId(v.id);setCar(v.name);setPlate(v.plate);}} style={[s.vehicleChip,selectedVehicleId===v.id&&s.vehicleChipOn]}><Text style={[s.vehicleText,dark&&{color:'#e5e7eb'}]}>{v.name} · {v.plate||'без номера'}</Text></TouchableOpacity>)}
      </View>
      {!selectedVehicleId&&<><Text style={[s.label,dark&&{color:'#cbd5e1'}]}>Автомобиль (если не добавлен в автопарк)</Text><TextInput value={car} onChangeText={setCar} placeholder="Марка и модель" style={[s.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]}/><Text style={[s.label,dark&&{color:'#cbd5e1'}]}>Государственный номер</Text><TextInput value={plate} onChangeText={setPlate} placeholder="А000АА 00" style={[s.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]}/></>}
      <Text style={[s.label,dark&&{color:'#cbd5e1'}]}>Описание автомобиля</Text><TextInput value={description} onChangeText={setDescription} placeholder="Цвет, коробка передач и другое" style={[s.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]}/>
      <TouchableOpacity style={s.add} onPress={add}><Text style={s.addText}>{editingId ? 'Сохранить изменения' : 'Добавить инструктора'}</Text></TouchableOpacity>
      {editingId && <TouchableOpacity style={s.cancel} onPress={reset}><Text style={s.cancelText}>Отмена</Text></TouchableOpacity>}
    </View>

    <View style={[s.card,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#30343b'}]}>
      <Text style={[s.section,dark&&{color:'#f8fafc'}]}>Список инструкторов ({instructors.length})</Text>
      {instructors.length === 0 ? <Text style={[s.empty,dark&&{color:'#a1a1aa'}]}>Пока инструкторов нет. Добавьте первого выше.</Text> : instructors.map(item => {
        const linkedAppointments = appointments.filter(a => a.instructorId === item.id).sort((a,b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
        return <View key={item.id} style={s.person}>
          <Text style={[s.name,dark&&{color:'#f8fafc'}]}>{item.fullName}</Text>
          {!!item.phone && <TouchableOpacity onPress={()=>Linking.openURL(`tel:${phoneForDial(item.phone)}`)}><Text style={[s.detail,dark&&{color:'#a1a1aa'}]}>Телефон: {formatRuPhoneDisplay(item.phone)}</Text></TouchableOpacity>}
          {!!item.car && <Text style={[s.detail,dark&&{color:'#a1a1aa'}]}>Автомобиль: {item.car}</Text>}
          {!!item.plate && <Text style={[s.detail,dark&&{color:'#a1a1aa'}]}>Госномер: {item.plate}</Text>}
          {!!item.description && <Text style={[s.detail,dark&&{color:'#a1a1aa'}]}>{item.description}</Text>}
          <View style={s.actions}><TouchableOpacity onPress={() => edit(item)}><Text style={s.edit}>Изменить</Text></TouchableOpacity><TouchableOpacity onPress={() => remove(item)}><Text style={s.delete}>Удалить</Text></TouchableOpacity></View>
          <View style={s.bookingSection}>
            <Text style={[s.bookingHeading,dark&&{color:'#f8fafc'}]}>Записи ({linkedAppointments.length})</Text>
            {linkedAppointments.length === 0 ? <Text style={s.emptySmall}>Записей пока нет.</Text> : linkedAppointments.map(a => <View key={a.id} style={s.bookingRow}>
              <View style={s.bookingInfo}><Text style={[s.bookingName,dark&&{color:'#f8fafc'}]}>{a.studentName}</Text><Text style={[s.detail,dark&&{color:'#a1a1aa'}]}>{displayDate(a.date)} · {a.time} · {a.duration} ч</Text><Text style={[s.status, a.status === 'Отменено' && s.statusCancelled, a.status === 'Проведено' && s.statusDone]}>{a.status}</Text></View>
              <TouchableOpacity style={s.editBooking} onPress={() => openAppointment(a)}><Text style={s.editBookingText}>Изменить</Text></TouchableOpacity>
            </View>)}
          </View>
        </View>;
      })}
    </View>

    <Modal visible={!!editingAppointment} transparent animationType="slide" onRequestClose={closeAppointment}>
      <View style={s.overlay}><View style={[s.modal,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#facc15'}]}>
        <View style={s.modalHead}><Text style={s.modalTitle}>Изменить запись</Text><TouchableOpacity onPress={closeAppointment}><Text style={s.close}>✕</Text></TouchableOpacity></View>
        <Text style={[s.label,dark&&{color:'#cbd5e1'}]}>Дата (ДД.ММ.ГГГГ)</Text><TextInput value={dateInputDisplay(appointmentForm.date)} onChangeText={v => setAppointmentForm(x => ({ ...x, date: dateInputToISO(v) }))} style={[s.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="20.12.2026"/>
        <Text style={[s.label,dark&&{color:'#cbd5e1'}]}>Время (ЧЧ:ММ)</Text><TextInput value={appointmentForm.time} onChangeText={v => setAppointmentForm(x => ({ ...x, time: v }))} style={[s.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="09:00" keyboardType="numbers-and-punctuation"/>
        <Text style={[s.label,dark&&{color:'#cbd5e1'}]}>Ученик</Text>
        <ScrollView style={[s.studentPicker,dark&&{borderColor:'#424b59'}]} nestedScrollEnabled>{activeStudents.map(student => <TouchableOpacity key={student.id} onPress={() => setAppointmentForm(x => ({ ...x, studentId: student.id }))} style={[s.studentOption,dark&&{borderBottomColor:'#343b46'},appointmentForm.studentId === student.id && s.studentOptionActive]}><Text style={[s.studentOptionText,dark&&{color:'#e5e7eb'}]}>{student.fullName}</Text>{appointmentForm.studentId === student.id && <Text style={s.check}>✓</Text>}</TouchableOpacity>)}</ScrollView>
        <Text style={[s.label,dark&&{color:'#cbd5e1'}]}>Статус занятия</Text><View style={s.statusChoices}>{(['Запланировано', 'Проведено', 'Отменено'] as Appointment['status'][]).map(status => <TouchableOpacity key={status} onPress={() => setAppointmentForm(x => ({ ...x, status }))} style={[s.statusChoice, appointmentForm.status === status && s.statusChoiceActive]}><Text style={s.statusChoiceText}>{status}</Text></TouchableOpacity>)}</View>
        <TouchableOpacity style={s.add} onPress={saveAppointment}><Text style={s.addText}>Сохранить запись</Text></TouchableOpacity>
        <TouchableOpacity style={s.cancel} onPress={closeAppointment}><Text style={s.cancelText}>Отмена</Text></TouchableOpacity>
      </View></View>
    </Modal>
  </ScrollView></KeyboardAvoidingView>;
}

const s = StyleSheet.create({
  screen:{flex:1,backgroundColor:'#f1f5f9'},content:{padding:16,paddingBottom:36},heading:{fontSize:24,fontWeight:'800',color:'#1f2937'},sub:{color:'#64748b',marginTop:5,marginBottom:14,lineHeight:20},card:{backgroundColor:'#fff',borderColor:'#e2e8f0',borderWidth:1,borderRadius:20,padding:17,marginBottom:14},section:{fontSize:18,fontWeight:'800',color:'#1f2937',marginBottom:12},label:{color:'#334155',fontWeight:'700',marginTop:9,marginBottom:5},input:{borderWidth:1,borderColor:'#cbd5e1',borderRadius:12,paddingHorizontal:13,paddingVertical:12,color:'#0f172a',backgroundColor:'#fff'},add:{backgroundColor:'#facc15',padding:14,borderRadius:10,alignItems:'center',marginTop:15},addText:{color:'#171717',fontWeight:'800'},empty:{color:'#64748b',lineHeight:21},person:{borderTopWidth:1,borderTopColor:'#e2e8f0',paddingTop:12,marginTop:12},name:{fontSize:16,fontWeight:'800',color:'#1f2937'},detail:{color:'#475569',marginTop:4,fontSize:12},delete:{color:'#dc2626',fontWeight:'700',marginTop:10},edit:{color:'#dc2626',fontWeight:'700',marginTop:10,marginRight:22},actions:{flexDirection:'row'},cancel:{padding:12,alignItems:'center',marginTop:6},cancelText:{color:'#475569',fontWeight:'700'},bookingSection:{marginTop:14,paddingTop:12,borderTopWidth:1,borderTopColor:'#e2e8f0'},bookingHeading:{fontSize:15,fontWeight:'800',color:'#334155',marginBottom:8},emptySmall:{color:'#94a3b8',fontSize:12},bookingRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:9,borderTopWidth:1,borderTopColor:'#f1f5f9'},bookingInfo:{flex:1},bookingName:{fontWeight:'800',color:'#1e293b'},status:{fontSize:11,color:'#ef4444',marginTop:3},statusCancelled:{color:'#dc2626'},statusDone:{color:'#15803d'},editBooking:{paddingVertical:8,paddingHorizontal:11,backgroundColor:'#fff1f2',borderRadius:8,marginLeft:8},editBookingText:{color:'#dc2626',fontWeight:'800',fontSize:12},overlay:{flex:1,backgroundColor:'rgba(15,23,42,0.55)',justifyContent:'center',padding:15},modal:{backgroundColor:'#fff',borderRadius:18,padding:17,maxHeight:'90%'},modalHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},modalTitle:{fontSize:20,fontWeight:'800',color:'#1f2937',flex:1},close:{fontSize:22,color:'#64748b',padding:5},studentPicker:{maxHeight:155,borderWidth:1,borderColor:'#e2e8f0',borderRadius:10},studentOption:{padding:11,borderBottomWidth:1,borderBottomColor:'#e2e8f0',flexDirection:'row',justifyContent:'space-between'},studentOptionActive:{backgroundColor:'#fee2e2'},studentOptionText:{color:'#334155',fontWeight:'600'},check:{color:'#dc2626',fontWeight:'900'},statusChoices:{gap:7},statusChoice:{padding:10,borderWidth:1,borderColor:'#cbd5e1',borderRadius:8},statusChoiceActive:{backgroundColor:'#fee2e2',borderColor:'#ef4444'},statusChoiceText:{color:'#334155',fontWeight:'700'}
});
