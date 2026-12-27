import React, { useMemo, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { AppData } from '../types';

type Props={data:AppData;theme?:'dark'|'light';onNavigate?:(tab:string)=>void;filter?:string;onFilterChange?:(value:string)=>void;onOpenStudent?:(id:string)=>void};

export default function HomeScreen({data,theme='dark',onNavigate,filter='all',onFilterChange,onOpenStudent}:Props){
  const dark=theme==='dark';
  const [filterOpen,setFilterOpen]=useState(false);
  const [debtOpen,setDebtOpen]=useState(false);
  const today=new Date().toISOString().slice(0,10);
  const selectedInstructor=filter.startsWith('i:')?filter.slice(2):'';
  const selectedMethodist=filter.startsWith('m:')?filter.slice(2):'';
  const students=useMemo(()=>data.students.filter(s=>!s.archived&&!s.deletedAt&&(!selectedInstructor||s.instructorId===selectedInstructor)&&(!selectedMethodist||s.methodistId===selectedMethodist)),[data.students,selectedInstructor,selectedMethodist]);
  const ids=new Set(students.map(s=>s.id));
  const appointments=(data.appointments||[]).filter(a=>selectedInstructor?a.instructorId===selectedInstructor:selectedMethodist?ids.has(a.studentId):true);
  const payments=(data.payments||[]).filter(p=>selectedInstructor?(p.instructorId===selectedInstructor||(!p.instructorId&&students.some(s=>s.id===p.studentId))):selectedMethodist?ids.has(p.studentId||''):true);
  const expenses=(data.expenses||[]).filter(e=>!selectedInstructor||e.instructorId===selectedInstructor);
  const income=payments.reduce((n,p)=>n+p.amount,0),costs=expenses.reduce((n,e)=>n+e.amount,0);
  const debtStudents=students.filter(s=>Math.max(0,Number(s.price||0)-Number(s.paid||0))>0);
  const debt=debtStudents.reduce((n,s)=>n+Math.max(0,Number(s.price||0)-Number(s.paid||0)),0);
  const todayLessons=appointments.filter(a=>a.date===today&&a.status!=='Отменено');
  const planned=appointments.filter(a=>a.status==='Запланировано'&&a.date>=today);
  const completed=appointments.filter(a=>a.status==='Проведено');
  const money=(n:number)=>`${n.toLocaleString('ru-RU')} ₽`;
  const c=dark?{bg:'#081426',panel:'#12243d',panel2:'#172c49',border:'#263e5e',text:'#f4f7fc',muted:'#9db0ca',yellow:'#ffd21f',green:'#37d99a',red:'#ff6673',blue:'#6ea8ff'}:{bg:'#edf2f8',panel:'#ffffff',panel2:'#f5f8fc',border:'#d8e1ed',text:'#17243b',muted:'#65758c',yellow:'#e9ae00',green:'#159b6b',red:'#d94b59',blue:'#3879c8'};
  const filterLabel=selectedInstructor?`Инструктор: ${data.instructors?.find(x=>x.id===selectedInstructor)?.fullName||'—'}`:selectedMethodist?`Методист: ${data.methodists?.find(x=>x.id===selectedMethodist)?.fullName||'—'}`:'Вся автошкола';
  const open=(tab:string)=>onNavigate?.(tab);
  const quick:[string,string,string][]=[['Ученики','students','＋'],['Календарь','calendar','▦'],['Платёж','cash','₽'],['Отчёты','reports','▤']];
  return <ScrollView style={{flex:1,backgroundColor:c.bg}} contentContainerStyle={s.wrap} showsVerticalScrollIndicator={false}>
    <View style={s.welcome}>
      <View style={{flex:1}}>
        <Text style={[s.eyebrow,{color:c.yellow}]}>ВАША ШКОЛА • ВАШ РЕЗУЛЬТАТ</Text>
        <Text style={[s.heading,{color:c.text}]}>Добро пожаловать!</Text>
        <Text style={[s.sub,{color:c.muted}]}>{new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'})}</Text>
      </View>
      <View style={[s.carBadge,{backgroundColor:c.panel,borderColor:c.border}]}><Text style={{fontSize:25}}>🚘</Text></View>
    </View>
    <TouchableOpacity onPress={()=>setFilterOpen(true)} style={[s.filter,{backgroundColor:c.panel,borderColor:c.border}]}>
      <Text style={{color:c.yellow,fontSize:13,fontWeight:'900'}}>⌕  {filterLabel}</Text><Text style={{color:c.muted,fontWeight:'800'}}>Изменить ›</Text>
    </TouchableOpacity>
    <View style={s.stats}>
      <View style={[s.stat,{backgroundColor:c.panel,borderColor:c.border}]}><Text style={[s.statIcon,{color:c.blue}]}>👥</Text><Text style={[s.statNum,{color:c.text}]}>{students.length}</Text><Text style={[s.statLabel,{color:c.muted}]}>Всего учеников</Text></View>
      <View style={[s.stat,{backgroundColor:c.panel,borderColor:c.border}]}><Text style={[s.statIcon,{color:c.green}]}>✓</Text><Text style={[s.statNum,{color:c.text}]}>{completed.length}</Text><Text style={[s.statLabel,{color:c.muted}]}>Проведено занятий</Text></View>
      <View style={[s.stat,{backgroundColor:c.panel,borderColor:c.border}]}><Text style={[s.statIcon,{color:c.yellow}]}>◷</Text><Text style={[s.statNum,{color:c.text}]}>{planned.length}</Text><Text style={[s.statLabel,{color:c.muted}]}>Запланировано</Text></View>
    </View>
    <View style={[s.finance,{backgroundColor:c.panel,borderColor:c.border}]}>
      <View style={s.financeHead}><View><Text style={[s.eyebrow,{color:c.yellow}]}>ФИНАНСЫ АВТОШКОЛЫ</Text><Text style={[s.financeTitle,{color:c.text}]}>Финансовый результат</Text></View><Text style={{fontSize:23,color:c.yellow}}>▥</Text></View>
      <Text style={[s.financeValue,{color:c.green}]}>{money(income-costs)}</Text>
      <View style={s.moneyRow}>
        <View style={{flex:1}}><Text style={[s.small,{color:c.muted}]}>Поступления</Text><Text style={[s.money,{color:c.green}]}>+{money(income)}</Text></View>
        <View style={{flex:1}}><Text style={[s.small,{color:c.muted}]}>Расходы</Text><Text style={[s.money,{color:c.red}]}>−{money(costs)}</Text></View>
      </View>
    </View>
    <TouchableOpacity onPress={()=>setDebtOpen(true)} style={[s.debt,{backgroundColor:c.panel2,borderColor:c.border}]}>
      <View style={[s.debtIcon,{backgroundColor:dark?'#3b2b35':'#ffedf0'}]}><Text style={{fontSize:20,color:c.red}}>₽</Text></View>
      <View style={{flex:1}}><Text style={[s.debtTitle,{color:c.text}]}>Общая задолженность</Text><Text style={[s.small,{color:c.muted}]}>{debtStudents.length} учеников с долгом</Text></View>
      <Text style={[s.debtValue,{color:c.red}]}>{money(debt)}</Text>
    </TouchableOpacity>
    <View style={s.sectionHead}><Text style={[s.sectionTitle,{color:c.text}]}>Быстрые действия</Text><Text style={[s.small,{color:c.muted}]}>Самое нужное под рукой</Text></View>
    <View style={s.quickGrid}>{quick.map(([label,id,glyph])=><TouchableOpacity key={id} onPress={()=>open(id)} style={[s.quick,{backgroundColor:c.panel,borderColor:c.border}]}><Text style={[s.quickIcon,{color:c.yellow}]}>{glyph}</Text><Text style={[s.quickText,{color:c.text}]}>{label}</Text></TouchableOpacity>)}</View>
    <View style={s.sectionHead}><Text style={[s.sectionTitle,{color:c.text}]}>Сегодня</Text><TouchableOpacity onPress={()=>open('calendar')}><Text style={{color:c.yellow,fontWeight:'900'}}>Календарь ›</Text></TouchableOpacity></View>
    <View style={[s.today,{backgroundColor:c.panel,borderColor:c.border}]}><View style={{flex:1}}><Text style={[s.todayNum,{color:c.text}]}>{todayLessons.length}</Text><Text style={[s.small,{color:c.muted}]}>занятий на сегодня</Text></View><View style={[s.todayDivider,{backgroundColor:c.border}]}/><View style={{flex:1}}><Text style={[s.todayNum,{color:c.text}]}>{planned.filter(a=>a.date===today).length}</Text><Text style={[s.small,{color:c.muted}]}>ожидают проведения</Text></View></View>
    <Modal visible={filterOpen} transparent animationType="fade" onRequestClose={()=>setFilterOpen(false)}><View style={s.overlay}><View style={[s.modal,{backgroundColor:c.panel,borderColor:c.border}]}><View style={s.modalHead}><Text style={[s.modalTitle,{color:c.text}]}>Фильтр данных</Text><TouchableOpacity onPress={()=>setFilterOpen(false)}><Text style={{color:c.muted,fontSize:22}}>×</Text></TouchableOpacity></View><TouchableOpacity onPress={()=>{onFilterChange?.('all');setFilterOpen(false)}} style={s.option}><Text style={{color:c.text,fontWeight:'800'}}>Вся автошкола</Text></TouchableOpacity><Text style={[s.groupLabel,{color:c.yellow}]}>Инструкторы</Text>{(data.instructors||[]).map(i=><TouchableOpacity key={i.id} onPress={()=>{onFilterChange?.(`i:${i.id}`);setFilterOpen(false)}} style={s.option}><Text style={{color:c.text}}>{i.fullName}</Text></TouchableOpacity>)}<Text style={[s.groupLabel,{color:c.yellow}]}>Методисты</Text>{(data.methodists||[]).map(m=><TouchableOpacity key={m.id} onPress={()=>{onFilterChange?.(`m:${m.id}`);setFilterOpen(false)}} style={s.option}><Text style={{color:c.text}}>{m.fullName}</Text></TouchableOpacity>)}</View></View></Modal>
    <Modal visible={debtOpen} transparent animationType="fade" onRequestClose={()=>setDebtOpen(false)}><View style={s.overlay}><View style={[s.modal,{backgroundColor:c.panel,borderColor:c.border,maxHeight:'82%'}]}><View style={s.modalHead}><Text style={[s.modalTitle,{color:c.text}]}>Ученики с задолженностью</Text><TouchableOpacity onPress={()=>setDebtOpen(false)}><Text style={{color:c.muted,fontSize:22}}>×</Text></TouchableOpacity></View><ScrollView>{debtStudents.map(st=><TouchableOpacity key={st.id} onPress={()=>{setDebtOpen(false);onOpenStudent?.(st.id);}} style={s.option}><Text style={{color:c.text,fontWeight:'800'}}>{st.fullName}</Text><Text style={{color:c.red,fontWeight:'900',marginTop:4}}>{money(Math.max(0,Number(st.price||0)-Number(st.paid||0)))}</Text></TouchableOpacity>)}{debtStudents.length===0&&<Text style={{color:c.muted,padding:12}}>Задолженности нет.</Text>}</ScrollView></View></View></Modal>
  </ScrollView>;
}
const s=StyleSheet.create({
 wrap:{padding:16,paddingBottom:30,gap:14},welcome:{flexDirection:'row',alignItems:'center',marginBottom:2},eyebrow:{fontSize:9,fontWeight:'900',letterSpacing:1.5},heading:{fontSize:25,fontWeight:'900',letterSpacing:-.6,marginTop:5},sub:{fontSize:12,marginTop:4,textTransform:'capitalize'},carBadge:{width:52,height:52,borderRadius:17,borderWidth:1,alignItems:'center',justifyContent:'center'},
 filter:{borderWidth:1,borderRadius:14,padding:13,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},stats:{flexDirection:'row',gap:9},stat:{flex:1,minWidth:0,borderWidth:1,borderRadius:17,padding:12,minHeight:112,justifyContent:'space-between'},statIcon:{fontSize:18,fontWeight:'900'},statNum:{fontSize:24,fontWeight:'900',marginTop:5},statLabel:{fontSize:10,fontWeight:'700',lineHeight:14},
 finance:{borderWidth:1,borderRadius:20,padding:17},financeHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},financeTitle:{fontSize:16,fontWeight:'900',marginTop:5},financeValue:{fontSize:30,fontWeight:'900',marginTop:15,letterSpacing:-.5},moneyRow:{flexDirection:'row',gap:12,marginTop:15,paddingTop:13,borderTopWidth:1,borderTopColor:'rgba(148,163,184,0.18)'},small:{fontSize:11,fontWeight:'700'},money:{fontSize:13,fontWeight:'900',marginTop:5},
 debt:{borderWidth:1,borderRadius:17,padding:13,flexDirection:'row',alignItems:'center',gap:11},debtIcon:{width:42,height:42,borderRadius:13,alignItems:'center',justifyContent:'center'},debtTitle:{fontWeight:'900',fontSize:13},debtValue:{fontWeight:'900',fontSize:15},
 sectionHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:3},sectionTitle:{fontSize:17,fontWeight:'900'},quickGrid:{flexDirection:'row',gap:9},quick:{flex:1,minHeight:78,borderWidth:1,borderRadius:16,alignItems:'center',justifyContent:'center',gap:7},quickIcon:{fontSize:23,fontWeight:'900'},quickText:{fontSize:11,fontWeight:'900'},today:{borderWidth:1,borderRadius:16,padding:15,flexDirection:'row',alignItems:'center'},todayNum:{fontSize:25,fontWeight:'900'},todayDivider:{width:1,height:40,marginHorizontal:15},
 overlay:{flex:1,backgroundColor:'rgba(0,0,0,.68)',justifyContent:'center',padding:18},modal:{borderWidth:1,borderRadius:20,padding:17,maxHeight:'85%'},modalHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:10},modalTitle:{fontSize:18,fontWeight:'900'},option:{paddingVertical:12,borderBottomWidth:1,borderBottomColor:'rgba(148,163,184,.13)'},groupLabel:{fontWeight:'900',marginTop:12,marginBottom:3}
});
