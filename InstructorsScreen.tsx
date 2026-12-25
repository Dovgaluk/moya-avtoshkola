import { showAppDialog } from './Src/Components/AppDialog';
import React,{useState} from 'react';
import {ScrollView,StyleSheet,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {Appointment,Instructor,Student,WorkSlot} from '../types';
type Props={instructors:Instructor[];onChange:(x:Instructor[])=>void;appointments:Appointment[];onAppointmentsChange:(x:Appointment[])=>void;students:Student[];workSlots:WorkSlot[];onWorkSlotsChange:(x:WorkSlot[])=>void};
const uid=()=>`${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
export default function InstructorsScreen(p:Props){
 const [name,N]=useState(''),[phone,P]=useState(''),[car,C]=useState(''),[plate,PL]=useState(''),[desc,D]=useState('');
 const [selected,S]=useState(p.instructors[0]?.id||''),[edit,E]=useState<string|null>(null),[date,DATE]=useState(''),[time,TIME]=useState(''),[student,STUDENT]=useState('');
 const chosen=p.instructors.find(x=>x.id===selected);
 const records=p.appointments.filter(a=>a.instructorId===selected&&a.status!=='Отменено').sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 const add=()=>{if(!name.trim()){showAppDialog('Укажите ФИО','Введите имя инструктора.');return}const x={id:uid(),fullName:name.trim(),phone:phone.trim(),car:car.trim(),plate:plate.trim(),description:desc.trim()};p.onChange([...p.instructors,x]);S(x.id);N('');P('');C('');PL('');D('')};
 const begin=(a:Appointment)=>{E(a.id);DATE(a.date);TIME(a.time);STUDENT(a.studentId)};
 const save=()=>{const a=p.appointments.find(x=>x.id===edit);if(!a)return;if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{2}:\d{2}$/.test(time)){showAppDialog('Проверьте дату и время','Формат даты ГГГГ-ММ-ДД, время ЧЧ:ММ.');return}
 const occupied=p.appointments.some(x=>x.id!==a.id&&x.instructorId===selected&&x.date===date&&x.time===time&&x.status!=='Отменено');if(occupied){showAppDialog('Время занято','У инструктора уже есть запись на это время.');return}
 const st=p.students.find(x=>x.id===student);p.onAppointmentsChange(p.appointments.map(x=>x.id===a.id?{...x,date,time,studentId:st?.id||x.studentId,studentName:st?.fullName||x.studentName}:x));
 p.onWorkSlotsChange(p.workSlots.map(x=>x.instructorId===selected&&x.date===a.date&&x.time===a.time?{...x,date,time}:x));E(null)};
 const cancel=(a:Appointment)=>showAppDialog('Отменить занятие?',a.studentName,[{text:'Назад',style:'cancel'},{text:'Отменить',style:'destructive',onPress:()=>p.onAppointmentsChange(p.appointments.map(x=>x.id===a.id?{...x,status:'Отменено'}:x))}]);
 return <ScrollView style={s.screen} contentContainerStyle={s.content}>
 <Text style={s.title}>Инструкторы</Text><Text style={s.sub}>Карточки инструкторов и управление их записями.</Text>
 <View style={s.card}><Text style={s.heading}>Добавить инструктора</Text>
 {[['ФИО',name,N],['Телефон',phone,P],['Автомобиль',car,C],['Госномер',plate,PL],['Описание',desc,D]].map(([label,val,set]:any)=><TextInput key={label} style={s.input} placeholder={label} value={val} onChangeText={set}/>)}
 <TouchableOpacity style={s.primary} onPress={add}><Text style={s.white}>Добавить инструктора</Text></TouchableOpacity></View>
 <View style={s.card}><Text style={s.heading}>Выберите инструктора</Text><View style={s.row}>{p.instructors.map(i=><TouchableOpacity key={i.id} style={[s.chip,selected===i.id&&s.active]} onPress={()=>{S(i.id);E(null)}}><Text style={selected===i.id?s.activeText:s.text}>{i.fullName}</Text></TouchableOpacity>)}</View>
 {chosen&&<><Text style={s.info}>{chosen.phone} {chosen.car?`· ${chosen.car}`:''} {chosen.plate?`· ${chosen.plate}`:''}</Text><Text style={s.heading}>Записи инструктора</Text>
 {records.length===0?<Text style={s.info}>Запланированных занятий нет.</Text>:records.map(a=><View key={a.id} style={s.record}><Text style={s.recordTitle}>{a.date.split('-').reverse().join('.')} · {a.time}</Text><Text style={s.info}>{a.studentName}</Text><View style={s.row}><TouchableOpacity style={s.secondary} onPress={()=>begin(a)}><Text>Изменить запись</Text></TouchableOpacity><TouchableOpacity style={s.danger} onPress={()=>cancel(a)}><Text style={{color:'#b91c1c',fontWeight:'700'}}>Отменить</Text></TouchableOpacity></View></View>)}</>}
 </View>
 {edit&&<View style={s.card}><Text style={s.heading}>Изменить запись</Text><Text style={s.info}>Дата в формате ГГГГ-ММ-ДД</Text><TextInput style={s.input} value={date} onChangeText={DATE} placeholder="2026-12-18"/><Text style={s.info}>Время в формате ЧЧ:ММ</Text><TextInput style={s.input} value={time} onChangeText={TIME} placeholder="10:00"/><Text style={s.info}>Ученик</Text>
 {p.students.filter(x=>!x.archived).map(x=><TouchableOpacity key={x.id} style={[s.student,student===x.id&&s.active]} onPress={()=>STUDENT(x.id)}><Text style={student===x.id?s.activeText:s.text}>{x.fullName}</Text></TouchableOpacity>)}
 <View style={s.row}><TouchableOpacity style={s.primary} onPress={save}><Text style={s.white}>Сохранить</Text></TouchableOpacity><TouchableOpacity style={s.secondary} onPress={()=>E(null)}><Text>Отмена</Text></TouchableOpacity></View></View>}
 </ScrollView>
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:'#f1f5f9'},content:{padding:14,paddingBottom:30},title:{fontSize:24,fontWeight:'800',color:'#172554'},sub:{color:'#64748b',marginVertical:8},card:{backgroundColor:'#fff',padding:14,borderRadius:13,marginVertical:7},heading:{fontSize:17,fontWeight:'800',color:'#172554',marginBottom:9},input:{borderWidth:1,borderColor:'#cbd5e1',borderRadius:9,padding:11,marginVertical:5,color:'#0f172a'},primary:{backgroundColor:'#1d4ed8',padding:12,borderRadius:9,alignItems:'center',marginTop:8},white:{color:'#fff',fontWeight:'800'},row:{flexDirection:'row',flexWrap:'wrap',gap:7,alignItems:'center',marginVertical:8},chip:{padding:9,borderWidth:1,borderColor:'#cbd5e1',borderRadius:8},active:{backgroundColor:'#dbeafe',borderColor:'#2563eb'},activeText:{color:'#1d4ed8',fontWeight:'800'},text:{color:'#334155'},info:{color:'#64748b',marginVertical:5},record:{borderTopWidth:1,borderColor:'#e2e8f0',paddingTop:10,marginTop:8},recordTitle:{fontWeight:'800',color:'#172554'},secondary:{backgroundColor:'#e2e8f0',padding:10,borderRadius:8},danger:{backgroundColor:'#fee2e2',padding:10,borderRadius:8},student:{padding:10,borderRadius:8,marginVertical:3,borderWidth:1,borderColor:'#e2e8f0'}});
