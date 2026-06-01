// rooted — free local homeschool planner & tracker
// All data stays in your browser. Export anytime.

const STORAGE_KEY = 'rooted_data_v1';

let state = {
  learners: [],
  activities: [],
  plans: {},           // { '2026-06-01': { 'Mon': [{id, activityId, notes, forLearnerId}], ... } }
  logs: [],            // [{id, date, learnerId, activityIds: [], joy: 1-5, mastery: 1-5, notes, createdAt}]
  currentWeek: null,   // ISO date string for Monday of current week
  currentView: 'dashboard'
};

// Default seed data — warm, practical, real-life friendly
const DEFAULT_ACTIVITIES = [
  { id: 'a1', name: 'Read Aloud Together', category: 'connection', desc: 'Cozy reading time — great for all ages' },
  { id: 'a2', name: 'Math Explorations', category: 'academic', desc: 'Living math, games, real problems' },
  { id: 'a3', name: 'Nature Journaling', category: 'nature', desc: 'Observe, draw, wonder outside' },
  { id: 'a4', name: 'Kitchen Safety Basics', category: 'life-skill', desc: 'Knife skills, stove awareness, clean workspace' },
  { id: 'a5', name: 'Meal Helper', category: 'life-skill', desc: 'Planning, prepping, or cleaning up a meal' },
  { id: 'a6', name: 'Laundry Helper', category: 'life-skill', desc: 'Sort, wash, fold, put away' },
  { id: 'a7', name: 'Room Reset Routine', category: 'life-skill', desc: 'Tidy, reset, make space feel calm' },
  { id: 'a8', name: 'Garden & Plant Care', category: 'life-skill', desc: 'Watering, weeding, harvesting' },
  { id: 'a9', name: 'Calm Toolbox Practice', category: 'regulation', desc: 'Breathing, movement, or sensory tools' },
  { id: 'a10', name: 'Writing Our Days', category: 'academic', desc: 'Journals, stories, letters, lists' },
  { id: 'a11', name: 'Science Observations', category: 'academic', desc: 'Experiments or careful noticing' },
  { id: 'a12', name: 'Movement & Body Breaks', category: 'regulation', desc: 'Outdoor play, yoga, dance, walks' },
  { id: 'a13', name: 'History Stories & Maps', category: 'academic', desc: 'Stories, timelines, or living books' },
  { id: 'a14', name: 'First Aid & Safety', category: 'life-skill', desc: 'Basic care, emergency awareness' },
  { id: 'a15', name: 'Free Exploration', category: 'unschool', desc: 'Child-led time with rich materials' }
];

const DEFAULT_LEARNERS = [
  {
    id: 'l1',
    name: 'Maya',
    age: 9,
    notes: 'Loves stories, needs movement breaks, strong with hands-on projects. ADHD — visual supports and short sprints help.',
    interests: ['animals', 'drawing', 'gardening'],
    color: '#c17f59'
  },
  {
    id: 'l2',
    name: 'Theo',
    age: 6,
    notes: 'Very curious about how things work. Benefits from lots of repetition and sensory input.',
    interests: ['building', 'trucks', 'nature'],
    color: '#5c6f5e'
  }
];

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = { ...state, ...parsed };
    } else {
      seedDefaultData();
    }
  } catch (e) {
    console.warn('Could not load state, starting fresh');
    seedDefaultData();
  }
  
  // Ensure we have a current week (Monday)
  if (!state.currentWeek) {
    state.currentWeek = getMondayISO(new Date());
  }
  
  // Migrate / ensure activities exist
  if (!state.activities || state.activities.length === 0) {
    state.activities = DEFAULT_ACTIVITIES.map(a => ({...a}));
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function seedDefaultData() {
  state.learners = DEFAULT_LEARNERS.map(l => ({...l}));
  state.activities = DEFAULT_ACTIVITIES.map(a => ({...a}));
  state.logs = [];
  state.plans = {};
  
  // Seed a gentle example week
  const monday = getMondayISO(new Date());
  state.currentWeek = monday;
  
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  state.plans[monday] = {};
  
  days.forEach((day, i) => {
    state.plans[monday][day] = [];
    // Add 2-3 gentle plans
    if (i % 2 === 0) {
      state.plans[monday][day].push({ id: 'p' + Date.now() + i, activityId: 'a1', notes: '20 min', forLearnerId: 'l1' });
    }
    state.plans[monday][day].push({ id: 'p' + Date.now() + i + 10, activityId: 'a12', notes: '', forLearnerId: null });
    if (i < 3) {
      state.plans[monday][day].push({ id: 'p' + Date.now() + i + 20, activityId: 'a4', notes: 'with both', forLearnerId: null });
    }
  });
  
  // A couple of example logs
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  state.logs.push({
    id: 'log1',
    date: yesterday,
    learnerId: 'l1',
    activityIds: ['a1', 'a5'],
    joy: 4,
    mastery: 3,
    notes: 'Maya loved the story about the fox. She helped season the soup without prompting.',
    createdAt: new Date().toISOString()
  });
  
  saveState();
}

function getMondayISO(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when Sunday
  d.setDate(diff);
  return d.toISOString().split('T')[0];
}

function getWeekDays(weekStartISO) {
  const start = new Date(weekStartISO);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return days.map((name, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return {
      name,
      iso: d.toISOString().split('T')[0],
      label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    };
  });
}

// --- UI Rendering ---

function setView(view) {
  state.currentView = view;
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.view === view);
  });
  render();
}

