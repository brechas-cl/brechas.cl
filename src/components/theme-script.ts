// Static source shared by the layout and the public output check.
export const themeScript = `
      // Apply the preference before first paint, even on static pages.
      {
        const key = "brechas:theme";
        const root = document.documentElement;
        function apply(theme) {
          if (theme === "light" || theme === "dark") root.dataset.theme = theme;
          else delete root.dataset.theme;
          for (const button of document.querySelectorAll(
            "#theme-switcher button",
          )) {
            button.setAttribute(
              "aria-pressed",
              String(button.value === (root.dataset.theme || "system")),
            );
          }
        }
        function restore() {
          try {
            apply(localStorage.getItem(key));
          } catch {
            // Storage may be blocked. The current page still supports changes.
          }
        }
        restore();
        document.addEventListener("DOMContentLoaded", () => {
          const group = document.getElementById("theme-switcher");
          const trigger = group.querySelector("summary");
          const options = [...group.querySelectorAll("button")];
          function close() {
            group.open = false;
            trigger.focus();
          }
          function dismiss(event) {
            if (group.open && !group.contains(event.target)) group.open = false;
          }
          document.addEventListener("click", dismiss);
          document.addEventListener("focusin", dismiss);
          group.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && group.open) close();
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            group.open = true;
            const index = options.indexOf(event.target);
            const next =
              event.key === "ArrowDown"
                ? options[index + 1] || options[0]
                : options[index - 1] || options.at(-1);
            next.focus();
          });
          apply(root.dataset.theme);
          for (const button of options) {
            button.addEventListener("click", () => {
              apply(button.value);
              close();
              try {
                if (button.value === "system") localStorage.removeItem(key);
                else localStorage.setItem(key, button.value);
              } catch {
                // Only persist explicit choices when storage is available.
              }
            });
          }
          group.hidden = false;
        });
        window.addEventListener("pageshow", (event) => {
          if (event.persisted) restore();
        });
        window.addEventListener("storage", (event) => {
          if (event.key === key || event.key === null) restore();
        });
      }
    `;
