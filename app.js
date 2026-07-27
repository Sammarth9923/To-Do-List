/**
 * TaskFlow Pro — Application Core Logic
 * Handles Task State, LocalStorage Persistence, Filters, UI Interactions, 
 * Confetti Canvas Physics, and Audio Synthesis.
 */

// --- Default Sample Seed Tasks for first time visitors ---
const INITIAL_SEED_TASKS = [
  {
    id: 'task-seed-1',
    title: '🚀 Complete TaskFlow App Architecture Design',
    description: 'Structure modular ES6 classes, implement glassmorphism design system, and test local storage persistence.',
    category: 'Work',
    priority: 'Urgent',
    dueDate: new Date(Date.now() + 86400000).toISOString().slice(0, 16), // Tomorrow
    completed: false,
    subtasks: [
      { id: 'st-1', text: 'Set up HTML5 semantic layout', completed: true },
      { id: 'st-2', text: 'Design CSS custom properties & themes', completed: true },
      { id: 'st-3', text: 'Implement Confetti engine and Web Audio feedback', completed: false }
    ],
    createdAt: new Date().toISOString()
  },
  {
    id: 'task-seed-2',
    title: '💧 Daily Wellness & 30-min Evening Jog',
    description: 'Stay hydrated and complete 5km run in the park for active recovery.',
    category: 'Health',
    priority: 'Medium',
    dueDate: new Date().toISOString().slice(0, 16), // Today
    completed: false,
    subtasks: [
      { id: 'st-4', text: 'Drink 2.5L water', completed: true },
      { id: 'st-5', text: 'Warm up stretches', completed: false }
    ],
    createdAt: new Date(Date.now() - 3600000).toISOString()
  },
  {
    id: 'task-seed-3',
    title: '🛒 Weekly Organic Grocery Shopping',
    description: 'Pick up fresh avocados, Greek yogurt, almond milk, and sourdough bread.',
    category: 'Shopping',
    priority: 'Low',
    dueDate: new Date(Date.now() + 172800000).toISOString().slice(0, 16),
    completed: true,
    subtasks: [],
    createdAt: new Date(Date.now() - 7200000).toISOString()
  }
];

// --- Audio Controller (Web Audio API Synthesizer) ---
class SoundSynth {
  constructor() {
    this.enabled = true;
    this.audioCtx = null;
  }

  initContext() {
    if (!this.audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.audioCtx = new AudioContext();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  playCompletionChime() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.audioCtx) return;

    const now = this.audioCtx.currentTime;
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.exponentialRampToValueAtTime(1046.50, now + 0.15); // C6

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    osc.start(now);
    osc.stop(now + 0.35);
  }

  playPop() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.audioCtx) return;

    const now = this.audioCtx.currentTime;
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.05);

    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    osc.start(now);
    osc.stop(now + 0.08);
  }
}

// --- Particle Confetti Physics Engine ---
class ConfettiEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.animId = null;
    this.resize();

    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  fire(originX, originY) {
    const colors = ['#00f0ff', '#a855f7', '#10b981', '#f97316', '#ff3b5c', '#ffea00'];
    const count = 50;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8 + 3;
      this.particles.push({
        x: originX || window.innerWidth / 2,
        y: originY || window.innerHeight / 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        radius: Math.random() * 4 + 2,
        alpha: 1,
        decay: Math.random() * 0.02 + 0.015,
        gravity: 0.25
      });
    }

    if (!this.animId) {
      this.loop();
    }
  }

  loop() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      this.ctx.save();
      this.ctx.globalAlpha = p.alpha;
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    }

    if (this.particles.length > 0) {
      this.animId = requestAnimationFrame(() => this.loop());
    } else {
      this.animId = null;
    }
  }
}

// --- Task State Manager ---
class TaskManager {
  constructor() {
    this.tasks = [];
    this.loadFromStorage();
  }

  loadFromStorage() {
    const data = localStorage.getItem('taskflow_tasks');
    if (data) {
      try {
        this.tasks = JSON.parse(data);
      } catch (e) {
        console.error('Failed to parse task storage', e);
        this.tasks = INITIAL_SEED_TASKS;
      }
    } else {
      this.tasks = INITIAL_SEED_TASKS;
      this.saveToStorage();
    }
  }

  saveToStorage() {
    localStorage.setItem('taskflow_tasks', JSON.stringify(this.tasks));
  }

