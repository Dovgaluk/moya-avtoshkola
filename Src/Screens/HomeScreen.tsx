import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Stat from '../components/Stat';
import { AppData } from '../types';
export default function HomeScreen({data}:{data:AppData}) {
 const active=data.students.filter(s=>!s.archived);
 const income=data.payments.reduce((a,p)=>a+p.amount,0);
 const costs=data.expenses.reduce((a,e)=>a+e.amount,0);
 return <View style={s.wrap}><Text style={s.title}>Моя автошкола</Text><Text style={s.sub}>Главная панель</Text>
 <View style={s.grid}><Stat label="Активные ученики" value={active.length}/><Stat label="Получено оплат" value={`${income} ₽`}/><Stat label="Расходы" value={`${costs} ₽`}/><Stat label="Остаток" value={`${income-costs} ₽`}/></View>
 <Text style={s.note}>Данные пока сохраняются на этом устройстве. Облачная синхронизация подключается после проверки базы Supabase.</Text></View>;
}
const s=StyleSheet.create({wrap:{padding:18,gap:12},title:{fontSize:28,fontWeight:'800',color:'#172554'},sub:{color:'#64748b',marginBottom:8},grid:{flexDirection:'row',flexWrap:'wrap',gap:10},note:{marginTop:10,color:'#64748b',lineHeight:20}});
