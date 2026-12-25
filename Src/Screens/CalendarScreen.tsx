import { showAppDialog } from '../Components/AppDialog';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useThemedStyles } from '../ThemeContext';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Appointment, Instructor, Student, WorkSlot, Payment } from '../types';

type Props = {
  students: Student[];
  appointments: Appointment[];
  onAppointmentsChange: (items: Appointment[]) => void;
  payments: Payment[];
  onPaymentsChange: (items: Payment[]) => void;
  instructors: Instructor[];
  workSlots: WorkSlot[];
  publishedWorkSlots: WorkSlot[];
  scheduleMode: 'editing'|'published';
  onScheduleModeChange: (mode:'editing'|'published')=>void;
  onPublishSchedule: (items:WorkSlot[])=>void;
  onWorkSlotsChange: (items: WorkSlot[]) => void;
  theme?: 'dark'|'light';
  initialInstructorId?: string;
};
const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const monday = (d: Date) => { const x = new Date(d); x.setDate(x.getDate()-((x.getDay()+6)%7)); x.setHours(0,0,0,0); return x; };
const names = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const pad = (n: number) => String(n).padStart(2,'0');
const plusMinutes=(time:string,minutes:number)=>{const [h,m]=time.split(':').map(Number);const total=(h*60+m+minutes)%1440;return `${pad(Math.floor(total/60))}:${pad(total%60)}`;};
const toMinutes=(time:string)=>{const [h,m]=time.split(':').map(Number);return h*60+m;};
const overlaps90=(a:string,b:string)=>Math.abs(toMinutes(a)-toMinutes(b))<90;
const shortStudentName=(value:string)=>{const parts=value.trim().split(/\s+/).filter(Boolean);return parts.length>1?`${parts[0]} ${parts.slice(1).map(x=>`${x[0]}.`).join('')}`:value;};

function Wheel({ values, value, onChange }: { values: number[]; value: number; onChange: (n:number)=>void }) {
  const themedStyles=useThemedStyles(s);
  const ref = useRef<ScrollView>(null);
  useEffect(() => { const index=Math.max(0,values.indexOf(value)); const t=setTimeout(()=>ref.current?.scrollTo({y:index*44,animated:false}),70); return ()=>clearTimeout(t); },[value,values]);
  return <ScrollView ref={ref} style={s.wheel} contentContainerStyle={s.wheelContent} showsVerticalScrollIndicator={false} snapToInterval={44} decelerationRate="fast"
    onMomentumScrollEnd={e=>onChange(values[Math.max(0,Math.min(values.length-1,Math.round(e.nativeEvent.contentOffset.y/44)))])}>
    {values.map(n=><View key={n} style={s.wheelItem}><Text style={[s.wheelText,n===value&&s.wheelActive]}>{pad(n)}</Text></View>)}
  </ScrollView>;
}

