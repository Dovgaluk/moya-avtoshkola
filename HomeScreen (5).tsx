import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import Stat from '../Components/Stat';
import { AppData } from '../types';

export default function HomeScreen({ data }: { data: AppData }) {
  const active = data.students.filter(student => !student.archived);
  const income = data.payments.reduce((total, payment) => total + payment.amount, 0);
  const costs = data.expenses.reduce((total, expense) => total + expense.amount, 0);
  const debt = (student: typeof active[number]) => Math.max(0, Number(student.price || 0) - Number(student.paid || 0));
  const totals = (data.instructors || []).map(instructor => ({
    id: instructor.id, name: instructor.fullName,
    amount: active.filter(student => student.instructorId === instructor.id).reduce((sum, student) => sum + debt(student), 0)
  }));
  const unassigned = active.filter(student => !student.instructorId || !(data.instructors || []).some(i => i.id === student.instructorId))
    .reduce((sum, student) => sum + debt(student), 0);
  const totalDebt = active.reduce((sum, student) => sum + debt(student), 0);
  const money = (n:number) => `${n.toLocaleString('ru-RU')} ₽`;
  return <ScrollView style={styles.screen} contentContainerStyle={styles.wrap}>
    <Text style={styles.title}>Моя автошкола</Text>
    <Text style={styles.sub}>Главная панель</Text>
    <View style={styles.grid}>
      <Stat label="Активные ученики" value={active.length} />
      <Stat label="Получено оплат" value={money(income)} />
      <Stat label="Расходы" value={money(costs)} />
      <Stat label="Остаток" value={money(income-costs)} />
    </View>
    <View style={styles.debtCard}>
      <Text style={styles.debtTitle}>Общая задолженность</Text>
      <Text style={styles.debtTotal}>{money(totalDebt)}</Text>
      <Text style={styles.debtHint}>По активным ученикам</Text>
      {totals.map(item => <View key={item.id} style={styles.debtRow}>
        <Text style={styles.instructor}>{item.name}</Text><Text style={styles.amount}>{money(item.amount)}</Text>
      </View>)}
      {unassigned > 0 && <View style={styles.debtRow}><Text style={styles.instructor}>Не назначен инструктор</Text><Text style={styles.amount}>{money(unassigned)}</Text></View>}
      {totals.length===0 && unassigned===0 && <Text style={styles.debtHint}>Пока нет задолженности.</Text>}
    </View>
    <Text style={styles.note}>Данные сохраняются на этом устройстве.</Text>
  </ScrollView>;
}
const styles=StyleSheet.create({
 screen:{flex:1,backgroundColor:'#f1f5f9'},wrap:{padding:18,gap:12,paddingBottom:28},
 title:{fontSize:28,fontWeight:'800',color:'#172554'},sub:{color:'#64748b',marginBottom:8},
 grid:{flexDirection:'row',flexWrap:'wrap',gap:10},
 debtCard:{backgroundColor:'#fff',padding:16,borderRadius:14,marginTop:4},
 debtTitle:{fontSize:17,fontWeight:'800',color:'#172554'},debtTotal:{fontSize:27,fontWeight:'900',color:'#0f766e',marginTop:7},
 debtHint:{color:'#64748b',fontSize:12,marginTop:3},debtRow:{flexDirection:'row',justifyContent:'space-between',gap:10,borderTopWidth:1,borderTopColor:'#e2e8f0',paddingTop:11,marginTop:11},
 instructor:{flex:1,color:'#334155',fontWeight:'600'},amount:{color:'#0f172a',fontWeight:'800'},note:{marginTop:8,color:'#64748b',lineHeight:20}
});
