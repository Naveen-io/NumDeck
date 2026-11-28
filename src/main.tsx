import React from "react";
import ReactDOM from "react-dom/client";
import { MotionConfig } from "motion/react";
import { App } from "./App";
import { SmartHudWindow } from "./components/SmartHudWindow";
import "./index.css";

const isHudWindow =
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).get("window") === "hud";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      {isHudWindow ? <SmartHudWindow /> : <App />}
    </MotionConfig>
  </React.StrictMode>
);
