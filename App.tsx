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
import AppDialogHost from './Src/Components/AppDialog';
import {createAutomaticBackup} from './Src/Lib/backup';
const initial:AppData={students:[],expenses:[],payments:[],appointments:[],instructors:[],workSlots:[],publishedWorkSlots:[],scheduleMode:'published',methodists:[],vehicles:[],records:[],messages:[],activityLog:[],dailyCash:[]};
const menu: {group:string;items:[string,string,string][]}[]=[{group:'АВТОШКОЛА',items:[['Инструкторы','instructors','Управление инструкторами и записями'],['Методисты','methodists','Классы и закрепление учеников'],['Календарь','calendar','Рабочее время и запись учеников'],['Ученики','students','Карточки и обучение'],['Автомобили','vehicles','Автопарк и обслуживание'],['Отчёт занятий','lesson-report','Занятия, часы и комментарии'],['Резервная копия','backup','Экспорт и восстановление данных'],['Журнал действий','activity','История изменений в приложении']]},{group:'ФИНАНСЫ',items:[['Касса','cash','Поступления и оплаты'],['Начальная касса','opening','Остаток на начало дня'],['Расходы','expenses','Учёт расходов']]},{group:'КОММУНИКАЦИИ',items:[['Чаты','chats','Общие и личные переписки']]},{group:'АНАЛИТИКА',items:[['Отчёты','reports','Сводные показатели автошколы']]},{group:'ИНФОРМАЦИЯ',items:[['Помощь и обучение','help','Инструкции и поиск по вопросам'],['О приложении','about','Версия и проверка обновлений']]}];
const THEME_KEY='moya-theme';
const ACCENT_KEY='moya-accent';

// Restore calendar tiles for historical lessons already stored in student lesson history.
// The appointment remains the source of truth for student, status and lesson type.
function restoreHistoricalWorkSlots(data:AppData):AppData{
 const existing:WorkSlot[]=[];
 const keys=new Set<string>();
 let changed=false;
 for(const slot of data.workSlots||[]){
  const key=`${slot.instructorId}|${slot.date}|${slot.time}`;
  const duplicateIndex=existing.findIndex(x=>`${x.instructorId}|${x.date}|${x.time}`===key);
  if(duplicateIndex>=0){
   if(slot.reserved&&!existing[duplicateIndex].reserved)existing[duplicateIndex]={...existing[duplicateIndex],reserved:true};
   changed=true;
  }else{existing.push(slot);keys.add(key);}
 }
 const appointments=[...(data.appointments||[])];
 const students=new Map((data.students||[]).map(x=>[x.id,x]));
 for(let index=0;index<appointments.length;index++){
  const appointment=appointments[index];
  if(appointment.status!=='Проведено'&&appointment.status!=='Прогул')continue;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(appointment.date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(appointment.time))continue;
  const instructorId=appointment.instructorId||students.get(appointment.studentId)?.instructorId||'';
  if(!instructorId)continue;
  if(!appointment.instructorId){appointments[index]={...appointment,instructorId};changed=true;}
  const key=`${instructorId}|${appointment.date}|${appointment.time}`;
  if(keys.has(key))continue;
  keys.add(key);changed=true;
  existing.push({id:`history-${appointment.id}`,instructorId,date:appointment.date,time:appointment.time});
 }
 return changed?{...data,appointments,workSlots:existing}:data;
}

