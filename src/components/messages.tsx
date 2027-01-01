export const SAVE_ERROR =
  "No se ha podido guardar en este navegador. Puede que no quede espacio o que el guardado esté bloqueado.";

export function ErrorText({ children }: { children: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-sm text-danger">
      {children}
    </p>
  );
}

export function Unreadable() {
  return (
    <p role="alert" className="text-danger">
      No se pueden leer los viajes guardados en este navegador. No se ha borrado
      nada.
    </p>
  );
}
