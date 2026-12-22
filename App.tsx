import React,{useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,TouchableOpacity,ScrollView,StyleSheet,StatusBar,Modal,Pressable,Image,PanResponder,Animated} from 'react-native';
import {SafeAreaView,SafeAreaProvider} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {StatusBar as ExpoStatusBar} from 'expo-status-bar';
import HomeScreen from './Src/Screens/HomeScreen';
import StudentsScreen from './Src/Screens/StudentsScreen';
import BasicScreen from './Src/Screens/BasicScreen';
import FinanceScreen from './Src/Screens/FinanceScreen';
import ReportsScreen from './Src/Screens/ReportsScreen';
import CalendarScreen from './Src/Screens/CalendarScreen';
import InstructorsScreen from './Src/Screens/InstructorsScreen';
import SettingsScreen,{AppTheme} from './Src/Screens/SettingsScreen';
import ManagementScreen from './Src/Screens/ManagementScreen';
import HelpScreen from './Src/Screens/HelpScreen';
import AboutScreen from './Src/Screens/AboutScreen';
import {loadLocal,saveLocal} from './Src/Lib/storage';
import {AppData,Student,Payment,Expense,Appointment,Instructor,WorkSlot,SchoolProfile,ActivityLogEntry} from './Src/types';
import {ThemeProvider} from './Src/ThemeContext';
import {addStudents150Once} from './Src/Lib/importStudents150';
import {createAutomaticBackup} from './Src/Lib/backup';
const initial:AppData={students:[],expenses:[],payments:[],appointments:[],instructors:[],workSlots:[],methodists:[],vehicles:[],records:[],messages:[],activityLog:[],dailyCash:[]};
const menu: {group:string;items:[string,string,string][]}[]=[{group:'АВТОШКОЛА',items:[['Инструкторы','instructors','Управление инструкторами и записями'],['Методисты','methodists','Классы и закрепление учеников'],['Календарь','calendar','Рабочее время и запись учеников'],['Ученики','students','Карточки и обучение'],['Автомобили','vehicles','Автопарк и обслуживание'],['Отчёт занятий','lesson-report','Занятия, часы и комментарии'],['Резервная копия','backup','Экспорт и восстановление данных'],['Журнал действий','activity','История изменений в приложении']]},{group:'ФИНАНСЫ',items:[['Касса','cash','Поступления и оплаты'],['Начальная касса','opening','Остаток на начало дня'],['Расходы','expenses','Учёт расходов']]},{group:'КОММУНИКАЦИИ',items:[['Чаты','chats','Общие и личные переписки']]},{group:'АНАЛИТИКА',items:[['Отчёты','reports','Сводные показатели автошколы']]},{group:'ИНФОРМАЦИЯ',items:[['Помощь и обучение','help','Инструкции и поиск по вопросам'],['О приложении','about','Версия и проверка обновлений']]}];
const THEME_KEY='moya-theme';
const ACCENT_KEY='moya-accent';

function CatMascot(){
 const opacity=useRef(new Animated.Value(0)).current;
 const shift=useRef(new Animated.Value(22)).current;
 const tilt=useRef(new Animated.Value(0)).current;
 useEffect(()=>{let mounted=true;const show=()=>{if(!mounted)return;opacity.setValue(0);shift.setValue(22);tilt.setValue(0);Animated.parallel([Animated.sequence([Animated.timing(opacity,{toValue:1,duration:700,useNativeDriver:true}),Animated.delay(12000),Animated.timing(opacity,{toValue:0,duration:900,useNativeDriver:true})]),Animated.sequence([Animated.timing(shift,{toValue:0,duration:1100,useNativeDriver:true}),Animated.sequence([Animated.timing(tilt,{toValue:1,duration:650,useNativeDriver:true}),Animated.timing(tilt,{toValue:0,duration:650,useNativeDriver:true})]),Animated.delay(3600),Animated.timing(shift,{toValue:-12,duration:900,useNativeDriver:true})])]).start();};const first=setTimeout(show,5000);const timer=setInterval(show,22000);return()=>{mounted=false;clearTimeout(first);clearInterval(timer);};},[opacity,shift,tilt]);
 return <Animated.View pointerEvents="none" style={{position:'absolute',right:16,bottom:15,zIndex:20,opacity,transform:[{translateX:shift},{rotate:tilt.interpolate({inputRange:[0,1],outputRange:['-4deg','5deg']})}]}}><Image source={require("./assets/ginger-cat-3d.png")} resizeMode="contain" style={{width:112,height:112}}/> {/* 3D-style mascot artwork */}<Text style={{display:"none",fontSize:42,textShadowColor:'rgba(0,0,0,.35)',textShadowOffset:{width:1,height:2},textShadowRadius:4}}>🐈</Text></Animated.View>;
}

