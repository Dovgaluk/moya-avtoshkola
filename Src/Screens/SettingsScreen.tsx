import React from 'react';
import { ScrollView, StyleSheet, Text, View, TouchableOpacity } from 'react-native';

export type AppTheme = 'dark' | 'light';
type Props = { theme: AppTheme; onThemeChange: (theme: AppTheme) => void };

export default function SettingsScreen({ theme, onThemeChange }: Props) {
  const dark = theme === 'dark';
  const c = dark ? { bg: '#101114', card: '#1b1d22', title: '#f8fafc', text: '#cbd5e1', accent: '#facc15', border: '#30343b' } : { bg: '#f1f5f9', card: '#ffffff', title: '#172554', text: '#475569', accent: '#b91c1c', border: '#e2e8f0' };
  return <ScrollView style={[s.screen, { backgroundColor: c.bg }]} contentContainerStyle={s.content}>
    <Text style={[s.title, { color: c.title }]}>Настройки приложения</Text>
    <View style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}>
      <Text style={[s.cardTitle, { color: c.title }]}>Оформление</Text>
      <Text style={[s.text, { color: c.text }]}>Выбери внешний вид приложения. Настройка сохраняется на этом устройстве.</Text>
      <View style={s.options}>
        <TouchableOpacity accessibilityRole="button" onPress={() => onThemeChange('dark')} style={[s.option, { borderColor: dark ? c.accent : c.border, backgroundColor: dark ? '#29251a' : c.card }]}>
          <Text style={[s.optionTitle, { color: c.title }]}>🌙 Тёмная тема</Text><Text style={[s.optionHint, { color: c.text }]}>Графитовый фон · красные и жёлтые акценты</Text>
          {dark && <Text style={[s.chosen, { color: c.accent }]}>✓ Выбрана</Text>}
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={() => onThemeChange('light')} style={[s.option, { borderColor: !dark ? c.accent : c.border, backgroundColor: c.card }]}>
          <Text style={[s.optionTitle, { color: c.title }]}>☀️ Светлая тема</Text><Text style={[s.optionHint, { color: c.text }]}>Светлый фон · контрастные акценты</Text>
          {!dark && <Text style={[s.chosen, { color: c.accent }]}>✓ Выбрана</Text>}
        </TouchableOpacity>
      </View>
    </View>
    <View style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}><Text style={[s.cardTitle, { color: c.title }]}>Хранение данных</Text><Text style={[s.text, { color: c.text }]}>Сейчас данные сохраняются локально на этом устройстве.</Text></View>
    <View style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}><Text style={[s.cardTitle, { color: c.title }]}>Облачная синхронизация</Text><Text style={[s.text, { color: c.text }]}>Supabase ещё не подключён: схема таблиц, авторизация и политики доступа требуют отдельной настройки.</Text></View>
    <View style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}><Text style={[s.cardTitle, { color: c.title }]}>Резервное копирование</Text><Text style={[s.text, { color: c.text }]}>Автоматическое облачное резервное копирование пока не настроено.</Text></View>
  </ScrollView>;
}
const s=StyleSheet.create({screen:{flex:1},content:{padding:16,gap:12,paddingBottom:28},title:{fontSize:25,fontWeight:'800',marginBottom:4},card:{padding:16,borderRadius:14,borderWidth:1},cardTitle:{fontSize:16,fontWeight:'800',marginBottom:7},text:{lineHeight:21},options:{gap:9,marginTop:12},option:{borderWidth:1.5,borderRadius:12,padding:13},optionTitle:{fontSize:15,fontWeight:'800'},optionHint:{fontSize:12,marginTop:5},chosen:{fontSize:12,fontWeight:'900',marginTop:8}});
