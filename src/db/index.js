import { openDB } from 'idb'

const dbPromise = openDB('time-trace-db', 1, {
  upgrade(db) {
    if (!db.objectStoreNames.contains('records')) {
      const store = db.createObjectStore('records', { keyPath: 'id' })
      store.createIndex('date', 'date', { unique: true })
    }
    if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'id' })
  },
})

export const recordsDb = {
  async getAll() { return (await dbPromise).getAll('records') },
  async get(id) { return (await dbPromise).get('records', id) },
  async put(record) { return (await dbPromise).put('records', record) },
  async delete(id) { return (await dbPromise).delete('records', id) },
  async clear() { return (await dbPromise).clear('records') },
  async putMany(records) {
    const db = await dbPromise
    const tx = db.transaction('records', 'readwrite')
    await Promise.all([...records.map((record) => tx.store.put(record)), tx.done])
  },
}

export const settingsDb = {
  async get() { return (await dbPromise).get('settings', 'app-settings') },
  async put(settings) { return (await dbPromise).put('settings', { ...settings, id: 'app-settings' }) },
}