export default function App(){
 const fadeAnim=useRef(new Animated.Value(1)).current;
 const [tab,setTab]=useState('home'),[calendarInstructorId,setCalendarInstructorId]=useState(''),[data,setData]=useState<AppData>(initial),[ready,setReady]=useState(false),[drawer,setDrawer]=useState(false),[theme,setTheme]=useState<AppTheme>('dark'),[accent,setAccent]=useState('#facc15'),[homeFilter,setHomeFilter]=useState('all');
 useEffect(()=>{let mounted=true;Promise.all([loadLocal(initial),AsyncStorage.getItem(THEME_KEY),AsyncStorage.getItem(ACCENT_KEY)]).then(([saved,savedTheme,savedAccent])=>{if(mounted){setData(addStudents150Once({...initial,...saved,appointments:saved.appointments||[],instructors:saved.instructors||[],workSlots:saved.workSlots||[],methodists:saved.methodists||[],vehicles:saved.vehicles||[],records:saved.records||[],messages:saved.messages||[],activityLog:saved.activityLog||[],dailyCash:saved.dailyCash||[]}));if(savedTheme==='light'||savedTheme==='dark')setTheme(savedTheme);if(savedAccent&&/^#[0-9a-fA-F]{6}$/.test(savedAccent))setAccent(savedAccent);setReady(true)}}).catch(()=>{if(mounted)setReady(true)});return()=>{mounted=false}},[]);
 useEffect(()=>{if(!ready)return;const checkDueAppointments=()=>{setData(current=>{const now=new Date();let changed=false;const dueIds=new Set<string>();const appointments=(current.appointments||[]).map(a=>{if(a.status!=='Запланировано')return a;const start=new Date(`${a.date}T${a.time}:00`);if(Number.isNaN(start.getTime()))return a;const end=start.getTime()+Math.max(0,Number(a.duration)||0)*3600000;if(end>now.getTime())return a;changed=true;dueIds.add(a.id);return {...a,status:'Проведено' as const,lessonDeducted:a.kind==='additional',completedAt:now.toISOString()};});
 const toDeduct=appointments.filter(a=>a.status==='Проведено'&&!a.lessonDeducted&&a.kind!=='additional');if(toDeduct.length){changed=true;for(const a of toDeduct)dueIds.add(a.id);}
 if(!changed)return current;const students=current.students.map(st=>{const hours=toDeduct.filter(a=>a.studentId===st.id).reduce((sum,a)=>sum+Math.max(0,Number(a.duration)||0),0);if(!hours)return st;const drivenHours=(Number(st.drivenHours)||0)+hours;const completed=Math.floor(drivenHours/2)>=st.packageLessons;const archive=!!st.archiveWhenComplete&&completed;return {...st,drivenHours,archived:archive?true:st.archived,archiveWhenComplete:archive?false:st.archiveWhenComplete};});const finalAppointments=appointments.map(a=>dueIds.has(a.id)?{...a,lessonDeducted:true}:a);return {...current,appointments:finalAppointments,students};});};checkDueAppointments();const timer=setInterval(checkDueAppointments,30000);return()=>clearInterval(timer);},[ready]);
 useEffect(()=>{fadeAnim.setValue(0);Animated.timing(fadeAnim,{toValue:1,duration:180,useNativeDriver:true}).start();},[tab]);
 useEffect(()=>{if(!ready)return;let cancelled=false;const run=async()=>{const d=new Date();const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;try{if(await AsyncStorage.getItem('moya-auto-backup-last-date')===key)return;await createAutomaticBackup(data);if(!cancelled)await AsyncStorage.setItem('moya-auto-backup-last-date',key);}catch(error){console.warn('Автоматическая резервная копия не создана:',error);}};run();return()=>{cancelled=true};},[ready]);
 useEffect(()=>{if(ready)saveLocal(data).catch(e=>console.warn('Не удалось сохранить данные:',e))},[data,ready]);
 const changeTheme=(next:AppTheme)=>{setTheme(next);AsyncStorage.setItem(THEME_KEY,next).catch(e=>console.warn('Не удалось сохранить тему:',e))};
 const dark=theme==='dark';
 const changeAccent=(next:string)=>{setAccent(next);AsyncStorage.setItem(ACCENT_KEY,next).catch(e=>console.warn('Не удалось сохранить цвет:',e))};
 const palette=dark?{bg:'#101216',header:'#191c22',border:'#303640',title:'#f8fafc',brand:accent,button:dark?`${accent}22`:`${accent}22`,drawer:'#171a20',active:dark?`${accent}33`:`${accent}22`,accent}:{bg:'#f1f5f9',header:'#ffffff',border:'#e2e8f0',title:'#172554',brand:accent,button:`${accent}22`,drawer:'#0f172a',active:`${accent}33`,accent};
 const withActivity=(current:AppData,area:string,action:string):AppData=>{const entry:ActivityLogEntry={id:`${Date.now()}-${Math.random().toString(36).slice(2,7)}`,date:new Date().toISOString(),area,action,actor:'Локальный пользователь'};return {...current,activityLog:[entry,...(current.activityLog||[])].slice(0,500)};};
 const updateStudents=(students:Student[])=>setData(c=>withActivity({...c,students},'Ученики','Изменён список учеников'));
 const updateAppointments=(appointments:Appointment[])=>setData(c=>withActivity({...c,appointments},'Календарь','Изменены записи и расписание'));
 const title=([...menu.flatMap(g=>g.items),['Главная','home',''],['Журнал действий','activity',''],['Настройки','settings',''],['Помощь и обучение','help',''],['О приложении','about','']] as readonly (readonly string[])[]).find(x=>x[1]===tab)?.[0]||'Моя автошкола';
 const go=(id:string)=>{if(id==='calendar')setCalendarInstructorId('');setTab(id);setDrawer(false)};
 const swipeTabs=['home','instructors','methodists','calendar','students','vehicles','lesson-report','backup','activity','cash','opening','expenses','chats','reports','help','about','settings'];
 const swipeResponder=useMemo(()=>PanResponder.create({onMoveShouldSetPanResponder:(_,g)=>Math.abs(g.dx)>55&&Math.abs(g.dx)>Math.abs(g.dy)*1.25,onPanResponderRelease:(_,g)=>{if(Math.abs(g.dx)<65)return;const index=swipeTabs.indexOf(tab);const next=swipeTabs[Math.max(0,Math.min(swipeTabs.length-1,index+(g.dx<0?1:-1)))];if(next&&next!==tab){if(next==='calendar')setCalendarInstructorId('');setTab(next);setDrawer(false);}}}),[tab]);
 return <SafeAreaProvider><SafeAreaView edges={['top','bottom']} style={[styles.safe,{backgroundColor:palette.bg}]}><ExpoStatusBar style={dark?'light':'dark'} backgroundColor={palette.header} translucent={false}/>
 <View style={[styles.header,{backgroundColor:palette.header,borderColor:palette.border}]}>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel="На главный экран" onPress={()=>go("home")} style={[styles.menuButton,{backgroundColor:palette.button}]}><Text style={[styles.menuGlyph,{color:palette.brand}]}>⌂</Text></TouchableOpacity>
   <View style={{flex:1,flexDirection:"row",alignItems:"center"}}>{data.school?.logoUri?<Image source={{uri:data.school.logoUri}} style={styles.schoolLogo}/>:<Text style={styles.carMark}>🚘</Text>}<View style={{flex:1}}><Text style={[styles.brand,{color:palette.brand}]}>{data.school?.shortName||"МОЯ АВТОШКОЛА"}</Text><Text style={[styles.headerTitle,{color:palette.title}]}>{title}</Text></View></View><TouchableOpacity accessibilityRole="button" accessibilityLabel="Открыть боковое меню" onPress={()=>setDrawer(true)} style={[styles.menuButton,{backgroundColor:palette.button,marginRight:0,marginLeft:10}]}><Text style={[styles.menuGlyph,{color:palette.brand}]}>☰</Text></TouchableOpacity>
 </View>
 <ThemeProvider value={{theme,accent}}><Animated.View style={[styles.content,{opacity:fadeAnim}]} {...swipeResponder.panHandlers}>
 {tab==='help'?<HelpScreen theme={theme} onNavigate={go}/>:tab==='about'?<AboutScreen theme={theme}/>:tab==='settings'?<SettingsScreen theme={theme} onThemeChange={changeTheme} accent={accent} onAccentChange={changeAccent} school={data.school||{}} onSchoolChange={(school:SchoolProfile)=>setData(c=>({...c,school}))}/>:tab==='home'?<HomeScreen data={data} theme={theme} onNavigate={go} filter={homeFilter} onFilterChange={setHomeFilter}/>:tab==='students'?<StudentsScreen students={data.students} instructors={data.instructors||[]} appointments={data.appointments||[]} payments={data.payments||[]} methodists={data.methodists||[]} onStudentsChange={updateStudents} onPaymentsChange={(payments:Payment[])=>setData(c=>withActivity({...c,payments},'Касса','Импортированы или изменены платежи'))} onAppointmentsChange={updateAppointments} theme={theme} scopeFilter={homeFilter}/>:tab==='reports'?<ReportsScreen payments={data.payments} expenses={data.expenses} appointments={data.appointments||[]} instructors={data.instructors||[]} students={data.students} methodists={data.methodists||[]} dailyCash={data.dailyCash||[]} school={data.school} theme={theme}/>:tab==='calendar'?<CalendarScreen students={data.students} appointments={data.appointments||[]} onAppointmentsChange={updateAppointments} instructors={data.instructors||[]} workSlots={data.workSlots||[]} onWorkSlotsChange={(workSlots:WorkSlot[])=>setData(c=>withActivity({...c,workSlots},'Календарь','Изменено рабочее расписание'))} initialInstructorId={calendarInstructorId||undefined} theme={theme}/>:tab==='instructors'?<InstructorsScreen instructors={data.instructors||[]} onChange={(instructors:Instructor[])=>setData(c=>withActivity({...c,instructors},'Инструкторы','Изменён список инструкторов'))} students={data.students} appointments={data.appointments||[]} onAppointmentsChange={updateAppointments} vehicles={data.vehicles||[]} onVehiclesChange={(vehicles)=>setData(c=>withActivity({...c,vehicles},'Автопарк','Изменён список автомобилей'))} onOpenCalendar={(id:string)=>{setCalendarInstructorId(id);setTab('calendar')}} theme={theme}/>:tab==='methodists'||tab==='vehicles'||tab==='chats'||tab==='opening'||tab==='lesson-report'||tab==='backup'||tab==='activity'?<ManagementScreen mode={tab} data={data} onChange={(next:AppData)=>setData(withActivity(next,tab==='methodists'?'Методисты':tab==='vehicles'?'Автопарк':tab==='chats'?'Чаты':tab==='opening'?'Касса':'Управление', 'Изменены данные раздела'))} theme={theme}/>:tab==='cash'||tab==='expenses'?<FinanceScreen mode={tab} payments={data.payments} expenses={data.expenses} students={data.students} instructors={data.instructors||[]} onStudentsChange={updateStudents} onPaymentsChange={(payments:Payment[])=>setData(c=>withActivity({...c,payments},'Касса','Изменены платежи'))} onExpensesChange={(expenses:Expense[])=>setData(c=>withActivity({...c,expenses},'Расходы','Изменены расходы'))} theme={theme}/>:<BasicScreen title={title} description="Этот раздел будет добавлен следующим этапом." theme={theme}/>}
 </Animated.View><CatMascot/></ThemeProvider>
 <Modal visible={drawer} transparent animationType="fade" onRequestClose={()=>setDrawer(false)}><View style={styles.overlay}><View style={[styles.drawer,{backgroundColor:palette.drawer}]}><View style={[styles.drawerHead,{borderColor:'#343943'}]}><Text style={[styles.drawerBrand,{color:palette.brand}]}>{data.school?.shortName||'МОЯ АВТОШКОЛА'}</Text><View style={{flexDirection:'row',alignItems:'center'}}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Настройки" onPress={()=>go('settings')} style={{padding:9,marginRight:5}}><Text style={{fontSize:20,color:palette.brand}}>⚙</Text></TouchableOpacity><TouchableOpacity onPress={()=>setDrawer(false)}><Text style={styles.close}>✕</Text></TouchableOpacity></View></View><ScrollView showsVerticalScrollIndicator={false}><View style={styles.group}><TouchableOpacity onPress={()=>go('home')} style={[styles.menuItem,tab==='home'&&{backgroundColor:palette.active}]}><View style={{flex:1}}><Text style={[styles.menuLabel,{color:palette.title}]}>Главный экран</Text><Text style={styles.menuDesc}>Сводка автошколы</Text></View><Text style={styles.chevron}>›</Text></TouchableOpacity></View>{menu.map(group=><View key={group.group} style={styles.group}><Text style={[styles.groupTitle,{color:palette.brand}]}>{group.group}</Text>{group.items.map(([label,id,desc])=><TouchableOpacity key={id} onPress={()=>go(id)} style={[styles.menuItem,tab===id&&{backgroundColor:palette.active}]}><View style={{flex:1}}><Text style={[styles.menuLabel,{color:palette.title}]}>{label}</Text><Text style={styles.menuDesc}>{desc}</Text></View><Text style={styles.chevron}>›</Text></TouchableOpacity>)}</View>)}</ScrollView></View><Pressable style={styles.scrim} onPress={()=>setDrawer(false)}/></View></Modal>
 </SafeAreaView></SafeAreaProvider>
}
const styles=StyleSheet.create({
 safe:{flex:1},
 header:{paddingHorizontal:18,paddingVertical:13,flexDirection:'row',alignItems:'center',borderBottomWidth:1},
 brand:{fontSize:10,fontWeight:'900',letterSpacing:1.8},
 headerTitle:{fontSize:21,fontWeight:'900',marginTop:3,letterSpacing:-.4},
 menuButton:{width:43,height:43,borderRadius:14,alignItems:'center',justifyContent:'center',marginRight:13},
 menuGlyph:{fontSize:22,fontWeight:'900'},
 schoolLogo:{width:38,height:38,borderRadius:10,marginRight:10},carMark:{fontSize:27,marginRight:10},
 gearButton:{width:42,height:42,borderRadius:14,alignItems:'center',justifyContent:'center',marginLeft:10},
 content:{flex:1},
 overlay:{flex:1,flexDirection:'row',backgroundColor:'rgba(0,0,0,0.58)'},
 drawer:{width:'84%',maxWidth:350,paddingTop:StatusBar.currentHeight||18,paddingHorizontal:18,paddingBottom:20,borderTopRightRadius:22,borderBottomRightRadius:22,elevation:12},
 scrim:{flex:1},
 drawerHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:20,borderBottomWidth:1},
 drawerBrand:{fontWeight:'900',letterSpacing:1.4,fontSize:13},
 close:{fontSize:23,color:'#cbd5e1',padding:5},
 group:{marginTop:22},
 groupTitle:{fontSize:10,fontWeight:'900',letterSpacing:1.5,marginBottom:10},
 menuItem:{flexDirection:'row',alignItems:'center',paddingVertical:14,paddingHorizontal:14,borderRadius:13,marginBottom:5,borderWidth:1,borderColor:'rgba(148,163,184,0.10)'},
 menuLabel:{fontWeight:'800',fontSize:14},
 menuDesc:{color:'#94a3b8',fontSize:11,marginTop:3},
 chevron:{fontSize:25,color:'#64748b',marginLeft:8}
});
