export type TImagerConfirmCallback = (text: string) => void;
export type TImagerDeleteCallback = () => boolean;

import { mount } from 'svelte';
import { imagerbox, message } from './modals';
import QImager from './QImager.svelte';

document.querySelectorAll<HTMLElement>('qimager').forEach((ele, i) => {

    const name = ele.dataset.name ||  'qimage_' + i;

    let debug: boolean | 'warn' | undefined;

    if (ele.dataset.debug) {
        try {
            debug = JSON.parse(ele.dataset.debug);
        } catch(err) {
            console.warn('QImager data-debug invalid json format', err);
        }
    }

    let responsive: boolean | undefined;

    if (ele.dataset.responsive) {
        try {
            responsive = JSON.parse(ele.dataset.responsive);
        } catch(err) {
            console.warn('QImager data-responsive invalid json format');
        }
    }

    let maxHeight: number | undefined;

    if (ele.dataset.maxHeight) {
        maxHeight = Number(ele.dataset.maxHeight)
    }

    let maxWidth: number | undefined;

    if (ele.dataset.maxWidth) {
        maxWidth = Number(ele.dataset.maxWidth)
    }

    let aspect: boolean | null = false;

    if (ele.dataset.aspect) {
        try {
            aspect = JSON.parse(ele.dataset.aspect);
        } catch(err) {
            console.warn('QImager data-responsive invalid json format');
        }
    }

    let height: number | undefined;

    if (ele.dataset.height) {
        height = Number(ele.dataset.height);
    }

    let width: number | undefined;

    if (ele.dataset.width) {
        width = Number(ele.dataset.width);
    }

    ele.field = document.querySelector<HTMLInputElement>(`input[type=hidden][id="${ele.dataset.field}"]`);

    let html: string | undefined;

    if (ele.field) {
        html = ele.field.value ? decodeURIComponent(ele.field.value) : ele.innerHTML;
    }

    const img = {alt:'', src:''};

    if (html) {
        const match = [...html.matchAll(/(?:\s(src|alt)=)(["'])((?:(?!\2|\\).|\\.)*)\2/g)];
        for (var i=0; i < match.length; i++) {
            img[match[i][1]] = match[i][3];
        }
    }

    window[name] = mount(QImager, {
        target: ele,
        props: {
            api: ele.dataset.api,
            aspect,
            debug,
            displayHeight: ele.dataset.displayHeight,
            displayWidth: ele.dataset.displayWidth,
            field: ele.dataset.field,
            height,
            imagerbox,
            maxHeight,
            maxWidth,
            message,
            pid: ele.dataset.pid,
            responsive,
            src0: img.src,
            target: ele,
            title0: img.alt,
            type: ele.dataset.type,
            width,
            onUpdate: function(pid: string | undefined, html: string, src: string) {
                ele.field ? ele.field.value = encodeURIComponent(html) : null;
            },
        }
    });

});
