import React from 'react';
import { View,Text,StyleSheet } from 'react-native';
export default function BasicScreen({title,description}:{title:string;description:string}) {
 return <View style={s.wrap}><Text style={s.title}>{title}</Text><Text style={s.desc}>{description}</Text><View style={s.card}><Text style={s.info}>Раздел подготовлен. После проверки структуры Supabase здесь будут включены рабочие операции и синхронизация.</Text></View></View>;
}
const s=StyleSheet.create({wrap:{padding:18,flex:1},title:{fontSize:25,fontWeight:'800',color:'#172554'},desc:{color:'#64748b',marginTop:6},card:{backgroundColor:'#fff',padding:16,borderRadius:14,marginTop:18},info:{lineHeight:22,color:'#334155'}});
