import React from 'react';
import { useThemedStyles } from '../ThemeContext';
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import Stat from '../Components/Stat';
import { AppData } from '../types';

export default function HomeScreen({ data, theme = 'dark' }: { data: AppData; theme?: 'dark'|'light' }) {
  const themedStyles = useThemedStyles(styles);
  const dark = theme === 'dark';
  const active = data.students.filter((student) => !student.archived);
  const income = data.payments.reduce((total, payment) => total + payment.amount, 0);
  const costs = data.expenses.reduce((total, expense) => total + expense.amount, 0);
  const totalDebt = active.reduce((sum, student) => sum + Math.max(0, Number(student.debtOverride ?? (Number(student.price || 0) - Number(student.paid || 0)))), 0);
  const money = (value: number) => `${value.toLocaleString('ru-RU')} ₽`;
  const date = new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  const c = dark
    ? { bg:'#101114', card:'#1b1d22', border:'#30343b', title:'#f8fafc', muted:'#9ca3af', accent:'#ef4444', yellow:'#facc15', soft:'#292027' }
    : { bg:'#f4f5f7', card:'#ffffff', border:'#e5e7eb', title:'#171923', muted:'#687080', accent:'#dc2626', yellow:'#b45309', soft:'#fff0ed' };

  return (
    <ScrollView style={[themedStyles.screen,{backgroundColor:c.bg}]} contentContainerStyle={themedStyles.wrap} showsVerticalScrollIndicator={false}>
      <View style={themedStyles.greeting}>
        <View style={{flex:1}}>
          <Text style={[themedStyles.eyebrow,{color:c.muted}]}>РАБОЧАЯ ПАНЕЛЬ</Text>
          <Text style={[themedStyles.title,{color:c.title}]}>Добро пожаловать!</Text>
          <Text style={[themedStyles.sub,{color:c.muted}]}>{date}</Text>
        </View>
        <View style={[themedStyles.avatar,{backgroundColor:c.soft,borderColor:c.border}]}><Text style={{fontSize:24}}>🚘</Text></View>
      </View>

      <View style={[themedStyles.hero,{backgroundColor:dark?'#282025':'#991b1b'}]}>
        <View style={themedStyles.heroTop}><Text style={themedStyles.heroEyebrow}>ФИНАНСОВЫЙ РЕЗУЛЬТАТ</Text><View style={themedStyles.live}><View style={themedStyles.liveDot}/><Text style={themedStyles.liveText}>СВОДКА</Text></View></View>
        <Text style={themedStyles.heroValue}>{money(income-costs)}</Text>
        <Text style={themedStyles.heroHint}>Поступления минус расходы за всё время</Text>
        <View style={themedStyles.heroLine}/>
        <View style={themedStyles.heroStats}><View><Text style={themedStyles.heroSmall}>Поступления</Text><Text style={themedStyles.heroPositive}>+{money(income)}</Text></View><View><Text style={themedStyles.heroSmall}>Расходы</Text><Text style={themedStyles.heroNegative}>−{money(costs)}</Text></View></View>
        <View style={[themedStyles.heroAccent,{backgroundColor:c.accent}]}/>
      </View>

      <View style={themedStyles.sectionHead}><Text style={[themedStyles.sectionTitle,{color:c.title}]}>Показатели автошколы</Text><Text style={[themedStyles.sectionCaption,{color:c.muted}]}>Всего</Text></View>
      <View style={themedStyles.grid}>
        <Stat dark={dark} label="Активные ученики" value={active.length} />
        <Stat dark={dark} label="Всего инструкторов" value={data.instructors.length} />
        <Stat dark={dark} label="Автомобили" value={data.vehicles?.length||0} />
        <Stat dark={dark} label="Методисты" value={data.methodists?.length||0} />
      </View>

      <View style={[themedStyles.debtCard,{backgroundColor:c.card,borderColor:c.border}]}>
        <View style={themedStyles.debtIcon}><Text style={{fontSize:18}}>₽</Text></View>
        <View style={{flex:1}}><Text style={[themedStyles.debtTitle,{color:c.title}]}>Задолженность учеников</Text><Text style={[themedStyles.debtHint,{color:c.muted}]}>Сумма долга по активным ученикам</Text></View>
        <Text style={[themedStyles.debtTotal,{color:c.yellow}]}>{money(totalDebt)}</Text>
      </View>
      <View style={[themedStyles.noteBox,{backgroundColor:c.card,borderColor:c.border}]}><Text style={{fontSize:16,marginRight:9}}>☁️</Text><Text style={[themedStyles.note,{color:c.muted}]}>Данные пока хранятся на этом устройстве. Облачная синхронизация будет подключена отдельным этапом.</Text></View>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
 screen:{flex:1},wrap:{padding:18,paddingBottom:30},greeting:{flexDirection:'row',alignItems:'center',marginBottom:19},eyebrow:{fontSize:10,fontWeight:'900',letterSpacing:1.6},title:{fontSize:25,fontWeight:'900',letterSpacing:-.6,marginTop:5},sub:{fontSize:13,marginTop:4,textTransform:'capitalize'},avatar:{width:49,height:49,borderRadius:17,borderWidth:1,alignItems:'center',justifyContent:'center'},
 hero:{borderRadius:22,padding:19,marginBottom:23,overflow:'hidden'},heroTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},heroEyebrow:{color:'#d1d5db',fontSize:10,fontWeight:'900',letterSpacing:1.3},live:{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:'rgba(255,255,255,.1)',paddingHorizontal:9,paddingVertical:5,borderRadius:20},liveDot:{width:6,height:6,borderRadius:3,backgroundColor:'#facc15'},liveText:{color:'#f9fafb',fontSize:9,fontWeight:'900'},heroValue:{fontSize:32,fontWeight:'900',color:'#fff',marginTop:15,letterSpacing:-.8},heroHint:{fontSize:11,color:'#cbd5e1',marginTop:3},heroLine:{height:1,backgroundColor:'rgba(255,255,255,.16)',marginVertical:16},heroStats:{flexDirection:'row',gap:35},heroSmall:{fontSize:10,color:'#cbd5e1',marginBottom:5},heroPositive:{fontSize:14,fontWeight:'900',color:'#86efac'},heroNegative:{fontSize:14,fontWeight:'900',color:'#fca5a5'},heroAccent:{position:'absolute',right:-35,bottom:-62,width:150,height:150,borderRadius:75,opacity:.12},
 sectionHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:11},sectionTitle:{fontSize:17,fontWeight:'900'},sectionCaption:{fontSize:11,fontWeight:'700'},grid:{flexDirection:'row',flexWrap:'wrap',gap:10},debtCard:{padding:14,borderRadius:17,borderWidth:1,marginTop:17,flexDirection:'row',alignItems:'center',gap:11},debtIcon:{width:38,height:38,borderRadius:13,backgroundColor:'rgba(250,204,21,.12)',alignItems:'center',justifyContent:'center'},debtTitle:{fontSize:13,fontWeight:'900'},debtHint:{fontSize:10,marginTop:3},debtTotal:{fontSize:15,fontWeight:'900'},noteBox:{flexDirection:'row',alignItems:'center',padding:13,borderRadius:14,borderWidth:1,marginTop:12},note:{fontSize:11,lineHeight:17,flex:1}
});
