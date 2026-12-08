<script lang="ts">
import { onMount } from 'svelte';
import { MAXFILESIZE, titleInfilename, decodeHtmlEntities, stringFormat } from './UploadLib.svelte';
import { html_entity_encode, html_entity_decode } from '../../svelte-textfield/src/actions/htmlentities';
import { store, get } from './stores';

import type ImagerBox from './ImagerBox.svelte';
import type Message from './Message.svelte';

export const componentName = 'QImager';

type Props = {
    api: string;
    debug?: boolean | 'warn';
    displayHeight?: string | number;
    displayWidth?: string | number;
    field?: string;
    height?: number;
    imagerbox?: ImagerBox;
    maxHeight?: number;
    maxWidth?: number;
    message: Message;
    percent?: number;
    pid?: string;
    responsive?: boolean;
    src0: string;
    target: Element;
    title0?: string;
    type?: string;
    width?: number;
    onUpdate: (pid: string | undefined, html: string, src: string | null | undefined) => void;
}

let {
    api,
    debug = false,
    displayHeight,
    displayWidth,
    field,
    height,
    imagerbox,
    maxHeight,
    maxWidth,
    message,
    percent = 0,
    pid,
    responsive = false,
    src0,
    target,
    title0,
    type,
    width,
    onUpdate
}: Props = $props();

let wrapper = $state<HTMLElement>();
let image = $state<HTMLImageElement>();
let label = $state('');
let dropArea = $state<HTMLElement>();

let focused = $state(false);
let highlight = $state(false);

let jsonPrism = $state<string>();
let htmlPrism = $state<string>();
let imageHeight = $state<number>();
let imageWidth = $state<number>();
let form;

const mimetypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/svg+xml'];
const extension = /\.(jp?g|png|svg)$/;

let src = $derived(decodeHtmlEntities(src0));
let title = $derived(decodeHtmlEntities(title0));

let hidden = $derived.by(() => {
    let minHeight = false;
    let minWidth = false;

    if (typeof displayHeight === 'number')
        minHeight = displayHeight <= 100;

    if (typeof displayWidth === 'number')
        minWidth = displayWidth <= 100;

    return minHeight || minWidth;
});

let tiny = $derived.by(() => {

    if (!wrapper) return false;

    const exactHeight = Number(displayHeight) || wrapper.clientHeight;
    const exactWidth = Number(displayWidth) || wrapper.clientWidth;

    return exactHeight < 150
        || exactWidth < 150;
});

let dropheight = $derived.by(() => {
    const num = Number(displayHeight);

    if (isNaN(num))
        return 100 - 8;
    return num - 8;
});

let dropwidth = $derived.by(() => {
    const num = Number(displayWidth);

    if (isNaN(num))
        return 150 - 8;

    return num - 8;
});

async function getImageSize(url: string) {

    const notfound = {
            height: undefined,
            width: undefined
        };

    if (!url)
        return notfound;

    const img = new Image();
    img.src = url;

    try {
        await img.decode();

        return {
            height: img.naturalHeight,
            width: img.naturalWidth
        };
    }
    catch (error) {
        console.warn(error);
        src = '';
        return notfound;
    }

}

getImageSize(src)
    .then((res) => {
        imageHeight = res.height;
        imageWidth = res.width;
    });

function uploadHandler(event) {
    form = document.createElement('form');
    const input = document.createElement('input');
    input.type = 'file';
    input.name = 'upfiles';
    input.accept = 'image/png, image/jpeg, image/jpg, image/svg+xml';
    input.multiple = false;
    input.required = true;
    input.style.display = 'none';
    form.appendChild(input);
    document.body.insertBefore(form, document.body.firstChild);
    input.onchange = uploadImage.bind(form, false);
    input.click();
}

type TFileReaderResult = {
    height: number;
    width: number;
};

type TUploadFile = {
    ext: string;
    filename: string;
    limit: number;
    message: string;
    mtime: string;
    size: number;
    status: number;
    success: boolean;
    url: string;
};

