/**
 * Synchronous key-value storage contract abstracting nitro-mmkv
 * so domain & data layers stay decoupled and 100% unit-testable in Bun.
 */
export interface KeyValueStorage {
  getString(key: string): string | undefined
  setString(key: string, value: string): void
  getBoolean(key: string): boolean | undefined
  setBoolean(key: string, value: boolean): void
  delete(key: string): void
  contains(key: string): boolean
  clearAll(): void
}

/**
 * Pure in-memory KeyValueStorage implementation used as a safe fallback
 * in non-native environments and tests.
 */
export class MemoryKeyValueStorage implements KeyValueStorage {
  private readonly strings = new Map<string, string>()
  private readonly booleans = new Map<string, boolean>()

  getString(key: string): string | undefined {
    return this.strings.get(key)
  }

  setString(key: string, value: string): void {
    this.strings.set(key, value)
  }

  getBoolean(key: string): boolean | undefined {
    return this.booleans.get(key)
  }

  setBoolean(key: string, value: boolean): void {
    this.booleans.set(key, value)
  }

  delete(key: string): void {
    this.strings.delete(key)
    this.booleans.delete(key)
  }

  contains(key: string): boolean {
    return this.strings.has(key) || this.booleans.has(key)
  }

  clearAll(): void {
    this.strings.clear()
    this.booleans.clear()
  }
}
