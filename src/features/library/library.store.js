import { env } from '../../config/env.js';
import { JsonStore } from '../../db/jsonStore.js';

export const libraryStore = new JsonStore(env.JSON_DB_PATH);
export const libraryMasterStore = new JsonStore(env.MASTER_JSON_DB_PATH);

export async function resetWorkingLibrary() {
  const masterState = await libraryMasterStore.read();
  await libraryStore.write(masterState);
  return libraryStore.read();
}
