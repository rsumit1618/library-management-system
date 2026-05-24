import fs from 'node:fs/promises';
import path from 'node:path';
import { nanoid } from 'nanoid';
import { env } from '../config/env.js';

const defaultState = { items: [] };

export class JsonStore {
  constructor(filePath = env.JSON_DB_PATH) {
    this.filePath = path.resolve(filePath);
    this.writeQueue = Promise.resolve();
  }

  async ensureReady() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });

    try {
      await fs.access(this.filePath);
    } catch {
      await this.write(defaultState);
    }
  }

  async read() {
    await this.ensureReady();
    const raw = await fs.readFile(this.filePath, 'utf8');
    return JSON.parse(raw);
  }

  async write(state) {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const tempPath = `${this.filePath}.${nanoid()}.tmp`;
    await fs.writeFile(tempPath, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
    await fs.rename(tempPath, this.filePath);
  }

  async update(mutator) {
    this.writeQueue = this.writeQueue.then(async () => {
      const state = await this.read();
      const nextState = structuredClone(state);
      const result = await mutator(nextState);
      await this.write(nextState);
      return result;
    });

    return this.writeQueue;
  }
}

export const store = new JsonStore();