export default function App(){
 const fadeAnim=useRef(new Animated.Value(1)).current;
 const [tab,setTab]=useState('home'),[calendarInstructorId,setCalendarInstructorId]=useState(''),[data,setData]=useState<AppData>(initial),[ready,setReady]=useState(false),[drawer,setDrawer]=useState(false),[theme,setTheme]=useState<AppTheme>('dark'),[accent,setAccent]=useState('#facc15'),[homeFilter,setHomeFilter]=useState('all'),[openStudentId,setOpenStudentId]=useState(''),[clearStep,setClearStep]=useState(0);
 useEffect(()=>{let mounted=true;Promise.all([loadLocal(initial),AsyncStorage.getItem(THEME_KEY),AsyncStorage.getItem(ACCENT_KEY)]).then(([saved,savedTheme,savedAccent])=>{if(mounted){const restored=restoreHistoricalWorkSlots({...initial,...saved,appointments:saved.appointments||[],instructors:saved.instructors||[],workSlots:saved.workSlots||[],methodists:saved.methodists||[],vehicles:saved.vehicles||[],records:saved.records||[],messages:saved.messages||[],activityLog:saved.activityLog||[],dailyCash:saved.dailyCash||[]});const publishedBase=Array.isArray(saved.publishedWorkSlots)?saved.publishedWorkSlots:restored.workSlots;const published=restoreHistoricalWorkSlots({...restored,workSlots:publishedBase}).workSlots||[];setData({...restored,publishedWorkSlots:published,scheduleMode:saved.scheduleMode==='editing'?'editing':'published'});if(savedTheme==='light'||savedTheme==='dark')setTheme(savedTheme);if(savedAccent&&/^#[0-9a-fA-F]{6}$/.test(savedAccent))setAccent(savedAccent);setReady(true)}}).catch(()=>{if(mounted)setReady(true)});return()=>{mounted=false}},[]);
 useEffect(()=>{if(!ready)return;const checkDueAppointments=()=>{setData(current=>{const now=new Date();let changed=false;const dueIds=new Set<string>();const appointments=(current.appointments||[]).map(a=>{if(a.status!=='Запланировано')return a;const start=new Date(`${a.date}T${a.time}:00`);if(Number.isNaN(start.getTime()))return a;const end=start.getTime()+Math.max(0,Number(a.duration)||0)*3600000;if(end>now.getTime())return a;return a; /* завершение/прогул отмечает инструктор вручную */});
 const toDeduct=appointments.filter(a=>a.status==='Проведено'&&!a.lessonDeducted&&a.kind!=='additional');if(toDeduct.length){changed=true;for(const a of toDeduct)dueIds.add(a.id);}
 if(!changed)return current;const students=current.students.map(st=>{const hours=toDeduct.filter(a=>a.studentId===st.id).reduce((sum,a)=>sum+Math.max(0,Number(a.duration)||0),0);if(!hours)return st;const drivenHours=(Number(st.drivenHours)||0)+hours;const completed=Math.floor(drivenHours/2)>=st.packageLessons;const archive=!!st.archiveWhenComplete&&completed;return {...st,drivenHours,archived:archive?true:st.archived,archiveWhenComplete:archive?false:st.archiveWhenComplete};});const finalAppointments=appointments.map(a=>dueIds.has(a.id)?{...a,lessonDeducted:true}:a);return {...current,appointments:finalAppointments,students};});};checkDueAppointments();const timer=setInterval(checkDueAppointments,30000);return()=>clearInterval(timer);},[ready]);
 useEffect(()=>{fadeAnim.setValue(0);Animated.timing(fadeAnim,{toValue:1,duration:300,useNativeDriver:true}).start();},[tab]);
 useEffect(()=>{if(!ready)return;let cancelled=false;const run=async()=>{const d=new Date();const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;try{if(await AsyncStorage.getItem('moya-auto-backup-last-date')===key)return;await createAutomaticBackup(data);if(!cancelled)await AsyncStorage.setItem('moya-auto-backup-last-date',key);}catch(error){console.warn('Автоматическая резервная копия не создана:',error);}};run();return()=>{cancelled=true};},[ready]);
 useEffect(()=>{if(!ready)return;const now=new Date();const todayKey=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;setData(current=>{const cash=[...(current.dailyCash||[])];let changed=false;for(const instructor of current.instructors||[]){if(cash.some(x=>x.date===todayKey&&x.instructorId===instructor.id))continue;const previous=cash.filter(x=>x.instructorId===instructor.id&&x.date<todayKey).sort((a,b)=>b.date.localeCompare(a.date))[0];if(!previous)continue;const payments=(current.payments||[]).filter(p=>p.date>=previous.date&&p.date<todayKey&&(p.instructorId===instructor.id||(!p.instructorId&&current.students.some(st=>st.id===p.studentId&&st.instructorId===instructor.id)))).reduce((n,p)=>n+(Number(p.amount)||0),0);const expenses=(current.expenses||[]).filter(e=>e.date>=previous.date&&e.date<todayKey&&e.instructorId===instructor.id).reduce((n,e)=>n+(Number(e.amount)||0),0);cash.push({date:todayKey,instructorId:instructor.id,instructorName:instructor.fullName,openingBalance:(Number(previous.openingBalance)||0)+payments-expenses});changed=true;}return changed?{...current,dailyCash:cash}:current;});},[ready]);
 useEffect(()=>{if(ready)saveLocal(data).catch(e=>console.warn('Не удалось сохранить данные:',e))},[data,ready]);
 const changeTheme=(next:AppTheme)=>{setTheme(next);AsyncStorage.setItem(THEME_KEY,next).catch(e=>console.warn('Не удалось сохранить тему:',e))};
 const dark=theme==='dark';
 const changeAccent=(next:string)=>{setAccent(next);AsyncStorage.setItem(ACCENT_KEY,next).catch(e=>console.warn('Не удалось сохранить цвет:',e))};
 const palette=dark?{bg:'#101216',header:'#191c22',border:'#303640',title:'#f8fafc',brand:accent,button:dark?`${accent}22`:`${accent}22`,drawer:'#171a20',active:dark?`${accent}33`:`${accent}22`,accent}:{bg:'#f1f5f9',header:'#ffffff',border:'#e2e8f0',title:'#172554',brand:accent,button:`${accent}22`,drawer:'#0f172a',active:`${accent}33`,accent};
 const withActivity=(current:AppData,area:string,action:string):AppData=>{const entry:ActivityLogEntry={id:`${Date.now()}-${Math.random().toString(36).slice(2,7)}`,date:new Date().toISOString(),area,action,actor:'Локальный пользователь'};return {...current,activityLog:[entry,...(current.activityLog||[])].slice(0,500)};};
 const updateStudents=(students:Student[])=>setData(c=>withActivity({...c,students},'Ученики','Изменён список учеников'));
 const updateAppointments=(appointments:Appointment[])=>setData(c=>{const previous=new Map<string,Appointment>((c.appointments||[]).map(a=>[a.id,a]));const newlyConsumed=appointments.filter(a=>(a.status==='Проведено'||a.status==='Прогул')&&a.kind!=='additional'&&!a.lessonDeducted&&previous.get(a.id)?.status==='Запланировано');const ids=new Set(newlyConsumed.map(a=>a.id));const students=c.students.map(st=>{const count=newlyConsumed.filter(a=>a.studentId===st.id).length;if(!count)return st;const drivenHours=(Number(st.drivenHours)||0)+2*count;const completed=Math.floor(drivenHours/2)>=st.packageLessons;const archive=!!st.archiveWhenComplete&&completed;return {...st,drivenHours,archived:archive?true:st.archived,archiveWhenComplete:archive?false:st.archiveWhenComplete};});const normalized=appointments.map(a=>ids.has(a.id)?{...a,lessonDeducted:true}:a);return withActivity({...c,appointments:normalized,students},'Календарь','Изменены записи и расписание');});
 const title=([...menu.flatMap(g=>g.items),['Главная','home',''],['Журнал действий','activity',''],['Настройки','settings',''],['Помощь и обучение','help',''],['О приложении','about','']] as readonly (readonly string[])[]).find(x=>x[1]===tab)?.[0]||'Моя автошкола';
 const go=(id:string)=>{if(id==='calendar')setCalendarInstructorId('');setTab(id);setDrawer(false)};
 const clearableTabs=['students','instructors','methodists','vehicles','calendar','lesson-report','cash','expenses','opening','chats','activity'];
 const sectionNames:Record<string,string>={students:'Ученики',instructors:'Инструкторы',methodists:'Методисты',vehicles:'Автомобили',calendar:'Календарь', 'lesson-report':'Отчёт занятий',cash:'Касса',expenses:'Расходы',opening:'Начальная касса',chats:'Чаты',activity:'Журнал действий'};
 const clearCurrentSection=()=>{
  setData(current=>{
   let next=current;
   switch(tab){
    case 'students': next={...current,students:[]}; break;
    case 'instructors': next={...current,instructors:[]}; break;
    case 'methodists': next={...current,methodists:[]}; break;
    case 'vehicles': next={...current,vehicles:[]}; break;
    case 'calendar': case 'lesson-report': next={...current,appointments:[],workSlots:[],publishedWorkSlots:[],scheduleMode:'published'}; break;
    case 'cash': next={...current,payments:[]}; break;
    case 'expenses': next={...current,expenses:[]}; break;
    case 'opening': next={...current,dailyCash:[]}; break;
    case 'chats': next={...current,messages:[]}; break;
    case 'activity': next={...current,activityLog:[]}; break;
    default: return current;
   }
   return tab==='activity'?next:withActivity(next,sectionNames[tab]||'Раздел','Очищены данные раздела');
  });
  setClearStep(0);
 };
 const swipeTabs=['home','instructors','methodists','calendar','students','vehicles','lesson-report','backup','activity','cash','opening','expenses','chats','reports','help','about','settings'];
 const swipeResponder=useMemo(()=>PanResponder.create({onMoveShouldSetPanResponder:(_,g)=>Math.abs(g.dx)>55&&Math.abs(g.dx)>Math.abs(g.dy)*1.25,onPanResponderRelease:(_,g)=>{if(Math.abs(g.dx)<65)return;const index=swipeTabs.indexOf(tab);const next=swipeTabs[Math.max(0,Math.min(swipeTabs.length-1,index+(g.dx<0?1:-1)))];if(next&&next!==tab){if(next==='calendar')setCalendarInstructorId('');setTab(next);setDrawer(false);}}}),[tab]);
 return <SafeAreaProvider><SafeAreaView edges={['top','bottom']} style={[styles.safe,{backgroundColor:palette.bg}]}><ExpoStatusBar style={dark?'light':'dark'} backgroundColor={palette.header} translucent={false}/>
 <View style={[styles.header,{backgroundColor:palette.header,borderColor:palette.border}]}>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel="Открыть боковое меню" onPress={()=>setDrawer(true)} style={[styles.menuButton,{backgroundColor:palette.button}]}><Text style={[styles.menuGlyph,{color:palette.brand}]}>☰</Text></TouchableOpacity>
   <View style={{flex:1,flexDirection:"row",alignItems:"center"}}>{data.school?.logoUri?<Image source={{uri:data.school.logoUri}} style={styles.schoolLogo}/>:<Text style={styles.carMark}>🚘</Text>}<View style={{flex:1}}><Text style={[styles.brand,{color:palette.brand}]}>{data.school?.shortName||"МОЯ АВТОШКОЛА"}</Text><Text style={[styles.headerTitle,{color:palette.title}]}>{title}</Text></View></View><TouchableOpacity accessibilityRole="button" accessibilityLabel="На главный экран" onPress={()=>go("home")} style={[styles.menuButton,{backgroundColor:palette.button,marginRight:0,marginLeft:10}]}><Text style={[styles.menuGlyph,{color:palette.brand}]}>⌂</Text></TouchableOpacity>
 </View>
 {clearableTabs.includes(tab)&&<View style={[styles.sectionActionBar,{backgroundColor:palette.bg,borderColor:palette.border}]}><TouchableOpacity accessibilityRole="button" accessibilityLabel={`Очистить данные раздела ${sectionNames[tab]}`} onPress={()=>setClearStep(1)} style={styles.clearDataButton}><Text style={styles.clearDataButtonText}>⌫ Очистить данные</Text></TouchableOpacity></View>}
 <ThemeProvider value={{theme,accent}}><Animated.View style={[styles.content,{opacity:fadeAnim}]} {...swipeResponder.panHandlers}>
 {tab==='help'?<HelpScreen theme={theme} onNavigate={go}/>:tab==='about'?<AboutScreen theme={theme}/>:tab==='settings'?<SettingsScreen theme={theme} onThemeChange={changeTheme} accent={accent} onAccentChange={changeAccent} school={data.school||{}} onSchoolChange={(school:SchoolProfile)=>setData(c=>({...c,school}))}/>:tab==='home'?<HomeScreen data={data} theme={theme} onNavigate={go} filter={homeFilter} onFilterChange={setHomeFilter} onOpenStudent={(id:string)=>{setOpenStudentId(id);setTab('students');}}/>:tab==='students'?<StudentsScreen initialOpenStudentId={openStudentId||undefined} onStudentOpened={()=>setOpenStudentId('')} students={data.students} instructors={data.instructors||[]} appointments={data.appointments||[]} payments={data.payments||[]} methodists={data.methodists||[]} onStudentsChange={updateStudents} onPaymentsChange={(payments:Payment[])=>setData(c=>withActivity({...c,payments},'Касса','Импортированы или изменены платежи'))} onAppointmentsChange={updateAppointments} theme={theme} scopeFilter={homeFilter}/>:tab==='reports'?<ReportsScreen payments={data.payments} expenses={data.expenses} appointments={data.appointments||[]} instructors={data.instructors||[]} students={data.students} methodists={data.methodists||[]} dailyCash={data.dailyCash||[]} school={data.school} theme={theme}/>:tab==='calendar'?<CalendarScreen students={data.students} appointments={data.appointments||[]} onAppointmentsChange={updateAppointments} payments={data.payments||[]} onPaymentsChange={(payments:Payment[])=>setData(c=>withActivity({...c,payments},'Касса','Добавлено дополнительное занятие из расписания'))} instructors={data.instructors||[]} workSlots={data.workSlots||[]} publishedWorkSlots={data.publishedWorkSlots||data.workSlots||[]} scheduleMode={data.scheduleMode||'published'} onScheduleModeChange={(scheduleMode)=>setData(c=>({...c,scheduleMode}))} onPublishSchedule={(workSlots)=>setData(c=>withActivity({...c,workSlots,publishedWorkSlots:workSlots.map(x=>({...x})),scheduleMode:'published'},'Календарь','Опубликовано расписание'))} onWorkSlotsChange={(workSlots:WorkSlot[])=>setData(c=>withActivity({...c,workSlots},'Календарь','Изменено рабочее расписание'))} initialInstructorId={calendarInstructorId||undefined} theme={theme}/>:tab==='instructors'?<InstructorsScreen instructors={data.instructors||[]} onChange={(instructors:Instructor[])=>setData(c=>withActivity({...c,instructors},'Инструкторы','Изменён список инструкторов'))} students={data.students} appointments={data.appointments||[]} onAppointmentsChange={updateAppointments} vehicles={data.vehicles||[]} onVehiclesChange={(vehicles)=>setData(c=>withActivity({...c,vehicles},'Автопарк','Изменён список автомобилей'))} onOpenCalendar={(id:string)=>{setCalendarInstructorId(id);setTab('calendar')}} theme={theme}/>:tab==='methodists'||tab==='vehicles'||tab==='chats'||tab==='opening'||tab==='lesson-report'||tab==='backup'||tab==='activity'?<ManagementScreen mode={tab} data={data} onChange={(next:AppData)=>setData(withActivity(next,tab==='methodists'?'Методисты':tab==='vehicles'?'Автопарк':tab==='chats'?'Чаты':tab==='opening'?'Касса':'Управление', 'Изменены данные раздела'))} theme={theme}/>:tab==='cash'||tab==='expenses'?<FinanceScreen mode={tab} payments={data.payments} expenses={data.expenses} students={data.students} instructors={data.instructors||[]} onStudentsChange={updateStudents} onPaymentsChange={(payments:Payment[])=>setData(c=>withActivity({...c,payments},'Касса','Изменены платежи'))} onExpensesChange={(expenses:Expense[])=>setData(c=>withActivity({...c,expenses},'Расходы','Изменены расходы'))} dailyCash={data.dailyCash||[]} theme={theme}/>:<BasicScreen title={title} description="Этот раздел будет добавлен следующим этапом." theme={theme}/>}
 </Animated.View></ThemeProvider>
 <Modal visible={clearStep>0} transparent animationType="fade" onRequestClose={()=>setClearStep(0)}><View style={styles.clearOverlay}><View style={[styles.clearModal,{backgroundColor:dark?'#1b1d22':'#ffffff',borderColor:dark?'#7f1d1d':'#fecaca'}]}><Text style={[styles.clearTitle,{color:dark?'#f8fafc':'#172033'}]}>Очистка раздела «{sectionNames[tab]||'Данные'}»</Text><Text style={styles.clearStep}>Подтверждение {clearStep} из 3</Text><Text style={[styles.clearMessage,{color:dark?'#cbd5e1':'#475569'}]}>{clearStep===1?'Будут удалены только данные текущего раздела. Данные остальных разделов останутся без изменений.':clearStep===2?'Проверьте выбранный раздел. Связанные записи в других разделах не удаляются. Отменить очистку после завершения будет нельзя.':'Последнее подтверждение. Нажмите «Очистить» только если действительно хотите удалить данные этого раздела.'}</Text><View style={styles.clearActions}><TouchableOpacity onPress={()=>setClearStep(0)} style={styles.clearCancel}><Text style={styles.clearCancelText}>Отмена</Text></TouchableOpacity><TouchableOpacity onPress={()=>clearStep<3?setClearStep(clearStep+1):clearCurrentSection()} style={styles.clearConfirm}><Text style={styles.clearConfirmText}>{clearStep<3?'Продолжить':'Очистить'}</Text></TouchableOpacity></View></View></View></Modal>
 <Modal visible={drawer} transparent animationType="fade" onRequestClose={()=>setDrawer(false)}><View style={styles.overlay}><View style={[styles.drawer,{backgroundColor:palette.drawer}]}><View style={[styles.drawerHead,{borderColor:'#343943'}]}><Text style={[styles.drawerBrand,{color:palette.brand}]}>{data.school?.shortName||'МОЯ АВТОШКОЛА'}</Text><View style={{flexDirection:'row',alignItems:'center'}}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Настройки" onPress={()=>go('settings')} style={{padding:9,marginRight:5}}><Text style={{fontSize:20,color:palette.brand}}>⚙</Text></TouchableOpacity><TouchableOpacity onPress={()=>setDrawer(false)}><Text style={styles.close}>✕</Text></TouchableOpacity></View></View><ScrollView showsVerticalScrollIndicator={false}><View style={styles.group}><TouchableOpacity onPress={()=>go('home')} style={[styles.menuItem,tab==='home'&&{backgroundColor:palette.active}]}><View style={{flex:1}}><Text style={[styles.menuLabel,{color:palette.title}]}>Главный экран</Text><Text style={styles.menuDesc}>Сводка автошколы</Text></View><Text style={styles.chevron}>›</Text></TouchableOpacity></View>{menu.map(group=><View key={group.group} style={styles.group}><Text style={[styles.groupTitle,{color:palette.brand}]}>{group.group}</Text>{group.items.map(([label,id,desc])=><TouchableOpacity key={id} onPress={()=>go(id)} style={[styles.menuItem,tab===id&&{backgroundColor:palette.active}]}><View style={{flex:1}}><Text style={[styles.menuLabel,{color:palette.title}]}>{label}</Text><Text style={styles.menuDesc}>{desc}</Text></View><Text style={styles.chevron}>›</Text></TouchableOpacity>)}</View>)}</ScrollView></View><Pressable style={styles.scrim} onPress={()=>setDrawer(false)}/></View></Modal>
 <AppDialogHost theme={theme}/>
 </SafeAreaView></SafeAreaProvider>
}
const styles=StyleSheet.create({
 safe:{flex:1},
 header:{paddingHorizontal:18,paddingVertical:13,flexDirection:'row',alignItems:'center',borderBottomWidth:1},
 sectionActionBar:{minHeight:34,alignItems:'flex-end',justifyContent:'center',paddingHorizontal:14,borderBottomWidth:1},
 clearDataButton:{backgroundColor:'#7f1d1d',borderColor:'#ef4444',borderWidth:1,borderRadius:7,paddingHorizontal:9,paddingVertical:4},
 clearDataButtonText:{fontSize:10,fontWeight:'900',color:'#fff'},
 clearOverlay:{flex:1,backgroundColor:'rgba(0,0,0,0.72)',justifyContent:'center',alignItems:'center',padding:18},
 clearModal:{width:'100%',maxWidth:420,borderWidth:1.5,borderRadius:18,padding:18,elevation:12},
 clearTitle:{fontSize:18,fontWeight:'900'},
 clearStep:{fontSize:12,fontWeight:'900',color:'#ef4444',marginTop:9,marginBottom:8},
 clearMessage:{fontSize:14,lineHeight:21},
 clearActions:{flexDirection:'row',justifyContent:'flex-end',gap:9,marginTop:18},
 clearCancel:{paddingVertical:11,paddingHorizontal:16,borderRadius:10,backgroundColor:'#303640'},
 clearCancelText:{color:'#f8fafc',fontWeight:'800'},
 clearConfirm:{paddingVertical:11,paddingHorizontal:18,borderRadius:10,backgroundColor:'#b91c1c'},
 clearConfirmText:{color:'#fff',fontWeight:'900'},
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
