import React from 'react';
import { ScrollView, StyleSheet, Text, View, TouchableOpacity } from 'react-native';

export type AppTheme = 'dark' | 'light';
type Props = { theme: AppTheme; onThemeChange: (theme: AppTheme) => void };

export default function SettingsScreen({ theme, onThemeChange }: Props) {
  const dark = theme === 'dark';
  const c = dark ? { bg: '#101114', card: '#1b1d22', title: '#f8fafc', text: '#cbd5e1', accent: '#ef4444', border: '#30343b', soft: '#292027' } : { bg: '#f4f5f7', card: '#ffffff', title: '#171923', text: '#687080', accent: '#dc2626', border: '#e5e7eb', soft: '#fff0ed' };
  return <ScrollView style={[s.screen, { backgroundColor: c.bg }]} contentContainerStyle={s.content}>
    <Text style={[s.eyebrow,{color:c.accent}]}>ПЕРСОНАЛИЗАЦИЯ</Text><Text style={[s.title, { color: c.title }]}>Настройки</Text><Text style={[s.intro,{color:c.text}]}>Настрой приложение под свою работу.</Text>
    <View style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={s.cardHeading}><View style={[s.headingIcon,{backgroundColor:c.soft}]}><Text style={{fontSize:18}}>◐</Text></View><Text style={[s.cardTitle, { color: c.title }]}>Оформление</Text></View>
      <Text style={[s.text, { color: c.text }]}>Выбери внешний вид приложения. Настройка сохраняется на этом устройстве.</Text>
      <View style={s.options}>
        <TouchableOpacity accessibilityRole="button" onPress={() => onThemeChange('dark')} style={[s.option, { borderColor: dark ? c.accent : c.border, backgroundColor: dark ? c.soft : c.card }]}>
          <Text style={[s.optionTitle, { color: c.title }]}>🌙 Тёмная тема</Text><Text style={[s.optionHint, { color: c.text }]}>Графитовый фон · красные и жёлтые акценты</Text>
          {dark && <Text style={[s.chosen, { color: c.accent }]}>✓ Выбрана</Text>}
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={() => onThemeChange('light')} style={[s.option, { borderColor: !dark ? c.accent : c.border, backgroundColor: c.card }]}>
          <Text style={[s.optionTitle, { color: c.title }]}>☀️ Светлая тема</Text><Text style={[s.optionHint, { color: c.text }]}>Светлый фон · контрастные акценты</Text>
          {!dark && <Text style={[s.chosen, { color: c.accent }]}>✓ Выбрана</Text>}
        </TouchableOpacity>
      </View>
    </View>
    <View style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}><View style={s.cardHeading}><View style={[s.headingIcon,{backgroundColor:c.soft}]}><Text style={{fontSize:17}}>▣</Text></View><Text style={[s.cardTitle, { color: c.title }]}>Хранение данных</Text></View><Text style={[s.text, { color: c.text }]}>Сейчас данные сохраняются локально на этом устройстве.</Text></View>
    <View style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}><View style={s.cardHeading}><View style={[s.headingIcon,{backgroundColor:c.soft}]}><Text style={{fontSize:17}}>☁</Text></View><Text style={[s.cardTitle, { color: c.title }]}>Облачная синхронизация</Text></View><Text style={[s.text, { color: c.text }]}>Supabase ещё не подключён: схема таблиц, авторизация и политики доступа требуют отдельной настройки.</Text></View>
    <View style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}><View style={s.cardHeading}><View style={[s.headingIcon,{backgroundColor:c.soft}]}><Text style={{fontSize:17}}>↻</Text></View><Text style={[s.cardTitle, { color: c.title }]}>Резервное копирование</Text></View><Text style={[s.text, { color: c.text }]}>Автоматическое облачное резервное копирование пока не настроено.</Text></View>
  </ScrollView>;
}
const s=StyleSheet.create({screen:{flex:1},content:{padding:18,gap:13,paddingBottom:32},eyebrow:{fontSize:10,fontWeight:'900',letterSpacing:1.6,marginTop:4},title:{fontSize:28,fontWeight:'900',letterSpacing:-.6},intro:{fontSize:13,marginTop:-8,marginBottom:5},card:{padding:16,borderRadius:18,borderWidth:1},cardHeading:{flexDirection:'row',alignItems:'center',gap:10,marginBottom:8},headingIcon:{width:36,height:36,borderRadius:12,alignItems:'center',justifyContent:'center'},cardTitle:{fontSize:16,fontWeight:'900'},text:{lineHeight:21,fontSize:13},options:{gap:9,marginTop:12},option:{borderWidth:1.5,borderRadius:14,padding:14},optionTitle:{fontSize:15,fontWeight:'900'},optionHint:{fontSize:12,marginTop:5},chosen:{fontSize:12,fontWeight:'900',marginTop:8}});
