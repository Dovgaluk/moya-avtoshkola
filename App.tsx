import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';

import HomeScreen from './Src/Screens/HomeScreen';
import StudentsScreen from './Src/Screens/StudentsScreen';
import BasicScreen from './Src/Screens/BasicScreen';
import FinanceScreen from './Src/Screens/FinanceScreen';
import ReportsScreen from './Src/Screens/ReportsScreen';
import CalendarScreen from './Src/Screens/CalendarScreen';
import { loadLocal, saveLocal } from './Src/Lib/storage';
import { AppData, Student, Payment, Expense, Appointment } from './Src/types';

const initial: AppData = {
  students: [],
  expenses: [],
  payments: [],
  appointments: [],
};

const tabs = [
  ['Главная', 'home'],
  ['Ученики', 'students'],
  ['Касса', 'cash'],
  ['Расходы', 'expenses'],
  ['Отчёты', 'reports'],
  ['Календарь', 'calendar'],
  ['Инструкторы', 'instructors'],
] as const;

export default function App() {
  const [tab, setTab] = useState('home');
  const [data, setData] = useState<AppData>(initial);
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    loadLocal(initial).then((savedData) => {
      if (mounted) {
        setData({
          ...initial,
          ...savedData,
          appointments: savedData.appointments || [],
        });
        setStorageReady(true);
      }
    }).catch(() => {
      if (mounted) setStorageReady(true);
    });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (storageReady) {
      saveLocal(data).catch((error) => {
        console.warn('Не удалось сохранить данные:', error);
      });
    }
  }, [data, storageReady]);

  const updateStudents = (students: Student[]) => {
    setData((current) => ({ ...current, students }));
  };

  const updateAppointments = (appointments: Appointment[]) => {
    setData((current) => ({ ...current, appointments }));
  };

  const title = tabs.find((item) => item[1] === tab)?.[0] || 'Моя автошкола';

  return (
    <SafeAreaView style={styles.safe}>
      <ExpoStatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.brand}>МОЯ АВТОШКОЛА</Text>
        <Text style={styles.headerTitle}>{title}</Text>
      </View>

      <View style={styles.content}>
        {tab === 'home' ? (
          <HomeScreen data={data} />
        ) : tab === 'students' ? (
          <StudentsScreen
            students={data.students}
            onStudentsChange={updateStudents}
          />
        ) : tab === 'reports' ? (
          <ReportsScreen payments={data.payments} expenses={data.expenses} />
        ) : tab === 'calendar' ? (
          <CalendarScreen
            students={data.students}
            appointments={data.appointments || []}
            onAppointmentsChange={updateAppointments}
          />
        ) : tab === 'cash' || tab === 'expenses' ? (
          <FinanceScreen
            mode={tab}
            payments={data.payments}
            expenses={data.expenses}
            onPaymentsChange={(payments: Payment[]) =>
              setData((current) => ({ ...current, payments }))
            }
            onExpensesChange={(expenses: Expense[]) =>
              setData((current) => ({ ...current, expenses }))
            }
          />
        ) : (
          <BasicScreen title={title} description="Этот раздел будет добавлен следующим этапом." />
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.nav}
        contentContainerStyle={styles.navInner}
      >
        {tabs.map(([label, id]) => (
          <TouchableOpacity
            key={id}
            onPress={() => setTab(id)}
            style={[styles.navItem, tab === id && styles.active]}
          >
            <Text style={[styles.navText, tab === id && styles.activeText]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    paddingTop: StatusBar.currentHeight || 0,
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: '#fff',
  },
  brand: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: '#64748b',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#172554',
    marginTop: 4,
  },
  content: {
    flex: 1,
  },
  nav: {
    maxHeight: 64,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  navInner: {
    alignItems: 'center',
    paddingHorizontal: 8,
    gap: 4,
  },
  navItem: {
    paddingVertical: 12,
    paddingHorizontal: 13,
    borderRadius: 10,
  },
  active: {
    backgroundColor: '#dbeafe',
  },
  navText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  activeText: {
    color: '#1d4ed8',
  },
});
