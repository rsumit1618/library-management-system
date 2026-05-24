const apiBase = '/api/v1';
const responseOutput = document.querySelector('#responseOutput');
const itemsList = document.querySelector('#itemsList');
const itemForm = document.querySelector('#itemForm');
const refreshBtn = document.querySelector('#refreshBtn');

function showResponse(payload) {
  responseOutput.textContent = JSON.stringify(payload, null, 2);
}

async function request(path, options = {}) {
  const response = await fetch(`${apiBase}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const payload = await response.json();
  showResponse(payload);

  if (!response.ok) {
    throw new Error(payload.error?.message || 'Request failed');
  }

  return payload;
}

function renderItems(items) {
  itemsList.innerHTML = '';

  if (items.length === 0) {
    itemsList.innerHTML = '<p>No items found.</p>';
    return;
  }

  for (const item of items) {
    const row = document.createElement('article');
    row.className = 'item';
    row.innerHTML = `
      <div>
        <h3></h3>
        <p></p>
        <span class="badge"></span>
      </div>
      <div class="actions">
        <button class="secondary" data-action="toggle" type="button"></button>
        <button class="secondary" data-action="delete" type="button">Delete</button>
      </div>
    `;

    row.querySelector('h3').textContent = item.name;
    row.querySelector('p').textContent = item.description || 'No description';
    row.querySelector('.badge').textContent = item.status;
    row.querySelector('[data-action="toggle"]').textContent = item.status === 'active' ? 'Archive' : 'Activate';
    row.querySelector('[data-action="toggle"]').addEventListener('click', () => toggleItem(item));
    row.querySelector('[data-action="delete"]').addEventListener('click', () => deleteItem(item.id));
    itemsList.append(row);
  }
}

async function loadItems() {
  const payload = await request('/items');
  renderItems(payload.data);
}

async function toggleItem(item) {
  await request(`/items/${item.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: item.status === 'active' ? 'archived' : 'active' })
  });
  await loadItems();
}

async function deleteItem(id) {
  await request(`/items/${id}`, { method: 'DELETE' });
  await loadItems();
}

itemForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(itemForm);
  const payload = Object.fromEntries(formData.entries());

  await request('/items', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  itemForm.reset();
  await loadItems();
});

refreshBtn.addEventListener('click', loadItems);
loadItems().catch((error) => showResponse({ error: { message: error.message } }));
