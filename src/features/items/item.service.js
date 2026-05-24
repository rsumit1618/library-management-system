import { nanoid } from 'nanoid';
import { store } from '../../db/jsonStore.js';
import { NotFoundError } from '../../shared/httpErrors.js';

export async function listItems() {
  const state = await store.read();
  return state.items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getItem(id) {
  const state = await store.read();
  const item = state.items.find((entry) => entry.id === id);

  if (!item) {
    throw new NotFoundError('Item not found');
  }

  return item;
}

export async function createItem(payload) {
  return store.update((state) => {
    const now = new Date().toISOString();
    const item = {
      id: nanoid(),
      ...payload,
      createdAt: now,
      updatedAt: now
    };

    state.items.push(item);
    return item;
  });
}

export async function updateItem(id, payload) {
  return store.update((state) => {
    const index = state.items.findIndex((entry) => entry.id === id);

    if (index === -1) {
      throw new NotFoundError('Item not found');
    }

    state.items[index] = {
      ...state.items[index],
      ...payload,
      updatedAt: new Date().toISOString()
    };

    return state.items[index];
  });
}

export async function deleteItem(id) {
  return store.update((state) => {
    const index = state.items.findIndex((entry) => entry.id === id);

    if (index === -1) {
      throw new NotFoundError('Item not found');
    }

    const [deleted] = state.items.splice(index, 1);
    return deleted;
  });
}
