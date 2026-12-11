import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet,
  SafeAreaView, StatusBar, Alert, Platform, Share,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'fit_v1';
const C = { bg: '#0f0f14', card: '#1b1b24', text: '#f4f4f8', sub: '#9a9aae', accent: '#ff4f9a', line: '#2a2a36', good: '#2e9e6b' };
const EMPTY = { gym: [], runs: [], foods: [], myFoods: [], weights: [], kcalTarget: 2000, proteinTarget: 120, sleep: [], screen: [], water: [], moods: [], sleepTarget: 8, screenTarget: 4, waterTarget: 3000 };

const pad = (n) => String(n).padStart(2, '0');
const dstr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const weekStart = () => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dstr(d); };
const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? 0 : n; };
const uid = () => String(Date.now()) + Math.floor(Math.random() * 1000);
const fmtPace = (km, min) => {
  if (!km || !min) return '-';
  const p = min / km; let m = Math.floor(p); let sec = Math.round((p - m) * 60);
  if (sec === 60) { m += 1; sec = 0; }
  return `${m}:${pad(sec)} /km`;
};
const sum = (arr, f) => arr.reduce((a, x) => a + f(x), 0);

function Card({ children, style }) { return <View style={[s.card, style]}>{children}</View>; }
function Field({ label, flex = 1, ...props }) {
  return (
    <View style={{ flex, marginRight: 8 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput style={s.input} placeholderTextColor={C.sub} {...props} />
    </View>
  );
}
function Btn({ title, onPress, color = C.accent, style }) {
  return (
    <TouchableOpacity onPress={onPress} style={[s.btn, { backgroundColor: color }, style]}>
      <Text style={s.btnTxt}>{title}</Text>
    </TouchableOpacity>
  );
}
function Bar({ value, max, color = C.accent }) {
  const pct = Math.max(0, Math.min(1, max ? value / max : 0));
  return (
    <View style={s.barBg}><View style={[s.barFill, { width: `${pct * 100}%`, backgroundColor: color }]} /></View>
  );
}

/* ---------------- TODAY ---------------- */
function Today({ data, setData }) {
  const t = dstr();
  const [w, setW] = useState('');
  const foods = data.foods.filter(f => f.date === t);
  const kcal = sum(foods, f => f.kcal);
  const protein = sum(foods, f => f.protein);
  const sets = data.gym.filter(g => g.date === t);
  const exCount = new Set(sets.map(x => x.exercise)).size;
  const ws = weekStart();
  const weekRuns = data.runs.filter(r => r.date >= ws);
  const weekKm = sum(weekRuns, r => r.km);
  const todayRuns = data.runs.filter(r => r.date === t);
  const weights = data.weights;
  const lastW = weights.length ? weights[weights.length - 1] : null;
  const firstW = weights.length ? weights[0] : null;
  const over = kcal > data.kcalTarget;
  const sleepT = data.sleep.find(x => x.date === t);
  const screenT = data.screen.find(x => x.date === t);
  const waterT = sum(data.water.filter(x => x.date === t), x => x.ml);

  const logWeight = () => {
    if (!num(w)) return;
    setData(d => ({ ...d, weights: [...d.weights.filter(x => x.date !== t), { date: t, kg: num(w) }] }));
    setW('');
  };
  const exportData = () => Share.share({ message: JSON.stringify(data) }).catch(() => {});

  return (
    <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Text style={s.h1}>Today</Text>
      <Text style={s.sub}>{new Date().toDateString()}</Text>

      <Card>
        <Text style={s.cardTitle}>🍽 Calories</Text>
        <Text style={s.big}>{Math.round(kcal)} <Text style={s.sub}>/ {data.kcalTarget} kcal</Text></Text>
        <Bar value={kcal} max={data.kcalTarget} color={over ? '#e5484d' : C.accent} />
        <Text style={s.sub}>{over ? `${Math.round(kcal - data.kcalTarget)} over` : `${Math.round(data.kcalTarget - kcal)} left`}</Text>
        <Text style={[s.big, { marginTop: 12 }]}>{Math.round(protein)} <Text style={s.sub}>/ {data.proteinTarget} g protein</Text></Text>
        <Bar value={protein} max={data.proteinTarget} color={C.good} />
      </Card>

      <Card>
        <Text style={s.cardTitle}>🏋 Gym</Text>
        <Text style={s.big}>{sets.length} sets <Text style={s.sub}>· {exCount} exercises</Text></Text>
        <Text style={s.sub}>Volume today: {Math.round(sum(sets, x => x.kg * x.reps))} kg</Text>
      </Card>

      <Card>
        <Text style={s.cardTitle}>🏃 Running</Text>
        <Text style={s.big}>{sum(todayRuns, r => r.km).toFixed(1)} km <Text style={s.sub}>today</Text></Text>
        <Text style={s.sub}>This week: {weekKm.toFixed(1)} km in {weekRuns.length} runs</Text>
      </Card>

      <Card>
        <Text style={s.cardTitle}>⚖️ Body weight</Text>
        <Text style={s.big}>{lastW ? `${lastW.kg} kg` : '—'}
          {lastW && firstW && weights.length > 1 ? <Text style={s.sub}>  ({(lastW.kg - firstW.kg > 0 ? '+' : '') + (lastW.kg - firstW.kg).toFixed(1)} since start)</Text> : null}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 6 }}>
          <Field label="Log today's weight (kg)" value={w} onChangeText={setW} keyboardType="decimal-pad" placeholder="e.g. 78.4" flex={2} />
          <Btn title="Save" onPress={logWeight} style={{ marginBottom: 0, paddingVertical: 12 }} />
        </View>
      </Card>

      <Card>
        <Text style={s.cardTitle}>🌙 Wellbeing</Text>
        <Text style={s.sub}>Sleep: {sleepT ? fmtDur(sleepT.dur) + ' (' + sleepT.quality + '/5)' : 'not logged'}</Text>
        <Text style={s.sub}>Screen time: {screenT ? fmtDur(screenT.total) : 'not logged'} · Water: {waterT} ml</Text>
      </Card>

      <Card>
        <Text style={s.cardTitle}>🎯 Daily targets (tap to change)</Text>
        <View style={{ flexDirection: 'row' }}>
          <Field label="Calories" keyboardType="numeric" value={data.kcalTarget ? String(data.kcalTarget) : ''}
            onChangeText={v => setData(d => ({ ...d, kcalTarget: num(v) }))} />
          <Field label="Protein (g)" keyboardType="numeric" value={data.proteinTarget ? String(data.proteinTarget) : ''}
            onChangeText={v => setData(d => ({ ...d, proteinTarget: num(v) }))} />
        </View>
      </Card>

      <Btn title="📤 Export backup" color={C.card} onPress={exportData} />
      <Text style={[s.sub, { textAlign: 'center', marginTop: 6 }]}>Share the backup text to yourself (notes, email) now and then.</Text>
    </ScrollView>
  );
}

