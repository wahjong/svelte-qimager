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
    // console.log('%cImagerBox.close', 'background-color:green');
    self = null;
    alt = '';
    image = null;

    ImagerConfirmCallback = null;
    ImagerDeleteCallback = null;

    if (ModalClose)
        ModalClose();
}

export function open(img, title: string, fn1, fn2) {
    // console.log('%cImagerBox.open', 'background-color:green', img, title, fn1, fn2);

    self = this;
    alt = title;
    image = img;

    if (typeof fn1 === 'function') {
        // console.log('%cImagerConfirmCallback', 'background-color:purple', fn1);
        ImagerConfirmCallback = fn1;
    }

    if (typeof fn2 === 'function') {
        // console.log('%cImagerDeleteCallback', 'background-color:purple', fn2);
        ImagerDeleteCallback = fn2;
    }

    if (ModalOpen)
        ModalOpen(this);
}

import type {TImagerConfirmCallback, TImagerDeleteCallback} from './QImager';

export function save() {
    // console.log('%cImagerBox.save', 'background-color:orange', alt);

    let t = alt === '\n' ? '' : alt.replace(/\r\n/g, '\n');

    if (ImagerConfirmCallback)
        ImagerConfirmCallback(t);

    close();
}

function BoxDeleteCallback() {
    // console.log('%cImagerBox.BoxDeleteCallback', 'background-color:green');

    modal!.setDisabled(true);

    if (ImagerDeleteCallback)
        ImagerDeleteCallback();

    close();
}

function deleteHandler(event) {
    // console.log('%cImagerBox.deleteHandler', 'background-color:green', event, this);

    if (!image || !message) return;

    const matches = image.src.match(/[^/]*$/g);

    if (!matches) return;

    message.push(stringFormat('file_delete_comfirm', matches[0]));

    message.open(BoxDeleteCallback.bind(self));
}

export function ModalOnEscape(event) {
    // console.log('%cImagerBox.ModalOnEscape', 'background-color:green', event);
}

export function ModalOnOpened() {
    // console.log('%cImagerBox.ModalOnOpened', 'background-color:green');
}

export function ModalOnClosed() {
    // console.log('%cImagerBox.ModalOnClosed', 'background-color:green');
    close();
}

export function hide() {
    // console.log('%cImagerBox.hide', 'background-color:green');
    modal!.hide();
}

export function show() {
    // console.log('%cImagerBox.show', 'background-color:green');
    modal!.show();
}

export function ishidden() {
    // console.log('%cImagerBox.ishidden', 'background-color:green');
    return modal!.ishidden();
}

export function isopened() {
    // console.log('%cImagerBox.isopened', 'background-color:green');
    return modal!.isopened();
}

export function isdisabled() {
    // console.log('%cImagerBox.isdisabled', 'background-color:green');
    return modal!.isdisabled();
}

export function scrollPosition() {
    // console.log('%cImagerBox.scrollPosition', 'background-color:green');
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
        <!-- <p> -->
            <label for="id01" id="lb01">Image alt text (screen reader only text)</label><br/>
            <!--
                dataset={{
                    "ariaActivedescendant": "opt-1",
                    "ariaAutocomplete": "inline",
                    "ariaControls": "panel-1",
                    "ariaDescribedby": "bbb",
                    "ariaExpanded": "true",
                    "ariaHaspopup": "menu",
                    "ariaLabel": "This is label",
                    "ariaLabelledby": "lb01"
                }}
             -->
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
                    // console.log('%cTextField.onChange', 'background-color:green', html);
                }}
            ></TextField>
        <!-- </p> -->
    {/snippet}

    {#snippet footer()}
        <button type="button" class="btn2 btn2-warn"
            onclick={(event) => {
                // console.log('%cConfirm.onclick', 'background-color:green', event);
                save();
            }}
        >Confirm</button>

        <button type="button" class="btn2 btn2-dark"
            onclick={(event) => {
                // console.log('%cDelete.onclick', 'background-color:green', event);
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
