export type TImagerConfirmCallback = (text: string) => void;
export type TImagerDeleteCallback = () => boolean;

import { mount } from 'svelte';
import { imagerbox, message } from './modals';
import QImager from './QImager.svelte';

document.querySelectorAll<HTMLElement>('qimager').forEach((ele, i) => {
    console.log('%cInitializing QImager...', 'background-color:green', i, ele);

    const name = ele.dataset.name ||  'qimage_' + i;

    let debug: boolean | 'warn' | undefined;

    if (ele.dataset.debug) {
        try {
            debug = JSON.parse(ele.dataset.debug);
        } catch(err) {
            console.warn('QImager data-debug invalid json format', err);
        }
    }
    console.log('%cdebug', 'background-color:purple', debug);

    let responsive: boolean | undefined;

    if (ele.dataset.responsive) {
        try {
            responsive = JSON.parse(ele.dataset.responsive);
        } catch(err) {
            console.warn('QImager data-responsive invalid json format');
        }
    }
    console.log('%cresponsive', 'background-color:purple', responsive);

    let maxHeight: number | undefined;

    if (ele.dataset.maxHeight) {
        maxHeight = Number(ele.dataset.maxHeight)
    }
    console.log('%cmaxHeight', 'background-color:purple', maxHeight);

    let maxWidth: number | undefined;

    if (ele.dataset.maxWidth) {
        maxWidth = Number(ele.dataset.maxWidth)
    }
    console.log('%cmaxWidth', 'background-color:purple', maxWidth);

    let aspect: boolean | null = false;

    if (ele.dataset.aspect) {
        try {
            aspect = JSON.parse(ele.dataset.aspect);
        } catch(err) {
            console.warn('QImager data-responsive invalid json format');
        }
    }
    console.log('%caspect', 'background-color:purple', aspect);

    let height: number | undefined;

    if (ele.dataset.height) {
        height = Number(ele.dataset.height);
    }
    console.log('%cheight', 'background-color:purple', height);

    let width: number | undefined;

    if (ele.dataset.width) {
        width = Number(ele.dataset.width);
    }
    console.log('%cwidth', 'background-color:purple', width);

    ele.field = document.querySelector<HTMLInputElement>(`input[type=hidden][id="${ele.dataset.field}"]`);

    let html: string | undefined;

    if (ele.field) {
        html = ele.field.value ? decodeURIComponent(ele.field.value) : ele.innerHTML;
    }
    console.log('%chtml', 'background-color:purple', html);

    const img = {alt:'', src:''};

    if (html) {
        // alt|src between quote('") including escape quote
        const match = [...html.matchAll(/(?:\s(src|alt)=)(["'])((?:(?!\2|\\).|\\.)*)\2/g)];
        console.log('match', match);
        for (var i=0; i < match.length; i++) {
            console.log('%cmatch[%s]', 'background-color:orange', i, match[i][1], match[i][3]);
            img[match[i][1]] = match[i][3];
        }
    }
    console.log('%cimg', 'background-color:purple', img);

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
                console.log('%conUpdate', 'background-color:green', pid);
                console.log('%chtml', 'background-color:purple', html);
                console.log('%csrc', 'background-color:purple', src);
                ele.field ? ele.field.value = encodeURIComponent(html) : null;
            },
        }
    });

    console.log('%cwindow[%s]', 'background-color:purple', name, window[name].componentName);
});
