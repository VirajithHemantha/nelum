import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./index.css";
import { warm } from "./warm";

warm();

const App = lazy(() => import("./App.tsx"));
const Floating = lazy(() => import("./floating/Floating.tsx"));
const Pearl = lazy(() => import("./pearl/Pearl.tsx"));
const Silk = lazy(() => import("./silk/Silk.tsx"));
const Admin = lazy(() => import("./Admin.tsx"));

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <Suspense fallback={null}>
      <Routes>
        {/* Design 1: The Royal Lotus Mirror. Personalised invitation: /{guestName} */}
        <Route path="/" element={<App />} />
        <Route path="/:guest" element={<App />} />
        <Route path="/admin" element={<Admin />} />
        {/* Design 2: The Floating Lotus. Personalised invitation: /1/{guestName} */}
        <Route path="/1" element={<Floating />} />
        <Route path="/1/:guest" element={<Floating />} />
        <Route path="/1/admin" element={<Admin base="/1" />} />
        {/* Design 3: The Royal Lotus Pearl. Personalised invitation: /2/{guestName} */}
        <Route path="/2" element={<Pearl />} />
        <Route path="/2/:guest" element={<Pearl />} />
        <Route path="/2/admin" element={<Admin base="/2" />} />
        {/* Design 4: The Royal Lotus Embroidery. Personalised invitation: /3/{guestName} */}
        <Route path="/3" element={<Silk />} />
        <Route path="/3/:guest" element={<Silk />} />
        <Route path="/3/admin" element={<Admin base="/3" />} />
      </Routes>
    </Suspense>
  </BrowserRouter>
);
