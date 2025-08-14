// TaskDash: localStorage-powered task management dashboard
// High-verbosity, readable code per guidelines

/* Data models
Project: { id, name, color, createdAt }
Task: { id, title, description, projectId, status: 'todo'|'inprogress'|'done', priority: 'low'|'medium'|'high', dueDateISO|null, createdAt, updatedAt, completedAt|null }
Goal: { id, title, projectId|null, target:number, progress:number }
Reminder: { id, taskId, dueDateISO, message }
*/

const STORAGE_KEY = 'taskdash_state_v1';

/** @typedef {import('./types').Project} Project */
/** @typedef {import('./types').Task} Task */
/** @typedef {import('./types').Goal} Goal */
/** @typedef {import('./types').Reminder} Reminder */

/**
 * @typedef {Object} AppState
 * @property {Project[]} projects
 * @property {Task[]} tasks
 * @property {Goal[]} goals
 * @property {Reminder[]} reminders
 * @property {{name:string, avatar:string}} user
 */

/** @type {AppState} */
let state = loadState() || seedState();

function loadState() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		return raw ? JSON.parse(raw) : null;
	} catch (e) {
		console.warn('Failed to load state', e);
		return null;
	}
}

function saveState() {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function seedState() {
	const now = new Date();
	const projects = [
		{ id: cuid(), name: 'Product launch', color: '#7c3aed', createdAt: now.toISOString() },
		{ id: cuid(), name: 'Team brainstorm', color: '#2563eb', createdAt: now.toISOString() },
		{ id: cuid(), name: 'Branding launch', color: '#06b6d4', createdAt: now.toISOString() },
	];
	const tasks = [
		mkTask('One-on-One Meeting', projects[0].id, 'inprogress', 'high', addDays(now, 0)),
		mkTask('Send a summary email to stakeholders', projects[0].id, 'todo', 'low', addDays(now, 3)),
		mkTask('Update project documentation', projects[1].id, 'inprogress', 'medium', addDays(now, 2)),
		mkTask('Design landing page hero', projects[2].id, 'todo', 'medium', addDays(now, 7)),
	];
	const goals = [
		{ id: cuid(), title: 'Check Emails and Messages', projectId: projects[0].id, target: 10, progress: 7 },
		{ id: cuid(), title: 'Prepare client update', projectId: projects[0].id, target: 5, progress: 1 },
	];
	const reminders = tasks.filter(t => t.dueDateISO).slice(0, 3).map(t => ({
		id: cuid(), taskId: t.id, dueDateISO: t.dueDateISO, message: `Reminder: ${t.title}`
	}));
	const user = { name: 'Courtney Henry', avatar: 'https://i.pravatar.cc/80?img=32' };
	const seeded = { projects, tasks, goals, reminders, user };
	localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
	return seeded;
}

function mkTask(title, projectId, status, priority, dueDate) {
	const now = new Date();
	return {
		id: cuid(),
		title,
		description: '',
		projectId,
		status,
		priority,
		dueDateISO: dueDate ? toISODate(dueDate) : null,
		createdAt: now.toISOString(),
		updatedAt: now.toISOString(),
		completedAt: null,
	};
}

// Utilities
function cuid() {
	// Small collision-resistant id
	return 'c' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
function addDays(date, days) {
	const d = new Date(date);
	d.setDate(d.getDate() + days);
	return d;
}
function toISODate(date) {
	const d = new Date(date);
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}
function fromISODate(iso) {
	if (!iso) return null;
	const [y, m, d] = iso.split('-').map(Number);
	return new Date(y, m - 1, d);
}
function isToday(iso) {
	if (!iso) return false;
	const d = fromISODate(iso);
	const now = new Date();
	return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}
function isOverdue(iso) {
	if (!iso) return false;
	const d = fromISODate(iso);
	const end = new Date();
	end.setHours(0,0,0,0);
	return d < end;
}
function formatDate(iso) {
	if (!iso) return 'No due date';
	const d = fromISODate(iso);
	return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// DOM helpers
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
function el(tag, className, innerHTML) {
	const e = document.createElement(tag);
	if (className) e.className = className;
	if (innerHTML !== undefined) e.innerHTML = innerHTML;
	return e;
}

// Cached DOM refs
const refs = {
	searchInput: $('#searchInput'),
	projectsList: $('#projectsList'),
	projectFilter: $('#projectFilter'),
	tasksBoard: $('#tasksBoard'),
	tasksCountBadge: $('#tasksCountBadge'),
	goalsList: $('#goalsList'),
	remindersList: $('#remindersList'),
	remindersCount: $('#remindersCount'),
	calendarMonthLabel: $('#calendarMonthLabel'),
	calendarGrid: $('#calendarGrid'),
	calendarDayTasks: $('#calendarDayTasks'),
	userName: $('#userName'),
	userNameInline: $('#userNameInline'),
	userAvatar: $('#userAvatar'),
	// Buttons
	btnAddTask: $('#btnAddTask'),
	btnAddTaskHeader: $('#btnAddTaskHeader'),
	btnAddProject: $('#btnAddProject'),
	btnQuickInProgress: $('#btnQuickInProgress'),
	btnQuickDueToday: $('#btnQuickDueToday'),
	btnQuickOverdue: $('#btnQuickOverdue'),
	btnPrevMonth: $('#btnPrevMonth'),
	btnNextMonth: $('#btnNextMonth'),
};

// Modal refs - Task
const taskModal = $('#taskModal');
const taskTitle = $('#taskTitle');
const taskDescription = $('#taskDescription');
const taskProject = $('#taskProject');
const taskStatus = $('#taskStatus');
const taskPriority = $('#taskPriority');
const taskDueDate = $('#taskDueDate');
const btnSaveTask = $('#btnSaveTask');
const btnCancelTask = $('#btnCancelTask');
const btnDeleteTask = $('#btnDeleteTask');
const btnCloseTaskModal = $('#btnCloseTaskModal');
const taskModalTitle = $('#taskModalTitle');

// Modal refs - Project
const projectModal = $('#projectModal');
const projectName = $('#projectName');
const projectColor = $('#projectColor');
const btnSaveProject = $('#btnSaveProject');
const btnCancelProject = $('#btnCancelProject');
const btnDeleteProject = $('#btnDeleteProject');
const btnCloseProjectModal = $('#btnCloseProjectModal');
const projectModalTitle = $('#projectModalTitle');

// Modal refs - Goal
const goalModal = $('#goalModal');
const goalTitle = $('#goalTitle');
const goalProject = $('#goalProject');
const goalTarget = $('#goalTarget');
const btnSaveGoal = $('#btnSaveGoal');
const btnCancelGoal = $('#btnCancelGoal');
const btnDeleteGoal = $('#btnDeleteGoal');
const btnCloseGoalModal = $('#btnCloseGoalModal');
const goalModalTitle = $('#goalModalTitle');

let ui = {
	currentTaskId: null,
	currentProjectId: null,
	currentGoalId: null,
	calendarCursor: new Date(),
	filter: {
		projectId: 'all',
		query: '',
		quick: null, // 'inprogress' | 'today' | 'overdue'
	},
};

// Rendering
function renderAll() {
	renderUser();
	renderProjects();
	renderProjectFilters();
	renderTasksBoard();
	renderGoals();
	renderReminders();
	renderCalendar();
}

function renderUser() {
	refs.userName.textContent = state.user.name;
	refs.userNameInline.textContent = state.user.name.split(' ')[0];
	refs.userAvatar.src = state.user.avatar;
}

function renderProjects() {
	refs.projectsList.innerHTML = '';
	state.projects.forEach(project => {
		const wrapper = el('div', 'flex items-center justify-between px-4 py-2 hover:bg-slate-50 rounded-lg');
		const left = el('div', 'flex items-center gap-3');
		const dot = el('span', 'h-2.5 w-2.5 rounded-full');
		dot.style.backgroundColor = project.color;
		const name = el('div', 'text-sm font-medium', project.name);
		left.append(dot, name);
		const actions = el('div', 'flex items-center gap-2');
		const count = state.tasks.filter(t => t.projectId === project.id && t.status !== 'done').length;
		actions.append(el('span', 'text-xs text-slate-500', `${count} open`));
		const editBtn = el('button', 'text-xs text-indigo-600 hover:underline', 'Edit');
		editBtn.addEventListener('click', () => openProjectModal(project.id));
		actions.append(editBtn);
		wrapper.append(left, actions);
		refs.projectsList.append(wrapper);
	});
}

function renderProjectFilters() {
	const select = refs.projectFilter;
	select.innerHTML = '<option value="all">All projects</option>' + state.projects.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
	// Also for modals
	taskProject.innerHTML = state.projects.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
	goalProject.innerHTML = '<option value="">Any project</option>' + state.projects.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
	if (ui.filter.projectId !== 'all') select.value = ui.filter.projectId;
}

function filterTasks(tasks) {
	let filtered = tasks;
	if (ui.filter.projectId !== 'all') {
		filtered = filtered.filter(t => t.projectId === ui.filter.projectId);
	}
	if (ui.filter.query) {
		const q = ui.filter.query.toLowerCase();
		filtered = filtered.filter(t => t.title.toLowerCase().includes(q) || (t.description||'').toLowerCase().includes(q));
	}
	if (ui.filter.quick === 'inprogress') {
		filtered = filtered.filter(t => t.status === 'inprogress');
	} else if (ui.filter.quick === 'today') {
		filtered = filtered.filter(t => isToday(t.dueDateISO));
	} else if (ui.filter.quick === 'overdue') {
		filtered = filtered.filter(t => isOverdue(t.dueDateISO) && t.status !== 'done');
	}
	return filtered;
}

function renderTasksBoard() {
	const columns = [
		{ key: 'todo', title: 'To do' },
		{ key: 'inprogress', title: 'In progress' },
		{ key: 'done', title: 'Done' },
	];
	refs.tasksBoard.innerHTML = '';
	const filtered = filterTasks(state.tasks);
	refs.tasksCountBadge.textContent = String(filtered.length);

	columns.forEach(col => {
		const colEl = el('div', 'rounded-lg border border-slate-200');
		colEl.dataset.status = col.key;
		const header = el('div', 'flex items-center justify-between px-3 py-2 border-b border-slate-200 bg-slate-50');
		header.append(el('div', 'text-sm font-medium', col.title));
		const list = el('div', 'p-3 space-y-2 min-h-[60px]');
		filtered.filter(t => t.status === col.key).sort(sortByDueDateThenPriority).forEach(task => list.append(renderTaskCard(task)));
		colEl.append(header, list);
		refs.tasksBoard.append(colEl);
	});
}

function sortByDueDateThenPriority(a, b) {
	const da = a.dueDateISO ? fromISODate(a.dueDateISO) : null;
	const db = b.dueDateISO ? fromISODate(b.dueDateISO) : null;
	if (da && db && da.getTime() !== db.getTime()) return da - db;
	if (!da && db) return 1;
	if (da && !db) return -1;
	const prio = { high: 0, medium: 1, low: 2 };
	return prio[a.priority] - prio[b.priority];
}

function renderTaskCard(task) {
	const wrapper = el('div', 'rounded-lg border border-slate-200 hover:border-indigo-300 hover:shadow-sm transition bg-white');
	const body = el('div', 'p-3');
	const header = el('div', 'flex items-start justify-between gap-3');
	const left = el('div', 'flex items-center gap-2');
	const project = state.projects.find(p => p.id === task.projectId);
	const dot = el('span', 'h-2.5 w-2.5 rounded-full');
	dot.style.backgroundColor = project?.color || '#64748b';
	const title = el('div', 'font-medium text-sm');
	title.textContent = task.title;
	left.append(dot, title);
	const right = el('div', 'flex items-center gap-2');
	const priorityBadge = el('span', `text-xs px-2 py-0.5 rounded-full ${
		task.priority === 'high' ? 'bg-rose-100 text-rose-700' : task.priority === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
	}`,
		task.priority.charAt(0).toUpperCase() + task.priority.slice(1));
	right.append(priorityBadge);
	header.append(left, right);
	const meta = el('div', 'mt-2 flex items-center justify-between text-xs text-slate-600');
	const due = el('div', '');
	if (task.dueDateISO) {
		const overdue = isOverdue(task.dueDateISO) && task.status !== 'done';
		due.innerHTML = `<span class="${overdue ? 'text-rose-600' : ''}">Due ${formatDate(task.dueDateISO)}</span>`;
	} else {
		due.textContent = 'No due date';
	}
	const actions = el('div', 'flex items-center gap-2');
	const markBtn = el('button', 'rounded border border-slate-300 px-2 py-1 hover:bg-slate-50', task.status === 'done' ? '↩︎' : '✓');
	markBtn.title = task.status === 'done' ? 'Mark as not done' : 'Mark as done';
	markBtn.addEventListener('click', () => toggleTaskDone(task.id));
	const editBtn = el('button', 'rounded border border-slate-300 px-2 py-1 hover:bg-slate-50', 'Edit');
	editBtn.addEventListener('click', () => openTaskModal(task.id));
	actions.append(markBtn, editBtn);
	meta.append(due, actions);
	body.append(header, meta);
	wrapper.append(body);
	return wrapper;
}

function renderGoals() {
	refs.goalsList.innerHTML = '';
	state.goals.forEach(goal => {
		const project = state.projects.find(p => p.id === goal.projectId);
		const container = el('div', 'border border-slate-200 rounded-lg p-4');
		const top = el('div', 'flex items-center justify-between');
		top.append(
			el('div', 'text-sm font-medium', goal.title),
			el('button', 'text-xs text-indigo-600 hover:underline', 'Edit')
		);
		top.lastChild.addEventListener('click', () => openGoalModal(goal.id));
		const sub = el('div', 'mt-2 text-xs text-slate-500');
		sub.textContent = project ? project.name : 'Any project';
		const bar = el('div', 'mt-3 h-2 rounded-full bg-slate-100');
		const inner = el('div', 'h-2 rounded-full bg-indigo-600');
		const pct = Math.max(0, Math.min(100, Math.round((goal.progress / goal.target) * 100)));
		inner.style.width = pct + '%';
		bar.append(inner);
		const label = el('div', 'mt-1 text-xs text-slate-600', `${goal.progress} / ${goal.target}`);
		container.append(top, sub, bar, label);
		refs.goalsList.append(container);
	});
}

function renderReminders() {
	refs.remindersList.innerHTML = '';
	const sorted = [...state.reminders].sort((a,b) => new Date(a.dueDateISO) - new Date(b.dueDateISO));
	refs.remindersCount.textContent = `${sorted.length}`;
	sorted.forEach(rem => {
		const task = state.tasks.find(t => t.id === rem.taskId);
		const row = el('div', 'flex items-center justify-between rounded-lg border border-slate-200 p-3');
		const left = el('div', '');
		left.innerHTML = `<div class="text-sm font-medium">${rem.message}</div><div class="text-xs text-slate-500">${task ? task.title : '—'} • ${formatDate(rem.dueDateISO)}</div>`;
		const del = el('button', 'text-xs text-rose-600 hover:underline', 'Dismiss');
		del.addEventListener('click', () => deleteReminder(rem.id));
		row.append(left, del);
		refs.remindersList.append(row);
	});
}

function renderCalendar() {
	const cursor = new Date(ui.calendarCursor);
	cursor.setDate(1);
	const month = cursor.toLocaleString(undefined, { month: 'long', year: 'numeric' });
	refs.calendarMonthLabel.textContent = month;
	const startDay = cursor.getDay();
	const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
	refs.calendarGrid.innerHTML = '';
	['Su','Mo','Tu','We','Th','Fr','Sa'].forEach(d => refs.calendarGrid.append(el('div', 'text-slate-500', d)));
	for (let i = 0; i < startDay; i++) refs.calendarGrid.append(el('div', '')); // blanks
	for (let d = 1; d <= daysInMonth; d++) {
		const date = new Date(cursor.getFullYear(), cursor.getMonth(), d);
		const iso = toISODate(date);
		const box = el('button', 'aspect-square rounded-lg border border-slate-200 text-sm hover:bg-slate-50 flex flex-col items-center justify-center gap-1');
		const isTodayFlag = isToday(iso);
		if (isTodayFlag) box.classList.add('border-indigo-300');
		const dayNum = el('div', `text-xs ${isTodayFlag ? 'font-semibold text-indigo-700' : 'text-slate-700'}`, String(d));
		const dueCount = state.tasks.filter(t => t.dueDateISO === iso).length;
		const dot = el('div', `h-1.5 w-1.5 rounded-full ${dueCount ? 'bg-indigo-600' : 'bg-transparent'}`);
		box.append(dayNum, dot);
		box.addEventListener('click', () => showCalendarDay(iso));
		refs.calendarGrid.append(box);
	}
	showCalendarDay(toISODate(new Date()));
}

function showCalendarDay(iso) {
	const tasks = state.tasks.filter(t => t.dueDateISO === iso);
	refs.calendarDayTasks.innerHTML = '';
	if (!tasks.length) {
		refs.calendarDayTasks.append(el('div', 'text-sm text-slate-500', 'No tasks due on this day.'));
		return;
	}
	tasks.sort(sortByDueDateThenPriority).forEach(t => refs.calendarDayTasks.append(renderTaskCard(t)));
}

// CRUD operations
function createTask(data) {
	const task = mkTask(data.title, data.projectId, data.status, data.priority, data.dueDateISO ? fromISODate(data.dueDateISO) : null);
	task.description = data.description || '';
	state.tasks.push(task);
	saveState();
	renderAll();
	return task;
}
function updateTask(id, updates) {
	const t = state.tasks.find(x => x.id === id);
	if (!t) return;
	Object.assign(t, updates, { updatedAt: new Date().toISOString() });
	if (t.status === 'done' && !t.completedAt) t.completedAt = new Date().toISOString();
	if (t.status !== 'done') t.completedAt = null;
	saveState();
	renderAll();
}
function deleteTask(id) {
	state.tasks = state.tasks.filter(t => t.id !== id);
	state.reminders = state.reminders.filter(r => r.taskId !== id);
	saveState();
	renderAll();
}
function toggleTaskDone(id) {
	const t = state.tasks.find(x => x.id === id);
	if (!t) return;
	t.status = t.status === 'done' ? 'todo' : 'done';
	if (t.status === 'done') t.completedAt = new Date().toISOString(); else t.completedAt = null;
	saveState();
	renderAll();
}

function createProject(data) {
	const project = { id: cuid(), name: data.name, color: data.color || '#6366f1', createdAt: new Date().toISOString() };
	state.projects.push(project);
	saveState();
	renderAll();
	return project;
}
function updateProject(id, updates) {
	const p = state.projects.find(x => x.id === id);
	if (!p) return;
	Object.assign(p, updates);
	saveState();
	renderAll();
}
function deleteProject(id) {
	// Move tasks to no project by deleting them (or could keep unattached). We'll delete tasks for simplicity.
	state.tasks = state.tasks.filter(t => t.projectId !== id);
	state.goals = state.goals.filter(g => g.projectId !== id);
	state.projects = state.projects.filter(p => p.id !== id);
	saveState();
	renderAll();
}

function createGoal(data) {
	const goal = { id: cuid(), title: data.title, projectId: data.projectId || null, target: Number(data.target) || 5, progress: 0 };
	state.goals.push(goal);
	saveState();
	renderAll();
	return goal;
}
function updateGoal(id, updates) {
	const g = state.goals.find(x => x.id === id);
	if (!g) return;
	Object.assign(g, { ...updates, target: updates.target ? Number(updates.target) : g.target });
	saveState();
	renderAll();
}
function deleteGoal(id) {
	state.goals = state.goals.filter(g => g.id !== id);
	saveState();
	renderAll();
}

function deleteReminder(id) {
	state.reminders = state.reminders.filter(r => r.id !== id);
	saveState();
	renderAll();
}

// Modal open/close helpers
function openTaskModal(id = null) {
	ui.currentTaskId = id;
	taskModalTitle.textContent = id ? 'Edit Task' : 'New Task';
	btnDeleteTask.classList.toggle('hidden', !id);
	if (id) {
		const t = state.tasks.find(x => x.id === id);
		if (!t) return;
		taskTitle.value = t.title;
		taskDescription.value = t.description || '';
		taskProject.value = t.projectId;
		taskStatus.value = t.status;
		taskPriority.value = t.priority;
		taskDueDate.value = t.dueDateISO || '';
	} else {
		taskTitle.value = '';
		taskDescription.value = '';
		taskProject.value = state.projects[0]?.id || '';
		taskStatus.value = 'todo';
		taskPriority.value = 'medium';
		taskDueDate.value = '';
	}
	showModal(taskModal, true);
	setTimeout(() => taskTitle.focus(), 0);
}
function openProjectModal(id = null) {
	ui.currentProjectId = id;
	projectModalTitle.textContent = id ? 'Edit Project' : 'New Project';
	btnDeleteProject.classList.toggle('hidden', !id);
	if (id) {
		const p = state.projects.find(x => x.id === id);
		projectName.value = p?.name || '';
		projectColor.value = p?.color || '#6366f1';
	} else {
		projectName.value = '';
		projectColor.value = '#6366f1';
	}
	showModal(projectModal, true);
	setTimeout(() => projectName.focus(), 0);
}
function openGoalModal(id = null) {
	ui.currentGoalId = id;
	goalModalTitle.textContent = id ? 'Edit Goal' : 'New Goal';
	btnDeleteGoal.classList.toggle('hidden', !id);
	if (id) {
		const g = state.goals.find(x => x.id === id);
		goalTitle.value = g?.title || '';
		goalProject.value = g?.projectId || '';
		goalTarget.value = String(g?.target || 5);
	} else {
		goalTitle.value = '';
		goalProject.value = '';
		goalTarget.value = '5';
	}
	showModal(goalModal, true);
	setTimeout(() => goalTitle.focus(), 0);
}

function showModal(node, open) {
	node.classList.toggle('hidden', !open);
	node.classList.toggle('flex', open);
}

// Event wiring
refs.btnAddTask.addEventListener('click', () => openTaskModal());
refs.btnAddTaskHeader.addEventListener('click', () => openTaskModal());
refs.btnAddProject.addEventListener('click', () => openProjectModal());

btnCancelTask.addEventListener('click', () => showModal(taskModal, false));
btnCloseTaskModal.addEventListener('click', () => showModal(taskModal, false));
btnSaveTask.addEventListener('click', () => {
	const data = {
		title: taskTitle.value.trim(),
		description: taskDescription.value.trim(),
		projectId: taskProject.value,
		status: taskStatus.value,
		priority: taskPriority.value,
		dueDateISO: taskDueDate.value || null,
	};
	if (!data.title) {
		alert('Please provide a task title.');
		return;
	}
	if (ui.currentTaskId) updateTask(ui.currentTaskId, data); else createTask(data);
	showModal(taskModal, false);
});
btnDeleteTask.addEventListener('click', () => {
	if (!ui.currentTaskId) return;
	if (confirm('Delete this task?')) { deleteTask(ui.currentTaskId); showModal(taskModal, false); }
});

btnCancelProject.addEventListener('click', () => showModal(projectModal, false));
btnCloseProjectModal.addEventListener('click', () => showModal(projectModal, false));
btnSaveProject.addEventListener('click', () => {
	const data = { name: projectName.value.trim(), color: projectColor.value };
	if (!data.name) { alert('Project name required'); return; }
	if (ui.currentProjectId) updateProject(ui.currentProjectId, data); else createProject(data);
	showModal(projectModal, false);
});
btnDeleteProject.addEventListener('click', () => {
	if (!ui.currentProjectId) return;
	if (confirm('Delete this project and related items?')) { deleteProject(ui.currentProjectId); showModal(projectModal, false); }
});

btnCancelGoal.addEventListener('click', () => showModal(goalModal, false));
btnCloseGoalModal.addEventListener('click', () => showModal(goalModal, false));
btnSaveGoal.addEventListener('click', () => {
	const data = { title: goalTitle.value.trim(), projectId: goalProject.value || null, target: Number(goalTarget.value || '5') };
	if (!data.title) { alert('Goal title required'); return; }
	if (ui.currentGoalId) updateGoal(ui.currentGoalId, data); else createGoal(data);
	showModal(goalModal, false);
});
btnDeleteGoal.addEventListener('click', () => {
	if (!ui.currentGoalId) return;
	if (confirm('Delete this goal?')) { deleteGoal(ui.currentGoalId); showModal(goalModal, false); }
});

refs.searchInput.addEventListener('input', e => { ui.filter.query = e.target.value; renderTasksBoard(); });
refs.projectFilter.addEventListener('change', e => { ui.filter.projectId = e.target.value; renderTasksBoard(); });

refs.btnQuickInProgress.addEventListener('click', () => { ui.filter.quick = 'inprogress'; renderTasksBoard(); });
refs.btnQuickDueToday.addEventListener('click', () => { ui.filter.quick = 'today'; renderTasksBoard(); });
refs.btnQuickOverdue.addEventListener('click', () => { ui.filter.quick = 'overdue'; renderTasksBoard(); });

refs.btnPrevMonth.addEventListener('click', () => { ui.calendarCursor.setMonth(ui.calendarCursor.getMonth() - 1); renderCalendar(); });
refs.btnNextMonth.addEventListener('click', () => { ui.calendarCursor.setMonth(ui.calendarCursor.getMonth() + 1); renderCalendar(); });

// Keyboard shortcuts
window.addEventListener('keydown', e => {
	if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); refs.searchInput.focus(); }
	if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') { e.preventDefault(); openTaskModal(); }
});

// Initial render
renderAll();