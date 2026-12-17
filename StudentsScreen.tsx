import React,{useMemo,useState} from 'react';
import { View,Text,TextInput,ScrollView,StyleSheet } from 'react-native';
import { Student } from '../types';
export default function StudentsScreen({students}:{students:Student[]}) {
 const [q,setQ]=useState('');
 const filtered=useMemo(()=>students.filter(s=>!s.archived && `${s.fullName} ${s.phone}`.toLowerCase().includes(q.toLowerCase())),[students,q]);
 return <View style={s.wrap}><Text style={s.title}>Ученики</Text><TextInput value={q} onChangeText={setQ} placeholder="Поиск по ФИО или телефону" style={s.search}/>
 <ScrollView>{filtered.map(st=>{const left=Math.max(0,st.packageLessons-Math.floor(st.drivenHours/2));return <View key={st.id} style={s.card}><Text style={s.name}>{st.fullName}</Text><Text style={s.muted}>{st.phone || 'Телефон не указан'}</Text><Text style={s.left}>Осталось занятий: {left} из {st.packageLessons}</Text><Text style={s.muted}>Проведено часов: {st.drivenHours} · Долг: {Math.max(0,st.price-st.paid)} ₽</Text></View>})}{filtered.length===0&&<Text style={s.muted}>Ученики не найдены.</Text>}</ScrollView></View>;
}
const s=StyleSheet.create({wrap:{padding:16,flex:1},title:{fontSize:25,fontWeight:'800',color:'#172554',marginBottom:12},search:{backgroundColor:'#fff',borderRadius:12,padding:13,marginBottom:12},card:{backgroundColor:'#fff',padding:14,borderRadius:13,marginBottom:10},name:{fontSize:17,fontWeight:'700'},muted:{color:'#64748b',marginTop:5},left:{color:'#166534',fontWeight:'700',marginTop:9}});