  addTask(taskData) {
    const newTask = {
      id: 'task-' + Date.now(),
      title: taskData.title.trim(),
      description: taskData.description.trim(),
      category: taskData.category || 'General',
      priority: taskData.priority || 'Medium',
      dueDate: taskData.dueDate || '',
      completed: false,
      subtasks: taskData.subtasks || [],
      createdAt: new Date().toISOString()
    };
    this.tasks.unshift(newTask);
    this.saveToStorage();
    return newTask;
  }

  updateTask(id, updatedData) {
    const index = this.tasks.findIndex(t => t.id === id);
    if (index !== -1) {
      this.tasks[index] = {
        ...this.tasks[index],
        title: updatedData.title.trim(),
        description: updatedData.description.trim(),
        category: updatedData.category,
        priority: updatedData.priority,
        dueDate: updatedData.dueDate,
        subtasks: updatedData.subtasks,
        updatedAt: new Date().toISOString()
      };
      this.saveToStorage();
      return this.tasks[index];
    }
    return null;
  }

  toggleTaskCompletion(id) {
    const task = this.tasks.find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
      // Mark all subtasks done if main task completed
      if (task.completed && task.subtasks.length > 0) {
        task.subtasks.forEach(st => st.completed = true);
      }
      this.saveToStorage();
      return task;
    }
    return null;
  }

  toggleSubtaskCompletion(taskId, subtaskId) {
    const task = this.tasks.find(t => t.id === taskId);
    if (task) {
      const st = task.subtasks.find(s => s.id === subtaskId);
      if (st) {
        st.completed = !st.completed;
        // Check if all subtasks are done
        const allDone = task.subtasks.length > 0 && task.subtasks.every(s => s.completed);
        if (allDone && !task.completed) {
          task.completed = true;
        } else if (!allDone && task.completed) {
          task.completed = false;
        }
        this.saveToStorage();
      }
      return task;
    }
    return null;
  }

  deleteTask(id) {
    this.tasks = this.tasks.filter(t => t.id !== id);
    this.saveToStorage();
  }

  getFilteredTasks(viewFilter = 'all', categoryFilter = 'all', searchQuery = '', priorityFilter = 'all', sortBy = 'createdAt') {
    let result = [...this.tasks];

    // Search Query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(t => 
        t.title.toLowerCase().includes(q) || 
        t.description.toLowerCase().includes(q) ||
        t.subtasks.some(st => st.text.toLowerCase().includes(q))
      );
    }

    // Nav View Filter
    const todayStr = new Date().toISOString().slice(0, 10);
    if (viewFilter === 'today') {
      result = result.filter(t => t.dueDate && t.dueDate.startsWith(todayStr));
    } else if (viewFilter === 'urgent') {
      result = result.filter(t => t.priority === 'Urgent');
    } else if (viewFilter === 'completed') {
      result = result.filter(t => t.completed);
    }

    // Category Filter
    if (categoryFilter !== 'all') {
      result = result.filter(t => t.category === categoryFilter);
    }

    // Priority Dropdown Filter
    if (priorityFilter !== 'all') {
      result = result.filter(t => t.priority === priorityFilter);
    }

    // Sorting Logic
    const priorityWeight = { 'Urgent': 4, 'High': 3, 'Medium': 2, 'Low': 1 };
    result.sort((a, b) => {
      if (sortBy === 'priority') {
        return priorityWeight[b.priority] - priorityWeight[a.priority];
      } else if (sortBy === 'dueDate') {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      } else if (sortBy === 'alphabetical') {
        return a.title.localeCompare(b.title);
      } else {
        // createdAt (default)
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
    });

    return result;
  }

  getStats() {
    const total = this.tasks.length;
    const completed = this.tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    const todayStr = new Date().toISOString().slice(0, 10);
    const todayCount = this.tasks.filter(t => t.dueDate && t.dueDate.startsWith(todayStr)).length;
    const urgentCount = this.tasks.filter(t => t.priority === 'Urgent' && !t.completed).length;

    return { total, completed, pending, percent, todayCount, urgentCount };
  }
}

// --- Main UI Controller ---
class UIController {
  constructor(taskManager, confetti, sound) {
    this.tm = taskManager;
    this.confetti = confetti;
    this.sound = sound;

    this.currentViewFilter = 'all';
    this.currentCategoryFilter = 'all';
    this.currentSearchQuery = '';
    this.currentPriorityFilter = 'all';
    this.currentSortBy = 'createdAt';

    this.draftSubtasks = [];

    this.initDOM();
    this.bindEvents();
    this.render();
  }

