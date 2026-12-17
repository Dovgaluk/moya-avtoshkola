import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
export default function Stat({label,value}:{label:string;value:string|number}) {
  return <View style={s.box}><Text style={s.value}>{value}</Text><Text style={s.label}>{label}</Text></View>;
}
const s=StyleSheet.create({box:{backgroundColor:'#fff',padding:14,borderRadius:14,minWidth:'45%',flexGrow:1},value:{fontSize:22,fontWeight:'800',color:'#172554'},label:{fontSize:12,color:'#64748b',marginTop:5}});
