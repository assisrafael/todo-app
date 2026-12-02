export function ErrorMessage({ id = 'error', message }: { id?: string; message?: string }) {
  return (
    <div id={id} class="error" role="alert">
      {message}
    </div>
  );
}