  initDOM() {
    this.elements = {
      taskList: document.getElementById('task-list-container'),
      emptyState: document.getElementById('empty-state'),
      emptyMsg: document.getElementById('empty-state-msg'),
      emptyAddBtn: document.getElementById('empty-add-btn'),
      searchInput: document.getElementById('search-input'),
      clearSearchBtn: document.getElementById('clear-search-btn'),
      createTaskBtn: document.getElementById('create-task-btn'),
      sortSelect: document.getElementById('sort-select'),
      priorityFilterSelect: document.getElementById('priority-filter'),
      currentViewTitle: document.getElementById('current-view-title'),
      visibleTaskCount: document.getElementById('visible-task-count'),
      
      // Stats DOM
      statPercent: document.getElementById('stat-percent'),
      statCompleted: document.getElementById('stat-completed'),
      statPending: document.getElementById('stat-pending'),
      progressRingFill: document.getElementById('progress-ring-fill'),
      countAll: document.getElementById('count-all'),
      countToday: document.getElementById('count-today'),
      countUrgent: document.getElementById('count-urgent'),
      countCompleted: document.getElementById('count-completed'),

      // Task Modal
      taskModal: document.getElementById('task-modal'),
      modalTitle: document.getElementById('modal-title'),
      taskForm: document.getElementById('task-form'),
      taskIdInput: document.getElementById('task-id'),
      taskTitleInput: document.getElementById('task-title-input'),
      taskDescInput: document.getElementById('task-desc-input'),
      taskCategorySelect: document.getElementById('task-category-select'),
      taskPrioritySelect: document.getElementById('task-priority-select'),
      taskDueDateInput: document.getElementById('task-duedate-input'),
      newSubtaskInput: document.getElementById('new-subtask-text'),
      addSubtaskBtn: document.getElementById('add-subtask-btn'),
      subtaskListBuilder: document.getElementById('subtask-list-builder'),
      closeTaskModalBtn: document.getElementById('close-task-modal'),
      cancelTaskBtn: document.getElementById('cancel-task-btn'),
      subtaskCountBadge: document.getElementById('subtask-count-badge'),

      // Theme & Actions
      themeToggleBtn: document.getElementById('theme-toggle-btn'),
      shortcutsBtn: document.getElementById('shortcuts-btn'),
      shortcutsModal: document.getElementById('shortcuts-modal'),
      closeShortcutsBtn: document.getElementById('close-shortcuts-modal'),
      exportBtn: document.getElementById('export-btn'),
      importBtn: document.getElementById('import-btn'),
      importFileInput: document.getElementById('import-file-input'),
      soundToggleBtn: document.getElementById('sound-toggle-btn'),
      toastContainer: document.getElementById('toast-container')
    };
  }

