(() => {
  const root = document.documentElement;
  const button = document.getElementById("theme-toggle");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const storageKey = "rajsee-theme";

  function apply(theme) {
    const dark = theme === "dark";
    root.dataset.theme = dark ? "dark" : "light";
    button.setAttribute("aria-checked", String(dark));
    themeColor.content = dark ? "#141a18" : "#ebe7df";
  }

  let savedTheme;
  try {
    savedTheme = localStorage.getItem(storageKey);
  } catch (error) {
    console.warn("Could not read the saved theme:", error);
  }
  apply(savedTheme === "dark" ? "dark" : "light");

  button.addEventListener("click", () => {
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    apply(theme);
    try {
      localStorage.setItem(storageKey, theme);
    } catch (error) {
      console.warn("Could not save the theme:", error);
    }
  });
})();
