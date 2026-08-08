import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./features/auth/AuthContext";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import CreateSessionPage from "./pages/CreateSessionPage";
import JoinPage from "./pages/JoinPage";
import ClassroomPage from "./pages/ClassroomPage";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/create" element={<CreateSessionPage />} />
          <Route path="/join" element={<JoinPage />} />
          <Route path="/join/:joinCode" element={<JoinPage />} />
          <Route path="/room/:joinCode" element={<ClassroomPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
