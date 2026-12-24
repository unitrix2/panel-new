import React from "react";
import { createRoot } from "react-dom/client";
import { start } from "./store";
import App from "./App";
import "./studio.css";
createRoot(document.getElementById("root")!).render(<App />);
start();

import "./workspace.css";
