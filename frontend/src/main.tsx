import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { client } from "./shared";
import Shop from "./shop";
import "./style.css";
import "./modern.css";
const Portal = lazy(() => import("./portal"));
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <BrowserRouter>
      <Suspense fallback="Loading…">
        <Routes>
          <Route path="/" element={<Shop />} />
          <Route path="/admin/*" element={<Portal role="admin" />} />
          <Route path="/delivery/*" element={<Portal role="rider" />} />
          <Route path="*" element={<a href="/">Return to FreshKart</a>} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </QueryClientProvider>,
);
