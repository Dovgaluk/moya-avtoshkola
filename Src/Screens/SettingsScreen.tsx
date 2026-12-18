import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

export default function SettingsScreen() {
  return <ScrollView style={s.screen} contentContainerStyle={s.content}>
    <Text style={s.title}>Настройки приложения</Text>
    <View style={s.card}><Text style={s.cardTitle}>Хранение данных</Text><Text style={s.text}>Сейчас данные сохраняются локально на этом устройстве.</Text></View>
    <View style={s.card}><Text style={s.cardTitle}>Облачная синхронизация</Text><Text style={s.text}>Supabase ещё не подключён: в проекте нет проверенной схемы таблиц и политик доступа. Не вводите секретные ключи в приложение.</Text></View>
    <View style={s.card}><Text style={s.cardTitle}>Резервное копирование</Text><Text style={s.text}>Автоматическое облачное резервное копирование пока не настроено.</Text></View>
  </ScrollView>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:'#f1f5f9'},content:{padding:16,gap:12},title:{fontSize:25,fontWeight:'800',color:'#172554',marginBottom:4},card:{backgroundColor:'#fff',padding:16,borderRadius:14},cardTitle:{fontSize:16,fontWeight:'800',color:'#172554',marginBottom:7},text:{color:'#475569',lineHeight:21}});