function render() {
  const main = document.getElementById('main-content');
  main.innerHTML = '';
  
  switch (state.currentView) {
    case 'dashboard':
      main.appendChild(renderDashboard());
      break;
    case 'plan':
      main.appendChild(renderPlanner());
      break;
    case 'skills':
      main.appendChild(renderSkillsTracker());
      break;
    case 'log':
      main.appendChild(renderLogbook());
      break;
    case 'learners':
      main.appendChild(renderLearners());
      break;
  }
  
  // Update week display if in plan view (handled inside)
}

function renderDashboard() {
  const container = document.createElement('div');
  container.className = 'space-y-6';
  
  const header = document.createElement('div');
  header.innerHTML = `
    <div class="flex items-end justify-between">
      <div>
        <h1 class="text-3xl font-semibold tracking-tight">Good morning.</h1>
        <p class="text-muted mt-1">What feels alive in your home today?</p>
      </div>
      <div class="no-print">
        <button onclick="quickLogModal()" class="btn btn-accent">+ Quick Log</button>
      </div>
    </div>
  `;
  container.appendChild(header);
  
  // Today's overview
  const todayISO = new Date().toISOString().split('T')[0];
  const weekDays = getWeekDays(state.currentWeek);
  const todayName = weekDays.find(d => d.iso === todayISO)?.name || 'Today';
  const todayPlans = (state.plans[state.currentWeek] && state.plans[state.currentWeek][todayName]) || [];
  
  const todayCard = document.createElement('div');
  todayCard.className = 'card p-6';
  todayCard.innerHTML = `
    <div class="flex justify-between items-center mb-3">
      <div>
        <span class="badge">TODAY</span>
        <span class="ml-2 font-medium">${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
      </div>
      <button onclick="setView('plan')" class="btn btn-ghost btn-sm">Edit week →</button>
    </div>
    
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
      ${todayPlans.length ? todayPlans.map(p => {
        const act = state.activities.find(a => a.id === p.activityId);
        const learner = p.forLearnerId ? state.learners.find(l => l.id === p.forLearnerId) : null;
        return `
          <div class="flex items-start gap-3 p-3 bg-[#f8f1e9] rounded-xl">
            <div class="flex-1">
              <div class="font-medium">${act ? act.name : 'Custom activity'}</div>
              ${p.notes ? `<div class="text-sm text-muted">${p.notes}</div>` : ''}
              ${learner ? `<div class="text-xs mt-1" style="color:${learner.color}">for ${learner.name}</div>` : ''}
            </div>
            <button onclick="logFromPlan('${p.id}')" class="btn btn-primary btn-sm">Log</button>
          </div>
        `;
      }).join('') : `
        <div class="text-muted italic p-3">No plans for today yet. <a href="#" onclick="setView('plan');return false" class="underline">Add some?</a></div>
      `}
    </div>
  `;
  container.appendChild(todayCard);
  
  // Recent logs + quick stats
  const recentLogs = [...state.logs].sort((a,b) => b.date.localeCompare(a.date)).slice(0, 4);
  
  const recent = document.createElement('div');
  recent.className = 'grid grid-cols-1 lg:grid-cols-2 gap-6';
  
  recent.innerHTML = `
    <div class="card p-6">
      <div class="flex items-center justify-between mb-4">
        <h3 class="font-semibold">Recent moments</h3>
        <button onclick="setView('log')" class="btn btn-ghost btn-sm">See all</button>
      </div>
      ${recentLogs.length ? recentLogs.map(log => {
        const learner = state.learners.find(l => l.id === log.learnerId);
        const acts = log.activityIds.map(id => state.activities.find(a => a.id === id)?.name).filter(Boolean);
        return `
          <div class="log-entry mb-3">
            <div class="flex items-center justify-between text-sm">
              <span>${new Date(log.date).toLocaleDateString()}</span>
              ${learner ? `<span style="color:${learner.color}" class="font-medium">${learner.name}</span>` : ''}
            </div>
            <div class="mt-1 text-sm">${acts.join(', ') || 'Custom entry'}</div>
            ${log.notes ? `<div class="text-sm text-muted mt-1 line-clamp-2">${log.notes}</div>` : ''}
            <div class="flex gap-2 mt-2">
              <span class="text-xs">Joy ${log.joy}/5</span>
              <span class="text-xs">Mastery ${log.mastery}/5</span>
            </div>
          </div>
        `;
      }).join('') : '<div class="empty-state text-sm">No logs yet. The first one is the hardest — you\'ve got this.</div>'}
    </div>
    
    <div class="card p-6">
      <h3 class="font-semibold mb-4">This week at a glance</h3>
      <div class="space-y-3 text-sm">
        <div class="flex justify-between"><span>Planned sessions</span><span class="font-medium">${countWeekPlans()}</span></div>
        <div class="flex justify-between"><span>Logs recorded</span><span class="font-medium">${countWeekLogs()}</span></div>
        <div class="flex justify-between"><span>Avg joy (logged)</span><span class="font-medium">${avgJoyThisWeek() || '—'}</span></div>
        <div class="pt-2 text-xs text-muted">Your data stays completely private on this device.</div>
      </div>
      <button onclick="exportData()" class="mt-4 btn btn-ghost w-full text-sm">Export all data (backup)</button>
    </div>
  `;
  container.appendChild(recent);
  
  return container;
}

