//JS Script for Habit Streak Tracker
// Date Utilities 
function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function fromISO(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function todayISO() {
  return toISO(new Date());
}

function getWeekDates(refISO) {
  const ref = fromISO(refISO);
  const dow = ref.getDay();
  const diffToMon = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(ref);
  monday.setDate(ref.getDate() + diffToMon);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return toISO(d);
  });
}

function shiftWeek(refISO, delta) {
  const d = fromISO(refISO);
  d.setDate(d.getDate() + delta * 7);
  return toISO(d);
}

function formatWeekRange(weekDates) {
  const opts = { day: 'numeric', month: 'short' };
  const start = fromISO(weekDates[0]).toLocaleDateString('en-GB', opts);
  const end   = fromISO(weekDates[6]).toLocaleDateString('en-GB', opts);
  return `${start} – ${end}`;
}

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Data Storage 

function loadData() {
  try {
    const raw = localStorage.getItem('streaks_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        habits: Array.isArray(parsed.habits) ? parsed.habits : [],
        checks: parsed && typeof parsed.checks === 'object' && parsed.checks !== null ? parsed.checks : {},
      };
    }
  } catch (_) {}
  return { habits: [], checks: {} };
}

function saveData(data) {
  try {
    localStorage.setItem('streaks_v1', JSON.stringify(data));
  } catch (_) {}
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
}

// ─── Streak Calculation ──────────────────────────────────────────────────────

function computeStreak(habitId, checks) {
  const today = todayISO();
  const weekDates = getWeekDates(today);
  let streak = 0;
  
  weekDates.forEach(dateISO => {
    if (dateISO <= today) {
      const key = `${habitId}_${dateISO}`;
      if (checks[key]) streak++;
    }
  });
  
  return streak;
}

//  Checkbox symbol helper 

function applyBoxState(box, checked, isToday, isPast) {
  box.className = 'check-circle';
  box.textContent = '';

  if (checked && isToday) {
    box.classList.add('checked-today');
    box.textContent = '✓';
  } else if (checked) {
    box.classList.add('checked');
    box.textContent = '✓';
  } else if (isPast) {
    box.classList.add('missed');
    box.textContent = '✗';
  }
}

//  State 

let data = loadData();
let currentWeekRef = todayISO();

//  DOM References 

const grid       = document.getElementById('grid');
const weekLabel  = document.getElementById('week-label');
const emptyState = document.getElementById('empty-state');
const addForm    = document.getElementById('add-form');
const addInput   = document.getElementById('add-input');

document.getElementById('btn-prev').addEventListener('click', () => {
  currentWeekRef = shiftWeek(currentWeekRef, -1);
  render();
});
document.getElementById('btn-next').addEventListener('click', () => {
  currentWeekRef = shiftWeek(currentWeekRef, +1);
  render();
});
document.getElementById('btn-today').addEventListener('click', () => {
  currentWeekRef = todayISO();
  render();
});

addForm.addEventListener('submit', e => {
  e.preventDefault();
  const name = addInput.value.trim();
  if (!name) return;
  data.habits.push({ id: uid(), name, createdAt: Date.now() });
  saveData(data);
  addInput.value = '';
  render();
  addInput.focus();
});

//  Render 

function render() {
  const today    = todayISO();
  const weekDays = getWeekDates(currentWeekRef);

  weekLabel.textContent = formatWeekRange(weekDays);

  if (data.habits.length === 0) {
    emptyState.classList.remove('hidden');
  } else {
    emptyState.classList.add('hidden');
  }

  grid.innerHTML = '';
  grid.appendChild(buildHeader(weekDays, today));
  data.habits.forEach(habit => {
    grid.appendChild(buildHabitRow(habit, weekDays, today));
  });
}

//  Grid Header Row 

function buildHeader(weekDays, today) {
  const row = document.createElement('div');
  row.className = 'grid-row grid-header';
  row.setAttribute('aria-hidden', 'true');

  const spacer = document.createElement('div');
  spacer.className = 'col-spacer';
  row.appendChild(spacer);

  const streakHead = document.createElement('div');
  streakHead.className = 'streak-header';
  streakHead.textContent = '🔥';
  row.appendChild(streakHead);

  weekDays.forEach((dateISO, i) => {
    const isToday  = dateISO === today;
    const isFuture = dateISO > today;
    const dateObj  = fromISO(dateISO);

    const cell = document.createElement('div');
    cell.className = 'day-col-header';
    if (isToday)  cell.classList.add('is-today');
    if (isFuture) cell.classList.add('is-future');

    const dayName = document.createElement('span');
    dayName.className = 'day-name';
    dayName.textContent = DAY_NAMES[i];

    const dayNum = document.createElement('span');
    dayNum.className = 'day-num';
    dayNum.textContent = dateObj.getDate();

    cell.appendChild(dayName);
    cell.appendChild(dayNum);
    row.appendChild(cell);
  });

  return row;
}

