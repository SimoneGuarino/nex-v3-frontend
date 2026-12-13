/**
 * Backdrop dismissal must be a genuine outside press-and-release gesture.
 * A click synthesized after selecting text from inside the dialog is not dismissal.
 */
export function shouldDismissBackdropGesture(
    pointerStartedOutside: boolean,
    pointerEndedOutside: boolean,
    clickOutside: boolean,
): boolean {
    return pointerStartedOutside && pointerEndedOutside && clickOutside;
}
