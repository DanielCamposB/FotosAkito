"use client";

// Fija el modo antes del primer pintado (sin parpadeo). Ver la guía de Next "preventing flash before hydration".
const codigo = `try{var t=localStorage.getItem("tema")}catch(e){}document.documentElement.dataset.theme=t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light"`;

export function ScriptTema() {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: codigo }}
    />
  );
}