function countWeekPlans() {
  const plan = state.plans[state.currentWeek] || {};
  return Object.values(plan).reduce((sum, day) => sum + day.length, 0);
}

function countWeekLogs() {
  const start = state.currentWeek;
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const endISO = end.toISOString().split('T')[0];
  return state.logs.filter(l => l.date >= start && l.date <= endISO).length;
}

function avgJoyThisWeek() {
  const start = state.currentWeek;
  const end = new Date(start); end.setDate(end.getDate() + 6);
  const endISO = end.toISOString().split('T')[0];
  const weekLogs = state.logs.filter(l => l.date >= start && l.date <= endISO && l.joy);
  if (!weekLogs.length) return null;
  const sum = weekLogs.reduce((s, l) => s + l.joy, 0);
  return (sum / weekLogs.length).toFixed(1);
}

function renderPlanner() {
  const container = document.createElement('div');
  container.className = 'space-y-4';
  
  const weekDays = getWeekDays(state.currentWeek);
  const planForWeek = state.plans[state.currentWeek] || {};
  
  const header = document.createElement('div');
  header.className = 'flex flex-wrap items-center justify-between gap-3';
  header.innerHTML = `
    <div>
      <h2 class="text-2xl font-semibold">This week</h2>
      <div class="text-muted text-sm">${new Date(state.currentWeek).toLocaleDateString()} — ${new Date(weekDays[6].iso).toLocaleDateString()}</div>
    </div>
    <div class="flex gap-2 no-print">
      <button onclick="changeWeek(-7)" class="btn btn-ghost btn-sm">← Previous</button>
      <button onclick="changeWeek(7)" class="btn btn-ghost btn-sm">Next →</button>
      <button onclick="addPlanItemModal()" class="btn btn-primary btn-sm">+ Add to plan</button>
    </div>
  `;
  container.appendChild(header);
  
  const grid = document.createElement('div');
  grid.className = 'planner-grid';
  
  weekDays.forEach(day => {
    const dayPlans = planForWeek[day.name] || [];
    const col = document.createElement('div');
    col.className = 'day-column';
    col.innerHTML = `
      <div class="day-header">${day.name} <span class="text-xs text-muted font-normal">${day.label}</span></div>
      <div class="day-plans space-y-1 min-h-[160px]">
        ${dayPlans.length ? dayPlans.map(p => renderPlanItem(p, day.name)).join('') : 
          `<div class="text-xs text-muted italic px-1 py-2">Nothing planned yet</div>`}
      </div>
      <button onclick="addPlanItemToDay('${day.name}')" class="mt-2 text-xs text-sage hover:underline">+ plan something</button>
    `;
    grid.appendChild(col);
  });
  
  container.appendChild(grid);
  
  const tip = document.createElement('div');
  tip.className = 'text-xs text-muted no-print mt-2';
  tip.textContent = 'Tip: Plans are flexible. Change them anytime. Logging what actually happened matters more than the plan.';
  container.appendChild(tip);
  
  return container;
}

