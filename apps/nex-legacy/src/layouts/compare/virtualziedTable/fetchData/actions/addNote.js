import { FetchData } from '../../../../../examples/Fetch';

export function AddNote(uniqueString, row, postText, abortController) {
    return FetchData(import.meta.env.VITE_API_PRODUCTS + 'notes/create/note', 'POST', {
        _id: row?._id,
        tempId: uniqueString,
        text: postText,
    }, abortController);
}