export default function CalendarScreen({students,appointments,onAppointmentsChange,payments,onPaymentsChange,instructors,workSlots,publishedWorkSlots,scheduleMode,onScheduleModeChange,onPublishSchedule,onWorkSlotsChange,theme='dark',initialInstructorId}:Props) {
  const themedStyles = useThemedStyles(s);
  const dark=theme==='dark';
  const isEditing=scheduleMode==='editing';
  const [week,setWeek]=useState(()=>monday(new Date()));
  const [instructorId,setInstructorId]=useState(initialInstructorId||instructors[0]?.id||'');const [instructorMenuOpen,setInstructorMenuOpen]=useState(false);
  useEffect(()=>{if(initialInstructorId)setInstructorId(initialInstructorId);},[initialInstructorId]);
  const [editing,setEditing]=useState<WorkSlot|null>(null);
  const [isNew,setIsNew]=useState(false);
  const [hour,setHour]=useState(9);
  const [minute,setMinute]=useState(0);
  const [studentId,setStudentId]=useState(students.find(x=>!x.archived&&!x.deletedAt)?.id||'');
  const [lessonKind,setLessonKind]=useState<'course'|'additional'>('course');
  const [studentPickerOpen,setStudentPickerOpen]=useState(false);
  const [studentSearch,setStudentSearch]=useState('');
  const [extraOpen,setExtraOpen]=useState(false);
  const [extraLast,setExtraLast]=useState(''); const [extraFirst,setExtraFirst]=useState(''); const [extraMiddle,setExtraMiddle]=useState(''); const [extraPhone,setExtraPhone]=useState(''); const [extraAmount,setExtraAmount]=useState('');
  const [extraStudentId,setExtraStudentId]=useState(''); const [extraInstructorId,setExtraInstructorId]=useState(''); const [extraSearchOpen,setExtraSearchOpen]=useState(false);const [extraInstructorMenuOpen,setExtraInstructorMenuOpen]=useState(false);
  const [dayModal,setDayModal]=useState(false);
  const [now,setNow]=useState(Date.now());
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),30000);return()=>clearInterval(timer);},[]);
  const todayKey=dateKey(new Date(now));
  const activeStudents=students.filter(x=>!x.archived&&!x.deletedAt);
  const days=useMemo(()=>Array.from({length:7},(_,i)=>{const d=new Date(week);d.setDate(d.getDate()+i);return dateKey(d);}),[week]);
  const slots=workSlots.filter(x=>x.instructorId===instructorId&&days.includes(x.date)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const publishedCount=publishedWorkSlots.filter(x=>x.instructorId===instructorId).length;
  const booking=(slot:WorkSlot)=>appointments.find(a=>a.date===slot.date&&a.time===slot.time&&a.instructorId===slot.instructorId&&a.status!=='Отменено');
  const currentBooking=editing&&!isNew?booking(editing):undefined;
  const bookingStarted=!!currentBooking&&now>=new Date(`${currentBooking.date}T${currentBooking.time}:00`).getTime();
  const close=()=>{setEditing(null);setIsNew(false);};
  const open=(slot:WorkSlot|null,date:string)=>{
    if(!instructorId){showAppDialog('Выберите инструктора','Сначала добавьте и выберите инструктора.');return;}
    const [h,m]=(slot?.time||'09:00').split(':').map(Number);
    const rounded=Math.round(m/15)*15;setHour((h+(rounded===60?1:0))%24);setMinute(rounded%60);setEditing(slot||{id:'',instructorId,date,time:'09:00'});setIsNew(!slot);
    const existing=slot?appointments.find(a=>a.date===slot.date&&a.time===slot.time&&a.instructorId===slot.instructorId&&a.status!=='Отменено'):undefined;setStudentId(existing?.studentId||activeStudents[0]?.id||'');setLessonKind(existing?.kind||'course');
    setExtraLast('');setExtraFirst('');setExtraMiddle('');setExtraPhone('');setExtraAmount('');setExtraStudentId(existing?.studentId||'');setExtraInstructorId(instructorId);
  };
  const time=`${pad(hour)}:${pad(minute)}`;
  const save=()=>{
    if(!editing)return;
    if(!isEditing){showAppDialog('Расписание опубликовано','Чтобы изменить свободные слоты, сначала нажмите «Редактировать».');return;}
    const locked=booking(editing); if(locked&&(locked.status==='Проведено'||locked.status==='Прогул')){showAppDialog('Запись зафиксирована','Проведённое занятие и прогул нельзя удалить или редактировать.');return;}
    const current=booking(editing);if(workSlots.some(x=>x.instructorId===instructorId&&x.date===editing.date&&x.id!==editing.id&&overlaps90(x.time,time))||appointments.some(a=>a.id!==current?.id&&a.instructorId===instructorId&&a.date===editing.date&&a.status!=='Отменено'&&overlaps90(a.time,time))){showAppDialog('Время пересекается','Между началами соседних занятий должно быть не менее 1 часа 30 минут.');return;}
    if(isNew) onWorkSlotsChange([...workSlots,{id:makeId(),instructorId,date:editing.date,time}]);
    else {
      onWorkSlotsChange(workSlots.map(x=>x.id===editing.id?{...x,time}:x));
      if(editing.time!==time&&current) onAppointmentsChange(appointments.map(a=>a.id===current.id?{...a,time}:a));
    }
    close();
  };
  const remove=()=>{
    if(!editing||isNew)return;
    if(!isEditing){showAppDialog('Расписание опубликовано','Чтобы удалить слот, сначала нажмите «Редактировать».');return;}
    const locked=booking(editing); if(locked&&(locked.status==='Проведено'||locked.status==='Прогул')){showAppDialog('Запись зафиксирована','Проведённое занятие и прогул нельзя удалить.');return;}
    if(booking(editing)){showAppDialog('Слот занят','Сначала отмените запись ученика.');return;}
    showAppDialog('Удалить свободный слот?',`${editing.date.split('-').reverse().join('.')} · ${editing.time}`,[
      {text:'Отмена',style:'cancel'},
      {text:'Удалить',style:'destructive',onPress:()=>{onWorkSlotsChange(workSlots.filter(x=>x.id!==editing.id));close();}}
    ]);
  };
  const book=()=>{
    if(!editing)return;
    if(isNew&&!isEditing){showAppDialog('Расписание опубликовано','Новые слоты можно добавлять только в режиме редактирования.');return;}
    if(currentBooking&&(currentBooking.status==='Проведено'||currentBooking.status==='Прогул')){showAppDialog('Запись зафиксирована','Проведённое занятие и прогул нельзя редактировать.');return;}
    const student=activeStudents.find(x=>x.id===studentId);
    if(!student){showAppDialog('Выберите ученика','Сначала добавьте ученика.');return;}
    const existing=appointments.find(a=>a.date===editing.date&&a.time===editing.time&&a.instructorId===instructorId&&a.status!=='Отменено');
    const slotCollision=workSlots.find(x=>x.id!==editing.id&&x.date===editing.date&&x.instructorId===instructorId&&overlaps90(x.time,time));
    if(slotCollision&&editing.time!==time){showAppDialog('Время пересекается','В расписании уже есть соседний слот ближе чем через 1 час 30 минут.');return;}
    const collision=appointments.find(a=>a.id!==existing?.id&&a.date===editing.date&&a.instructorId===instructorId&&a.status!=='Отменено'&&overlaps90(a.time,time));
    if(collision){showAppDialog('Время занято','На это время уже есть запись.');return;}
    let nextSlots=workSlots;
    if(isNew)nextSlots=[...workSlots,{id:makeId(),instructorId,date:editing.date,time}];
    else if(editing.time!==time||editing.reserved)nextSlots=workSlots.map(x=>x.id===editing.id?{...x,time,reserved:false}:x);
    if(nextSlots!==workSlots){
      if(scheduleMode==='published')onPublishSchedule(nextSlots);
      else onWorkSlotsChange(nextSlots);
    }
    const item:Appointment={id:existing?.id||makeId(),date:editing.date,time,duration:1.5,studentId:student.id,studentName:student.fullName,status:existing?.status==='Проведено'?'Проведено':existing?.status==='Прогул'?'Прогул':'Запланировано',note:existing?.note||'',instructorId,lessonDeducted:existing?.lessonDeducted,kind:lessonKind};
    onAppointmentsChange(existing?appointments.map(a=>a.id===existing.id?item:a):[...appointments,item]);
    close();
  };
  const toggleReserve=()=>{
    if(!editing||isNew||!isEditing||currentBooking)return;
    const next=workSlots.map(x=>x.id===editing.id?{...x,reserved:!x.reserved}:x);
    onWorkSlotsChange(next);close();
  };
  const publishSchedule=()=>{
    onPublishSchedule(workSlots.map(x=>({...x})));
  };
  const cancelBooking=(slot:WorkSlot)=>{
    const a=booking(slot);if(!a)return; if(a.status==='Проведено'||a.status==='Прогул'){showAppDialog('Запись зафиксирована','Проведённое занятие и прогул нельзя отменить.');return;}
    showAppDialog('Отменить запись?',`Ученик: ${a.studentName}`,[{text:'Назад',style:'cancel'},{text:'Отменить запись',style:'destructive',onPress:()=>onAppointmentsChange(appointments.map(x=>x.id===a.id?{...x,status:'Отменено'}:x))}]);
  };
  const copy=(from:string,to:string)=>{
    if(!isEditing)return;
    const source=workSlots.filter(x=>x.instructorId===instructorId&&x.date===from&&!x.reserved);
    if(!source.length){showAppDialog('Нет времени','В этом дне пока нет слотов.');return;}
    const reservedTarget=workSlots.filter(x=>x.instructorId===instructorId&&x.date===to&&x.reserved);
    const copyable=source.filter(x=>!reservedTarget.some(target=>target.time===x.time));
    onWorkSlotsChange([...workSlots.filter(x=>!(x.instructorId===instructorId&&x.date===to&&!x.reserved)),...copyable.map(x=>({id:makeId(),instructorId,date:to,time:x.time}))]);
  };
  const copyPreviousWeek=()=>{
    if(!isEditing)return;
    const additions:WorkSlot[]=[];
    days.forEach(target=>{
      const sourceDate=new Date(`${target}T12:00:00`);sourceDate.setDate(sourceDate.getDate()-7);
      const sourceKey=dateKey(sourceDate);
      const source=workSlots.filter(x=>x.instructorId===instructorId&&x.date===sourceKey&&!x.reserved&&!appointments.some(a=>a.instructorId===instructorId&&a.date===sourceKey&&a.time===x.time&&a.status!=='Отменено'));
      const targetSlots=workSlots.filter(x=>x.instructorId===instructorId&&x.date===target);
      const targetBooked=appointments.filter(a=>a.instructorId===instructorId&&a.date===target&&a.status!=='Отменено');
      source.forEach(slot=>{
        const timeAlreadyExists=targetSlots.some(x=>x.time===slot.time)||targetBooked.some(a=>a.time===slot.time)||additions.some(x=>x.date===target&&x.time===slot.time);
        if(!timeAlreadyExists)additions.push({id:makeId(),instructorId,date:target,time:slot.time});
      });
    });
    if(!additions.length){showAppDialog('Копировать нечего','В предыдущей неделе нет свободных слотов или все соответствующие времена уже заняты.');return;}
    onWorkSlotsChange([...workSlots,...additions]);
    showAppDialog('Готово',`Добавлено свободных слотов: ${additions.length}. Существующие записи не изменялись.`);
  };
  const shift=(n:number)=>{const d=new Date(week);d.setDate(d.getDate()+7*n);setWeek(d);close();};

  // Статус можно переключать в обе стороны. Поле lessonDeducted не сбрасываем:
  // первое изменение со статуса «Запланировано» списывает занятие в родительском обработчике,
  // дальнейшие переключения меняют только статус и цвет, не создавая повторного списания.
  const markAttendance=(status:'Проведено'|'Прогул')=>{if(!currentBooking||currentBooking.status===status)return;const updated=appointments.map(a=>a.id===currentBooking.id?{...a,status}:a);onAppointmentsChange(updated);close();};
  const openAdditionalForm=()=>{setLessonKind('additional');if(currentBooking&&currentBooking.status!=='Запланировано'){showAppDialog('Занятие уже зафиксировано','Для проведённого занятия тип и данные записи менять нельзя.');return;}setExtraLast('');setExtraFirst('');setExtraMiddle('');setExtraPhone('');setExtraAmount('');setExtraStudentId('');setExtraInstructorId(instructorId);setExtraOpen(true);};
  const saveAdditional=()=>{
    const value=Number(extraAmount.replace(',','.')); const typedName=[extraLast,extraFirst,extraMiddle].map(x=>x.trim()).filter(Boolean).join(' ');
    const selected=students.find(x=>x.id===extraStudentId); const instructor=instructors.find(x=>x.id===extraInstructorId);
    const fullName=selected?.fullName||typedName;
    if(!fullName.trim()||!Number.isFinite(value)||value<=0||!instructor){showAppDialog('Проверьте форму','Укажите фамилию (или выберите ученика), сумму и инструктора.');return;}
    const payment:Payment={id:makeId(),date:editing?.date||todayKey,studentName:fullName,studentId:selected?.id,amount:value,note:`Дополнительное занятие${extraPhone.trim()?` · Телефон: ${extraPhone.trim()}`:''}`,method:'Наличные',kind:'additional',instructorId:instructor.id,instructorName:instructor.fullName};
    const existing=currentBooking; const appointment:Appointment={id:existing?.id||makeId(),date:editing?.date||todayKey,time:editing?time:'09:00',duration:1.5,studentId:selected?.id||`external-${payment.id}`,studentName:fullName,status:existing?.status||'Запланировано',note:existing?.note||'',instructorId:instructor.id,kind:'additional',lessonDeducted:existing?.lessonDeducted};
    if(editing&&isNew)onWorkSlotsChange([...workSlots,{id:makeId(),instructorId:instructor.id,date:editing.date,time}]);
    onAppointmentsChange(existing?appointments.map(a=>a.id===existing.id?appointment:a):[...appointments,appointment]);
    onPaymentsChange([payment,...payments]); setExtraOpen(false);close(); showAppDialog('Сохранено','Дополнительное занятие добавлено в расписание и кассу. Если ученик найден, запись привязана к его карточке.');
  };

  return <><Modal visible={instructorMenuOpen} transparent animationType="fade" onRequestClose={()=>setInstructorMenuOpen(false)}><View style={{flex:1,backgroundColor:'rgba(0,0,0,.72)',justifyContent:'center',padding:16}}><View style={[themedStyles.card,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#facc15'}]}><View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Text style={[themedStyles.label,dark&&{color:'#f8fafc'}]}>Выбрать инструктора</Text><TouchableOpacity onPress={()=>setInstructorMenuOpen(false)}><Text style={{fontSize:22,color:'#94a3b8'}}>✕</Text></TouchableOpacity></View><ScrollView style={{maxHeight:400}}>{instructors.map(x=><TouchableOpacity key={x.id} onPress={()=>{setInstructorId(x.id);setInstructorMenuOpen(false);close();}} style={{padding:13,borderBottomWidth:1,borderColor:'#3b4049'}}><Text style={{color:dark?'#f8fafc':'#1f2937',fontWeight:'800'}}>{x.fullName}{instructorId===x.id?'  ✓':''}</Text></TouchableOpacity>)}</ScrollView></View></View></Modal><ScrollView style={[themedStyles.screen,dark&&{backgroundColor:'#101114'}]} contentContainerStyle={themedStyles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
    <Text style={[themedStyles.heading,dark&&{color:'#f8fafc'}]}>Расписание занятий</Text>
    <Text style={[themedStyles.subtitle,dark&&{color:'#a1a1aa'}]}>Свободное время ведётся отдельно для каждого инструктора.</Text>
    <View style={[themedStyles.card,s.modeCard,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:isEditing?'#facc15':'#30343b'}]}>
      <View style={{flex:1}}><Text style={[themedStyles.label,dark&&{color:'#f8fafc'}]}>{isEditing?'Режим редактирования':'Расписание опубликовано'}</Text><Text style={[themedStyles.hint,dark&&{color:'#a1a1aa'}]}>{isEditing?`Ученикам остаётся доступна прежняя опубликованная версия (${publishedCount} слотов). Запись через неё закрыта до сохранения.`:`Опубликовано слотов: ${publishedCount}. Чтобы изменить расписание, нажмите «Редактировать».`}</Text></View>
      <TouchableOpacity onPress={()=>isEditing?publishSchedule():onScheduleModeChange('editing')} style={[s.modeButton,isEditing&&s.modeButtonSave]}><Text style={s.modeButtonText}>{isEditing?'💾 Сохранить':'✎ Редактировать'}</Text></TouchableOpacity>
    </View>
    <View style={[themedStyles.card,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#30343b'}]}>
      <Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Инструктор</Text>
      {initialInstructorId?<Text style={[themedStyles.hint,dark&&{color:'#a1a1aa'}]}>{instructors.find(x=>x.id===instructorId)?.fullName||'Инструктор'}</Text>:instructors.length===0?<Text style={[themedStyles.hint,dark&&{color:'#a1a1aa'}]}>Сначала добавьте инструкторов в разделе «Инструкторы».</Text>:
        <TouchableOpacity onPress={()=>setInstructorMenuOpen(true)} style={[themedStyles.chip,{alignSelf:'flex-start',paddingHorizontal:14,paddingVertical:11}]}><Text style={[themedStyles.chipText,themedStyles.chipTextOn]}>{instructors.find(x=>x.id===instructorId)?.fullName||'Выбрать инструктора'}  ⌄</Text></TouchableOpacity>}
      <TouchableOpacity disabled={!isEditing} onPress={copyPreviousWeek} style={[themedStyles.copyWeekButton,!isEditing&&{opacity:0.35}]}><Text style={themedStyles.copyWeekText}>⧉ Скопировать предыдущую неделю</Text></TouchableOpacity>
      <View style={themedStyles.legend}><Text style={{fontSize:10,color:'#397C70',fontWeight:'900'}}>● Свободно</Text><Text style={{fontSize:10,color:'#8A743B',fontWeight:'900'}}>● Записан</Text><Text style={{fontSize:10,color:'#A15D49',fontWeight:'900'}}>● Наступило / проведено</Text><Text style={{fontSize:10,color:'#76558F',fontWeight:'900'}}>● Доп. занятие</Text><Text style={{fontSize:10,color:'#6b7280',fontWeight:'900'}}>● Зарезервирован</Text><Text style={{fontSize:10,color:dark?'#fff':'#111',fontWeight:'900'}}>● Прогул</Text></View>
      <View style={themedStyles.weekNav}>
        <TouchableOpacity onPress={()=>shift(-1)} style={themedStyles.navButton}><Text style={themedStyles.navArrow}>‹</Text></TouchableOpacity>
        <Text style={[themedStyles.weekText,dark&&{color:'#f8fafc'}]}>{days[0].slice(8,10)}.{days[0].slice(5,7)} — {days[6].slice(8,10)}.{days[6].slice(5,7)}</Text>
        <TouchableOpacity onPress={()=>shift(1)} style={themedStyles.navButton}><Text style={themedStyles.navArrow}>›</Text></TouchableOpacity>
      </View>
      {days.map((day,i)=>{
        const list=slots.filter(x=>x.date===day);
        return <View key={day} style={themedStyles.day}>
          <View style={themedStyles.dayHead}><TouchableOpacity onPress={()=>{if(day===todayKey)setDayModal(true);}} disabled={day!==todayKey}><Text style={[themedStyles.dayTitle,dark&&{color:'#f8fafc'},day===todayKey&&{textDecorationLine:'underline',color:dark?'#facc15':'#dc2626'}]}>{names[i]} {day.slice(8,10)}.{day.slice(5,7)}{day===todayKey?' · сегодня':''}</Text></TouchableOpacity>{isEditing&&<TouchableOpacity onPress={()=>open(null,day)} style={themedStyles.addTime}><Text style={themedStyles.addTimeText}>+ Добавить время</Text></TouchableOpacity>}</View>
          <View style={themedStyles.slotWrap}>{list.length===0?<Text style={[themedStyles.hint,dark&&{color:'#a1a1aa'}]}>Нет свободных слотов</Text>:list.map(slot=>{
            const a=booking(slot);
            const hasStarted=!!a&&now>=new Date(`${a.date}T${a.time}:00`).getTime();
            const slotStatus=a?.status==='Прогул'?'noShow':a?.kind==='additional'?'additional':a?.status==='Проведено'||(a?.status==='Запланировано'&&hasStarted)?'done':a?'booked':slot.reserved?'reserved':'free';
            const bg=slotStatus==='noShow'?'#FFFFFF':slotStatus==='additional'?'#76558F':slotStatus==='done'?'#A15D49':slotStatus==='booked'?'#8A743B':slotStatus==='reserved'?'#6b7280':'#397C70';
            const fg=slotStatus==='noShow'?'#111827':'#FFFFFF';
            return <TouchableOpacity key={slot.id} onPress={()=>open(slot,day)} style={[themedStyles.slot,{backgroundColor:bg,borderColor:slotStatus==='noShow'?'#d1d5db':bg,width:'48%',height:56,paddingVertical:5,paddingHorizontal:6,borderWidth:1,borderRadius:7,justifyContent:'center'}]}>
              <Text style={{color:fg,fontWeight:'900',fontSize:11}}>{slot.time}–{plusMinutes(slot.time,90)}</Text>
              {!!a&&<><Text numberOfLines={1} style={{color:fg,fontWeight:'800',fontSize:10,marginTop:2}}>{shortStudentName(a.studentName)}</Text><Text numberOfLines={1} style={{color:fg,fontSize:9,fontWeight:'800'}}>{a.status==='Прогул'?'Прогул':a.kind==='additional'?'Доп. занятие':'ОЗ'}</Text></>}{!a&&slot.reserved&&<Text numberOfLines={1} style={{color:fg,fontSize:9,fontWeight:'900',marginTop:2}}>Зарезервирован</Text>}
            </TouchableOpacity>;
          })}</View>
          {isEditing&&<View style={themedStyles.copyLine}><Text style={themedStyles.copyLabel}>Скопировать расписание этого дня:</Text>{days.filter(x=>x!==day).map(target=><TouchableOpacity key={target} onPress={()=>copy(day,target)}><Text style={themedStyles.copyDay}>{names[days.indexOf(target)]}</Text></TouchableOpacity>)}</View>}
        </View>;
      })}
    </View>
    <Modal visible={dayModal} transparent animationType="fade" onRequestClose={()=>setDayModal(false)}><View style={themedStyles.overlay}><View style={[themedStyles.modal,dark&&{backgroundColor:'#1b1d22'}]}><View style={themedStyles.modalHead}><Text style={[themedStyles.modalTitle,dark&&{color:'#f8fafc'}]}>Занятия на сегодня · {todayKey.split('-').reverse().join('.')}</Text><TouchableOpacity onPress={()=>setDayModal(false)}><Text style={themedStyles.close}>✕</Text></TouchableOpacity></View><ScrollView style={{maxHeight:480,marginTop:10}}>{appointments.filter(a=>a.date===todayKey&&a.instructorId===instructorId&&a.status!=='Отменено').sort((a,b)=>a.time.localeCompare(b.time)).map(a=><View key={a.id} style={{padding:13,borderRadius:11,marginBottom:8,backgroundColor:dark?'#24262c':'#f1f5f9',borderLeftWidth:5,borderLeftColor:a.status==='Проведено'?'#dc2626':a.status==='Прогул'?'#6b7280':'#16a34a'}}><Text style={{fontWeight:'900',fontSize:16,color:dark?'#f8fafc':'#1f2937'}}>{a.time} · {a.studentName}</Text><Text style={{marginTop:4,color:dark?'#cbd5e1':'#64748b'}}>{a.status} · {a.kind==='additional'?'Дополнительное занятие':'Основной курс'}</Text></View>)}{appointments.filter(a=>a.date===todayKey&&a.instructorId===instructorId&&a.status!=='Отменено').length===0&&<Text style={{padding:14,color:dark?'#cbd5e1':'#64748b'}}>На сегодня занятий нет.</Text>}</ScrollView></View></View></Modal>
    <Modal visible={!!editing} transparent animationType="slide" onRequestClose={close}>
      <View style={themedStyles.overlay}><KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={{width:'100%',maxHeight:'94%'}}><ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator contentContainerStyle={{flexGrow:1,justifyContent:'center'}}><View style={[themedStyles.modal,{maxHeight:undefined},dark&&{backgroundColor:'#1b1d22'}]}>
        <View style={themedStyles.modalHead}><Text style={[themedStyles.modalTitle,dark&&{color:'#f8fafc'}]}>{isNew?'Добавить свободное время':isEditing?'Настройки слота':'Запись ученика'}</Text><TouchableOpacity onPress={close}><Text style={themedStyles.close}>✕</Text></TouchableOpacity></View>
        {!!editing&&<Text style={[themedStyles.modalSub,dark&&{color:'#a1a1aa'}]}>{editing.date.split('-').reverse().join('.')} · {instructors.find(x=>x.id===instructorId)?.fullName||'Инструктор'}</Text>}
        {isEditing&&!(currentBooking&&(currentBooking.status==='Проведено'||currentBooking.status==='Прогул'))&&<><Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Время начала</Text>
        <View style={themedStyles.wheelRow}><View style={themedStyles.wheelCol}><Text style={themedStyles.caption}>ЧАСЫ</Text><Wheel values={Array.from({length:24},(_,i)=>i)} value={hour} onChange={setHour}/></View><Text style={themedStyles.colon}>:</Text><View style={themedStyles.wheelCol}><Text style={themedStyles.caption}>МИНУТЫ</Text><Wheel values={[0,15,30,45]} value={minute} onChange={setMinute}/></View></View></>}
        {editing?.reserved&&!currentBooking&&<Text style={[themedStyles.hint,{marginTop:8,color:dark?'#cbd5e1':'#64748b'}]}>Слот зарезервирован и недоступен для самостоятельной записи ученика. Инструктор может снять резерв или записать ученика вручную.</Text>}
        {<><Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Тип занятия</Text><View style={themedStyles.chips}><TouchableOpacity disabled={!!currentBooking&&currentBooking.status!=='Запланировано'} onPress={()=>setLessonKind('course')} style={[themedStyles.chip,lessonKind==='course'&&themedStyles.chipOn]}><Text style={[themedStyles.chipText,lessonKind==='course'&&themedStyles.chipTextOn]}>Основной курс</Text></TouchableOpacity><TouchableOpacity disabled={!!currentBooking&&currentBooking.status!=='Запланировано'} onPress={openAdditionalForm} style={[themedStyles.chip,lessonKind==='additional'&&themedStyles.chipOn]}><Text style={[themedStyles.chipText,lessonKind==='additional'&&themedStyles.chipTextOn]}>Доп. занятие</Text></TouchableOpacity></View>{currentBooking&&currentBooking.status!=='Запланировано'&&<Text style={themedStyles.hint}>После фиксации статуса тип занятия не меняется.</Text>}<Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Ученик</Text>{activeStudents.length===0?<Text style={[themedStyles.hint,dark&&{color:'#a1a1aa'}]}>Сначала добавьте ученика в разделе «Ученики».</Text>:<TouchableOpacity disabled={!!currentBooking&&currentBooking.status!=='Запланировано'} onPress={()=>{setStudentSearch('');setStudentPickerOpen(true);}} style={[themedStyles.studentRow,themedStyles.studentOn,{borderRadius:10,borderWidth:1,borderColor:'#facc15'}]}><Text style={[themedStyles.studentText,themedStyles.studentTextOn]}>{activeStudents.find(x=>x.id===studentId)?.fullName||'Выбрать ученика'}</Text><Text style={themedStyles.check}>⌕</Text></TouchableOpacity>}{currentBooking&&bookingStarted&&<><Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Статус занятия</Text><TouchableOpacity disabled={currentBooking.status==='Прогул'} onPress={()=>markAttendance('Прогул')} style={[themedStyles.primary,{backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#d1d5db',opacity:currentBooking.status==='Прогул'?0.55:1}]}><Text style={[themedStyles.primaryText,{color:'#111827'}]}>{currentBooking.status==='Прогул'?'✓ Прогул (текущий статус)':'Изменить статус на «Прогул»'}</Text></TouchableOpacity><TouchableOpacity disabled={currentBooking.status==='Проведено'} onPress={()=>markAttendance('Проведено')} style={[themedStyles.primary,{backgroundColor:'#A15D49',opacity:currentBooking.status==='Проведено'?0.55:1}]}><Text style={themedStyles.primaryText}>{currentBooking.status==='Проведено'?'✓ Проведено (текущий статус)':'Вернуть статус «Проведено»'}</Text></TouchableOpacity></>}{currentBooking&&<TouchableOpacity onPress={()=>editing&&cancelBooking(editing)} style={themedStyles.cancelBooking}><Text style={themedStyles.cancelBookingText}>Отменить запись ученика</Text></TouchableOpacity>}</>}
        {currentBooking&&(currentBooking.status==='Проведено'||currentBooking.status==='Прогул')?<Text style={[themedStyles.hint,{marginTop:12,color:dark?'#facc15':'#92400e'}]}>Запись зафиксирована. Редактирование, отмена и удаление недоступны.</Text>:<>
          {isNew&&isEditing&&<TouchableOpacity onPress={save} style={themedStyles.primary}><Text style={themedStyles.primaryText}>💾 Сохранить свободное время</Text></TouchableOpacity>}
          {!isNew&&isEditing&&<TouchableOpacity onPress={save} style={themedStyles.primary}><Text style={themedStyles.primaryText}>💾 Сохранить время</Text></TouchableOpacity>}
          {!isNew&&<TouchableOpacity onPress={book} style={themedStyles.bookButton}><Text style={themedStyles.bookButtonText}>{currentBooking?'Сохранить запись ученика':'Записать ученика'}</Text></TouchableOpacity>}
          {!isNew&&!currentBooking&&isEditing&&<TouchableOpacity onPress={toggleReserve} style={[themedStyles.delete,{backgroundColor:editing?.reserved?'#303640':'#6b7280',borderColor:'#6b7280'}]}><Text style={[themedStyles.deleteText,{color:'#fff'}]}>{editing?.reserved?'↗ Открыть слот':'▣ Зарезервировать'}</Text></TouchableOpacity>}
          {!isNew&&!currentBooking&&isEditing&&<TouchableOpacity onPress={remove} style={themedStyles.delete}><Text style={themedStyles.deleteText}>Удалить слот</Text></TouchableOpacity>}
          {!isNew&&!currentBooking&&!isEditing&&editing?.reserved&&<Text style={[themedStyles.hint,{marginTop:8}]}>Чтобы снять резерв, нажмите «Редактировать расписание» и затем «Открыть слот».</Text>}
        </>}
      </View></ScrollView></KeyboardAvoidingView></View>
    </Modal>
    <Modal visible={extraOpen} transparent animationType="slide" onRequestClose={()=>setExtraOpen(false)}><View style={themedStyles.overlay}><KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={{width:'100%',maxHeight:'94%'}}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow:1,justifyContent:'center'}}><View style={[themedStyles.modal,{maxHeight:undefined},dark&&{backgroundColor:'#1b1d22'}]}><View style={themedStyles.modalHead}><Text style={[themedStyles.modalTitle,dark&&{color:'#f8fafc'}]}>Разовое дополнительное занятие</Text><TouchableOpacity onPress={()=>setExtraOpen(false)}><Text style={themedStyles.close}>✕</Text></TouchableOpacity></View><Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Фамилия / поиск ученика</Text><TextInput value={extraLast} onFocus={()=>setExtraSearchOpen(true)} onChangeText={v=>{setExtraLast(v);setExtraStudentId('');setExtraSearchOpen(true);}} placeholder="Введите фамилию или ФИО" placeholderTextColor={dark?'#94a3b8':'#64748b'} style={[themedStyles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]}/>{extraSearchOpen&&extraLast.trim().length>0&&<View style={{maxHeight:170,borderWidth:1,borderColor:dark?'#3b4049':'#cbd5e1',borderRadius:10,marginTop:6}}><ScrollView keyboardShouldPersistTaps="handled">{students.filter(x=>!x.deletedAt&&x.fullName.toLowerCase().includes(extraLast.trim().toLowerCase())).slice(0,30).map(x=><TouchableOpacity key={x.id} onPress={()=>{setExtraStudentId(x.id);setExtraLast(x.fullName.split(/\s+/)[0]||x.fullName);const parts=x.fullName.split(/\s+/);setExtraFirst(parts[1]||'');setExtraMiddle(parts.slice(2).join(' '));setExtraSearchOpen(false);}} style={themedStyles.studentRow}><Text style={[themedStyles.studentText,dark&&{color:'#f8fafc'}]}>{x.fullName}{x.archived?' · архив':''}</Text></TouchableOpacity>)}{students.filter(x=>!x.deletedAt&&x.fullName.toLowerCase().includes(extraLast.trim().toLowerCase())).length===0&&<Text style={[themedStyles.hint,{padding:10}]}>Совпадений нет — можно оставить введённые данные как разовую запись.</Text>}</ScrollView></View>}<Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Имя</Text><TextInput value={extraFirst} onChangeText={setExtraFirst} placeholder="Имя" style={[themedStyles.input,dark&&{backgroundColor:'#24262c',color:'#f8fafc'}]}/><Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Отчество</Text><TextInput value={extraMiddle} onChangeText={setExtraMiddle} placeholder="Отчество" style={[themedStyles.input,dark&&{backgroundColor:'#24262c',color:'#f8fafc'}]}/><Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Телефон</Text><TextInput value={extraPhone} onChangeText={setExtraPhone} placeholder="Номер телефона" keyboardType="phone-pad" style={[themedStyles.input,dark&&{backgroundColor:'#24262c',color:'#f8fafc'}]}/><Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Сумма, ₽</Text><TextInput value={extraAmount} onChangeText={setExtraAmount} placeholder="Сумма занятия" keyboardType="decimal-pad" style={[themedStyles.input,dark&&{backgroundColor:'#24262c',color:'#f8fafc'}]}/><Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Кто фактически провёл занятие?</Text><TouchableOpacity onPress={()=>setExtraInstructorMenuOpen(true)} style={[themedStyles.chip,{alignSelf:'stretch',padding:12}]}><Text style={[themedStyles.chipText,themedStyles.chipTextOn]}>{instructors.find(i=>i.id===extraInstructorId)?.fullName||'Выбрать инструктора'}  ⌄</Text></TouchableOpacity><TouchableOpacity onPress={saveAdditional} style={themedStyles.primary}><Text style={themedStyles.primaryText}>💾 Сохранить допзанятие</Text></TouchableOpacity><TouchableOpacity onPress={()=>setExtraOpen(false)} style={themedStyles.delete}><Text style={themedStyles.deleteText}>Отмена</Text></TouchableOpacity></View></ScrollView></KeyboardAvoidingView></View></Modal>
    <Modal visible={extraInstructorMenuOpen} transparent animationType="fade" onRequestClose={()=>setExtraInstructorMenuOpen(false)}><View style={themedStyles.overlay}><View style={[themedStyles.modal,dark&&{backgroundColor:'#1b1d22'}]}><View style={themedStyles.modalHead}><Text style={[themedStyles.modalTitle,dark&&{color:'#f8fafc'}]}>Кто проводит занятие?</Text><TouchableOpacity onPress={()=>setExtraInstructorMenuOpen(false)}><Text style={themedStyles.close}>✕</Text></TouchableOpacity></View><ScrollView style={{maxHeight:390}}>{instructors.map(i=><TouchableOpacity key={i.id} onPress={()=>{setExtraInstructorId(i.id);setExtraInstructorMenuOpen(false)}} style={{padding:13,borderBottomWidth:1,borderColor:'#3b4049'}}><Text style={{color:dark?'#f8fafc':'#1f2937',fontWeight:'800'}}>{i.fullName}{extraInstructorId===i.id?'  ✓':''}</Text></TouchableOpacity>)}</ScrollView></View></View></Modal>
    <Modal visible={studentPickerOpen} transparent animationType="fade" onRequestClose={()=>setStudentPickerOpen(false)}><View style={themedStyles.overlay}><View style={[themedStyles.modal,dark&&{backgroundColor:'#1b1d22'}]}><View style={themedStyles.modalHead}><Text style={[themedStyles.modalTitle,dark&&{color:'#f8fafc'}]}>Выбор ученика</Text><TouchableOpacity onPress={()=>setStudentPickerOpen(false)}><Text style={themedStyles.close}>✕</Text></TouchableOpacity></View><TextInput value={studentSearch} onChangeText={setStudentSearch} placeholder="Поиск по фамилии или ФИО" placeholderTextColor={dark?'#94a3b8':'#64748b'} autoFocus style={[themedStyles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]}/><ScrollView style={{maxHeight:360,marginTop:8}} keyboardShouldPersistTaps="handled">{activeStudents.filter(x=>x.fullName.toLowerCase().includes(studentSearch.trim().toLowerCase())).map(x=><TouchableOpacity key={x.id} onPress={()=>{setStudentId(x.id);setStudentPickerOpen(false);}} style={themedStyles.studentRow}><Text style={[themedStyles.studentText,dark&&{color:'#f8fafc'}]}>{x.fullName}</Text>{studentId===x.id&&<Text style={themedStyles.check}>✓</Text>}</TouchableOpacity>)}{activeStudents.filter(x=>x.fullName.toLowerCase().includes(studentSearch.trim().toLowerCase())).length===0&&<Text style={[themedStyles.hint,{padding:12}]}>Ученики не найдены.</Text>}</ScrollView></View></View></Modal>
  </ScrollView></>;
}

const s=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#f1f5f9'},modeCard:{flexDirection:'row',alignItems:'center',gap:10,borderWidth:1,borderColor:'#e2e8f0'},modeButton:{backgroundColor:'#303640',borderRadius:9,paddingVertical:10,paddingHorizontal:12,alignSelf:'center'},modeButtonSave:{backgroundColor:'#facc15'},modeButtonText:{color:'#f8fafc',fontWeight:'900',fontSize:12},input:{borderWidth:1,borderColor:'#cbd5e1',borderRadius:10,paddingHorizontal:12,paddingVertical:11,color:'#1f2937',backgroundColor:'#fff',marginTop:10},content:{padding:14,paddingBottom:28},heading:{fontSize:24,fontWeight:'800',color:'#1f2937'},subtitle:{color:'#64748b',marginTop:5,marginBottom:14,lineHeight:20},card:{backgroundColor:'#fff',borderRadius:14,padding:14,marginBottom:14},label:{color:'#334155',fontWeight:'700',marginTop:9,marginBottom:8},hint:{color:'#64748b',lineHeight:20},chips:{flexDirection:'row',flexWrap:'wrap',gap:7},chip:{borderWidth:1,borderColor:'#cbd5e1',borderRadius:9,padding:9},chipOn:{backgroundColor:'#fee2e2',borderColor:'#ef4444'},chipText:{color:'#334155',fontWeight:'600'},chipTextOn:{color:'#dc2626'},weekNav:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:16,marginBottom:10},navButton:{paddingHorizontal:15,paddingVertical:4,backgroundColor:'#fff1f2',borderRadius:8},navArrow:{fontSize:25,color:'#dc2626',fontWeight:'700'},weekText:{fontSize:16,fontWeight:'800',color:'#1f2937'},day:{borderTopWidth:1,borderTopColor:'#e2e8f0',paddingTop:11,paddingBottom:10},dayHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},dayTitle:{fontSize:15,fontWeight:'800',color:'#1f2937'},addTime:{backgroundColor:'#fff1f2',borderRadius:7,paddingVertical:7,paddingHorizontal:9},addTimeText:{color:'#dc2626',fontWeight:'700',fontSize:12},slotWrap:{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:9},legend:{flexDirection:'row',flexWrap:'wrap',gap:13,marginTop:8},legendFree:{fontSize:11,color:'#16a34a',fontWeight:'800'},legendBooked:{fontSize:11,color:'#ca8a04',fontWeight:'800'},legendDone:{fontSize:11,color:'#dc2626',fontWeight:'800'},copyWeekButton:{backgroundColor:'#302a18',borderRadius:10,padding:12,alignItems:'center',marginBottom:8},copyWeekText:{color:'#facc15',fontWeight:'900'},slot:{borderWidth:1.5,borderColor:'#16a34a',borderRadius:8,paddingVertical:9,paddingHorizontal:13,backgroundColor:'#f0fdf4',minWidth:66,alignItems:'center'},bookedSlot:{backgroundColor:'#fef3c7',borderColor:'#eab308'},doneSlot:{backgroundColor:'#fee2e2',borderColor:'#dc2626'},doneText:{color:'#b91c1c'},slotTime:{color:'#166534',fontWeight:'800'},bookedText:{color:'#475569'},studentName:{fontSize:10,color:'#475569',marginTop:3},copyLine:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:7,marginTop:8},copyLabel:{fontSize:11,color:'#64748b'},copyDay:{fontSize:11,color:'#ef4444',fontWeight:'800',padding:3},overlay:{flex:1,backgroundColor:'rgba(15,23,42,0.55)',justifyContent:'center',padding:15},modal:{backgroundColor:'#fff',borderRadius:20,padding:17,maxHeight:'92%'},modalHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},modalTitle:{fontSize:20,fontWeight:'800',color:'#1f2937',flex:1},close:{fontSize:22,color:'#64748b',padding:5},modalSub:{color:'#64748b',marginTop:5,marginBottom:8},wheelRow:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:12,marginTop:5,marginBottom:10},wheelCol:{width:105,alignItems:'center'},caption:{fontSize:11,fontWeight:'800',color:'#64748b',marginBottom:5},wheel:{height:220,width:'100%',backgroundColor:'#f1f5f9',borderRadius:12},wheelContent:{paddingVertical:88},wheelItem:{height:44,alignItems:'center',justifyContent:'center'},wheelText:{fontSize:20,color:'#64748b'},wheelActive:{fontSize:25,fontWeight:'800',color:'#dc2626'},colon:{fontSize:25,fontWeight:'800',color:'#1f2937',marginTop:18},studentList:{maxHeight:135,borderWidth:1,borderColor:'#e2e8f0',borderRadius:10},studentRow:{padding:11,borderBottomWidth:1,borderBottomColor:'#e2e8f0',flexDirection:'row',justifyContent:'space-between'},studentOn:{backgroundColor:'#fee2e2'},studentText:{color:'#334155',fontWeight:'600'},studentTextOn:{color:'#dc2626'},check:{color:'#dc2626',fontWeight:'900'},bookingBox:{backgroundColor:'#f1f5f9',padding:12,borderRadius:10,marginVertical:8},bookingTitle:{fontWeight:'800',color:'#475569'},bookingStudent:{fontSize:16,fontWeight:'800',color:'#1f2937',marginTop:3},cancelBooking:{backgroundColor:'#fee2e2',padding:11,borderRadius:9,marginTop:10,alignItems:'center'},cancelBookingText:{color:'#b91c1c',fontWeight:'800'},primary:{backgroundColor:'#dc2626',padding:14,borderRadius:11,alignItems:'center',marginTop:14},primaryText:{color:'#fff',fontWeight:'800'},delete:{borderWidth:1,borderColor:'#fecaca',padding:12,borderRadius:11,alignItems:'center',marginTop:9},deleteText:{color:'#dc2626',fontWeight:'800'},bookButton:{backgroundColor:'#ecfdf5',padding:13,borderRadius:11,alignItems:'center',marginTop:9},bookButtonText:{color:'#166534',fontWeight:'800'}
});