  bindEvents() {
    // Navigation items
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        this.currentViewFilter = item.dataset.filter;
        
        const titles = { all: 'All Tasks', today: 'Due Today', urgent: 'Urgent Tasks', completed: 'Completed Tasks' };
        this.elements.currentViewTitle.textContent = titles[this.currentViewFilter] || 'Tasks';
        this.render();
      });
    });

    // Category pills
    document.querySelectorAll('.cat-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this.currentCategoryFilter = pill.dataset.category;
        this.render();
      });
    });

    // Search Input
    this.elements.searchInput.addEventListener('input', (e) => {
      this.currentSearchQuery = e.target.value;
      this.elements.clearSearchBtn.style.display = this.currentSearchQuery ? 'block' : 'none';
      this.render();
    });

    this.elements.clearSearchBtn.addEventListener('click', () => {
      this.elements.searchInput.value = '';
      this.currentSearchQuery = '';
      this.elements.clearSearchBtn.style.display = 'none';
      this.render();
    });

    // Filters & Sorting Dropdowns
    this.elements.sortSelect.addEventListener('change', (e) => {
      this.currentSortBy = e.target.value;
      this.render();
    });

    this.elements.priorityFilterSelect.addEventListener('change', (e) => {
      this.currentPriorityFilter = e.target.value;
      this.render();
    });

    // Create Task Modal open
    this.elements.createTaskBtn.addEventListener('click', () => this.openTaskModal());
    this.elements.emptyAddBtn.addEventListener('click', () => this.openTaskModal());
    this.elements.closeTaskModalBtn.addEventListener('click', () => this.closeTaskModal());
    this.elements.cancelTaskBtn.addEventListener('click', () => this.closeTaskModal());

    // Subtask Builder in Modal
    this.elements.addSubtaskBtn.addEventListener('click', () => this.addDraftSubtask());
    this.elements.newSubtaskInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.addDraftSubtask();
      }
    });

    // Save Task Form Submission
    this.elements.taskForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveTaskForm();
    });

    // Theme Switcher
    this.elements.themeToggleBtn.addEventListener('click', () => {
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const newTheme = currentTheme === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', newTheme);
      this.showToast(`Switched to ${newTheme} theme`);
    });

    // Accent Picker
    document.querySelectorAll('.color-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
        dot.classList.add('active');
        const accent = dot.dataset.accent;
        document.documentElement.setAttribute('data-accent', accent);
        this.showToast(`Accent color updated`);
      });
    });

    // Sound Toggle
    this.elements.soundToggleBtn.addEventListener('click', () => {
      this.sound.enabled = !this.sound.enabled;
      const soundOn = this.elements.soundToggleBtn.querySelector('.sound-on');
      const soundOff = this.elements.soundToggleBtn.querySelector('.sound-off');
      soundOn.style.display = this.sound.enabled ? 'block' : 'none';
      soundOff.style.display = this.sound.enabled ? 'none' : 'block';
      this.showToast(this.sound.enabled ? 'Sound effects enabled' : 'Sound effects muted');
    });

    // Export & Import
    this.elements.exportBtn.addEventListener('click', () => this.exportTasksJSON());
    this.elements.importBtn.addEventListener('click', () => this.elements.importFileInput.click());
    this.elements.importFileInput.addEventListener('change', (e) => this.importTasksJSON(e));

    // Shortcuts Modal
    this.elements.shortcutsBtn.addEventListener('click', () => this.elements.shortcutsModal.style.display = 'flex');
    this.elements.closeShortcutsBtn.addEventListener('click', () => this.elements.shortcutsModal.style.display = 'none');

    // Keyboard Shortcuts Global
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        if (e.key === 'Escape') {
          this.closeTaskModal();
          this.elements.shortcutsModal.style.display = 'none';
        }
        return;
      }

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        this.openTaskModal();
      } else if (e.key === '/' || e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        this.elements.searchInput.focus();
      } else if (e.key === '?') {
        e.preventDefault();
        this.elements.shortcutsModal.style.display = 'flex';
      } else if (e.key === 'Escape') {
        this.closeTaskModal();
        this.elements.shortcutsModal.style.display = 'none';
      }
    });

    // Close modals when clicking backdrop
    [this.elements.taskModal, this.elements.shortcutsModal].forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.style.display = 'none';
        }
      });
    });
  }

  // Subtask Builder Logic inside Task Modal
  addDraftSubtask() {
    const text = this.elements.newSubtaskInput.value.trim();
    if (!text) return;

    this.draftSubtasks.push({
      id: 'st-' + Date.now(),
      text,
      completed: false
    });

    this.elements.newSubtaskInput.value = '';
    this.renderSubtaskBuilder();
    this.sound.playPop();
  }

  removeDraftSubtask(index) {
    this.draftSubtasks.splice(index, 1);
    this.renderSubtaskBuilder();
  }

  renderSubtaskBuilder() {
    this.elements.subtaskListBuilder.innerHTML = '';
    this.draftSubtasks.forEach((st, idx) => {
      const li = document.createElement('li');
      li.className = 'builder-subtask-item';
      li.innerHTML = `
        <span>${this.escapeHTML(st.text)}</span>
        <button type="button" title="Remove step">&times;</button>
      `;
      li.querySelector('button').addEventListener('click', () => this.removeDraftSubtask(idx));
      this.elements.subtaskListBuilder.appendChild(li);
    });
    this.elements.subtaskCountBadge.textContent = `${this.draftSubtasks.length} items`;
  }

  // Open Task Modal for Create or Edit
  openTaskModal(task = null) {
    this.elements.taskForm.reset();
    if (task) {
      this.elements.modalTitle.textContent = 'Edit Task';
      this.elements.taskIdInput.value = task.id;
      this.elements.taskTitleInput.value = task.title;
      this.elements.taskDescInput.value = task.description;
      this.elements.taskCategorySelect.value = task.category;
      this.elements.taskPrioritySelect.value = task.priority;
      this.elements.taskDueDateInput.value = task.dueDate || '';
      this.draftSubtasks = task.subtasks ? [...task.subtasks] : [];
    } else {
      this.elements.modalTitle.textContent = 'Create New Task';
      this.elements.taskIdInput.value = '';
      this.draftSubtasks = [];
    }
    this.renderSubtaskBuilder();
    this.elements.taskModal.style.display = 'flex';
    setTimeout(() => this.elements.taskTitleInput.focus(), 50);
  }

  closeTaskModal() {
    this.elements.taskModal.style.display = 'none';
  }

  saveTaskForm() {
    const id = this.elements.taskIdInput.value;
    const taskData = {
      title: this.elements.taskTitleInput.value,
      description: this.elements.taskDescInput.value,
      category: this.elements.taskCategorySelect.value,
      priority: this.elements.taskPrioritySelect.value,
      dueDate: this.elements.taskDueDateInput.value,
      subtasks: this.draftSubtasks
    };

    if (id) {
      this.tm.updateTask(id, taskData);
      this.showToast('Task updated successfully');
    } else {
      this.tm.addTask(taskData);
      this.showToast('New task added');
    }

    this.closeTaskModal();
    this.render();
  }

  // JSON Data Backup Export & Import
  exportTasksJSON() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.tm.tasks, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `taskflow_backup_${new Date().toISOString().slice(0,10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    this.showToast('Exported tasks database');
  }

  importTasksJSON(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target.result);
        if (Array.isArray(imported)) {
          this.tm.tasks = imported;
          this.tm.saveToStorage();
          this.render();
          this.showToast('Tasks imported successfully');
        } else {
          this.showToast('Invalid backup file format');
        }
      } catch (err) {
        this.showToast('Failed to parse JSON file');
      }
    };
    reader.readAsText(file);
  }

  showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
      <span>${this.escapeHTML(message)}</span>
    `;
    this.elements.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(20px)';
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
  }

  formatDueDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const today = new Date();
    const isToday = date.toDateString() === today.toDateString();
    
    const formattedDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const formattedTime = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    if (isToday) {
      return `Today at ${formattedTime}`;
    }
    return `${formattedDate} at ${formattedTime}`;
  }

  isOverdue(dateStr, isCompleted) {
    if (!dateStr || isCompleted) return false;
    return new Date(dateStr) < new Date();
  }

  // Render Stats & Task List
  render() {
    // 1. Stats Bar
    const stats = this.tm.getStats();
    this.elements.statPercent.textContent = `${stats.percent}%`;
    this.elements.statCompleted.textContent = stats.completed;
    this.elements.statPending.textContent = stats.pending;
    
    // Progress Ring (Circle stroke offset = 188.5 - (188.5 * percent / 100))
    const offset = 188.5 - (188.5 * stats.percent / 100);
    this.elements.progressRingFill.style.strokeDashoffset = offset;

    // Badges in Sidebar
    this.elements.countAll.textContent = stats.total;
    this.elements.countToday.textContent = stats.todayCount;
    this.elements.countUrgent.textContent = stats.urgentCount;
    this.elements.countCompleted.textContent = stats.completed;

    // 2. Filtered Tasks
    const visibleTasks = this.tm.getFilteredTasks(
      this.currentViewFilter,
      this.currentCategoryFilter,
      this.currentSearchQuery,
      this.currentPriorityFilter,
      this.currentSortBy
    );

    this.elements.visibleTaskCount.textContent = `${visibleTasks.length} ${visibleTasks.length === 1 ? 'task' : 'tasks'}`;

    if (visibleTasks.length === 0) {
      this.elements.taskList.style.display = 'none';
      this.elements.emptyState.style.display = 'flex';
      if (this.currentSearchQuery) {
        this.elements.emptyMsg.textContent = `No tasks matching "${this.currentSearchQuery}". Try clearing search.`;
      } else {
        this.elements.emptyMsg.textContent = `No tasks in this view yet. Click below to create one!`;
      }
    } else {
      this.elements.taskList.style.display = 'flex';
      this.elements.emptyState.style.display = 'none';
      this.renderTaskList(visibleTasks);
    }
  }

  renderTaskList(tasks) {
    this.elements.taskList.innerHTML = '';

    tasks.forEach(task => {
      const card = document.createElement('div');
      card.className = `task-card ${task.completed ? 'completed' : ''}`;
      card.setAttribute('data-priority', task.priority);

      const isOverdue = this.isOverdue(task.dueDate, task.completed);

      // Calculate subtask progress
      const totalSub = task.subtasks ? task.subtasks.length : 0;
      const doneSub = task.subtasks ? task.subtasks.filter(s => s.completed).length : 0;
      const subPercent = totalSub > 0 ? Math.round((doneSub / totalSub) * 100) : 0;

      card.innerHTML = `
        <div class="task-card-main">
          <label class="checkbox-wrap">
            <input type="checkbox" ${task.completed ? 'checked' : ''}>
            <span class="checkmark">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </span>
          </label>

          <div class="task-body">
            <div class="task-header-row">
              <span class="task-title-text">${this.escapeHTML(task.title)}</span>
              <div class="task-badges">
                <span class="badge-tag badge-priority-${task.priority}">${task.priority}</span>
                <span class="badge-tag badge-category">${this.escapeHTML(task.category)}</span>
              </div>
            </div>

            ${task.description ? `<p class="task-desc-text">${this.escapeHTML(task.description)}</p>` : ''}

            ${totalSub > 0 ? `
              <div class="task-subtasks-preview">
                <div class="subtask-progress-bar-wrap">
                  <div class="subtask-progress-bar">
                    <div class="subtask-progress-fill" style="width: ${subPercent}%"></div>
                  </div>
                  <span>${doneSub}/${totalSub} steps</span>
                </div>
                <ul class="subtasks-list-inline">
                  ${task.subtasks.map(st => `
                    <li class="subtask-item-inline ${st.completed ? 'done' : ''}" data-subid="${st.id}">
                      <div class="subtask-check">
                        ${st.completed ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4"><polyline points="20 6 9 17 4 12"/></svg>` : ''}
                      </div>
                      <span>${this.escapeHTML(st.text)}</span>
                    </li>
                  `).join('')}
                </ul>
              </div>
            ` : ''}
          </div>
        </div>

        <div class="task-card-footer">
          <div class="due-date-meta ${isOverdue ? 'overdue' : ''}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span>${task.dueDate ? (isOverdue ? '⚠️ Overdue: ' : 'Due: ') + this.formatDueDate(task.dueDate) : 'No due date'}</span>
          </div>

          <div class="task-card-actions">
            <button class="action-btn edit" title="Edit Task">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              Edit
            </button>
            <button class="action-btn delete" title="Delete Task">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              Delete
            </button>
          </div>
        </div>
      `;

      // Main checkbox event
      const mainCheckbox = card.querySelector('.checkbox-wrap input');
      mainCheckbox.addEventListener('change', (e) => {
        const updated = this.tm.toggleTaskCompletion(task.id);
        if (updated.completed) {
          const rect = mainCheckbox.getBoundingClientRect();
          this.confetti.fire(rect.left + rect.width / 2, rect.top + rect.height / 2);
          this.sound.playCompletionChime();
          this.showToast('Task completed! 🎉');
        }
        this.render();
      });

      // Subtask inline check event
      card.querySelectorAll('.subtask-item-inline').forEach(item => {
        item.addEventListener('click', (e) => {
          e.stopPropagation();
          const subId = item.dataset.subid;
          const updated = this.tm.toggleSubtaskCompletion(task.id, subId);
          this.sound.playPop();
          if (updated && updated.completed) {
            const rect = item.getBoundingClientRect();
            this.confetti.fire(rect.left + 50, rect.top);
            this.sound.playCompletionChime();
          }
          this.render();
        });
      });

      // Action buttons
      card.querySelector('.action-btn.edit').addEventListener('click', () => {
        this.openTaskModal(task);
      });

      card.querySelector('.action-btn.delete').addEventListener('click', () => {
        if (confirm(`Are you sure you want to delete "${task.title}"?`)) {
          this.tm.deleteTask(task.id);
          this.showToast('Task deleted');
          this.render();
        }
      });

      this.elements.taskList.appendChild(card);
    });
  }
}

// --- App Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  const taskManager = new TaskManager();
  const confetti = new ConfettiEngine('confetti-canvas');
  const sound = new SoundSynth();
  const ui = new UIController(taskManager, confetti, sound);
});
