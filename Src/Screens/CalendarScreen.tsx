import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Appointment, Instructor, Student, WorkSlot } from '../types';

type Props = {
  students: Student[];
  appointments: Appointment[];
  onAppointmentsChange: (items: Appointment[]) => void;
  instructors: Instructor[];
  workSlots: WorkSlot[];
  onWorkSlotsChange: (items: WorkSlot[]) => void;
  theme?: 'dark'|'light';
};
const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const monday = (d: Date) => { const x = new Date(d); x.setDate(x.getDate()-((x.getDay()+6)%7)); x.setHours(0,0,0,0); return x; };
const names = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const pad = (n: number) => String(n).padStart(2,'0');

function Wheel({ values, value, onChange, dark=false }: { values: number[]; value: number; onChange: (n:number)=>void; dark?: boolean }) {
  const ref = useRef<ScrollView>(null);
  useEffect(() => { const t=setTimeout(()=>ref.current?.scrollTo({y:value*44,animated:false}),70); return ()=>clearTimeout(t); },[value]);
  return <ScrollView ref={ref} style={[s.wheel,dark&&{backgroundColor:'#252b35'}]} contentContainerStyle={s.wheelContent} showsVerticalScrollIndicator={false} snapToInterval={44} decelerationRate="fast"
    onMomentumScrollEnd={e=>onChange(values[Math.max(0,Math.min(values.length-1,Math.round(e.nativeEvent.contentOffset.y/44)))])}>
    {values.map(n=><View key={n} style={s.wheelItem}><Text style={[s.wheelText,dark&&{color:'#cbd5e1'},n===value&&s.wheelActive]}>{pad(n)}</Text></View>)}
  </ScrollView>;
}