/* ---------------- GYM ---------------- */
const STANDARD = ['Bench Press','Incline Bench Press','Decline Bench Press','Dumbbell Bench Press','Incline Dumbbell Press','Chest Fly','Cable Crossover','Push-ups','Dips','Overhead Press','Dumbbell Shoulder Press','Arnold Press','Lateral Raise','Front Raise','Rear Delt Fly','Face Pull','Shrugs','Pull-ups','Chin-ups','Lat Pulldown','Seated Cable Row','Barbell Row','Dumbbell Row','T-Bar Row','Deadlift','Romanian Deadlift','Back Extension','Squat','Front Squat','Leg Press','Hack Squat','Lunges','Bulgarian Split Squat','Leg Extension','Leg Curl','Calf Raise','Hip Thrust','Barbell Curl','Dumbbell Curl','Hammer Curl','Preacher Curl','Cable Curl','Tricep Pushdown','Skull Crushers','Overhead Tricep Extension','Close-grip Bench Press','Plank','Crunches','Hanging Leg Raise','Cable Crunch','Russian Twist','Ab Wheel',"Farmer's Walk"];

function Gym({ data, setData }) {
  const t = dstr();
  const [ex, setEx] = useState('');
  const [kg, setKg] = useState('');
  const [reps, setReps] = useState('');

  const today = data.gym.filter(g => g.date === t);
  const groups = {};
  today.forEach(g => { (groups[g.exercise] = groups[g.exercise] || []).push(g); });

  const recent = [];
  for (let i = data.gym.length - 1; i >= 0 && recent.length < 8; i--) {
    const e = data.gym[i].exercise;
    if (!recent.includes(e)) recent.push(e);
  }

  const key = ex.trim().toLowerCase();
  const pool = Array.from(new Set([...recent, ...data.gym.map(g => g.exercise), ...STANDARD]));
  const matches = key
    ? pool.filter(e => e.toLowerCase().includes(key) && e.toLowerCase() !== key)
        .sort((a, b) => (b.toLowerCase().startsWith(key) ? 1 : 0) - (a.toLowerCase().startsWith(key) ? 1 : 0))
        .slice(0, 6)
    : [];

  const lastFor = (name, before) => {
    const k = name.trim().toLowerCase();
    const prev = data.gym.filter(g => (before ? g.date < before : true) && g.exercise.toLowerCase() === k);
    if (!prev.length) return null;
    const d = prev[prev.length - 1].date;
    const day = prev.filter(g => g.date === d);
    return { date: d, best: day.reduce((b, g) => (g.kg > b.kg ? g : b), day[0]), sets: day.length, lastSet: day[day.length - 1] };
  };
  const last = key ? lastFor(ex, t) : null;

  const pick = (name) => {
    setEx(name);
    const l = lastFor(name);
    if (l) { setKg(String(l.lastSet.kg)); setReps(String(l.lastSet.reps)); }
  };

  const add = () => {
    if (!ex.trim() || !num(reps)) return Alert.alert('Add the exercise and reps');
    setData(d => ({ ...d, gym: [...d.gym, { id: uid(), date: t, exercise: ex.trim(), kg: num(kg), reps: num(reps) }] }));
  };
  const del = (id) => Alert.alert('Delete this set?', '', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => setData(d => ({ ...d, gym: d.gym.filter(g => g.id !== id) })) },
  ]);

  const pastDates = Array.from(new Set(data.gym.filter(g => g.date !== t).map(g => g.date))).sort().reverse().slice(0, 7);

  return (
    <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Text style={s.h1}>Gym</Text>
      <Card>
        <Text style={s.cardTitle}>Log a set</Text>
        <Field label="Exercise (start typing)" value={ex} onChangeText={setEx} placeholder="e.g. bench" />
        {matches.length > 0 && (
          <View style={s.chips}>
            {matches.map(e => (
              <TouchableOpacity key={e} onPress={() => pick(e)}><Text style={[s.chip, { backgroundColor: C.accent }]}>{e}</Text></TouchableOpacity>
            ))}
          </View>
        )}
        {!key && recent.length > 0 && (
          <View style={s.chips}>
            {recent.map(e => (
              <TouchableOpacity key={e} onPress={() => pick(e)}><Text style={s.chip}>{e}</Text></TouchableOpacity>
            ))}
          </View>
        )}
        {!key && recent.length === 0 && (
          <View style={s.chips}>
            {['Bench Press', 'Squat', 'Deadlift', 'Overhead Press', 'Pull-ups', 'Barbell Row'].map(e => (
              <TouchableOpacity key={e} onPress={() => pick(e)}><Text style={s.chip}>{e}</Text></TouchableOpacity>
            ))}
          </View>
        )}
        {last && (
          <Text style={[s.sub, { marginTop: 4 }]}>
            Last time ({last.date}): best {last.best.kg} kg × {last.best.reps} · {last.sets} sets
          </Text>
        )}
        <View style={{ flexDirection: 'row', marginTop: 4 }}>
          <Field label="Weight (kg)" value={kg} onChangeText={setKg} keyboardType="decimal-pad" placeholder="0" />
          <Field label="Reps" value={reps} onChangeText={setReps} keyboardType="numeric" placeholder="0" />
        </View>
        <Btn title="+ Add set" onPress={add} style={{ marginTop: 12 }} />
        <Text style={[s.sub, { marginTop: 6 }]}>Pick an exercise and your last weight and reps fill in automatically.</Text>
      </Card>

      <Text style={s.h2}>Today</Text>
      {Object.keys(groups).length === 0 && <Text style={s.sub}>No sets yet today.</Text>}
      {Object.keys(groups).map(name => (
        <Card key={name}>
          <Text style={s.cardTitle}>{name}</Text>
          <View style={s.chips}>
            {groups[name].map((g, i) => (
              <TouchableOpacity key={g.id} onLongPress={() => del(g.id)}>
                <Text style={s.chip}>{i + 1}. {g.kg} kg × {g.reps}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={s.sub}>Volume: {Math.round(sum(groups[name], g => g.kg * g.reps))} kg · long-press a set to delete</Text>
        </Card>
      ))}

      {pastDates.length > 0 && <Text style={s.h2}>Previous sessions</Text>}
      {pastDates.map(d => {
        const day = data.gym.filter(g => g.date === d);
        const names = Array.from(new Set(day.map(g => g.exercise)));
        return (
          <Card key={d}>
            <Text style={s.cardTitle}>{d}</Text>
            <Text style={s.sub}>{names.join(', ')}</Text>
            <Text style={s.sub}>{day.length} sets · {Math.round(sum(day, g => g.kg * g.reps))} kg volume</Text>
          </Card>
        );
      })}
    </ScrollView>
  );
}

/* ---------------- RUN ---------------- */
function Run({ data, setData }) {
  const t = dstr();
  const [km, setKm] = useState('');
  const [min, setMin] = useState('');
  const [inc, setInc] = useState('');
  const [effort, setEffort] = useState(3);

  const add = () => {
    if (!num(km) || !num(min)) return Alert.alert('Add distance and time');
    setData(d => ({ ...d, runs: [...d.runs, { id: uid(), date: t, km: num(km), min: num(min), incline: num(inc), effort }] }));
    setKm(''); setMin(''); setInc('');
  };
  const del = (id) => Alert.alert('Delete this run?', '', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => setData(d => ({ ...d, runs: d.runs.filter(r => r.id !== id) })) },
  ]);
  const ws = weekStart();
  const weekRuns = data.runs.filter(r => r.date >= ws);
  const recent = data.runs.slice(-12).reverse();
  const bestPace = data.runs.length ? Math.min(...data.runs.map(r => r.min / r.km)) : 0;

  return (
    <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Text style={s.h1}>Runs</Text>
      <Card>
        <Text style={s.cardTitle}>This week</Text>
        <Text style={s.big}>{sum(weekRuns, r => r.km).toFixed(1)} km <Text style={s.sub}>· {weekRuns.length} runs · {Math.round(sum(weekRuns, r => r.min))} min</Text></Text>
        {bestPace > 0 && <Text style={s.sub}>Best pace ever: {fmtPace(1, bestPace)}</Text>}
      </Card>

      <Card>
        <Text style={s.cardTitle}>Log a treadmill run</Text>
        <View style={{ flexDirection: 'row' }}>
          <Field label="Distance (km)" value={km} onChangeText={setKm} keyboardType="decimal-pad" placeholder="5" />
          <Field label="Time (min)" value={min} onChangeText={setMin} keyboardType="decimal-pad" placeholder="30" />
          <Field label="Incline %" value={inc} onChangeText={setInc} keyboardType="decimal-pad" placeholder="1" />
        </View>
        {!!num(km) && !!num(min) && <Text style={[s.sub, { marginTop: 6 }]}>Pace: {fmtPace(num(km), num(min))}</Text>}
        <Text style={s.label}>Effort</Text>
        <View style={{ flexDirection: 'row' }}>
          {[1, 2, 3, 4, 5].map(n => (
            <TouchableOpacity key={n} onPress={() => setEffort(n)} style={[s.dot, effort === n && { backgroundColor: C.accent }]}>
              <Text style={{ color: '#fff', fontWeight: '700' }}>{n}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Btn title="+ Save run" onPress={add} style={{ marginTop: 12 }} />
      </Card>

      <Text style={s.h2}>Recent runs</Text>
      {recent.length === 0 && <Text style={s.sub}>No runs yet.</Text>}
      {recent.map(r => (
        <TouchableOpacity key={r.id} onLongPress={() => del(r.id)}>
          <Card>
            <Text style={s.cardTitle}>{r.km} km · {r.min} min</Text>
            <Text style={s.sub}>{r.date} · {fmtPace(r.km, r.min)}{r.incline ? ` · ${r.incline}% incline` : ''} · effort {r.effort}/5</Text>
          </Card>
        </TouchableOpacity>
      ))}
      {recent.length > 0 && <Text style={[s.sub, { textAlign: 'center' }]}>Long-press a run to delete</Text>}
    </ScrollView>
  );
}

/* ---------------- FOOD ---------------- */
function Food({ data, setData }) {
  const t = dstr();
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [save, setSave] = useState(true);

  const foods = data.foods.filter(f => f.date === t);
  const total = sum(foods, f => f.kcal);
  const prot = sum(foods, f => f.protein);

  const addEntry = (n, k, p) => setData(d => ({ ...d, foods: [...d.foods, { id: uid(), date: t, name: n, kcal: k, protein: p }] }));

  const add = () => {
    if (!name.trim() || !num(kcal)) return Alert.alert('Add a name and calories');
    addEntry(name.trim(), num(kcal), num(protein));
    if (save && !data.myFoods.some(m => m.name.toLowerCase() === name.trim().toLowerCase())) {
      setData(d => ({ ...d, myFoods: [...d.myFoods, { id: uid(), name: name.trim(), kcal: num(kcal), protein: num(protein) }] }));
    }
    setName(''); setKcal(''); setProtein('');
  };
  const del = (id) => setData(d => ({ ...d, foods: d.foods.filter(f => f.id !== id) }));
  const delMy = (m) => Alert.alert(`Remove "${m.name}" from your foods?`, '', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: () => setData(d => ({ ...d, myFoods: d.myFoods.filter(x => x.id !== m.id) })) },
  ]);

  return (
    <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Text style={s.h1}>Food</Text>
      <Card>
        <Text style={s.big}>{Math.round(total)} <Text style={s.sub}>/ {data.kcalTarget} kcal · {Math.round(prot)} g protein</Text></Text>
        <Bar value={total} max={data.kcalTarget} color={total > data.kcalTarget ? '#e5484d' : C.accent} />
      </Card>

      {data.myFoods.length > 0 && (
        <Card>
          <Text style={s.cardTitle}>My foods (tap to add, long-press to remove)</Text>
          <View style={s.chips}>
            {data.myFoods.map(m => (
              <TouchableOpacity key={m.id} onPress={() => addEntry(m.name, m.kcal, m.protein)} onLongPress={() => delMy(m)}>
                <Text style={s.chip}>+ {m.name} · {m.kcal}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>
      )}

      <Card>
        <Text style={s.cardTitle}>Add food</Text>
        <Field label="What did you eat?" value={name} onChangeText={setName} placeholder="e.g. Chicken rice bowl" />
        <View style={{ flexDirection: 'row', marginTop: 4 }}>
          <Field label="Calories" value={kcal} onChangeText={setKcal} keyboardType="numeric" placeholder="550" />
          <Field label="Protein (g)" value={protein} onChangeText={setProtein} keyboardType="numeric" placeholder="40" />
        </View>
        <TouchableOpacity onPress={() => setSave(!save)} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
          <View style={[s.check, save && { backgroundColor: C.accent }]}><Text style={{ color: '#fff' }}>{save ? '✓' : ''}</Text></View>
          <Text style={[s.sub, { marginLeft: 8 }]}>Save to "My foods" for one-tap adding</Text>
        </TouchableOpacity>
        <Btn title="+ Add" onPress={add} style={{ marginTop: 12 }} />
      </Card>

      <Text style={s.h2}>Today's meals</Text>
      {foods.length === 0 && <Text style={s.sub}>Nothing logged yet.</Text>}
      {foods.map(f => (
        <TouchableOpacity key={f.id} onLongPress={() => del(f.id)}>
          <Card>
            <Text style={s.cardTitle}>{f.name}</Text>
            <Text style={s.sub}>{f.kcal} kcal · {f.protein} g protein</Text>
          </Card>
        </TouchableOpacity>
      ))}
      {foods.length > 0 && <Text style={[s.sub, { textAlign: 'center' }]}>Long-press a meal to delete</Text>}
    </ScrollView>
  );
}

/* ---------------- WELLBEING ---------------- */
const parseTime = (str) => {
  const s = String(str).trim().toLowerCase();
  const pm = /p/.test(s), am = /a/.test(s);
  const d = s.replace(/[^0-9:]/g, '');
  if (!d) return null;
  let h, m;
  if (d.includes(':')) { const p = d.split(':'); h = Number(p[0]); m = Number(p[1] || 0); }
  else if (d.length >= 3) { h = Number(d.slice(0, -2)); m = Number(d.slice(-2)); }
  else { h = Number(d); m = 0; }
  if (isNaN(h) || isNaN(m) || m > 59) return null;
  if (pm && h < 12) h += 12;
  if (am && h === 12) h = 0;
  if (h > 23) return null;
  return h * 60 + m;
};
const fmtClock = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
const fmtDur = (min) => `${Math.floor(min / 60)}h ${pad(Math.round(min % 60))}m`;
const hoursOf = (str) => {
  const x = String(str).trim();
  if (x.includes(':')) { const p = x.split(':'); return num(p[0]) * 60 + num(p[1]); }
  return Math.round(num(x) * 60);
};
const lastDays = (n) => { const out = []; for (let i = 0; i < n; i++) { const d = new Date(); d.setDate(d.getDate() - i); out.push(dstr(d)); } return out; };
const MOODS = ['😞', '😕', '😐', '🙂', '😄'];

function Well({ data, setData }) {
  const t = dstr();
  const sleepToday = data.sleep.find(x => x.date === t);
  const [bed, setBed] = useState(sleepToday ? fmtClock(sleepToday.bed) : '');
  const [wake, setWake] = useState(sleepToday ? fmtClock(sleepToday.wake) : '');
  const [quality, setQuality] = useState(sleepToday ? sleepToday.quality : 3);
  const [scr, setScr] = useState('');
  const [soc, setSoc] = useState('');

  const bedM = parseTime(bed), wakeM = parseTime(wake);
  const durPreview = bedM !== null && wakeM !== null ? ((wakeM - bedM) <= 0 ? wakeM - bedM + 1440 : wakeM - bedM) : null;

  const saveSleep = () => {
    if (bedM === null || wakeM === null) return Alert.alert('Enter times like 23:30 and 07:00');
    const dur = durPreview;
    setData(d => ({ ...d, sleep: [...d.sleep.filter(x => x.date !== t), { date: t, bed: bedM, wake: wakeM, dur, quality }] }));
  };

  const scrToday = data.screen.find(x => x.date === t);
  const saveScreen = () => {
    const total = hoursOf(scr);
    if (!total) return Alert.alert('Enter hours like 3.5 or 3:30');
    setData(d => ({ ...d, screen: [...d.screen.filter(x => x.date !== t), { date: t, total, social: num(soc) }] }));
    setScr(''); setSoc('');
  };

  const waterToday = sum(data.water.filter(w => w.date === t), w => w.ml);
  const addWater = (ml) => setData(d => ({ ...d, water: [...d.water, { id: uid(), date: t, ml }] }));
  const undoWater = () => setData(d => {
    const idx = [...d.water].reverse().findIndex(w => w.date === t);
    if (idx < 0) return d;
    const real = d.water.length - 1 - idx;
    return { ...d, water: d.water.filter((_, i) => i !== real) };
  });

  const moodToday = data.moods.find(x => x.date === t);
  const setMood = (field, v) => setData(d => {
    const cur = d.moods.find(x => x.date === t) || { date: t, mood: 0, energy: 0 };
    return { ...d, moods: [...d.moods.filter(x => x.date !== t), { ...cur, [field]: v }] };
  });

  const week = lastDays(7);
  const sleepWeek = data.sleep.filter(x => week.includes(x.date));
  const avgSleep = sleepWeek.length ? sum(sleepWeek, x => x.dur) / sleepWeek.length : 0;
  const scrWeek = data.screen.filter(x => week.includes(x.date));
  const avgScr = scrWeek.length ? sum(scrWeek, x => x.total) / scrWeek.length : 0;
  const sleepDebt = data.sleepTarget * 60 - (sleepToday ? sleepToday.dur : 0);

  const Rate = ({ value, onPick, labels }) => (
    <View style={{ flexDirection: 'row' }}>
      {[1, 2, 3, 4, 5].map(n => (
        <TouchableOpacity key={n} onPress={() => onPick(n)} style={[s.dot, value === n && { backgroundColor: C.accent }]}>
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: labels ? 18 : 14 }}>{labels ? labels[n - 1] : n}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Text style={s.h1}>Wellbeing</Text>

      <Card>
        <Text style={s.cardTitle}>😴 Sleep (last night)</Text>
        <View style={{ flexDirection: 'row' }}>
          <Field label="Went to bed" value={bed} onChangeText={setBed} placeholder="23:30" />
          <Field label="Woke up" value={wake} onChangeText={setWake} placeholder="07:00" />
        </View>
        {durPreview !== null && <Text style={[s.sub, { marginTop: 6 }]}>Duration: {fmtDur(durPreview)} (goal {data.sleepTarget}h)</Text>}
        <Text style={s.label}>How did you sleep?</Text>
        <Rate value={quality} onPick={setQuality} />
        <Btn title={sleepToday ? 'Update sleep' : 'Save sleep'} onPress={saveSleep} style={{ marginTop: 12 }} />
        {sleepToday && <Text style={[s.sub, { marginTop: 6 }]}>Saved: {fmtClock(sleepToday.bed)} to {fmtClock(sleepToday.wake)} = {fmtDur(sleepToday.dur)}{sleepDebt > 0 ? ` · ${fmtDur(sleepDebt)} short of goal` : ' · goal met 💪'}</Text>}
      </Card>

      <Card>
        <Text style={s.cardTitle}>📱 Screen time (today)</Text>
        <Text style={s.big}>{scrToday ? fmtDur(scrToday.total) : '—'} <Text style={s.sub}>/ {data.screenTarget}h limit</Text></Text>
        <Bar value={scrToday ? scrToday.total : 0} max={data.screenTarget * 60} color={scrToday && scrToday.total > data.screenTarget * 60 ? '#e5484d' : C.good} />
        {scrToday && scrToday.social > 0 && <Text style={s.sub}>Social / Instagram: {Math.round(scrToday.social)} min</Text>}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <Field label="Total (hours)" value={scr} onChangeText={setScr} keyboardType="decimal-pad" placeholder="3.5" />
          <Field label="Social (min)" value={soc} onChangeText={setSoc} keyboardType="numeric" placeholder="60" />
        </View>
        <Btn title="Save screen time" onPress={saveScreen} style={{ marginTop: 12 }} />
        <Text style={[s.sub, { marginTop: 6 }]}>Read the number from your phone's Digital Wellbeing and type it in at night.</Text>
      </Card>

      <Card>
        <Text style={s.cardTitle}>💧 Water</Text>
        <Text style={s.big}>{waterToday} <Text style={s.sub}>/ {data.waterTarget} ml</Text></Text>
        <Bar value={waterToday} max={data.waterTarget} color="#3b9cff" />
        <View style={{ flexDirection: 'row' }}>
          <Btn title="+250" onPress={() => addWater(250)} style={{ flex: 1, marginRight: 8 }} />
          <Btn title="+500" onPress={() => addWater(500)} style={{ flex: 1, marginRight: 8 }} />
          <Btn title="Undo" color={C.line} onPress={undoWater} style={{ flex: 1 }} />
        </View>
      </Card>

      <Card>
        <Text style={s.cardTitle}>🧠 Mood and energy</Text>
        <Text style={s.label}>Mood</Text>
        <Rate value={moodToday ? moodToday.mood : 0} onPick={(v) => setMood('mood', v)} labels={MOODS} />
        <Text style={s.label}>Energy</Text>
        <Rate value={moodToday ? moodToday.energy : 0} onPick={(v) => setMood('energy', v)} />
      </Card>

      <Card>
        <Text style={s.cardTitle}>📊 Last 7 days</Text>
        <Text style={s.sub}>Average sleep: {avgSleep ? fmtDur(avgSleep) : '—'} ({sleepWeek.length} nights logged)</Text>
        <Text style={s.sub}>Average screen time: {avgScr ? fmtDur(avgScr) : '—'} ({scrWeek.length} days logged)</Text>
        {week.map(d => {
          const sl = data.sleep.find(x => x.date === d);
          const sc = data.screen.find(x => x.date === d);
          const wa = sum(data.water.filter(w => w.date === d), w => w.ml);
          if (!sl && !sc && !wa) return null;
          return (
            <Text key={d} style={[s.sub, { marginTop: 6 }]}>
              {d.slice(5)}: {sl ? `sleep ${fmtDur(sl.dur)} (${sl.quality}/5)` : 'no sleep'} · {sc ? `screen ${fmtDur(sc.total)}` : 'no screen'}{wa ? ` · ${wa} ml` : ''}
            </Text>
          );
        })}
      </Card>

      <Card>
        <Text style={s.cardTitle}>🎯 Goals (tap to change)</Text>
        <View style={{ flexDirection: 'row' }}>
          <Field label="Sleep (h)" keyboardType="decimal-pad" value={data.sleepTarget ? String(data.sleepTarget) : ''} onChangeText={v => setData(d => ({ ...d, sleepTarget: num(v) }))} />
          <Field label="Screen max (h)" keyboardType="decimal-pad" value={data.screenTarget ? String(data.screenTarget) : ''} onChangeText={v => setData(d => ({ ...d, screenTarget: num(v) }))} />
          <Field label="Water (ml)" keyboardType="numeric" value={data.waterTarget ? String(data.waterTarget) : ''} onChangeText={v => setData(d => ({ ...d, waterTarget: num(v) }))} />
        </View>
      </Card>
    </ScrollView>
  );
}

/* ---------------- APP ---------------- */
export default function App() {
  const [data, setData] = useState(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState('today');

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) setData({ ...EMPTY, ...JSON.parse(raw) });
      } catch (e) {}
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {});
  }, [data, loaded]);

  const tabs = [['today', '🏠', 'Today'], ['gym', '🏋', 'Gym'], ['run', '🏃', 'Run'], ['food', '🍽', 'Food'], ['well', '🌙', 'Well']];

  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="light-content" />
      <View style={{ flex: 1 }}>
        {tab === 'today' && <Today data={data} setData={setData} />}
        {tab === 'gym' && <Gym data={data} setData={setData} />}
        {tab === 'run' && <Run data={data} setData={setData} />}
        {tab === 'food' && <Food data={data} setData={setData} />}
        {tab === 'well' && <Well data={data} setData={setData} />}
      </View>
      <View style={s.tabbar}>
        {tabs.map(([k, icon, label]) => (
          <TouchableOpacity key={k} style={s.tabBtn} onPress={() => setTab(k)}>
            <Text style={{ fontSize: 20 }}>{icon}</Text>
            <Text style={[s.tabTxt, tab === k && { color: C.accent }]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, paddingTop: Platform.OS === 'android' ? 30 : 0 },
  pad: { padding: 16, paddingBottom: 40 },
  h1: { color: C.text, fontSize: 28, fontWeight: '800' },
  h2: { color: C.text, fontSize: 18, fontWeight: '700', marginTop: 16, marginBottom: 8 },
  sub: { color: C.sub, fontSize: 13 },
  big: { color: C.text, fontSize: 24, fontWeight: '800', marginVertical: 4 },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 14, marginTop: 12, borderWidth: 1, borderColor: C.line },
  cardTitle: { color: C.text, fontSize: 16, fontWeight: '700', marginBottom: 4 },
  label: { color: C.sub, marginTop: 8, marginBottom: 4, fontWeight: '600', fontSize: 12 },
  input: { backgroundColor: C.bg, color: C.text, padding: 10, borderRadius: 10, borderWidth: 1, borderColor: C.line },
  btn: { padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 12 },
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 15 },
  barBg: { height: 8, backgroundColor: C.line, borderRadius: 4, overflow: 'hidden', marginVertical: 6 },
  barFill: { height: 8, borderRadius: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  chip: { color: C.text, backgroundColor: C.line, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 14, marginRight: 6, marginBottom: 6, overflow: 'hidden', fontSize: 13 },
  dot: { width: 44, height: 40, borderRadius: 12, backgroundColor: C.line, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  check: { width: 24, height: 24, borderRadius: 6, backgroundColor: C.line, alignItems: 'center', justifyContent: 'center' },
  tabbar: { flexDirection: 'row', backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line, paddingBottom: 8, paddingTop: 6 },
  tabBtn: { flex: 1, alignItems: 'center' },
  tabTxt: { color: C.sub, fontSize: 11, fontWeight: '600', marginTop: 2 },
});
