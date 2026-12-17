import { FetchData } from '../../../../../examples/Fetch';

export function RemoveNote(comment, row, abortController) {
    return FetchData(import.meta.env.VITE_API_PRODUCTS + 'notes/delete/note', 'POST', {
        _idProduct: row?._id,
        _idNote: comment?._id,
        _idTemp: comment?.tempId,
    }, abortController);
}