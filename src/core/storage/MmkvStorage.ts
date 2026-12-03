import { MMKV } from 'nitro-mmkv'
import { APP_CONSTANTS } from '../config/constants'
import type { KeyValueStorage } from './KeyValueStorage'

/**
 * Production KeyValueStorage backed by Margelo's synchronous nitro-mmkv native module.
 * Imported only at the native composition root so pure unit tests never require NitroModulesProxy.
 */
export class MmkvStorage implements KeyValueStorage {
  private readonly mmkv: MMKV

  constructor(storeId: string = APP_CONSTANTS.STORAGE_ID) {
    this.mmkv = new MMKV({ id: storeId })
  }

  getString(key: string): string | undefined {
    return this.mmkv.getString(key)
  }

  setString(key: string, value: string): void {
    this.mmkv.set(key, value)
  }

  getBoolean(key: string): boolean | undefined {
    return this.mmkv.getBoolean(key)
  }

  setBoolean(key: string, value: boolean): void {
    this.mmkv.set(key, value)
  }

  delete(key: string): void {
    this.mmkv.remove(key)
  }

  contains(key: string): boolean {
    return this.mmkv.contains(key)
  }

  clearAll(): void {
    this.mmkv.clearAll()
  }
}
