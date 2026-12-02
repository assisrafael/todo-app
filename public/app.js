// Let htmx swap 422 (validation error) responses; they carry an error fragment.
document.body.addEventListener('htmx:beforeSwap', (event) => {
  if (event.detail.xhr.status === 422) {
    event.detail.shouldSwap = true;
    event.detail.isError = false;
  }
});

const clearErrors = () => {
  document.querySelectorAll('.error').forEach((el) => {
    el.textContent = '';
  });
};

// Errors clear when the user types or after the next successful request.
document.body.addEventListener('input', (event) => {
  if (event.target instanceof HTMLInputElement) clearErrors();
});
document.body.addEventListener('htmx:afterRequest', (event) => {
  if (event.detail.successful) clearErrors();
});
