import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./components/app/App";
import { Provider } from "./components/provider/Provider";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <Provider>
      <App />
    </Provider>
  </React.StrictMode>,
);
