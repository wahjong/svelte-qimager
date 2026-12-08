<script lang="ts">
import Modal from '../../svelte-modalbox/src/Modal.svelte';
import TextField from '../../svelte-textfield/src/TextField.svelte';
import { stringFormat } from './UploadLib.svelte';

import type { TModalClose, TModalOpen, ModalParams } from '../../svelte-modalbox/src/Modal.svelte';
import type ImagerBox from './ImagerBox.svelte';
import type Message from './Message.svelte';

type Props = {
    message?: Message;
}

let {
    message,
}: Props = $props();

let ModalOpen = $state<TModalOpen>();
let ModalClose = $state<TModalClose>();
let modal = $state<Modal>();
let alt = $state('');
let image: HTMLImageElement | null = null;
let ImagerConfirmCallback: TImagerConfirmCallback | null = null;
let ImagerDeleteCallback: TImagerDeleteCallback | null = null;
let self: ImagerBox | null = null;

export function close() {
    self = null;
    alt = '';
    image = null;

    ImagerConfirmCallback = null;
    ImagerDeleteCallback = null;

    if (ModalClose)
        ModalClose();
}

export function open(img, title: string, fn1, fn2) {

    self = this;
    alt = title;
    image = img;

    if (typeof fn1 === 'function') {
        ImagerConfirmCallback = fn1;
    }

    if (typeof fn2 === 'function') {
        ImagerDeleteCallback = fn2;
    }

    if (ModalOpen)
        ModalOpen(this);
}

import type {TImagerConfirmCallback, TImagerDeleteCallback} from './QImager';

export function save() {

    let t = alt === '\n' ? '' : alt.replace(/\r\n/g, '\n');

    if (ImagerConfirmCallback)
        ImagerConfirmCallback(t);

    close();
}

function BoxDeleteCallback() {

    modal!.setDisabled(true);

    if (ImagerDeleteCallback)
        ImagerDeleteCallback();

    close();
}

function deleteHandler(event) {

    if (!image || !message) return;

    const matches = image.src.match(/[^/]*$/g);

    if (!matches) return;

    message.push(stringFormat('file_delete_comfirm', matches[0]));

    message.open(BoxDeleteCallback.bind(self));
}

export function ModalOnEscape(event) {
}

export function ModalOnOpened() {
}

export function ModalOnClosed() {
    close();
}

export function hide() {
    modal!.hide();
}

export function show() {
    modal!.show();
}

export function ishidden() {
    return modal!.ishidden();
}

export function isopened() {
    return modal!.isopened();
}

export function isdisabled() {
    return modal!.isdisabled();
}

export function scrollPosition() {
    return modal!.scrollPosition();
}
</script>

<Modal
    bind:this={modal}
    bind:open={ModalOpen}
    bind:close={ModalClose}

    onEscape={ModalOnEscape}
    onClosed={ModalOnClosed}
    onOpened={ModalOnOpened}

    haslink={true}

    arialabelledby="id_imager_h1"
    width={600}
    what="ImagerBox"
>
    {#snippet header(a, b)}
        <h1 id="id_imager_h1">Edit Image</h1>
    {/snippet}

    {#snippet content()}
        <label for="id01" id="lb01">Image alt text (screen reader only text)</label><br/>
        <TextField
            bind:textContent={alt}
            cssclass="line"
            dataset={{
                "ariaLabelledby": "lb01"
            }}
            id="id01"
            placeholder="alt text"
            type="lines"
            onChange={(html) => {
            }}
        ></TextField>
    {/snippet}

    {#snippet footer()}
        <button type="button" class="btn2 btn2-warn"
            onclick={(event) => {
                save();
            }}
        >Confirm</button>

        <button type="button" class="btn2 btn2-dark"
            onclick={(event) => {
                deleteHandler(event);
            }}
        >Delete</button>

        <button type="button" class="btn2 btn2-info"
            onclick={close}
        >Cancel</button>
    {/snippet}

</Modal>

<style type="text/scss">
</style>