type TUploadFileResponse = {
    body: {
        directory: string;
        logic: string;
        height: string;
        width: string;
        type: string;
    };
    files: TUploadFile[];
};

async function uploadImage(files) {

    const upfiles = files || this.upfiles.files;

    const fd = new FormData();

    if ( upfiles.length > 1 ) {
        form ? document.body.removeChild(form) : null;

        if (message) {
            message.push('Only allow single image');
            message.open();
        }
    }

    const checkedfiles: Array<File> = [];
    const filereaders: Array<Promise<TFileReaderResult>> = [];

    for (let i = 0; i < upfiles.length; i++) {

        let file = upfiles[i];

        title = file.name;

        filereaders.push(
            new Promise<TFileReaderResult>(
                function (resolve, reject) {

                    let freader = new FileReader();

                    freader.onload = function(event: ProgressEvent<FileReader>) {

                        let image = new Image();

                        image.onload = function(event: Event) {
                            const img = this as HTMLImageElement;
                            resolve({height: img.height, width: img.width});
                        }

                        image.src = this.result as string;
                    }

                    freader.readAsDataURL(file);
                }
            )
        );

        if (file.size > MAXFILESIZE) {
            message.push(
                stringFormat(
                    'limit_file_size',
                    file.name,
                    Math.floor(MAXFILESIZE/1048576)
                )
            );
        }
        else if (!(mimetypes.indexOf(file.type) != -1) ||
        !extension.test(file.name.toLowerCase())) { // validate format
            message.push(
                stringFormat(
                    'invalid_image_format',
                    file.name
                )
            );
        }
    }

    if (!message.isEmpty()) {
        filereaders.length = 0;
        message.open();
        return;
    }

    Promise.all(filereaders).then(function(loadimages) {
        for (let i = 0; i < loadimages.length; i++) {

            if (
                (height && loadimages[i].height != height) ||
                (width && loadimages[i].width != width)
            ) {
                if (height && width) {
                    message.push(
                        stringFormat(
                            'invalid_image_dimension',
                            height,
                            width
                        )
                    );
                }
                else if (height) {
                    message.push(
                        stringFormat(
                            'invalid_image_height',
                            height
                        )
                    );
                }
                else if (width) {
                    message.push(
                        stringFormat(
                            'invalid_image_width',
                            width
                        )
                    );
                }
            }
            else if ( maxHeight && loadimages[i].height > maxHeight ) {
                message.push(
                    stringFormat(
                        'exceed_image_height',
                        maxHeight
                    )
                );
            }
            else if ( maxWidth && loadimages[i].width > maxWidth ) {
                message.push(
                    stringFormat(
                        'exceed_image_width',
                        maxWidth
                    )
                );
            }
            else {
                imageHeight = loadimages[i].height;
                imageWidth = loadimages[i].width;
                checkedfiles.push(upfiles[i]);
            }
        }

        if (!checkedfiles.length) {

            form ? document.body.removeChild(form) : null;

            message.open();
            return;
        }

        fd.append('directory', '/');
        fd.append('logic', String(maxWidth ? 1 : 0));
        fd.append('height', String(maxHeight || height || imageHeight));
        fd.append('width', String(maxWidth || width || imageWidth));
        if (type)
            fd.append('type', type);

        for (let i = 0; i < checkedfiles.length; i++) {
            fd.append('upfiles', checkedfiles[i]);
        }
        const xhr = new XMLHttpRequest();
        xhr.open('POST', api);
        xhr.setRequestHeader('enctype', 'multipart/form-data');

        xhr.upload.onprogress = function(e) {
            percent = Math.ceil((e.loaded / e.total) * 100);
        }

        xhr.onload = () => {

            const response: TUploadFileResponse = JSON.parse(xhr.responseText);

            if (xhr.status === 200) {

                response.files.forEach(function(file: TUploadFile) {

                    if (file.status == 200) {

                        src = encodeURI(file.url);
                        title = titleInfilename(file.url);

                    } else if (file.status == 500) {

                        if (file.message == 'limit_file_size') {
                            message.push(
                                stringFormat(
                                    file.message,
                                    file.filename,
                                    Math.floor(file.limit/1048576)
                                )
                            );
                        }
                        else if (file.message == 'invalid_image_format') {
                            message.push(
                                stringFormat(
                                    file.message,
                                    file.filename
                                )
                            );
                        }
                        else if (file.message == 'invalid_image_dimension') {
                            message.push(
                                stringFormat(
                                    file.message,
                                    height,
                                    width
                                )
                            );
                        }

                    }
                });

                if (!message.isEmpty()) {
                    message.open();
                }
                form ? document.body.removeChild(form) : null;

            }
            else if (xhr.status === 404 || xhr.status === 500) {
            }

        }

        xhr.send(fd);
    });
}

