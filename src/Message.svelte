<script lang="ts">
import Modal from '../../svelte-modalbox/src/Modal.svelte';
import type { TModalClose, TModalOpen, ModalParams } from '../../svelte-modalbox/src/Modal.svelte';

let ModalOpen = $state<TModalOpen>();
let ModalClose = $state<TModalClose>();

let modal = $state<Modal>();
let disabled = $state(false);
let opened = $state(false);

type CallBack = (event?: MouseEvent) => void;
let messages: Array<string> = $state([]);
let callback = $state<CallBack | null>(null);

export function close() {
    // console.log('%cMessage.close', 'background-color:green');

    messages = [];
    callback = null;
    opened = false;

    if (ModalClose)
        ModalClose();
}

export function open(fn?: Function) {
    // console.log('%cMessage.open', 'background-color:green', fn);

    disabled = false;
    opened = true;

    if (typeof fn === 'function') {
        // console.log('%cCallback function', 'background-color:purple', fn);
        callback = fn;
    }

    if (ModalOpen)
        ModalOpen(this);
}

export function isEmpty() {
    return messages.length == 0;
}

export function push(msg: string) {
    // console.log('%cMessage.push', 'background-color:green', msg);
    messages[messages.length] = msg;
}

export function ModalOnEscape(e) {
    // console.log('%cMessage.ModalOnEscape', 'background-color:green', e);
    opened = false;
}

export function ModalOnOpened() {
    // console.log('%cMessage.ModalOnOpened', 'background-color:green');
    opened = true;
}

export function ModalOnClosed() {
    // console.log('%cMessage.ModalOnClosed', 'background-color:green');
    opened = false;
    close();
}

export function hide() {
    // console.log('%cMessage.hide', 'background-color:green');
    modal!.hide();
}

export function show() {
    // console.log('%cMessage.show', 'background-color:green');
    modal!.show();
}

export function ishidden() {
    // console.log('%cMessage.ishidden', 'background-color:green');
    return opened === false;
}

export function isDisabled() {
    // console.log('%cMessage.isDisabled', 'background-color:green');
    return disabled === true;
}
</script>

<!-- Message.svelte -->
<!-- callback: {callback}, -->
<!-- messages: {JSON.stringify(messages)} -->

<Modal
    bind:this={modal}
    bind:open={ModalOpen}
    bind:close={ModalClose}

    onEscape={ModalOnEscape}
    onClosed={ModalOnClosed}
    onOpened={ModalOnOpened}

    hideXClose={true}
    width={600}
    what='Message'
>
    {#snippet content()}
        {#each messages as msg, i}
        <p align="center">{@html msg}</p>
        {/each}
    {/snippet}

    {#snippet footer()}
        {#if callback}
        <button type="button" class="btn2 btn2-warn"
            onclick={(event) => {
                if (callback)
                    callback(event);
                close();
            }}
        >Confirm</button>
        {/if}

        <button type="button" class="btn2 btn2-info"
            onclick={close}
        >{callback ? 'Cancel' : 'Close'}</button>
    {/snippet}
</Modal>

<style type="text/scss">
</style>
