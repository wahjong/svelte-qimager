<script lang="ts">
import { onMount } from 'svelte';
import { MAXFILESIZE, titleInfilename, decodeHtmlEntities, stringFormat } from './UploadLib.svelte';
import { html_entity_encode, html_entity_decode } from '../../svelte-textfield/src/actions/htmlentities';
import { store, get } from './stores';

import type ImagerBox from './ImagerBox.svelte';
import type Message from './Message.svelte';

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

let hover = $state(true);
let focused = $state(false);
let highlight = $state(false);

let jsonPrism = $state<string>();
let htmlPrism = $state<string>();
let imageHeight = $state<number>();
let imageWidth = $state<number>();
let form;

const mimetypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/svg+xml'];
const extension = /\.(jp?g|png|svg)$/;

// remove HTML native serialization between double quotes, or svelte <img will double encode again.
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
    console.log('%cgetImageSize', 'background-color:green', url);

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
        console.log('%cgetImageSize.then(res)', 'background-color:green', res);
        imageHeight = res.height;
        imageWidth = res.width;
    });

function uploadHandler(event) {
    console.log('%cuploadHandler', 'background-color:green', this, event);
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
    console.log('%casync uploadImage', 'background-color:green', files);

    const upfiles = files || this.upfiles.files;
    console.log('%cupfiles', 'background-color:purple', upfiles);

    const fd = new FormData();

    if ( upfiles.length > 1 ) {
        console.log('%cChecking document.body.removeChild form?', 'background-color:purple', form);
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
        console.log('%cfile', 'background-color:purple', i, file);

        title = file.name;

        filereaders.push(
            new Promise<TFileReaderResult>(
                function (resolve, reject) {

                    let freader = new FileReader();

                    freader.onload = function(event: ProgressEvent<FileReader>) {
                        console.log('%cfreader.onload', 'background-color:green', event.target, event);

                        let image = new Image();

                        image.onload = function(event: Event) {
                            console.log('%cimage[%s].onload', 'background-color:green', i, event);
                            const img = this as HTMLImageElement;
                            resolve({height: img.height, width: img.width});
                        }

                        //Set the Base64 string return from FileReader as source.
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
        console.log('%cfilereaders.then(loadimages)', 'background-color:green', loadimages);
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
            // remove <form>
            console.log('checking document.body.removeChild form?', form);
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

        // Wah@20201127 fixed req.body null, upfiles should be last append data
        for (let i = 0; i < checkedfiles.length; i++) {
            fd.append('upfiles', checkedfiles[i]);
        }

        console.log('%cUploading files...', 'background-color:purple');
        const xhr = new XMLHttpRequest();
        xhr.open('POST', api);
        xhr.setRequestHeader('enctype', 'multipart/form-data');

        xhr.upload.onprogress = function(e) {
            console.log('xhr.upload.onprogress', e);
            percent = Math.ceil((e.loaded / e.total) * 100);
        }

        xhr.onload = () => {
            console.log('%cQImager.xhr.onload', 'background-color:green', xhr, xhr.status, xhr.responseText);

            const response: TUploadFileResponse = JSON.parse(xhr.responseText);
            console.log('%cresponse', 'background-color:purple', response);

            if (xhr.status === 200) {

                response.files.forEach(function(file: TUploadFile) {

                    console.log('%cfile.filename', 'background-color:purple', file.filename);

                    if (file.status == 200) {

                        src = encodeURI(file.url);
                        title = titleInfilename(file.url);
                        console.log('%cuploaded encodeURI', 'background-color:purple', src);
                        console.log('%cuploaded titleInfilename', 'background-color:purple', title);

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

                console.log('%cChecking document.body.removeChild form?', 'background-color:purple', form);
                form ? document.body.removeChild(form) : null;

            }
            else if (xhr.status === 404 || xhr.status === 500) {
            }

        }

        xhr.send(fd);
    });
}

function editHandler(event) {
    console.log('%ceditHandler', 'background-color:green', event);
    if (imagerbox && title) {
        imagerbox.open(
            image,
            html_entity_encode(title),
            ImagerConfirmCallback.bind(this),
            ImagerDeleteCallback.bind(this)
        );
    }
}

// function imgMouseover(event: MouseEvent | FocusEvent) {
console.log('%cimgMouseover', 'background-color:green', event);

//     if (event.target instanceof HTMLImageElement) {
//         hover = true;
//     }
// }

// function imgMouseout(event: MouseEvent | FocusEvent) {

//     if (event instanceof FocusEvent) return;

//     if (event.target instanceof HTMLImageElement) {
//         // console.log('%cmouseout', 'background-color:green', event.target, event);
//         let mouse = {x: 0, y: 0};
//         mouse.x = event.clientX || event.pageX;
//         mouse.y = event.clientY || event.pageY;

//         let containerRectangle = event.target.getBoundingClientRect();
//         if (mouse.x > containerRectangle.left && mouse.x < containerRectangle.right &&
//             mouse.y > containerRectangle.top && mouse.y < containerRectangle.bottom) {
//         } else {
//             hover = false;
//         }
//     }
// }

function ImagerConfirmCallback(text) {
    console.log('%cImagerConfirmCallback', 'background-color:green', text);
    title = html_entity_decode(text);
}

function ImagerDeleteCallback() {
    console.log('%cImagerDeleteCallback', 'background-color:green', this);
    console.log('%cimage', 'background-color:purple', image);
    image = image ? image : this;
    console.log('%csrc', 'background-color:purple', src);

    src = '';
    title = '';
    percent = 0;
    imageHeight = undefined;
    imageWidth = undefined;
    afterDeleted();

    return true;
}

function afterDeleted() {
    console.log('%cQImager.afterDeleted', 'background-color:green', pid);

    if (pid) {
        store.update(orig => {
            console.log('%cstore.update', 'background-color:green', pid);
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
    console.log('%chandleDrop', 'background-color:green', event);
    let dt = event.dataTransfer;
    console.log('%cdt.files', 'background-color:purple', dt.files);
    uploadImage(dt.files);
}

export function enable(state) {
    console.log('%cQImager.enable', 'background-color:green', field, state);
    focused = state;
}

$effect(() => {
    console.log('%cQImager.$effect', 'background-color:green', pid, image ? image.outerHTML : '');
    let html = image ? image.outerHTML.replace(/(\s*class=\"[^"]+)(\s+svelte-[^"]+)/g, '$1') : '';

    if (pid) {
        store.update(orig => {
            console.log('%cstore.update', 'background-color:brown', pid, field);
            console.log('%csrc', 'background-color:blue', src);
            console.log('%chtml', 'background-color:blue', html);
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
        console.log('src', src);
        console.log('html', html);
        jsonPrism = Prism.highlight(src, Prism.languages.json);
        htmlPrism = Prism.highlight(html, Prism.languages.markup);
    }

    percent = 0;

});

function getElementContentWidth(element) {
    console.log('%cgetElementContentWidth', 'background-color:green', element)
    var styles = window.getComputedStyle(element);
    var padding = parseInt(styles.paddingLeft) + parseInt(styles.paddingRight)
    return element.clientWidth - padding;
}

onMount(() => {
    console.log('%cImager.onMount', 'background-color:green', pid, field);
    if (!wrapper) return;

    let parent = target.parentElement;

    if (!parent) return;

    let parentHeight = parent.clientHeight;
    let parentWidth = getElementContentWidth(parent);
    console.log('%cparentHeight', 'background-color:blue', parentHeight);
    console.log('%cparentWidth', 'background-color:blue', parentWidth);
    console.log('%cheight', 'background-color:blue', height);
    console.log('%cwidth', 'background-color:blue', width);

    if (displayWidth === '100%') {
        console.log('%cdisplayHeight', 'background-color:blue', displayHeight);
        displayWidth = parentWidth;

        if (!displayHeight && height && width) {
            displayHeight = Math.floor(displayWidth / width * height + 0.5);
            console.log('%cdisplayHeight', 'background-color:purple', displayHeight);
        }
    }
    else if (width) {
        displayWidth = width;
    }
    console.log('%cdisplayWidth', 'background-color:blue', displayWidth);

    if (displayHeight === '100%') {
        displayHeight = parentHeight;
    }
    else if (height) {
        displayHeight = height;
    }
    console.log('%cdisplayHeight', 'background-color:blue', displayHeight);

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

            <!-- class:hover={hover} -->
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
