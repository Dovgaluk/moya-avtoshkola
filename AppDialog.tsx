import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

type DialogButton={text:string;style?:'default'|'cancel'|'destructive';onPress?:()=>void};
type DialogState={id:number;title:string;message:string;buttons:DialogButton[]};
let activeDialog:DialogState|null=null;
const listeners=new Set<(value:DialogState|null)=>void>();
const publish=(value:DialogState|null)=>{activeDialog=value;listeners.forEach(listener=>listener(value));};
export function showAppDialog(title:string,message:string,buttons?:DialogButton[]){
 publish({id:Date.now()+Math.random(),title,message,buttons:buttons?.length?buttons:[{text:'Понятно',style:'default'}]});
}

export default function AppDialogHost({theme='dark'}:{theme?:'dark'|'light'}){
 const [dialog,setDialog]=useState<DialogState|null>(activeDialog);
 useEffect(()=>{const listener=(value:DialogState|null)=>setDialog(value);listeners.add(listener);return()=>{listeners.delete(listener)}},[]);
 const dark=theme==='dark';
 const close=()=>publish(null);
 const choose=(button:DialogButton)=>{const callback=button.onPress;close();callback?.();};
 return <Modal visible={!!dialog} transparent animationType="fade" onRequestClose={close}>
  <View style={s.overlay}>
   <View style={[s.card,{backgroundColor:dark?'#1b1d22':'#ffffff',borderColor:dark?'#facc15':'#d7a900'}]}>
    <View style={s.accentLine}/>
    <Text style={[s.title,{color:dark?'#f8fafc':'#172033'}]}>{dialog?.title||''}</Text>
    {!!dialog?.message&&<ScrollView style={s.messageScroll}><Text style={[s.message,{color:dark?'#cbd5e1':'#475569'}]}>{dialog.message}</Text></ScrollView>}
    <View style={s.actions}>
     {(dialog?.buttons||[]).map((button,index)=><Pressable key={`${dialog?.id}-${index}`} onPress={()=>choose(button)} style={[s.button,button.style==='destructive'?s.danger:button.style==='cancel'?s.cancel:s.primary]}><Text style={[s.buttonText,button.style==='default'&&s.primaryText]}>{button.text}</Text></Pressable>)}
    </View>
   </View>
  </View>
 </Modal>;
}
const s=StyleSheet.create({
 overlay:{flex:1,backgroundColor:'rgba(0,0,0,0.72)',justifyContent:'center',alignItems:'center',padding:18},
 card:{width:'100%',maxWidth:430,borderWidth:1.5,borderRadius:18,padding:18,elevation:14,shadowColor:'#000',shadowOpacity:0.35,shadowRadius:12,shadowOffset:{width:0,height:5}},
 accentLine:{height:4,width:48,borderRadius:4,backgroundColor:'#facc15',marginBottom:14},
 title:{fontSize:18,fontWeight:'900',lineHeight:24},
 messageScroll:{maxHeight:360,marginTop:9},message:{fontSize:14,lineHeight:21},
 actions:{flexDirection:'row',flexWrap:'wrap',justifyContent:'flex-end',gap:8,marginTop:18},
 button:{minHeight:42,paddingHorizontal:15,paddingVertical:10,borderRadius:10,alignItems:'center',justifyContent:'center'},
 primary:{backgroundColor:'#facc15'},cancel:{backgroundColor:'#303640'},danger:{backgroundColor:'#b91c1c'},
 buttonText:{fontSize:13,fontWeight:'900',color:'#fff'},primaryText:{color:'#171717'}
});
