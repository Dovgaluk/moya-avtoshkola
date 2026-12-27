import { showAppDialog } from './Src/Components/AppDialog';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Instructor, Student } from '../types';

type Props={students:Student[];onStudentsChange?:(items:Student[])=>void;instructors:Instructor[]};
const blank={fullName:'',phone:'',packageLessons:'25',drivenHours:'0',price:'0',paid:'0',category:'B',comment:'',instructorId:''};
export default function StudentsScreen({students,onStudentsChange,instructors}:Props){
 const [items,setItems]=useState(students),[query,setQuery]=useState(''),[archived,setArchived]=useState(false),[show,setShow]=useState(false),[editId,setEditId]=useState<string|null>(null),[form,setForm]=useState(blank);
 useEffect(()=>setItems(students),[students]);
 const update=(next:Student[])=>{setItems(next);onStudentsChange?.(next)};
 const field=(k:keyof typeof blank,v:string)=>setForm(x=>({...x,[k]:v}));
 const start=(s?:Student)=>{setEditId(s?.id||null);setForm(s?{fullName:s.fullName,phone:s.phone,packageLessons:String(s.packageLessons),drivenHours:String(s.drivenHours),price:String(s.price),paid:String(s.paid),category:s.category||'B',comment:s.comment||'',instructorId:s.instructorId||''}:{...blank});setShow(true)};
 const save=()=>{if(!form.fullName.trim()){showAppDialog('Нужно ФИО','Введите ФИО ученика.');return}
 const vals={fullName:form.fullName.trim(),phone:form.phone.trim(),packageLessons:Math.max(0,Number(form.packageLessons)||25),drivenHours:Math.max(0,Number(form.drivenHours)||0),price:Math.max(0,Number(form.price)||0),paid:Math.max(0,Number(form.paid)||0),category:form.category.trim()||'B',comment:form.comment.trim(),instructorId:form.instructorId||undefined};
 if(editId)update(items.map(s=>s.id===editId?{...s,...vals}:s));else update([{id:`${Date.now()}`,archived:false,...vals},...items]);
 setShow(false);setEditId(null)};
 const filtered=useMemo(()=>items.filter(s=>(archived?s.archived:!s.archived)&&(`${s.fullName} ${s.phone}`).toLowerCase().includes(query.toLowerCase())),[items,archived,query]);
 const inp=(k:keyof typeof blank,label:string,keyboard?:'numeric'|'phone-pad')=><TextInput style={st.input} placeholder={label} value={form[k]} onChangeText={v=>field(k,v)} keyboardType={keyboard||'default'}/>;
 return <View style={st.screen}><Text style={st.title}>Ученики</Text><TextInput style={st.input} placeholder="Поиск по ФИО или телефону" value={query} onChangeText={setQuery}/>
 <View style={st.row}><TouchableOpacity style={st.primary} onPress={()=>start()}><Text style={st.white}>+ Добавить ученика</Text></TouchableOpacity><TouchableOpacity style={st.secondary} onPress={()=>setArchived(!archived)}><Text>{archived?'Активные':'Архив'}</Text></TouchableOpacity></View>
 <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingBottom:30}}>
 {show&&<View style={st.card}><Text style={st.heading}>{editId?'Изменить ученика':'Новый ученик'}</Text>
 {inp('fullName','ФИО полностью *')}{inp('phone','Телефон','phone-pad')}
 <View style={st.row}>{inp('packageLessons','Пакет занятий','numeric')}{inp('drivenHours','Проведено часов','numeric')}</View>
 <View style={st.row}>{inp('price','Стоимость, ₽','numeric')}{inp('paid','Оплачено, ₽','numeric')}</View>
 {inp('category','Категория')}{inp('comment','Комментарий')}
 <Text style={st.label}>Закреплённый инструктор</Text>
 <View style={st.row}><TouchableOpacity style={[st.chip,!form.instructorId&&st.chipOn]} onPress={()=>field('instructorId','')}><Text>Не назначен</Text></TouchableOpacity>{instructors.map(i=><TouchableOpacity key={i.id} style={[st.chip,form.instructorId===i.id&&st.chipOn]} onPress={()=>field('instructorId',i.id)}><Text>{i.fullName}</Text></TouchableOpacity>)}</View>
 <View style={st.row}><TouchableOpacity style={st.primary} onPress={save}><Text style={st.white}>Сохранить</Text></TouchableOpacity><TouchableOpacity style={st.secondary} onPress={()=>setShow(false)}><Text>Отмена</Text></TouchableOpacity></View></View>}
 {filtered.map(s=><View key={s.id} style={st.card}><Text style={st.heading}>{s.fullName}</Text><Text style={st.muted}>{s.phone} · Категория {s.category}</Text><Text style={st.green}>Осталось занятий: {Math.max(0,s.packageLessons-Math.floor(s.drivenHours/2))} из {s.packageLessons}</Text><Text style={st.muted}>Долг: {Math.max(0,s.price-s.paid).toLocaleString('ru-RU')} ₽</Text><Text style={st.muted}>Инструктор: {instructors.find(i=>i.id===s.instructorId)?.fullName||'Не назначен'}</Text>
 <View style={st.row}><TouchableOpacity style={st.secondary} onPress={()=>start(s)}><Text>Изменить</Text></TouchableOpacity><TouchableOpacity style={st.secondary} onPress={()=>update(items.map(x=>x.id===s.id?{...x,drivenHours:x.drivenHours+2}:x))}><Text>Занятие +2 часа</Text></TouchableOpacity><TouchableOpacity style={st.secondary} onPress={()=>showAppDialog('Подтвердите',s.archived?'Вернуть ученика?':'Переместить в архив?',[{text:'Нет',style:'cancel'},{text:'Да',onPress:()=>update(items.map(x=>x.id===s.id?{...x,archived:!x.archived}:x))}])}><Text>{s.archived?'Вернуть':'В архив'}</Text></TouchableOpacity></View></View>)}
 {filtered.length===0&&<Text style={st.muted}>Учеников пока нет.</Text>}</ScrollView></View>
}
const st=StyleSheet.create({screen:{flex:1,padding:14,backgroundColor:'#f1f5f9'},title:{fontSize:24,fontWeight:'800',color:'#172554',marginBottom:10},row:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:7,marginVertical:7},input:{backgroundColor:'#fff',borderWidth:1,borderColor:'#dbe3ee',borderRadius:9,padding:11,marginVertical:4,flex:1,minWidth:130,color:'#0f172a'},card:{backgroundColor:'#fff',padding:13,borderRadius:13,marginVertical:7,gap:5},heading:{fontSize:17,fontWeight:'800',color:'#172554'},muted:{color:'#64748b'},green:{color:'#15803d',fontWeight:'700'},label:{fontWeight:'700',color:'#334155',marginTop:8},primary:{backgroundColor:'#1d4ed8',padding:12,borderRadius:9},white:{color:'#fff',fontWeight:'800'},secondary:{backgroundColor:'#e2e8f0',padding:11,borderRadius:9},chip:{padding:9,borderRadius:8,borderWidth:1,borderColor:'#cbd5e1'},chipOn:{backgroundColor:'#dbeafe',borderColor:'#2563eb'}});
