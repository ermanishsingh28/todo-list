// Basic Todo with date/time, persistence and notifications
const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const todoDateTime = document.getElementById('todo-datetime');
const todoList = document.getElementById('todo-list');
const statusDiv = document.getElementById('status');

let tasks = JSON.parse(localStorage.getItem('tasks') || '[]');

document.addEventListener('DOMContentLoaded', () => {
  requestNotificationPermission();
  renderTasks();
  // run immediate check and then every minute
  checkDueTasks();
  setInterval(checkDueTasks, 60_000);
});

// Form submit
todoForm.addEventListener('submit', function (e) {
  e.preventDefault();
  addTask();
});

function addTask() {
  const text = todoInput.value.trim();
  const datetime = todoDateTime.value || null; // ISO local string

  if (!text) {
    alert('Please enter a task!');
    return;
  }

  const task = {
    id: Date.now(),
    text,
    datetime,
    completed: false,
    notified: false
  };

  tasks.push(task);
  saveAndRender();

  todoForm.reset();
  statusMessage('Task added');
}

function saveAndRender() {
  localStorage.setItem('tasks', JSON.stringify(tasks));
  renderTasks();
}

function renderTasks() {
  todoList.innerHTML = '';
  if (tasks.length === 0) {
    const el = document.createElement('li');
    el.textContent = 'No tasks yet';
    todoList.appendChild(el);
    return;
  }

  tasks.slice().reverse().forEach(task => {
    const li = document.createElement('li');
    li.className = 'task-item';

    const left = document.createElement('div');
    left.className = 'task-left';

    const textEl = document.createElement('div');
    textEl.className = 'task-text';
    textEl.textContent = task.text;
    if (task.completed) textEl.classList.add('completed');

    left.appendChild(textEl);

    if (task.datetime) {
      const timeEl = document.createElement('div');
      timeEl.className = 'task-time';
      timeEl.textContent = formatLocalDatetime(task.datetime);
      left.appendChild(timeEl);
    }

    const right = document.createElement('div');
    right.className = 'task-actions';

    const completeBtn = document.createElement('button');
    completeBtn.textContent = task.completed ? 'Undo' : 'Done';
    completeBtn.className = 'complete-btn action-btn';
    completeBtn.addEventListener('click', () => toggleComplete(task.id));

    const calLink = document.createElement('a');
    calLink.href = createCalendarLink(task);
    calLink.target = '_blank';
    calLink.textContent = 'Add to calendar';
    calLink.className = 'cal-link';

    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Delete';
    deleteBtn.className = 'delete-btn action-btn';
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    right.appendChild(completeBtn);
    right.appendChild(calLink);
    right.appendChild(deleteBtn);

    li.appendChild(left);
    li.appendChild(right);

    todoList.appendChild(li);
  });
}

function toggleComplete(id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  t.completed = !t.completed;
  saveAndRender();
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveAndRender();
  statusMessage('Task deleted');
}

function checkDueTasks() {
  const now = new Date();
  let found = false;
  tasks.forEach(task => {
    if (task.datetime && !task.notified) {
      const when = new Date(task.datetime);
      if (when <= now) {
        found = true;
        notifyTask(task);
        task.notified = true;
      }
    }
  });
  if (found) saveAndRender();
}

function notifyTask(task) {
  const message = `${task.text}${task.datetime ? ' at ' + formatLocalDatetime(task.datetime) : ''}`;

  // Notifications
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('Todo Reminder', { body: message });
  } else {
    alert('Reminder: ' + message);
  }

  // Vibrate on mobile if available
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);

  // Short beep using WebAudio
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = 880;
    const g = ctx.createGain();
    g.gain.value = 0.05; // soft
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    setTimeout(() => o.stop(), 200);
  } catch (e) {
    // ignore audio errors
  }

  statusMessage('Reminder: ' + task.text);
}

function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission !== 'granted') {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') statusMessage('Notifications enabled');
    });
  }
}

function formatLocalDatetime(iso) {
  const d = new Date(iso);
  return d.toLocaleString();
}

function createCalendarLink(task) {
  const text = encodeURIComponent(task.text);
  let dates = '';
  if (task.datetime) {
    const d = new Date(task.datetime);
    const start = toCalendarStamp(d);
    const end = toCalendarStamp(new Date(d.getTime() + 30 * 60 * 1000)); // default 30 min
    dates = `&dates=${start}/${end}`;
  }
  return `https://www.google.com/calendar/render?action=TEMPLATE&text=${text}${dates}`;
}

function toCalendarStamp(d) {
  return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

function statusMessage(msg) {
  if (!statusDiv) return;
  statusDiv.textContent = msg;
  setTimeout(() => { if (statusDiv.textContent === msg) statusDiv.textContent = ''; }, 4000);
}
