async function api(path, opts = {}){
  const res = await fetch('/api' + path, { headers:{'Content-Type':'application/json'}, ...opts });
  return res.json();
}

const tasksEl = document.getElementById('tasks');
const addBtn = document.getElementById('addBtn');
const titleInput = document.getElementById('title');
const detailsInput = document.getElementById('details');
const categorySelect = document.getElementById('category');

async function load(){
  const tasks = await api('/tasks');
  render(tasks);
}

function categoryClass(cat){
  if(!cat) return 'cat-motivation';
  return 'cat-' + cat.toLowerCase();
}

function render(tasks){
  tasksEl.innerHTML = '';
  tasks.forEach(t => {
    const card = document.createElement('div');
    card.className = `task ${categoryClass(t.category)}`;
    if(!t) return;
    if(t.completed) card.classList.add('completed');
    card.innerHTML = `
      <div class="meta">
        <div>
          <div class="title">${escapeHtml(t.title)}</div>
          <div class="details">${escapeHtml(t.details || '')}</div>
        </div>
        <div class="controls">
          <input type="checkbox" ${t.completed ? 'checked' : ''} data-id="${t.id}" class="complete" />
          <button data-id="${t.id}" class="delete">✕</button>
        </div>
      </div>
    `;
    card.dataset.id = t.id;
    card.classList.add('enter');
    setTimeout(()=> card.classList.remove('enter'), 400);
    tasksEl.appendChild(card);
  });
  attachEvents();
}

function attachEvents(){
  document.querySelectorAll('.delete').forEach(btn =>{
    btn.onclick = async (e)=>{
      const id = e.target.dataset.id;
      const el = document.querySelector(`.task[data-id='${id}']`);
      el.classList.add('exit');
      setTimeout(async ()=>{
        await api(`/tasks/${id}`, { method:'DELETE' });
        load();
      }, 300);
    };
  });

  document.querySelectorAll('.complete').forEach(cb =>{
    cb.onchange = async (e)=>{
      const id = e.target.dataset.id;
      const completed = e.target.checked;
      const updated = await api(`/tasks/${id}/complete`, { method:'PATCH', body: JSON.stringify({ completed }) });
      if (completed) notifyCompletion(updated.title);
      load();
    };
  });
}

addBtn.onclick = async ()=>{
  const title = titleInput.value.trim();
  if(!title) return alert('Please enter a title');
  const details = detailsInput.value.trim();
  const category = categorySelect.value;
  await api('/tasks', { method:'POST', body: JSON.stringify({ title, details, category }) });
  titleInput.value = '';
  detailsInput.value = '';
  load();
}

function notifyCompletion(title){
  // system notification
  if('Notification' in window){
    if(Notification.permission === 'granted'){
      new Notification('Task completed', { body: title });
    } else if(Notification.permission !== 'denied'){
      Notification.requestPermission().then(p => { if(p === 'granted') new Notification('Task completed',{ body: title }) });
    }
  }
  // in-app toast
  showToast('Task completed', title);
}

function showToast(title, body){
  const container = document.getElementById('toasts') || document.body;
  const t = document.createElement('div');
  t.className = 'toast enter';
  t.innerHTML = `
    <div>
      <div class="t-title">${escapeHtml(title)}</div>
      <div class="t-body">${escapeHtml(body || '')}</div>
    </div>
    <button class="t-close" aria-label="Close">✕</button>
  `;
  const closeBtn = t.querySelector('.t-close');
  closeBtn.onclick = ()=> dismissToast(t);
  container.appendChild(t);
  // auto dismiss
  const timeout = setTimeout(()=> dismissToast(t), 4200);
  // remove after exit animation
  function dismissToast(el){
    if(!el) return;
    clearTimeout(timeout);
    el.classList.remove('enter');
    el.classList.add('exit');
    setTimeout(()=> el.remove(), 350);
  }
}

function escapeHtml(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

// initial load
load();
