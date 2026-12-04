import { mount } from 'svelte';
import Message from './Message.svelte';
import ImagerBox from './ImagerBox.svelte';

let message;
let messageEl = document.querySelector<HTMLElement>('message');

if (messageEl) {
    // console.log('%cInitializing Message...', 'background-color:green', messageEl);
    message = mount(Message, {
        target: messageEl,
    });
}

let imagerbox;
let imagerboxEl = document.querySelector<HTMLElement>('imagerbox');

if (imagerboxEl) {
    // console.log('%cInitializing ImagerBox...', 'background-color:green', imagerboxEl);
    imagerbox = mount(ImagerBox, {
        target: imagerboxEl,
        props: {
            message: message,
        },
    });
}

export { imagerbox, message }
