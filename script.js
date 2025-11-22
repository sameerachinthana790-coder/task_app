

(function () {
  
  const form = document.getElementById('task-form');
  const titleInput = document.getElementById('title');
  const priorityInput = document.getElementById('priority');
  const dueInput = document.getElementById('due');
  const taskList = document.getElementById('task-list');
  const formError = document.getElementById('form-error');
  const emptyMsg = document.getElementById('empty');
  const searchInput = document.getElementById('search');
  const showCompleted = document.getElementById('show-completed');
  const sortSelect = document.getElementById('sort');
  const clearBtn = document.getElementById('clear-btn');

  let tasks = loadTasks();

  
  function uid() {
    return Math.random().toString(36).slice(2, 9);
  }

  function saveTasks() {
    localStorage.setItem('compact_tasks', JSON.stringify(tasks));
  }

  function loadTasks() {
    try {
      const raw = localStorage.getItem('compact_tasks');
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Failed to parse tasks', e);
      return [];
    }
  }

  function updateUI() {
    // Filter & sort
    const q = searchInput.value.trim().toLowerCase();
    const show = showCompleted.checked;
    const sortBy = sortSelect.value;

    let out = tasks.slice();

    if (!show) out = out.filter(t => !t.done);
    if (q) out = out.filter(t => t.title.toLowerCase().includes(q));

    if (sortBy === 'priority') {
      const order = { high: 0, medium: 1, low: 2 };
      out.sort((a,b) => order[a.priority] - order[b.priority]);
    } else if (sortBy === 'due') {
      out.sort((a,b) => (a.due||'').localeCompare(b.due||''));
    } else {
      out.sort((a,b) => a.created - b.created);
    }

    taskList.innerHTML = '';
    if (out.length === 0) {
      emptyMsg.style.display = 'block';
    } else {
      emptyMsg.style.display = 'none';
      out.forEach(renderTask);
    }
    saveTasks();
  }

  function renderTask(task) {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.done ? ' completed' : '');
    li.setAttribute('data-id', task.id);

    
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!task.done;
    cb.addEventListener('change', () => {
      task.done = cb.checked;
      updateUI();
    });

    
    const wrapper = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = task.title;
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = `Priority: ${task.priority}` + (task.due ? ' • Due: ' + task.due : '');
    wrapper.appendChild(title);
    wrapper.appendChild(meta);

    
    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.gap = '6px';
    const editBtn = document.createElement('button');
    editBtn.textContent = 'Edit';
    editBtn.className = 'ghost';
    editBtn.addEventListener('click', () => editTask(task.id));
    const delBtn = document.createElement('button');
    delBtn.textContent = 'Delete';
    delBtn.className = 'ghost';
    delBtn.addEventListener('click', () => {
      if (confirm('Delete this task?')) {
        tasks = tasks.filter(t => t.id !== task.id);
        updateUI();
      }
    });
    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    li.appendChild(cb);
    li.appendChild(wrapper);
    li.appendChild(actions);
    taskList.appendChild(li);
  }

  function editTask(id) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    const newTitle = prompt('Edit title', t.title);
    if (newTitle === null) return; // cancelled
    const trimmed = newTitle.trim();
    if (trimmed.length < 3) {
      alert('Title must be at least 3 characters.');
      return;
    }
    t.title = trimmed;
    updateUI();
  }

  
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    formError.textContent = '';

    
    if (!titleInput.checkValidity()) {
      formError.textContent = 'Please enter a title (3+ characters).';
      titleInput.focus();
      return;
    }

    
    const dueVal = dueInput.value;
    if (dueVal) {
      const today = new Date();
      today.setHours(0,0,0,0);
      const selected = new Date(dueVal);
      if (selected < today) {
        formError.textContent = 'Due date cannot be in the past.';
        dueInput.focus();
        return;
      }
    }

    
    const newTask = {
      id: uid(),
      title: titleInput.value.trim(),
      priority: priorityInput.value,
      due: dueInput.value || null,
      done: false,
      created: Date.now()
    };

    tasks.push(newTask);

    
    form.reset();
    updateUI();
  });

  clearBtn.addEventListener('click', function () {
    form.reset();
    formError.textContent = '';
  });

  
  searchInput.addEventListener('input', debounce(updateUI, 150));
  showCompleted.addEventListener('change', updateUI);
  sortSelect.addEventListener('change', updateUI);

  
  function debounce(fn, delay) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  
  updateUI();

  
  window.__compactTasks = {
    get: () => tasks,
    clear: () => { tasks = []; updateUI(); }
  };
})();