export default function CalendarScreen({students,appointments,onAppointmentsChange,instructors,workSlots,onWorkSlotsChange,theme='dark'}:Props) {
  const dark=theme==='dark';
  const [week,setWeek]=useState(()=>monday(new Date()));
  const [instructorId,setInstructorId]=useState(instructors[0]?.id||'');
  const [editing,setEditing]=useState<WorkSlot|null>(null);
  const [isNew,setIsNew]=useState(false);
  const [hour,setHour]=useState(9);
  const [minute,setMinute]=useState(0);
  const [studentId,setStudentId]=useState(students.find(x=>!x.archived)?.id||'');
  const activeStudents=students.filter(x=>!x.archived);
  const days=useMemo(()=>Array.from({length:7},(_,i)=>{const d=new Date(week);d.setDate(d.getDate()+i);return dateKey(d);}),[week]);
  const slots=workSlots.filter(x=>x.instructorId===instructorId&&days.includes(x.date)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const booking=(slot:WorkSlot)=>appointments.find(a=>a.date===slot.date&&a.time===slot.time&&a.instructorId===slot.instructorId&&a.status!=='Отменено');
  const close=()=>{setEditing(null);setIsNew(false);};
  const open=(slot:WorkSlot|null,date:string)=>{
    if(!instructorId){Alert.alert('Выберите инструктора','Сначала добавьте и выберите инструктора.');return;}
    const [h,m]=(slot?.time||'09:00').split(':').map(Number);
    setHour(h);setMinute(m);setEditing(slot||{id:'',instructorId,date,time:'09:00'});setIsNew(!slot);
    setStudentId(activeStudents[0]?.id||'');
  };
  const time=`${pad(hour)}:${pad(minute)}`;
  const save=()=>{
    if(!editing)return;
    if(workSlots.some(x=>x.instructorId===instructorId&&x.date===editing.date&&x.time===time&&x.id!==editing.id)){Alert.alert('Время уже добавлено','Выберите другое время.');return;}
    if(isNew) onWorkSlotsChange([...workSlots,{id:makeId(),instructorId,date:editing.date,time}]);
    else {
      onWorkSlotsChange(workSlots.map(x=>x.id===editing.id?{...x,time}:x));
      if(editing.time!==time) onAppointmentsChange(appointments.map(a=>a.date===editing.date&&a.time===editing.time&&a.instructorId===instructorId&&a.status!=='Отменено'?{...a,time}:a));
    }
    close();
  };
  const remove=()=>{
    if(!editing||isNew)return;
    if(booking(editing)){Alert.alert('Слот занят','Сначала отмените запись ученика.');return;}
    Alert.alert('Удалить свободный слот?',`${editing.date.split('-').reverse().join('.')} · ${editing.time}`,[
      {text:'Отмена',style:'cancel'},
      {text:'Удалить',style:'destructive',onPress:()=>{onWorkSlotsChange(workSlots.filter(x=>x.id!==editing.id));close();}}
    ]);
  };
  const book=()=>{
    if(!editing)return;
    const student=activeStudents.find(x=>x.id===studentId);
    if(!student){Alert.alert('Выберите ученика','Сначала добавьте ученика.');return;}
    if(appointments.some(a=>a.date===editing.date&&a.time===time&&a.instructorId===instructorId&&a.status!=='Отменено')){Alert.alert('Время занято','На это время уже есть запись.');return;}
    const item:Appointment={id:makeId(),date:editing.date,time,duration:2,studentId:student.id,studentName:student.fullName,status:'Запланировано',note:'',instructorId};
    if(isNew) onWorkSlotsChange([...workSlots,{id:makeId(),instructorId,date:editing.date,time}]);
    else if(editing.time!==time) onWorkSlotsChange(workSlots.map(x=>x.id===editing.id?{...x,time}:x));
    onAppointmentsChange([...appointments,item]);close();
  };
  const cancelBooking=(slot:WorkSlot)=>{
    const a=booking(slot);if(!a)return;
    Alert.alert('Отменить запись?',`Ученик: ${a.studentName}`,[{text:'Назад',style:'cancel'},{text:'Отменить запись',style:'destructive',onPress:()=>onAppointmentsChange(appointments.map(x=>x.id===a.id?{...x,status:'Отменено'}:x))}]);
  };
  const copy=(from:string,to:string)=>{
    const source=workSlots.filter(x=>x.instructorId===instructorId&&x.date===from);
    if(!source.length){Alert.alert('Нет времени','В этом дне пока нет слотов.');return;}
    onWorkSlotsChange([...workSlots.filter(x=>!(x.instructorId===instructorId&&x.date===to)),...source.map(x=>({id:makeId(),instructorId,date:to,time:x.time}))]);
  };
  const shift=(n:number)=>{const d=new Date(week);d.setDate(d.getDate()+7*n);setWeek(d);close();};
  const currentBooking=editing&&!isNew?booking(editing):undefined;

  return <ScrollView style={[s.screen,dark&&{backgroundColor:'#101216'}]} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <Text style={[s.heading,dark&&{color:'#f8fafc'}]}>Расписание занятий</Text>
    <Text style={[s.subtitle,dark&&{color:'#a1a1aa'}]}>Свободное время ведётся отдельно для каждого инструктора.</Text>
    <View style={[s.card,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#30343b'}]}>
      <Text style={[s.label,dark&&{color:'#cbd5e1'}]}>Инструктор</Text>
      {instructors.length===0?<Text style={[s.hint,dark&&{color:'#a1a1aa'}]}>Сначала добавьте инструкторов в разделе «Инструкторы».</Text>:
        <View style={s.chips}>{instructors.map(x=><TouchableOpacity key={x.id} onPress={()=>{setInstructorId(x.id);close();}} style={[s.chip,dark&&{borderColor:'#424b59'},instructorId===x.id&&s.chipOn]}><Text style={[s.chipText,dark&&{color:'#e5e7eb'},instructorId===x.id&&s.chipTextOn]}>{x.fullName}</Text></TouchableOpacity>)}</View>}
      <View style={s.weekNav}>
        <TouchableOpacity onPress={()=>shift(-1)} style={[s.navButton,dark&&{backgroundColor:'#302a18'}]}><Text style={s.navArrow}>‹</Text></TouchableOpacity>
        <Text style={[s.weekText,dark&&{color:'#f8fafc'}]}>{days[0].slice(8,10)}.{days[0].slice(5,7)} — {days[6].slice(8,10)}.{days[6].slice(5,7)}</Text>
        <TouchableOpacity onPress={()=>shift(1)} style={[s.navButton,dark&&{backgroundColor:'#302a18'}]}><Text style={s.navArrow}>›</Text></TouchableOpacity>
      </View>
      {days.map((day,i)=>{
        const list=slots.filter(x=>x.date===day);
        return <View key={day} style={s.day}>
          <View style={s.dayHead}><Text style={[s.dayTitle,dark&&{color:'#f8fafc'}]}>{names[i]} {day.slice(8,10)}.{day.slice(5,7)}</Text><TouchableOpacity onPress={()=>open(null,day)} style={[s.addTime,dark&&{backgroundColor:'#302a18'}]}><Text style={s.addTimeText}>+ Добавить время</Text></TouchableOpacity></View>
          <View style={s.slotWrap}>{list.length===0?<Text style={[s.hint,dark&&{color:'#a1a1aa'}]}>Нет свободных слотов</Text>:list.map(slot=>{
            const a=booking(slot);
            return <TouchableOpacity key={slot.id} onPress={()=>open(slot,day)} style={[s.slot,dark&&{backgroundColor:'#193126'},a&&s.bookedSlot]}>
              <Text style={[s.slotTime,a&&s.bookedText]}>{slot.time}</Text>{!!a&&<Text style={s.studentName}>{a.studentName}</Text>}
            </TouchableOpacity>;
          })}</View>
          <View style={s.copyLine}><Text style={s.copyLabel}>Скопировать расписание этого дня:</Text>{days.filter(x=>x!==day).map(target=><TouchableOpacity key={target} onPress={()=>copy(day,target)}><Text style={s.copyDay}>{names[days.indexOf(target)]}</Text></TouchableOpacity>)}</View>
        </View>;
      })}
    </View>
    <Modal visible={!!editing} transparent animationType="slide" onRequestClose={close}>
      <View style={s.overlay}><View style={[s.modal,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#facc15'}]}>
        <View style={s.modalHead}><Text style={[s.modalTitle,dark&&{color:'#f8fafc'}]}>{isNew?'Добавить свободное время':'Настройки слота'}</Text><TouchableOpacity onPress={close}><Text style={s.close}>✕</Text></TouchableOpacity></View>
        {!!editing&&<Text style={[s.modalSub,dark&&{color:'#a1a1aa'}]}>{editing.date.split('-').reverse().join('.')} · {instructors.find(x=>x.id===instructorId)?.fullName||'Инструктор'}</Text>}
        <Text style={[s.label,dark&&{color:'#cbd5e1'}]}>Время начала</Text>
        <View style={s.wheelRow}><View style={s.wheelCol}><Text style={s.caption}>ЧАСЫ</Text><Wheel dark={dark} values={Array.from({length:24},(_,i)=>i)} value={hour} onChange={setHour}/></View><Text style={s.colon}>:</Text><View style={s.wheelCol}><Text style={s.caption}>МИНУТЫ</Text><Wheel dark={dark} values={Array.from({length:60},(_,i)=>i)} value={minute} onChange={setMinute}/></View></View>
        {currentBooking?<View style={[s.bookingBox,dark&&{backgroundColor:'#252b35'}]}><Text style={s.bookingTitle}>Слот занят</Text><Text style={[s.bookingStudent,dark&&{color:'#f8fafc'}]}>{currentBooking.studentName}</Text><TouchableOpacity onPress={()=>editing&&cancelBooking(editing)} style={s.cancelBooking}><Text style={s.cancelBookingText}>Отменить запись ученика</Text></TouchableOpacity></View>:
          <><Text style={[s.label,dark&&{color:'#cbd5e1'}]}>Записать ученика</Text>{activeStudents.length===0?<Text style={[s.hint,dark&&{color:'#a1a1aa'}]}>Сначала добавьте ученика в разделе «Ученики».</Text>:
            <ScrollView style={[s.studentList,dark&&{borderColor:'#424b59'}]} nestedScrollEnabled>{activeStudents.map(x=><TouchableOpacity key={x.id} onPress={()=>setStudentId(x.id)} style={[s.studentRow,dark&&{borderBottomColor:'#343b46'},studentId===x.id&&s.studentOn]}><Text style={[s.studentText,dark&&{color:'#e5e7eb'},studentId===x.id&&s.studentTextOn]}>{x.fullName}</Text>{studentId===x.id&&<Text style={s.check}>✓</Text>}</TouchableOpacity>)}</ScrollView>}</>}
        <TouchableOpacity onPress={save} style={s.primary}><Text style={s.primaryText}>{isNew?'Сохранить время':'Сохранить изменения'}</Text></TouchableOpacity>
        {!isNew&&!currentBooking&&<TouchableOpacity onPress={remove} style={s.delete}><Text style={s.deleteText}>Удалить слот</Text></TouchableOpacity>}
        {!currentBooking&&<TouchableOpacity onPress={book} style={[s.bookButton,dark&&{backgroundColor:'#3a3218'}]}><Text style={[s.bookButtonText,dark&&{color:'#facc15'}]}>Записать выбранного ученика</Text></TouchableOpacity>}
      </View></View>
    </Modal>
  </ScrollView>;
}

const s=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#f1f5f9'},content:{padding:14,paddingBottom:28},heading:{fontSize:24,fontWeight:'800',color:'#1f2937'},subtitle:{color:'#64748b',marginTop:5,marginBottom:14,lineHeight:20},card:{backgroundColor:'#fff',borderRadius:14,padding:14,marginBottom:14},label:{color:'#334155',fontWeight:'700',marginTop:9,marginBottom:8},hint:{color:'#64748b',lineHeight:20},chips:{flexDirection:'row',flexWrap:'wrap',gap:7},chip:{borderWidth:1,borderColor:'#cbd5e1',borderRadius:9,padding:9},chipOn:{backgroundColor:'#fee2e2',borderColor:'#ef4444'},chipText:{color:'#334155',fontWeight:'600'},chipTextOn:{color:'#dc2626'},weekNav:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:16,marginBottom:10},navButton:{paddingHorizontal:15,paddingVertical:4,backgroundColor:'#fff1f2',borderRadius:8},navArrow:{fontSize:25,color:'#dc2626',fontWeight:'700'},weekText:{fontSize:16,fontWeight:'800',color:'#1f2937'},day:{borderTopWidth:1,borderTopColor:'#e2e8f0',paddingTop:11,paddingBottom:10},dayHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},dayTitle:{fontSize:15,fontWeight:'800',color:'#1f2937'},addTime:{backgroundColor:'#fff1f2',borderRadius:7,paddingVertical:7,paddingHorizontal:9},addTimeText:{color:'#dc2626',fontWeight:'700',fontSize:12},slotWrap:{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:9},slot:{borderWidth:1.5,borderColor:'#16a34a',borderRadius:8,paddingVertical:9,paddingHorizontal:13,backgroundColor:'#f0fdf4',minWidth:66,alignItems:'center'},bookedSlot:{backgroundColor:'#e2e8f0',borderColor:'#94a3b8'},slotTime:{color:'#166534',fontWeight:'800'},bookedText:{color:'#475569'},studentName:{fontSize:10,color:'#475569',marginTop:3},copyLine:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:7,marginTop:8},copyLabel:{fontSize:11,color:'#64748b'},copyDay:{fontSize:11,color:'#ef4444',fontWeight:'800',padding:3},overlay:{flex:1,backgroundColor:'rgba(15,23,42,0.55)',justifyContent:'center',padding:15},modal:{backgroundColor:'#fff',borderRadius:20,padding:17,maxHeight:'92%'},modalHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},modalTitle:{fontSize:20,fontWeight:'800',color:'#1f2937',flex:1},close:{fontSize:22,color:'#64748b',padding:5},modalSub:{color:'#64748b',marginTop:5,marginBottom:8},wheelRow:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:12,marginTop:5,marginBottom:10},wheelCol:{width:105,alignItems:'center'},caption:{fontSize:11,fontWeight:'800',color:'#64748b',marginBottom:5},wheel:{height:220,width:'100%',backgroundColor:'#f1f5f9',borderRadius:12},wheelContent:{paddingVertical:88},wheelItem:{height:44,alignItems:'center',justifyContent:'center'},wheelText:{fontSize:20,color:'#64748b'},wheelActive:{fontSize:25,fontWeight:'800',color:'#dc2626'},colon:{fontSize:25,fontWeight:'800',color:'#1f2937',marginTop:18},studentList:{maxHeight:135,borderWidth:1,borderColor:'#e2e8f0',borderRadius:10},studentRow:{padding:11,borderBottomWidth:1,borderBottomColor:'#e2e8f0',flexDirection:'row',justifyContent:'space-between'},studentOn:{backgroundColor:'#fee2e2'},studentText:{color:'#334155',fontWeight:'600'},studentTextOn:{color:'#dc2626'},check:{color:'#dc2626',fontWeight:'900'},bookingBox:{backgroundColor:'#f1f5f9',padding:12,borderRadius:10,marginVertical:8},bookingTitle:{fontWeight:'800',color:'#475569'},bookingStudent:{fontSize:16,fontWeight:'800',color:'#1f2937',marginTop:3},cancelBooking:{backgroundColor:'#fee2e2',padding:11,borderRadius:9,marginTop:10,alignItems:'center'},cancelBookingText:{color:'#b91c1c',fontWeight:'800'},primary:{backgroundColor:'#dc2626',padding:14,borderRadius:11,alignItems:'center',marginTop:14},primaryText:{color:'#fff',fontWeight:'800'},delete:{borderWidth:1,borderColor:'#fecaca',padding:12,borderRadius:11,alignItems:'center',marginTop:9},deleteText:{color:'#dc2626',fontWeight:'800'},bookButton:{backgroundColor:'#ecfdf5',padding:13,borderRadius:11,alignItems:'center',marginTop:9},bookButtonText:{color:'#166534',fontWeight:'800'}
});