function renderPlanItem(planItem, dayName) {
  const act = state.activities.find(a => a.id === planItem.activityId);
  const learner = planItem.forLearnerId ? state.learners.find(l => l.id === planItem.forLearnerId) : null;
  const name = act ? act.name : 'Custom';
  
  return `
    <div class="plan-item text-sm" data-plan-id="${planItem.id}">
      <div class="flex-1 min-w-0">
        <div>${name}</div>
        ${planItem.notes ? `<div class="text-[11px] text-muted truncate">${planItem.notes}</div>` : ''}
        ${learner ? `<div class="text-[10px]" style="color:${learner.color}">${learner.name}</div>` : ''}
      </div>
      <span class="remove" onclick="removePlanItem('${planItem.id}', '${dayName}', event)">×</span>
    </div>
  `;
}

function changeWeek(deltaDays) {
  const d = new Date(state.currentWeek);
  d.setDate(d.getDate() + deltaDays);
  state.currentWeek = getMondayISO(d);
  saveState();
  render();
}

function addPlanItemModal(defaultDay = null) {
  const modal = createModal('Add to this week’s plan');
  
  const weekDays = getWeekDays(state.currentWeek);
  const dayOptions = weekDays.map(d => `<option value="${d.name}">${d.name}</option>`).join('');
  
  const learnerOptions = state.learners.map(l => `<option value="${l.id}">${l.name}</option>`).join('');
  
  const actOptions = state.activities.map(a => 
    `<option value="${a.id}">${a.name} (${a.category})</option>`
  ).join('');
  
  modal.querySelector('.modal-content').innerHTML = `
    <div class="p-6">
      <h3 class="text-lg font-semibold mb-4">Plan an activity</h3>
      
      <div class="space-y-4">
        <div>
          <label>Day</label>
          <select id="plan-day" class="w-full">${defaultDay ? `<option>${defaultDay}</option>` : dayOptions}</select>
        </div>
        
        <div>
          <label>Activity</label>
          <select id="plan-activity" class="w-full">${actOptions}</select>
        </div>
        
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label>Notes / time (optional)</label>
            <input id="plan-notes" placeholder="20 min, page 47, etc." />
          </div>
          <div>
            <label>For</label>
            <select id="plan-learner">
              <option value="">Anyone / whole family</option>
              ${learnerOptions}
            </select>
          </div>
        </div>
      </div>
      
      <div class="flex gap-3 mt-6">
        <button onclick="savePlanItemFromModal(this)" class="btn btn-primary flex-1">Add to plan</button>
        <button onclick="closeModal()" class="btn btn-ghost flex-1">Cancel</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
}

function addPlanItemToDay(dayName) {
  addPlanItemModal(dayName);
}

function savePlanItemFromModal(btn) {
  const modal = btn.closest('.modal');
  const day = modal.querySelector('#plan-day').value;
  const activityId = modal.querySelector('#plan-activity').value;
  const notes = modal.querySelector('#plan-notes').value.trim();
  const learnerId = modal.querySelector('#plan-learner').value || null;
  
  if (!state.plans[state.currentWeek]) state.plans[state.currentWeek] = {};
  if (!state.plans[state.currentWeek][day]) state.plans[state.currentWeek][day] = [];
  
  state.plans[state.currentWeek][day].push({
    id: 'p' + Date.now(),
    activityId,
    notes,
    forLearnerId: learnerId
  });
  
  saveState();
  closeModal();
  render();
}

function removePlanItem(planId, dayName, e) {
  e.stopImmediatePropagation();
  if (!confirm('Remove this from the plan?')) return;
  
  const weekPlan = state.plans[state.currentWeek];
  if (weekPlan && weekPlan[dayName]) {
    weekPlan[dayName] = weekPlan[dayName].filter(p => p.id !== planId);
    if (weekPlan[dayName].length === 0) delete weekPlan[dayName];
  }
  saveState();
  render();
}

function logFromPlan(planId) {
  // Find the plan item
  let found = null;
  let foundDay = null;
  const weekPlan = state.plans[state.currentWeek] || {};
  Object.keys(weekPlan).forEach(day => {
    const item = weekPlan[day].find(p => p.id === planId);
    if (item) { found = item; foundDay = day; }
  });
  if (!found) return;
  
  const act = state.activities.find(a => a.id === found.activityId);
  openLogModal({
    prefillActivityIds: [found.activityId],
    prefillLearnerId: found.forLearnerId,
    prefillNotes: found.notes || ''
  });
}

function renderSkillsTracker() {
  const container = document.createElement('div');
  container.className = 'space-y-4';
  
  const header = document.createElement('div');
  header.className = 'flex items-center justify-between';
  header.innerHTML = `
    <div>
      <h2 class="text-2xl font-semibold">Skills &amp; Subjects</h2>
      <p class="text-sm text-muted">Track what actually happens. Joy and mastery matter more than completion.</p>
    </div>
    <button onclick="addCustomActivity()" class="btn btn-primary btn-sm no-print">+ Add custom</button>
  `;
  container.appendChild(header);
  
  const grid = document.createElement('div');
  grid.className = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4';
  
  const sorted = [...state.activities].sort((a,b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  
  sorted.forEach(act => {
    const stats = getActivityStats(act.id);
    const card = document.createElement('div');
    card.className = 'skill-card cursor-pointer';
    card.onclick = () => openLogModal({ prefillActivityIds: [act.id] });
    
    card.innerHTML = `
      <div class="flex justify-between">
        <div>
          <div class="font-medium">${act.name}</div>
          <div class="text-xs uppercase tracking-wider text-muted">${act.category.replace('-', ' ')}</div>
        </div>
        <div class="text-right text-xs">
          <div>${stats.count} logs</div>
          ${stats.avgJoy ? `<div>Joy ${stats.avgJoy}</div>` : ''}
        </div>
      </div>
      ${act.desc ? `<div class="text-xs text-muted mt-2">${act.desc}</div>` : ''}
      <div class="skill-progress"><div class="skill-progress-bar" style="width:${Math.min(100, stats.count * 12)}%"></div></div>
      <div class="text-[10px] text-muted">Tap to log a session</div>
    `;
    grid.appendChild(card);
  });
  
  container.appendChild(grid);
  return container;
}

function getActivityStats(activityId) {
  const relevant = state.logs.filter(l => l.activityIds && l.activityIds.includes(activityId));
  if (!relevant.length) return { count: 0, avgJoy: null, avgMastery: null };
  
  const joySum = relevant.reduce((s, l) => s + (l.joy || 0), 0);
  const masterySum = relevant.reduce((s, l) => s + (l.mastery || 0), 0);
  return {
    count: relevant.length,
    avgJoy: (joySum / relevant.length).toFixed(1),
    avgMastery: (masterySum / relevant.length).toFixed(1)
  };
}

function addCustomActivity() {
  const name = prompt('Name of the new activity or skill?');
  if (!name) return;
  const category = prompt('Category? (academic, life-skill, nature, regulation, unschool, connection)', 'life-skill') || 'custom';
  const desc = prompt('Short description (optional)') || '';
  
  const newAct = {
    id: 'a' + Date.now(),
    name: name.trim(),
    category: category.trim().toLowerCase(),
    desc: desc.trim()
  };
  state.activities.push(newAct);
  saveState();
  render();
}

function renderLogbook() {
  const container = document.createElement('div');
  container.className = 'space-y-4';
  
  const header = document.createElement('div');
  header.className = 'flex items-center justify-between';
  header.innerHTML = `
    <h2 class="text-2xl font-semibold">Logbook</h2>
    <button onclick="openLogModal()" class="btn btn-accent btn-sm no-print">+ New entry</button>
  `;
  container.appendChild(header);
  
  const sortedLogs = [...state.logs].sort((a,b) => b.date.localeCompare(a.date));
  
  if (!sortedLogs.length) {
    const empty = document.createElement('div');
    empty.className = 'card p-8 text-center';
    empty.innerHTML = `
      <div class="text-2xl mb-2">📓</div>
      <p class="text-muted">Your logbook is empty. Every small moment you capture becomes part of your family’s story.</p>
      <button onclick="openLogModal()" class="btn btn-primary mt-4">Log your first entry</button>
    `;
    container.appendChild(empty);
    return container;
  }
  
  const list = document.createElement('div');
  list.className = 'space-y-3';
  
  sortedLogs.forEach(log => {
    const learner = state.learners.find(l => l.id === log.learnerId);
    const acts = log.activityIds.map(id => {
      const a = state.activities.find(x => x.id === id);
      return a ? a.name : 'Custom';
    });
    
    const el = document.createElement('div');
    el.className = 'log-entry card p-4';
    el.innerHTML = `
      <div class="flex justify-between items-start">
        <div>
          <span class="font-medium">${new Date(log.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
          ${learner ? `<span class="ml-2 px-2 py-0.5 rounded-full text-xs" style="background:${learner.color}20; color:${learner.color}">${learner.name}</span>` : ''}
        </div>
        <div class="text-xs text-muted no-print">
          <button onclick="editLog('${log.id}', event)" class="hover:underline mr-2">edit</button>
          <button onclick="deleteLog('${log.id}', event)" class="hover:underline text-red-600/70">delete</button>
        </div>
      </div>
      <div class="mt-1 text-sm">${acts.join(' • ')}</div>
      ${log.notes ? `<div class="mt-2 text-sm whitespace-pre-line">${log.notes}</div>` : ''}
      <div class="flex gap-4 mt-3 text-xs">
        <div>Joy: <span class="font-medium">${log.joy || '—'}/5</span></div>
        <div>Mastery / growth: <span class="font-medium">${log.mastery || '—'}/5</span></div>
      </div>
    `;
    list.appendChild(el);
  });
  
  container.appendChild(list);
  return container;
}

function openLogModal(prefill = {}) {
  const modal = createModal('Log a learning moment');
  const content = modal.querySelector('.modal-content');
  
  const learnerOptions = state.learners.map(l => 
    `<option value="${l.id}" ${prefill.prefillLearnerId === l.id ? 'selected' : ''}>${l.name}</option>`
  ).join('');
  
  const actCheckboxes = state.activities.map(a => {
    const checked = prefill.prefillActivityIds && prefill.prefillActivityIds.includes(a.id) ? 'checked' : '';
    return `
      <label class="flex items-center gap-2 text-sm py-0.5">
        <input type="checkbox" value="${a.id}" ${checked} class="log-act"> 
        <span>${a.name}</span>
      </label>
    `;
  }).join('');
  
  content.innerHTML = `
    <div class="p-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label>Date</label>
          <input type="date" id="log-date" value="${prefill.prefillDate || new Date().toISOString().split('T')[0]}">
        </div>
        <div>
          <label>Child / Learner</label>
          <select id="log-learner">
            <option value="">Whole family / not specific</option>
            ${learnerOptions}
          </select>
        </div>
      </div>
      
      <div class="mt-4">
        <label>What happened? (select one or more)</label>
        <div class="max-h-44 overflow-auto border border-[var(--border)] rounded-xl p-3 grid grid-cols-1 sm:grid-cols-2 gap-x-4 text-sm">
          ${actCheckboxes}
        </div>
        <div class="text-xs text-muted mt-1">Can’t find it? You can add a custom activity from the Skills view.</div>
      </div>
      
      <div class="mt-4">
        <label>Notes / What stood out?</label>
        <textarea id="log-notes" rows="3" placeholder="Maya asked really good questions about why the yeast bubbles...">${prefill.prefillNotes || ''}</textarea>
      </div>
      
      <div class="grid grid-cols-2 gap-4 mt-4">
        <div>
          <label>Joy / energy (1–5)</label>
          <select id="log-joy">
            <option value="5">5 — Light and connected</option>
            <option value="4" selected>4 — Good, engaged</option>
            <option value="3">3 — Steady</option>
            <option value="2">2 — A bit heavy</option>
            <option value="1">1 — Rough</option>
          </select>
        </div>
        <div>
          <label>Growth / mastery felt (1–5)</label>
          <select id="log-mastery">
            <option value="5">5 — Big leap</option>
            <option value="4">4 — Clear progress</option>
            <option value="3" selected>3 — Moving forward</option>
            <option value="2">2 — Repetition / practice</option>
            <option value="1">1 — Still building foundation</option>
          </select>
        </div>
      </div>
      
      <div class="flex gap-3 mt-6">
        <button onclick="saveLogFromModal(this)" class="btn btn-accent flex-1">Save log</button>
        <button onclick="closeModal()" class="btn btn-ghost flex-1">Cancel</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
}

function saveLogFromModal(btn) {
  const modal = btn.closest('.modal');
  
  const date = modal.querySelector('#log-date').value;
  const learnerId = modal.querySelector('#log-learner').value || null;
  const notes = modal.querySelector('#log-notes').value.trim();
  const joy = parseInt(modal.querySelector('#log-joy').value);
  const mastery = parseInt(modal.querySelector('#log-mastery').value);
  
  const activityIds = Array.from(modal.querySelectorAll('.log-act:checked')).map(cb => cb.value);
  
  if (!date || activityIds.length === 0) {
    alert('Please pick a date and at least one activity.');
    return;
  }
  
  const newLog = {
    id: 'log' + Date.now(),
    date,
    learnerId,
    activityIds,
    joy,
    mastery,
    notes,
    createdAt: new Date().toISOString()
  };
  
  state.logs.push(newLog);
  saveState();
  closeModal();
  render();
}

function editLog(logId, e) {
  e.stopImmediatePropagation();
  const log = state.logs.find(l => l.id === logId);
  if (!log) return;
  
  // For simplicity in v1, just delete + re-open with prefill
  if (confirm('Edit by replacing this entry? (current one will be removed)')) {
    deleteLog(logId, e, true);
    openLogModal({
      prefillDate: log.date,
      prefillLearnerId: log.learnerId,
      prefillActivityIds: log.activityIds,
      prefillNotes: log.notes
    });
  }
}

function deleteLog(logId, e, silent = false) {
  e.stopImmediatePropagation();
  if (!silent && !confirm('Delete this log entry?')) return;
  state.logs = state.logs.filter(l => l.id !== logId);
  saveState();
  if (!silent) render();
}

function renderLearners() {
  const container = document.createElement('div');
  container.className = 'space-y-4';
  
  const header = document.createElement('div');
  header.className = 'flex items-center justify-between';
  header.innerHTML = `
    <h2 class="text-2xl font-semibold">Learners</h2>
    <button onclick="addLearnerModal()" class="btn btn-primary btn-sm no-print">+ Add child / learner</button>
  `;
  container.appendChild(header);
  
  if (!state.learners.length) {
    const empty = document.createElement('div');
    empty.className = 'card p-6 text-center';
    empty.innerHTML = `<p class="text-muted">No learners yet. Add the first person you’re walking alongside.</p>`;
    container.appendChild(empty);
    return container;
  }
  
  const grid = document.createElement('div');
  grid.className = 'grid grid-cols-1 md:grid-cols-2 gap-4';
  
  state.learners.forEach(learner => {
    const logsFor = state.logs.filter(l => l.learnerId === learner.id);
    const avgJ = logsFor.length ? (logsFor.reduce((s,l)=>s+(l.joy||0),0)/logsFor.length).toFixed(1) : '—';
    
    const card = document.createElement('div');
    card.className = 'card p-5';
    card.innerHTML = `
      <div class="flex gap-4">
        <div class="w-11 h-11 rounded-2xl flex-shrink-0" style="background:${learner.color || '#5c6f5e'}"></div>
        <div class="flex-1 min-w-0">
          <div class="flex justify-between">
            <div>
              <div class="font-semibold text-lg">${learner.name}</div>
              <div class="text-xs text-muted">${learner.age ? learner.age + ' years' : ''}</div>
            </div>
            <div class="text-right text-xs">
              <div>${logsFor.length} logs</div>
              <div>Avg joy ${avgJ}</div>
            </div>
          </div>
          
          ${learner.interests && learner.interests.length ? `
            <div class="mt-2 flex flex-wrap gap-1">
              ${learner.interests.map(i => `<span class="badge">${i}</span>`).join('')}
            </div>` : ''}
          
          ${learner.notes ? `<div class="mt-3 text-sm text-muted whitespace-pre-line">${learner.notes}</div>` : ''}
          
          <div class="mt-4 flex gap-2 no-print">
            <button onclick="editLearner('${learner.id}')" class="btn btn-ghost btn-sm">Edit</button>
            <button onclick="deleteLearner('${learner.id}')" class="btn btn-ghost btn-sm text-red-600/70">Remove</button>
          </div>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
  
  container.appendChild(grid);
  
  const note = document.createElement('div');
  note.className = 'text-xs text-muted mt-2';
  note.textContent = 'These notes are only for you. They help the tool (and you) remember what matters for each child.';
  container.appendChild(note);
  
  return container;
}

function addLearnerModal() {
  const modal = createModal('Add a learner');
  const content = modal.querySelector('.modal-content');
  
  content.innerHTML = `
    <div class="p-6 space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label>Name or nickname</label>
          <input id="l-name" placeholder="Sam">
        </div>
        <div>
          <label>Age (approx)</label>
          <input id="l-age" type="number" placeholder="8">
        </div>
      </div>
      <div>
        <label>Interests / sparks (comma separated)</label>
        <input id="l-interests" placeholder="dinosaurs, baking, maps">
      </div>
      <div>
        <label>Notes that help you (or future you)</label>
        <textarea id="l-notes" rows="3" placeholder="Needs movement every 25 min. Loves graphic novels. Big feelings after transitions."></textarea>
      </div>
      <div class="flex gap-3 pt-2">
        <button onclick="saveNewLearner(this)" class="btn btn-primary flex-1">Add learner</button>
        <button onclick="closeModal()" class="btn btn-ghost flex-1">Cancel</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

function saveNewLearner(btn) {
  const modal = btn.closest('.modal');
  const name = modal.querySelector('#l-name').value.trim();
  if (!name) { alert('Name is required'); return; }
  
  const newL = {
    id: 'l' + Date.now(),
    name,
    age: parseInt(modal.querySelector('#l-age').value) || null,
    interests: (modal.querySelector('#l-interests').value || '').split(',').map(s => s.trim()).filter(Boolean),
    notes: modal.querySelector('#l-notes').value.trim(),
    color: ['#c17f59', '#5c6f5e', '#8b6f47', '#6b7f5e'][Math.floor(Math.random()*4)]
  };
  state.learners.push(newL);
  saveState();
  closeModal();
  render();
}

function editLearner(id) {
  const learner = state.learners.find(l => l.id === id);
  if (!learner) return;
  
  const modal = createModal('Edit learner');
  const c = modal.querySelector('.modal-content');
  
  c.innerHTML = `
    <div class="p-6 space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div><label>Name</label><input id="l-name" value="${learner.name}"></div>
        <div><label>Age</label><input id="l-age" type="number" value="${learner.age || ''}"></div>
      </div>
      <div><label>Interests</label><input id="l-interests" value="${(learner.interests||[]).join(', ')}"></div>
      <div><label>Notes</label><textarea id="l-notes" rows="4">${learner.notes || ''}</textarea></div>
      <div class="flex gap-3">
        <button onclick="updateLearner('${id}', this)" class="btn btn-primary flex-1">Save changes</button>
        <button onclick="closeModal()" class="btn btn-ghost flex-1">Cancel</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

function updateLearner(id, btn) {
  const modal = btn.closest('.modal');
  const l = state.learners.find(x => x.id === id);
  if (!l) return;
  
  l.name = modal.querySelector('#l-name').value.trim() || l.name;
  l.age = parseInt(modal.querySelector('#l-age').value) || null;
  l.interests = (modal.querySelector('#l-interests').value || '').split(',').map(s=>s.trim()).filter(Boolean);
  l.notes = modal.querySelector('#l-notes').value.trim();
  
  saveState();
  closeModal();
  render();
}

function deleteLearner(id) {
  if (!confirm('Remove this learner? Their logs will remain but will no longer be linked to a name.')) return;
  state.learners = state.learners.filter(l => l.id !== id);
  // We keep the logs — they just become "unassigned"
  saveState();
  render();
}

// --- Data management ---

function exportData() {
  const dataStr = JSON.stringify(state, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `rooted-backup-${new Date().toISOString().slice(0,10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function importData() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported = JSON.parse(ev.target.result);
        if (confirm('Replace current data with the imported backup? This cannot be undone.')) {
          state = { ...state, ...imported };
          saveState();
          render();
          alert('Data imported successfully. Welcome back.');
        }
      } catch (err) {
        alert('Could not read that file. Is it a valid rooted export?');
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

function clearAllData() {
  if (!confirm('This will permanently delete everything stored in this browser for rooted. Are you sure?')) return;
  if (!confirm('Last chance — really delete all local data?')) return;
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
}

// --- Helpers ---

function createModal(title) {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `
    <div class="modal-content">
      <div class="px-6 pt-5 pb-2 flex items-center justify-between border-b border-[var(--border)]">
        <h3 class="font-semibold">${title}</h3>
        <button onclick="closeModal()" class="text-2xl leading-none text-muted hover:text-text">&times;</button>
      </div>
    </div>
  `;
  modal.onclick = (e) => { if (e.target === modal) closeModal(); };
  return modal;
}

function closeModal() {
  const modals = document.querySelectorAll('.modal');
  modals.forEach(m => m.remove());
}

function quickLogModal() {
  openLogModal();
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    // Only register when served over http(s), not file://
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }
}

// Keyboard shortcuts
function setupKeyboard() {
  document.addEventListener('keydown', (e) => {
    if (e.metaKey && e.key === '/') {
      e.preventDefault();
      const view = state.currentView === 'log' ? 'dashboard' : 'log';
      setView(view);
    }
    if (e.key === '?' && document.activeElement.tagName === 'BODY') {
      e.preventDefault();
      alert('Shortcuts:\n\n⌘/ or Ctrl+/ : Toggle Log ↔ Dashboard\n? : This help\n\nEverything is saved automatically.');
    }
  });
}

// --- Boot ---

function init() {
  loadState();
  
  // Wire up top nav
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => setView(tab.dataset.view));
  });
  
  // Wire global buttons
  const exportBtn = document.getElementById('btn-export');
  if (exportBtn) exportBtn.onclick = exportData;
  
  const importBtn = document.getElementById('btn-import');
  if (importBtn) importBtn.onclick = importData;
  
  const clearBtn = document.getElementById('btn-clear');
  if (clearBtn) clearBtn.onclick = clearAllData;
  
  // Initial view
  const initial = document.querySelector('.nav-tab.active')?.dataset.view || 'dashboard';
  state.currentView = initial;
  
  render();
  registerServiceWorker();
  setupKeyboard();
  
  // Make some functions global for inline onclick ease
  window.setView = setView;
  window.exportData = exportData;
  window.importData = importData;
  window.addPlanItemModal = addPlanItemModal;
}

// Start the app
document.addEventListener('DOMContentLoaded', init);
