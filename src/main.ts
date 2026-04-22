import App from "./App.svelte";
import "./styles/global.css";

const target = document.getElementById("app");
if (!target) throw new Error("#app element missing");

new App({ target });
