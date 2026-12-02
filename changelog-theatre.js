// The changelog, in a dialog the Read the changelog button opens. It animates in
// and out, and closes from its button, Escape, or a click outside it.
(() => {
    const theatre = document.getElementById('changelog-theatre');
    const body = theatre.querySelector('.changelog-theatre-body');
    const closeButton = theatre.querySelector('.changelog-theatre-close');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let opener = null;
    let closing = false;
    let closeTimer = null;

    function finishClose() {
        window.clearTimeout(closeTimer);
        closeTimer = null;
        if (!theatre.open) return;

        theatre.close();
        theatre.classList.remove('is-closing');
        closing = false;
        opener?.focus({ preventScroll: true });
    }

    function dismiss() {
        if (!theatre.open || closing) return;
        if (reducedMotion.matches) {
            finishClose();
            return;
        }

        closing = true;
        theatre.classList.add('is-closing');
        // In case the closing animation's end never arrives.
        closeTimer = window.setTimeout(finishClose, 300);
    }

    document.querySelectorAll('[aria-controls="changelog-theatre"]').forEach((button) => {
        button.addEventListener('click', () => {
            if (theatre.open) return;

            opener = button;
            body.scrollTop = 0;
            theatre.showModal();
            closeButton.focus({ preventScroll: true });
        });
    });

    closeButton.addEventListener('click', dismiss);
    theatre.addEventListener('cancel', (event) => {
        event.preventDefault();
        dismiss();
    });
    // The dialog itself is the target only outside its contents: the backdrop.
    theatre.addEventListener('click', (event) => {
        if (event.target === theatre) dismiss();
    });
    theatre.addEventListener('animationend', (event) => {
        if (closing && event.animationName === 'theatre-out') finishClose();
    });
})();
