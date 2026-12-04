import { get, writable } from 'svelte/store'

function uuid() {
    return Math.floor(Math.random() * 0x10000)
        .toString(16)
        .padStart(4, '0');
}

const store = writable({})

const models = writable([])

export { models, store, get, uuid }
