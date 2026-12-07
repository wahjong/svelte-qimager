<script module lang="ts">
export const MAXFILESIZE = 8 * 1024 * 1024;
export const MAXFILES = 3;
export const mimetypes = ['application/msword', 'application/pdf', 'application/vnd.ms-excel', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.openxmlformats-officedocument.presentationml.slideshow', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'image/png', 'image/jpeg', 'image/jpg'];
export const extension = /\.(doc|docx|jpeg|jpg|pdf|png|ppt|pptx|xls|xlsx)$/;
export const wordings = {
    'msg_copied_url': `Copied link: <a href="{0}" target="_blank">{0}</a>`,
    'invalid_attachment_format': '{0} is not supported in formats: doc, docx, ics, jpeg, jpg, pdf, png, xls, xlsx',
    'invalid_file_format': '{0} is not supported in formats: doc, docx, jpeg, jpg, pdf, png, ppt, pptx, xls, xlsx',
    'invalid_image_format': '{0} is not supported in formats: jpeg, jpg',
    'invalid_image_dimension': 'The dimension of the image is not correct. It should be {1}px width and {0}px height.',
    'invalid_image_height': 'The height of the image is not correct. It should be {0}px height.',
    'invalid_image_width': 'The width of the image is not correct. It should be {0}px width.',
    'exceed_image_height': 'The height of the image is exceed. It should be less than {0}px.',
    'exceed_image_width': 'The width of the image is exceed. It should be less than {0}px.',
    'limit_file_size': 'Size of each file cannot exceed {1}MB!',
    'limit_total_size': 'Total file size cannot exceed {0}MB!',
    'limit_file_count': 'Only allow maximum {0} files',
    'file_not_exist': 'File not found {0}',
    'unexpected_error': 'Unexpected error {0}\n{1}',
    'file_delete_comfirm': 'Are you sure to delete image?',
    'question_delete_comfirm': 'Are you sure to delele question?',
    'page_delete_comfirm': 'Are you sure to delete page?',
    'field_clone_comfirm': 'Add a question of {0}?',
}

import { html_entity_decode } from '../../svelte-textfield/src/actions/htmlentities';

export function titleInfilename(url: string) {
    console.log('%ctitleInfilename', 'background-color:green', url);

    // if (!url) return;

    const matches = decodeURIComponent(url).match(/([^/]*)\.(gif|jp?g|png|svg)/gi);

    let filename = '';
    if (matches) {
        // let filename = decodeURIComponent(url).match(/([^/]*)\.(gif|jp?g|png|svg)/gi)
        filename = matches[0];
    }
    console.log('%cfilename', 'background-color:orange', filename);
    let title = '';

    // if ( (match = filename.match(/.*\(([^)]+)\)/)) != null ) {
    const match = filename.match(/\((.+)\)/);
    if (match) {
        title = match[1];
    } else {
        const matches = filename.match(/(.*)\.[^.]+/);
        if (matches)
            title = matches[1];
    }
    console.log('%ctitle', 'background-color:purple', title);

    return title;
}

export function getImageAlt(html: string) {
    console.log('%cgetImageAlt', 'background-color:green', html);
    const img = {alt:'', src:''};
    if (!html) return img.alt;
    // find alt|src between quote('") including escape quote
    let match = [...html.matchAll(/(?:\s(src|alt)=)(["'])((?:(?!\2|\\).|\\.)*)\2/g)];
    for (let i = 0; i < match.length; i++) {
        if (!match[i]) continue;
        img[match[i][1]] = match[i][3];
    }
    console.log('%cimg', 'background-color:purple', img);
    return html_entity_decode(img.alt);
}

// prevent double quote between HTML native serialization and svelte
export function decodeHtmlEntities(str) {
    const ele = document.createElement('textarea');
    ele.innerHTML = str;
    const v = ele.value;
    ele.remove();
    return v;
}

export function stringFormat(format: string, ...args: unknown[]): string {
    return wordings[format].replace(
        /{(\d+)}/g,
        (match: string, number: string) => args[Number(number)] ?? match
    );
}

</script>
