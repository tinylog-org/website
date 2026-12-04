import { create } from 'flat-cache'

const filePromiseCache = new Map<string, Promise<string>>()
const jsonPromiseCache = new Map<string, Promise<unknown>>()
const fileCache = create({ cacheDir: './.cache', cacheId: 'file-cache', ttl: 5 * 60 * 1000 })
const jsonCache = create({ cacheDir: './.cache', cacheId: 'json-cache', ttl: 5 * 60 * 1000 })

export function fetchFile(url: string): Promise<string> {
    const cached = fileCache.get(url)
    if (cached !== undefined) {
        return Promise.resolve(cached as string)
    }

    const existingPromise = filePromiseCache.get(url)
    if (existingPromise) {
        return existingPromise
    }

    const promise = (async () => {
        const response = await fetch(url, { headers: createHeaders() })
        const content = await response.text()
        fileCache.set(url, content)
        fileCache.save()
        return content
    })()

    promise.catch(() => filePromiseCache.delete(url))
    filePromiseCache.set(url, promise)
    return promise
}

export function fetchJson<T extends object>(url: string): Promise<T> {
    const cached = jsonCache.get(url)
    if (cached !== undefined) {
        return Promise.resolve(cached as T)
    }

    const existingPromise = jsonPromiseCache.get(url)
    if (existingPromise) {
        return existingPromise as Promise<T>
    }

    const promise = (async () => {
        const response = await fetch(url, { headers: createHeaders() })
        const content = await response.json()
        jsonCache.set(url, content)
        jsonCache.save()
        return content
    })()

    promise.catch(() => jsonPromiseCache.delete(url))
    jsonPromiseCache.set(url, promise)
    return promise
}

export function formatFileSize(bytes: number) {
    return bytes >= 1_000 * 1024
        ? `${(bytes / 1024 / 1024).toFixed(2)} MB`
        : `${(bytes / 1024).toFixed(0)} KB`
}

function createHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
        'User-Agent': 'tinylog-website',
    }

    if (process.env.GITHUB_TOKEN) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
    }

    return headers
}