//  Habit Row 

function buildHabitRow(habit, weekDays, today) {
  const row = document.createElement('div');
  row.className = 'habit-row grid-row';
  row.dataset.habitId = habit.id;

  // ── Name cell ──
  const nameCell = document.createElement('div');
  nameCell.className = 'habit-name-cell';

  const nameText = document.createElement('span');
  nameText.className = 'habit-name-text';
  nameText.textContent = habit.name;
  nameText.title = 'Click to rename';
  nameText.setAttribute('role', 'button');
  nameText.setAttribute('tabindex', '0');
  nameText.setAttribute('aria-label', `Rename habit: ${habit.name}`);

  function startEditing() {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'habit-name-input';
    input.value = habit.name;
    input.maxLength = 60;
    input.setAttribute('aria-label', 'Rename habit');
    nameText.replaceWith(input);
    input.focus();
    input.select();

    function commit() {
      const val = input.value.trim();
      if (val && val !== habit.name) {
        habit.name = val;
        saveData(data);
      }
      render();
    }

    input.addEventListener('blur', commit);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter')  { e.preventDefault(); input.blur(); }
      if (e.key === 'Escape') { input.value = habit.name; input.blur(); }
    });
  }

  nameText.addEventListener('click', startEditing);
  nameText.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startEditing(); }
  });

  const delBtn = document.createElement('button');
  delBtn.className = 'delete-btn';
  delBtn.innerHTML = '&times;';
  delBtn.title = 'Delete habit';
  delBtn.setAttribute('aria-label', `Delete habit: ${habit.name}`);
  delBtn.addEventListener('click', () => {
    if (confirm(`Delete "${habit.name}"? This will remove all its check history.`)) {
      data.habits = data.habits.filter(h => h.id !== habit.id);
      Object.keys(data.checks).forEach(k => {
        if (k.startsWith(habit.id + '_')) delete data.checks[k];
      });
      saveData(data);
      render();
    }
  });

  nameCell.appendChild(nameText);
  nameCell.appendChild(delBtn);
  row.appendChild(nameCell);

  //  Streak cell 
  const streak = computeStreak(habit.id, data.checks);
  const streakCell = document.createElement('div');
  streakCell.className = 'streak-cell';

  const badge = document.createElement('span');
  badge.className = 'streak-badge';
  if (streak >= 14) badge.classList.add('big-streak');
  else if (streak > 0) badge.classList.add('has-streak');
  badge.textContent = streak === 0 ? '—' : `${streak}d`;
  badge.setAttribute('aria-label', `${streak} day streak`);
  streakCell.appendChild(badge);
  row.appendChild(streakCell);

  // Check cells
  weekDays.forEach(dateISO => {
    const isToday  = dateISO === today;
    const isFuture = dateISO > today;
    const isPast   = dateISO < today;
    const checkKey = `${habit.id}_${dateISO}`;
    const checked  = !!data.checks[checkKey];

    const cell = document.createElement('div');
    cell.className = 'check-cell';
    if (isToday)  cell.classList.add('is-today');
    if (isFuture) cell.classList.add('is-future');

    cell.setAttribute('role', 'checkbox');
    cell.setAttribute('aria-checked', String(checked));
    cell.setAttribute('tabindex', '0');
    cell.setAttribute('aria-label',
      `${habit.name} on ${fromISO(dateISO).toLocaleDateString('en-GB', { weekday:'long', month:'short', day:'numeric' })}`
    );

    const box = document.createElement('div');
    applyBoxState(box, checked, isToday, isPast);

    cell.appendChild(box);
    row.appendChild(cell);

    function toggle() {
      if (data.checks[checkKey]) {
        delete data.checks[checkKey];
      } else {
        data.checks[checkKey] = true;
        box.classList.add('popping');
        setTimeout(() => box.classList.remove('popping'), 300);
      }
      saveData(data);

      const nowChecked = !!data.checks[checkKey];
      cell.setAttribute('aria-checked', String(nowChecked));
      applyBoxState(box, nowChecked, isToday, isPast);

      const newStreak = computeStreak(habit.id, data.checks);
      badge.textContent = newStreak === 0 ? '—' : `${newStreak}d`;
      badge.className = 'streak-badge';
      if (newStreak >= 14)    badge.classList.add('big-streak');
      else if (newStreak > 0) badge.classList.add('has-streak');
      badge.setAttribute('aria-label', `${newStreak} day streak`);
    }

    cell.addEventListener('click', toggle);
    cell.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
  });

  return row;
}

// Initial render 
render();