function editHandler(event) {
    if (imagerbox && title) {
        imagerbox.open(
            image,
            html_entity_encode(title),
            ImagerConfirmCallback.bind(this),
            ImagerDeleteCallback.bind(this)
        );
    }
}





















function ImagerConfirmCallback(text) {
    title = html_entity_decode(text);
}

function ImagerDeleteCallback() {
    image = image ? image : this;

    src = '';
    title = '';
    percent = 0;
    imageHeight = undefined;
    imageWidth = undefined;
    afterDeleted();

    return true;
}

function afterDeleted() {

    if (pid) {
        store.update(orig => {
            if (orig[pid] && orig[pid][field]) {
                orig[pid][field].src = null;
                orig[pid][field].html = '';
            }
            return orig;
        })
    }

    onUpdate(pid, '', null);
}

function preventDefaults(event) {
    event.preventDefault();
    event.stopPropagation();
}

function handleDrop(event) {
    let dt = event.dataTransfer;
    uploadImage(dt.files);
}

export function enable(state) {
    focused = state;
}

$effect(() => {
    let html = image ? image.outerHTML.replace(/(\s*class=\"[^"]+)(\s+svelte-[^"]+)/g, '$1') : '';

    if (pid) {
        store.update(orig => {
            if (orig[pid] && orig[pid][field]) {
                orig[pid][field].src = src;
                orig[pid][field].html = html;
            }

            return orig;
        })
    }

    onUpdate(pid, html, src);

    if (dropArea) {

        const area = dropArea;

        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            area.addEventListener(eventName, preventDefaults, false);
        });

        ['dragenter', 'dragover'].forEach(eventName => {
            area.addEventListener(eventName, () => {highlight = true}, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            area.addEventListener(eventName, () => {highlight = false}, false);
        });

        area.addEventListener('drop', handleDrop, false);
    }

    if (debug) {
        jsonPrism = Prism.highlight(src, Prism.languages.json);
        htmlPrism = Prism.highlight(html, Prism.languages.markup);
    }

    percent = 0;

});

function getElementContentWidth(element) {
    var styles = window.getComputedStyle(element);
    var padding = parseInt(styles.paddingLeft) + parseInt(styles.paddingRight)
    return element.clientWidth - padding;
}

onMount(() => {
    if (!wrapper) return;

    let parent = target.parentElement;

    if (!parent) return;

    let parentHeight = parent.clientHeight;
    let parentWidth = getElementContentWidth(parent);

    if (displayWidth === '100%') {
        displayWidth = parentWidth;

        if (!displayHeight && height && width) {
            displayHeight = Math.floor(displayWidth / width * height + 0.5);
        }
    }
    else if (width) {
        displayWidth = width;
    }

    if (displayHeight === '100%') {
        displayHeight = parentHeight;
    }
    else if (height) {
        displayHeight = height;
    }

    if (pid) {
        label = get(store)[pid][field].label;
    }

});
</script>

<!-- QImager.svelte -->
<!-- debug:{debug} {typeof debug}, -->
<!-- pid:{pid}, -->
<!-- hover:{hover}, -->
<!-- focused:{focused}, -->
<!-- responsive:{responsive} {typeof responsive}, -->
<!-- imagebox:{imagebox}, -->
<!-- message:{message}, -->
<!-- src:{src}, -->
<!-- tiny:{tiny}, -->
<!-- title:{title}, -->
<!-- type:{type} {typeof type}, -->
<!-- percent: {percent}, -->
<!-- displayHeight:{displayHeight} {typeof displayHeight}, -->
<!-- displayWidth:{displayWidth} {typeof displayWidth}, -->
<!-- imageHeight:{imageHeight} {typeof imageHeight}, -->
<!-- imageWidth:{imageWidth} {typeof imageWidth}, -->
<!-- maxHeight:{maxHeight} {typeof maxHeight}, -->
<!-- maxWidth:{maxWidth} {typeof maxWidth}, -->
<!-- height:{height} {typeof height}, -->
<!-- width:{width} {typeof width}, -->

<div class="qimage-wrapper"
    class:src
    bind:this={wrapper}
    style={src && responsive
        ? `width: 100%`
        : ''
    }
>
    {#if src}
    <div class="qholder"
        class:pic={src}
        style={responsive || src
            ? ''
            : `
                height: ${imageHeight || displayHeight}px;
                width: ${imageWidth || displayWidth}px;
              `
        }
    >
            <!-- onmouseover={imgMouseover} -->
            <!-- onmouseout={imgMouseout} -->
            <!-- onfocus={imgMouseover} -->
            <!-- onblur={imgMouseout} -->
        <img bind:this={image}
            {src}
            alt={title}
            height={responsive ? undefined : height}
            width={responsive ? undefined : width}
            class:img-fluid={responsive}
            style:max-width={responsive ? '100%' : undefined}
        >

        <button type="button" class="btn-edit"
            aria-label="edit image"
            class:btn-pic={src}
            class:btn-tiny={tiny}
            onclick={editHandler}
        >
            <svg viewBox="0 0 100 100" fill-rule="evenodd" clip-rule="evenodd" stroke-linejoin="round" stroke-miterlimit="2"><path d="M0 0h100.005v100H0z" style="fill:none" transform="scale(.99995 1)"/><circle cx="769.5" cy="970" r="2" transform="matrix(7.5 0 0 7.5 -5740.25 -7244)"/><path d="M19.007 52h62v15h-62zM18.995 74h42v15h-42zM69 23 51 41h36z"/></svg>
        </button>
        <!-- {#if !pid || focused} -->
        <!-- {/if} -->
    </div>

    {:else}
    <div class="qholder drop-area"
        class:highlight
        bind:this={dropArea}
        style="
            height: {dropheight}px;
            width: {dropwidth}px;
        "
    >
        <div class="qmeter">
            {#if percent > 0}
                <span class="tweened" style="width: {percent}%"></span>
                <small>{percent}%... {title}</small>
            {:else}

            {#if !pid || focused}
            <p class:text-hidden={hidden}>
                Image<br/>
                {#if width}{width}px (w){/if}
                {#if height}{height}px (h)<br/>{/if}
                {#if maxHeight || maxWidth}Maximum Limit<br/>{/if}
                {#if maxWidth}{maxWidth}px (w){/if}
                {#if maxHeight}{maxHeight}px (h)<br/>{/if}
                JPG, PNG
            </p>

            <button type="button"
                class="btn-upload"
                aria-label="upload image"
                class:btn-tiny={tiny}
                onclick={uploadHandler}
            >
                <svg viewBox="0 0 100 100" stroke-linejoin="round" stroke-miterlimit="2"><path d="m50 14 36 40H14zM35 54h30v30H35z"/></svg>
            </button>
            {/if}

            {/if}
        </div>

    </div>
    {/if}

    {#if focused}<label for="">{label} {width} x {height}</label>{/if}

</div>

{#if debug === true || debug == 'warn' }
<pre class="language-json"><code style="white-space: pre-wrap;">{@html jsonPrism}</code></pre>
<pre class="language-markup"><code style="white-space: pre-wrap;">{@html htmlPrism}</code></pre>
{/if}

<style type="text/scss">
</style>
